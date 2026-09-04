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
      // 1. Try Supabase
      const cloudContent = await loadFromSupabase();
      if (cancelled) return;

      if (cloudContent) {
        setContent(cloudContent);
        // Cache to localStorage for offline use
        saveToLocalStorage(cloudContent);
        setLoaded(true);
        return;
      }

      // 2. Fall back to localStorage
      const localContent = loadFromLocalStorage();
      if (localContent) {
        setContent(localContent);
      } else {
        setContent(defaultContent);
      }
      setLoaded(true);
    }

    loadContent();
    return () => { cancelled = true; };
  }, []);

  // Persist every time content changes — save to both Supabase and localStorage
  useEffect(() => {
    if (!loaded) return;

    // Save to localStorage immediately (fast, local)
    saveToLocalStorage(content);

    // Save to Supabase (async, cloud)
    saveToSupabase(content).catch(() => {});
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