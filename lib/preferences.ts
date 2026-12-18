"use client";
import { useSyncExternalStore } from "react";
import type { WordResult, SearchQuery } from "./engine";
import { rememberSearches } from "./analytics";
import {
  historyLimit,
  restoreDrafts,
  restoreHistory,
  restoreSaved,
} from "./stored-searches";

// Keep the original storage keys so returning players retain their progress on this origin.
const cache = new Map<string, string>();
function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("cluefold-storage", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("cluefold-storage", callback);
  };
}
function read(key: string) {
  if (
    (key === "cluefold.history" || key === "cluefold.drafts") &&
    !rememberSearches()
  )
    return null;
  if (cache.has(key)) return cache.get(key)!;
  try {
    const value = localStorage.getItem(key);
    // A full 20-search history fits comfortably in 64K characters even with
    // escaped clues. Bookmarks are the only list that grows without a limit.
    if (key !== "cluefold.saved" && value && value.length > 65_536) return null;
    return value;
  } catch {
    return null;
  }
}
export function usePreference<T>(
  name: string,
  fallback: T,
  restoreList?: (items: unknown[]) => T,
) {
  const key = "cluefold." + name;
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  // Use the same checks when rendering and before updating existing data.
  function decode(value: string | null): T {
    if (!value) return fallback;
    try {
      const decoded: unknown = JSON.parse(value);
      if (Array.isArray(fallback)) {
        if (!Array.isArray(decoded)) return fallback;
        return restoreList
          ? restoreList(decoded)
          : (decoded.filter((item) => typeof item === "string") as T);
      }
      if (
        !Array.isArray(decoded) &&
        decoded !== null &&
        typeof decoded === typeof fallback
      )
        return decoded as T;
    } catch {}
    return fallback;
  }
  function update(value: T | ((old: T) => T)) {
    const next =
      typeof value === "function"
        ? (value as (old: T) => T)(decode(read(key)))
        : value;
    const data = JSON.stringify(next);
    try {
      localStorage.setItem(key, data);
      cache.delete(key);
    } catch {
      if (key !== "cluefold.history" && key !== "cluefold.drafts")
        cache.set(key, data);
    }
    window.dispatchEvent(new Event("cluefold-storage"));
  }
  return [decode(raw), update] as const;
}
export function useSpelling() {
  const [spelling, set] = usePreference<"en-GB" | "en-US">("spelling", "en-GB");
  return [spelling === "en-US" ? "en-US" : "en-GB", set] as const;
}
export function useSaved() {
  const [saved, setSaved] = usePreference<WordResult[]>(
    "saved",
    [],
    restoreSaved,
  );
  return {
    saved,
    toggle: (entry: WordResult) =>
      setSaved((list) =>
        list.some((s) => s.word === entry.word)
          ? list.filter((s) => s.word !== entry.word)
          : [entry, ...list],
      ),
  };
}
export function useDraft(mode: SearchQuery["mode"]) {
  const [drafts, set] = usePreference<SearchQuery[]>(
    "drafts",
    [],
    restoreDrafts,
  );
  return {
    draft: drafts.find((q) => q.mode === mode),
    saveDraft: (q?: SearchQuery) => {
      if (!rememberSearches()) return;
      set((current) => [
        ...(q ? [q] : []),
        ...current.filter((item) => item.mode !== mode),
      ]);
    },
  };
}
export function useHistory() {
  const [list, set] = usePreference<SearchQuery[]>(
    "history",
    [],
    restoreHistory,
  );
  return {
    history: list,
    record: (q: SearchQuery) =>
      set((previous) =>
        [
          q,
          ...previous.filter((x) => JSON.stringify(x) !== JSON.stringify(q)),
        ].slice(0, historyLimit),
      ),
    clearHistory: () => {
      try {
        localStorage.removeItem("cluefold.drafts");
      } catch {}
      set([]);
    },
  };
}
