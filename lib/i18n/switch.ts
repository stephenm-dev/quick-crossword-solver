import type { SearchQuery } from "../engine";

// A language switch is an in-app navigation. Carry the current English input
// once, in this tab only, even if the user has turned off search history.
type Search = { query: SearchQuery; submitted: boolean; hints: boolean };
let active: Search | undefined;
let pending: { target: string; search: Search; until: number } | undefined;

export function trackSearch(search: Search) {
  active = search;
  return () => {
    if (active === search) active = undefined;
  };
}

export function changeInterface(target: string) {
  pending = active
    ? { target, search: active, until: Date.now() + 30_000 }
    : undefined;
}

export function takeSearch(path: string, mode: SearchQuery["mode"]) {
  const next = pending;
  pending = undefined;
  if (
    next?.target === path &&
    next.search.query.mode === mode &&
    next.until > Date.now()
  )
    return next.search;
}
