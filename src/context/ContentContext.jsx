import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { defaultContent } from "../data/defaultContent.js";
import { CONTENT_STORAGE_KEY } from "../config.js";

const ContentContext = createContext(null);

function loadInitial() {
  try {
    const raw = localStorage.getItem(CONTENT_STORAGE_KEY);
    if (raw) return { ...defaultContent, ...JSON.parse(raw) };
  } catch (e) {
    console.error("Failed to read saved content, using defaults", e);
  }
  return defaultContent;
}

export function ContentProvider({ children }) {
  const [content, setContent] = useState(loadInitial);

  // Persist every time content changes
  useEffect(() => {
    try {
      localStorage.setItem(CONTENT_STORAGE_KEY, JSON.stringify(content));
    } catch (e) {
      // Storage can fill up if you add too many large uploaded images.
      // See README for how to move images to a real image host instead.
      console.error("Could not save content (storage full?)", e);
      alert(
        "Could not save your change - the browser's local storage is full. " +
          "Try removing a few old images, or read the README about using an image host."
      );
    }
  }, [content]);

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

  return (
    <ContentContext.Provider value={{ content, update, replaceAll, resetToDefaults, setContent }}>
      {children}
    </ContentContext.Provider>
  );
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error("useContent must be used inside ContentProvider");
  return ctx;
}
