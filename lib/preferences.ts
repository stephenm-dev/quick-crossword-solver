"use client";
import { useSyncExternalStore } from "react";
import type { WordResult, SearchQuery } from "./engine";
import { rememberSearches } from "./analytics";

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
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function decode<T>(value: string | null, fallback: T): T {
  if (value)
    try {
      const decoded = JSON.parse(value);
      if (Array.isArray(fallback))
        return Array.isArray(decoded) ? (decoded as T) : fallback;
      if (typeof decoded === typeof fallback) return decoded as T;
    } catch {}
  return fallback;
}
export function usePreference<T>(name: string, fallback: T) {
  const key = "cluefold." + name;
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => null,
  );
  function update(value: T | ((old: T) => T)) {
    const next =
      typeof value === "function"
        ? (value as (old: T) => T)(decode(read(key), fallback))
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
  return [decode(raw, fallback), update] as const;
}
export function useSpelling() {
  const [spelling, set] = usePreference<"en-GB" | "en-US">("spelling", "en-GB");
  return [spelling === "en-US" ? "en-US" : "en-GB", set] as const;
}
export function useSaved() {
  const [saved, setSaved] = usePreference<WordResult[]>("saved", []);
  return {
    saved: saved.filter(
      (s) =>
        typeof s?.word === "string" &&
        /^[A-Z]+(?:[ -][A-Z]+)*$/.test(s.word) &&
        (s.definition === undefined || typeof s.definition === "string"),
    ),
    toggle: (entry: WordResult) =>
      setSaved((list) =>
        list.some((s) => s?.word === entry.word)
          ? list.filter((s) => s?.word !== entry.word)
          : [entry, ...list],
      ),
  };
}
// Treat old, malformed or partially written history as unavailable.
function validSearch(q: SearchQuery) {
  if (
    !q ||
    typeof q !== "object" ||
    !["crossword", "finder", "anagram"].includes(q.mode)
  )
    return false;
  if (
    q.length !== undefined &&
    (!Number.isInteger(q.length) || q.length < 2 || q.length > 20)
  )
    return false;
  if (
    q.pattern !== undefined &&
    (typeof q.pattern !== "string" || !/^[A-Z? _]{0,20}$/.test(q.pattern))
  )
    return false;
  if (
    q.mode === "anagram" &&
    (typeof q.letters !== "string" || !/^[A-Z? ]{0,30}$/.test(q.letters))
  )
    return false;
  return Object.entries(q).every(
    ([key, value]) =>
      key === "length" ||
      (["double", "noVowels", "includeOriginal"].includes(key) &&
        typeof value === "boolean") ||
      (typeof value === "string" &&
        value.length <=
          (key === "clue"
            ? 140
            : key === "letters"
              ? 30
              : key === "enumeration"
                ? 39
                : 20)),
  );
}
export function useDraft(mode: SearchQuery["mode"]) {
  const [drafts, set] = usePreference<SearchQuery[]>("drafts", []);
  return {
    draft: drafts.find((q) => validSearch(q) && q.mode === mode),
    saveDraft: (q?: SearchQuery) => {
      if (!rememberSearches()) return;
      set((current) => [
        ...(q ? [q] : []),
        ...current.filter((item) => item?.mode !== mode),
      ]);
    },
  };
}
export function useHistory() {
  const [list, set] = usePreference<SearchQuery[]>("history", []);
  return {
    history: list.filter(validSearch),
    record: (q: SearchQuery) =>
      set((previous) =>
        [
          q,
          ...previous.filter((x) => JSON.stringify(x) !== JSON.stringify(q)),
        ].slice(0, 20),
      ),
    clearHistory: () => {
      try {
        localStorage.removeItem("cluefold.drafts");
      } catch {}
      set([]);
    },
  };
}
