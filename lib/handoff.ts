import type { SearchQuery } from "./engine";

type Anagram = Extract<SearchQuery, { mode: "anagram" }>;
let pending: Anagram | undefined;
const offlineKey = "cluefold.anagram-transfer";
const lifetime = 30_000;

// Keep transfers in this tab. Avoid putting clues in URLs, logs or referrers.
export function stageAnagram(letters: string, pattern?: string) {
  pending = { mode: "anagram", letters, pattern, length: pattern?.length };
  // Offline navigation loads a new HTML document, so module state won't survive.
  // Keep just the requested letters during that navigation and remove them on arrival.
  if (typeof window !== "undefined" && !navigator.onLine) {
    try {
      sessionStorage.setItem(
        offlineKey,
        JSON.stringify({ query: pending, expires: Date.now() + lifetime }),
      );
    } catch {}
  }
}
export function takeAnagram(): Anagram | undefined {
  const query = pending;
  pending = undefined;
  if (query || typeof window === "undefined") return query;
  try {
    const raw = sessionStorage.getItem(offlineKey);
    sessionStorage.removeItem(offlineKey);
    if (!raw || raw.length > 512) return;
    const { query: q, expires } = JSON.parse(raw);
    const now = Date.now();
    if (
      !Number.isSafeInteger(expires) ||
      expires <= now ||
      expires > now + lifetime ||
      q?.mode !== "anagram" ||
      typeof q?.letters !== "string" ||
      !/^[A-Z?]{0,20}$/.test(q.letters)
    )
      return;
    if (
      q.pattern !== undefined &&
      (typeof q.pattern !== "string" || !/^[A-Z?]{2,20}$/.test(q.pattern))
    )
      return;
    return {
      mode: "anagram",
      letters: q.letters,
      pattern: q.pattern,
      length: q.pattern?.length,
    };
  } catch {
    return undefined;
  }
}
