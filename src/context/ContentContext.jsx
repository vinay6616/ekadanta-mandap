import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { supabase } from "../lib/supabaseClient.js";
import { defaultContent } from "../data/defaultContent.js";
import { CONTENT_STORAGE_KEY } from "../config.js";

const ContentContext = createContext(null);

// --- localStorage helpers (used as fallback/cache) ---

function loadFromLocalStorage() {
  try {
    const raw = localStorage.getItem(CONTENT_STORAGE_KEY);
    if (raw) return { ...defaultContent, ...JSON.parse(raw) };
  } catch (e) {
    console.error("Failed to read saved content, using defaults", e);
  }
  return null;
}

function saveToLocalStorage(content) {
  try {
    localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(content));
  } catch (e) {
    console.error("Could not save content (storage full?)", e);
  }
}

// --- Supabase helpers ---

async function loadFromSupabase() {
  try {
    const { data, error } = await supabase
      .from("site_content")
      .select("data")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.error("Failed to load content from Supabase:", error);
      return null;
    }

    if (data && data.data) {
      const merged = { ...defaultContent, ...data.data };
      console.log(
        "[ContentContext] Loaded from Supabase. idols[0].coverImage:",
        merged.idols?.[0]?.coverImage
      );
      if (typeof window !== "undefined") {
        window.__content = merged;
      }
      return merged;
    }
    return null;
  } catch (e) {
    console.error("Error loading content from Supabase:", e);
    return null;
  }
}

async function saveToSupabase(content) {
  try {
    const { error } = await supabase
      .from("site_content")
      .upsert(
        { id: 1, data: content, updated_at: new Date().toISOString() },
        { onConflict: "id" }
      );

    if (error) {
      console.error("Failed to save content to Supabase:", error);
      return false;
    }
    return true;
  } catch (e) {
    console.error("Error saving content to Supabase:", e);
    return false;
  }
}

// --- Context ---

export function ContentProvider({ children }) {
  const [content, setContent] = useState(defaultContent);
  const [loaded, setLoaded] = useState(false);

  // Ref to track whether the next content change is a USER edit (admin panel)
  // vs. an internal update (Supabase fetch result, replaceAll, etc.).
  // Persistence effect only writes to Supabase when this ref is true.
  const userEditRef = useRef(false);

  // On mount: load from Supabase. DO NOT trigger persistence.
  useEffect(() => {
    let cancelled = false;

    async function loadContent() {
      console.log("[ContentContext] loadContent STARTED");

      const cloudContent = await loadFromSupabase();

      if (cancelled) return;

      if (cloudContent) {
        console.log(
          "[ContentContext] Setting content from Supabase, idols[0].coverImage:",
          cloudContent.idols?.[0]?.coverImage
        );
        setContent(cloudContent);
        saveToLocalStorage(cloudContent);
      } else {
        const localContent = loadFromLocalStorage();
        if (localContent) {
          console.log(
            "[ContentContext] No cloud, using localStorage, idols[0].coverImage:",
            localContent.idols?.[0]?.coverImage
          );
          setContent(localContent);
        } else {
          console.log("[ContentContext] No cloud, no local, using defaults");
          setContent(defaultContent);
        }
      }
      setLoaded(true);
    }

    loadContent();
    return () => { cancelled = true; };
  }, []);

  // Persist ONLY when user explicitly edits. The userEditRef guard prevents
  // the initial Supabase fetch result (or any non-user setContent call) from
  // overwriting cloud data with stale local state.
  useEffect(() => {
    if (!loaded) return;
    if (!userEditRef.current) {
      console.log("[ContentContext] Persistence SKIPPED (not a user edit)");
      return;
    }

    console.log(
      "[ContentContext] USER EDIT detected, persisting. coverImage:",
      content.idols?.[0]?.coverImage
    );
    // Reset the flag immediately so subsequent non-edit setContent calls won't persist
    userEditRef.current = false;

    saveToLocalStorage(content);
    saveToSupabase(content)
      .then((ok) => {
        if (ok) console.log("[ContentContext] Saved to Supabase OK");
      })
      .catch((e) => console.error("[ContentContext] Save threw:", e.message));
  }, [content, loaded]);

  // Update a single field by dot-path. Marks the change as a user edit so it
  // gets persisted. ALSO fetches the latest from Supabase first, applies the
  // change on top, then saves — preventing blind overwrites of concurrent edits
  // (e.g., from the Telegram bot).
  const update = useCallback(async (path, value) => {
    // Mark as user edit BEFORE setContent
    userEditRef.current = true;

    // Fetch latest from Supabase to avoid clobbering concurrent writes
    const latest = await loadFromSupabase();
    const base = latest || defaultContent;

    setContent((prev) => {
      const next = structuredClone(base);
      const keys = path.split(".");
      let obj = next;
      for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
      obj[keys[keys.length - 1]] = value;
      return next;
    });
  }, []);

  // Replace entire content (used by admin "Import JSON" / "Reset" actions).
  // Also fetches latest first to merge safely.
  const replaceAll = useCallback(async (newContent) => {
    userEditRef.current = true;
    const latest = await loadFromSupabase();
    const base = latest || defaultContent;
    setContent({ ...base, ...newContent });
  }, []);

  const resetToDefaults = useCallback(() => {
    userEditRef.current = true;
    setContent(defaultContent);
  }, []);

  // Migrate localStorage content to Supabase (used by SettingsPanel)
  const migrateLocalToSupabase = useCallback(async () => {
    const localContent = loadFromLocalStorage();
    if (!localContent) {
      return { success: false, message: "No local data found to migrate." };
    }
    const ok = await saveToSupabase(localContent);
    if (ok) {
      return { success: true, message: "Local data migrated to Supabase successfully." };
    }
    return { success: false, message: "Failed to migrate data to Supabase." };
  }, []);

  return (
    <ContentContext.Provider
      value={{
        content,
        update,
        replaceAll,
        resetToDefaults,
        setContent,
        migrateLocalToSupabase,
      }}
    >
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error("useContent must be used inside ContentProvider");
  return ctx;
}
