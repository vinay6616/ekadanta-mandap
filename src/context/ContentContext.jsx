import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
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
    // No-cache fetch: force fresh read every time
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
      console.log(
        "[ContentContext] Full merged content (idols array):",
        JSON.stringify(merged.idols, null, 2).slice(0, 800)
      );
      // Expose to window for easy inspection in DevTools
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

  // On mount: try Supabase first, fall back to localStorage
  useEffect(() => {
    let cancelled = false;

    async function loadContent() {
      console.log("[ContentContext] loadContent STARTED");

      // 1. Try Supabase
      const cloudContent = await loadFromSupabase();
      console.log("[ContentContext] loadFromSupabase returned:", cloudContent ? "data found" : "null");

      if (cancelled) {
        console.log("[ContentContext] cancelled, skipping setContent");
        return;
      }

      if (cloudContent) {
        console.log("[ContentContext] Calling setContent with cloudContent.idols[0].coverImage:", cloudContent.idols?.[0]?.coverImage);
        setContent(cloudContent);
        // Cache to localStorage for offline use
        saveToLocalStorage(cloudContent);
        setLoaded(true);
        console.log("[ContentContext] setContent + setLoaded(true) called");
        return;
      }

      // 2. Fall back to localStorage
      console.log("[ContentContext] No cloud content, falling back to localStorage");
      const localContent = loadFromLocalStorage();
      if (localContent) {
        setContent(localContent);
        console.log("[ContentContext] Using localStorage content, coverImage:", localContent.idols?.[0]?.coverImage);
      } else {
        setContent(defaultContent);
        console.log("[ContentContext] No localStorage, using defaultContent, coverImage:", defaultContent.idols?.[0]?.coverImage);
      }
      setLoaded(true);
      console.log("[ContentContext] Fallback setContent + setLoaded(true) called");
    }

    loadContent();
    return () => { cancelled = true; };
  }, []);

  // Persist every time content changes — save to both Supabase and localStorage
  useEffect(() => {
    if (!loaded) {
      console.log("[ContentContext] Persistence effect SKIPPED (loaded=false)");
      return;
    }

    console.log("[ContentContext] Persistence effect FIRED. content.idols[0].coverImage:", content.idols?.[0]?.coverImage);

    // Save to localStorage immediately (fast, local)
    saveToLocalStorage(content);

    // Save to Supabase (async, cloud)
    saveToSupabase(content)
      .then((ok) => {
        if (ok) console.log("[ContentContext] Saved to Supabase OK");
        else console.log("[ContentContext] Save to Supabase returned false (error was logged above)");
      })
      .catch((e) => console.error("[ContentContext] Save to Supabase threw:", e.message));
  }, [content, loaded]);

  const update = useCallback((path, value) => {
    setContent((prev) => {
      const next = structuredClone(prev);
      const keys = path.split(".");
      let obj = next;
      for (let i = 0; i < keys.length - 1; i++) obj = obj[keys[i]];
      obj[keys[keys.length - 1]] = value;
      return next;
    });
  }, []);

  const replaceAll = useCallback((newContent) => setContent(newContent), []);

  const resetToDefaults = useCallback(() => setContent(defaultContent), []);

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