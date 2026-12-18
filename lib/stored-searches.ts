import type { SearchQuery, WordResult } from "./engine";
import { countLetters } from "./solve-help";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

// Rebuild bookmarks so bad optional metadata doesn't cost someone a saved word.
export function restoreSaved(items: unknown[]): WordResult[] {
  const saved: WordResult[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (!isRecord(item)) continue;
    const { word, definition, match, variant, reason, rare, blanks } = item;
    if (
      typeof word !== "string" ||
      word.length > 39 || // Up to 20 letters with a separator between each.
      !/^[A-Z]+(?:[ -][A-Z]+)*$/.test(word) ||
      seen.has(word)
    )
      continue;
    const length = countLetters(word);
    if (length < 2 || length > 20) continue;
    seen.add(word);
    const entry: WordResult = {
      word,
      match:
        match === "clue" ||
        match === "exact" ||
        match === "shorter" ||
        match === "original"
          ? match
          : "letters",
    };
    if (typeof definition === "string" && definition.length <= 512)
      entry.definition = definition;
    if (typeof reason === "string" && reason.length <= 512)
      entry.reason = reason;
    if (variant === "GB" || variant === "US" || variant === "name")
      entry.variant = variant;
    if (typeof rare === "boolean") entry.rare = rare;
    if (
      Array.isArray(blanks) &&
      blanks.length <= 2 &&
      blanks.every((i) => Number.isInteger(i) && i >= 0 && i < length)
    )
      entry.blanks = blanks;
    saved.push(entry);
  }
  return saved;
}

// Drafts may still have incomplete inputs. Validate their shape and field limits
// here and let the solver check the full query when the user submits it.
function validSearch(item: unknown): item is SearchQuery {
  if (!isRecord(item)) return false;
  const { mode } = item;
  if (mode !== "crossword" && mode !== "anagram" && mode !== "finder")
    return false;
  if (mode === "anagram" && typeof item.letters !== "string") return false;
  return Object.entries(item).every(([key, value]) => {
    switch (key) {
      case "mode":
        return true;
      case "length":
        return (
          typeof value === "number" &&
          Number.isInteger(value) &&
          value >= 2 &&
          value <= 20
        );
      case "pattern":
        return typeof value === "string" && /^[A-Z? _]{0,20}$/.test(value);
      case "clue":
        return (
          mode === "crossword" &&
          typeof value === "string" &&
          value.length <= 140
        );
      case "enumeration":
        return (
          mode === "crossword" &&
          typeof value === "string" &&
          /^[0-9,-]{0,39}$/.test(value)
        );
      case "letters":
        return (
          mode === "anagram" &&
          typeof value === "string" &&
          /^[A-Z? ]{0,30}$/.test(value)
        );
      case "includeOriginal":
        return mode === "anagram" && typeof value === "boolean";
      case "double":
      case "noVowels":
        return mode === "finder" && typeof value === "boolean";
      case "startsWith":
      case "endsWith":
      case "contains":
      case "excludes":
      case "required":
      case "optional":
        return (
          mode === "finder" &&
          typeof value === "string" &&
          /^[A-Z]{0,20}$/i.test(value)
        );
      default:
        return false;
    }
  });
}

export const historyLimit = 20;

export function restoreHistory(items: unknown[]): SearchQuery[] {
  const history: SearchQuery[] = [];
  for (const item of items) {
    if (validSearch(item)) history.push(item);
    if (history.length === historyLimit) break;
  }
  return history;
}

export function restoreDrafts(items: unknown[]): SearchQuery[] {
  const drafts = new Map<SearchQuery["mode"], SearchQuery>();
  for (const item of items) {
    if (validSearch(item) && !drafts.has(item.mode))
      drafts.set(item.mode, item);
  }
  return [...drafts.values()];
}
