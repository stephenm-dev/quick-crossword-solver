import type { SearchQuery } from "../engine";

// The guide index can start a search and a language switch can resume one.
// Carry input once, in this tab only, even with search history turned off.
type Search = { query: SearchQuery; submitted: boolean; hints: boolean };
let active: Search | undefined;
let pending:
  | { target: string; search: Search; restoring: boolean; until: number }
  | undefined;

export function trackSearch(search: Search) {
  active = search;
  return () => {
    if (active === search) active = undefined;
  };
}

export function stageSearch(
  target: string,
  search: Search | undefined,
  restoring = false,
) {
  pending = search
    ? { target, search, restoring, until: Date.now() + 30_000 }
    : undefined;
}

export function changeInterface(target: string) {
  stageSearch(target, active, true);
}

export function takeSearch(path: string, mode: SearchQuery["mode"]) {
  const next = pending;
  pending = undefined;
  if (
    next?.target === path &&
    next.search.query.mode === mode &&
    next.until > Date.now()
  )
    return { ...next.search, restoring: next.restoring };
}
