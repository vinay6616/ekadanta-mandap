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

async function fetchFromSupabase() {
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
    return { ...defaultContent, ...data.data };
  }
  return null;
}

async function pushToSupabase(content) {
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

  // On mount: load from Supabase. We do NOT auto-save here.
  useEffect(() => {
    let cancelled = false;
    async function loadContent() {
      const cloud = await fetchFromSupabase();
      if (cancelled) return;
      if (cloud) {
        setContent(cloud);
        saveToLocalStorage(cloud);
      } else {
        const local = loadFromLocalStorage();
        setContent(local || defaultContent);
      }
      setLoaded(true);
      if (typeof window !== "undefined" && cloud) {
        window.__content = cloud;
      }
    }
    loadContent();
    return () => { cancelled = true; };
  }, []);

  // Subscribe to Supabase Realtime so external writes (e.g., the Telegram
  // bot pushing a new gang photo) immediately re-sync this tab's content.
  // Without this, the in-memory `content` is only ever refreshed on mount
  // or after the current user makes an edit, so admin-supplied data never
  // appears in already-open browser tabs.
  useEffect(() => {
    if (!supabase) return undefined;
    let cancelled = false;
    const channel = supabase
      .channel("site_content-changes")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "site_content" },
        async (payload) => {
          console.log(
            "[ContentContext] realtime UPDATE received, new data keys:",
            Object.keys(payload?.new?.data || {})
          );
          const fresh = await fetchFromSupabase();
          if (cancelled) return;
          if (fresh) {
            setContent(fresh);
            saveToLocalStorage(fresh);
            if (typeof window !== "undefined") {
              window.__content = fresh;
            }
          }
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      try {
        supabase.removeChannel(channel);
      } catch (e) {
        console.error("[ContentContext] removeChannel failed:", e);
      }
    };
  }, []);

  // === READ-MODIFY-WRITE for user edits ===
  // This is the ONLY function admin code should use to mutate state.
  // It always re-fetches the latest from Supabase, applies the change on top,
  // then writes the merged result back. This prevents stale local state from
  // clobbering concurrent writes (e.g., from the Telegram bot).
  const userEdit = useCallback(async (updater) => {
    console.log("[ContentContext] userEdit STARTED");

    // 1. Fetch fresh from Supabase (canonical source of truth)
    const fresh = (await fetchFromSupabase()) || defaultContent;
    console.log(
      "[ContentContext] userEdit: fresh from Supabase, idols[0].coverImage:",
      fresh.idols?.[0]?.coverImage
    );

    // 2. Apply updater function on top of FRESH data (not stale state)
    const next = structuredClone(fresh);
    try {
      await updater(next);
    } catch (e) {
      console.error("[ContentContext] userEdit updater threw:", e);
    }
    console.log(
      "[ContentContext] userEdit: after update, idols[0].coverImage:",
      next.idols?.[0]?.coverImage
    );

    // 3. Update local state and persist
    setContent(next);
    saveToLocalStorage(next);
    const ok = await pushToSupabase(next);
    console.log("[ContentContext] userEdit: pushed to Supabase, ok =", ok);
    if (typeof window !== "undefined") {
      window.__content = next;
    }
  }, []);

  // Migrate localStorage content to Supabase (used by SettingsPanel)
  const migrateLocalToSupabase = useCallback(async () => {
    const localContent = loadFromLocalStorage();
    if (!localContent) {
      return { success: false, message: "No local data found to migrate." };
    }
    const ok = await pushToSupabase(localContent);
    if (ok) {
      return { success: true, message: "Local data migrated to Supabase successfully." };
    }
    return { success: false, message: "Failed to migrate data to Supabase." };
  }, []);

  // Reset to defaults: replaces content with defaults, persists to Supabase.
  // Wraps in userEdit so it does read-modify-write properly.
  const resetToDefaults = useCallback(async () => {
    await userEdit((latest) => {
      // Replace everything with defaults (start from defaults, then overlay)
      const defaults = JSON.parse(JSON.stringify(defaultContent));
      Object.keys(latest).forEach((k) => { latest[k] = defaults[k]; });
    });
  }, [userEdit]);

  return (
    <ContentContext.Provider
      value={{
        content,
        loaded,
        setContent,        // exposed for read-only consumers / SettingsPanel import preview
        userEdit,          // ← admin dashboard must use this for all mutations
        resetToDefaults,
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
