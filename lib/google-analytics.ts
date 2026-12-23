import { domain } from "./brand";
import { languages, type Language } from "./i18n/locales";
import { directoryLinks, type DirectorySlug } from "./tool-links";

// Keep GA consent independent of both first-party timings and advertising.
const key = "cluefold.ga.v2";
const pageViewsOnlyKey = "cluefold.ga.v1";
export const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "";
export const gaEnabled = /^G-[A-Z0-9]{10}$/.test(gaId);
const disableKey = `ga-disable-${gaId}` as const;
const listeners = new Set<() => void>();
let storageFailed = false;

declare global {
  interface Window {
    [key: `ga-disable-${string}`]: boolean;
    dataLayer?: IArguments[];
    gtag?: (...args: unknown[]) => void;
  }
}

// The same production export is accessible on pages.dev. Do not count
// those visits in the live stream, even with a saved preference.
export function gaAvailable() {
  if (!gaEnabled || typeof window === "undefined") return false;
  if (process.env.NEXT_PUBLIC_PAGES_PRODUCTION !== "1") return true;
  const host = window.location.hostname;
  return host === domain || host === "127.0.0.1" || host === "localhost";
}

export function gaChoice(): boolean | null {
  if (!gaAvailable() || storageFailed) return false;
  try {
    const choice = window.localStorage.getItem(key);
    if (choice !== null) return choice === "yes";
    // The original notice only covered views. Keep refusals and ask again
    // before expanding a previous opt-in to include actions.
    return window.localStorage.getItem(pageViewsOnlyKey) === "no"
      ? false
      : null;
  } catch {
    return false;
  }
}

let configured = false;
let previousPage: string | undefined;

function onChoiceChange() {
  if (gaChoice() !== true) {
    window[disableKey] = true;
    previousPage = undefined;
    // Cookie access and local storage can be blocked independently.
    try {
      for (const name of ["_ga", "_ga_" + gaId.slice(2)]) {
        const removal = name + "=; Max-Age=0; Path=/";
        document.cookie = removal;
        document.cookie = removal + "; Domain=" + window.location.hostname;
      }
    } catch {
      // The disable flag still stops collection.
    }
    // Unload the tag after withdrawal, including in other open tabs.
    // A failed write might leave a stale "yes", so stay disabled in memory.
    if (configured && !storageFailed) window.location.reload();
  }
  listeners.forEach((notify) => notify());
}

function onStorage(event: StorageEvent) {
  if (event.key === key || event.key === pageViewsOnlyKey || event.key === null)
    onChoiceChange();
}

export function subscribeGA(notify: () => void) {
  if (!gaEnabled) return () => {};
  listeners.add(notify);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

export function saveGAChoice(allowed: boolean) {
  if (!gaAvailable()) return false;
  try {
    if (!allowed && window.localStorage.getItem(pageViewsOnlyKey) === "yes")
      window.localStorage.setItem(pageViewsOnlyKey, "no");
    window.localStorage.setItem(key, allowed === true ? "yes" : "no");
    storageFailed = false;
  } catch {
    storageFailed = true;
  }
  onChoiceChange();
  return !storageFailed;
}

// Keep organic search attribution without passing on a search term, personal
// link or the name of a private referring site. Only send a fixed origin.
export function searchOrigin(referrer: string) {
  for (const origin of [
    "https://www.google.co.uk/",
    "https://www.google.com/",
    "https://www.bing.com/",
    "https://duckduckgo.com/",
  ]) {
    if (referrer.startsWith(origin)) return origin;
  }
  return "";
}

// The layout passes only published paths. Never copy a raw URL, document
// title, user input or solver results into the data layer.
export function gaPageView(pathname: string | null) {
  if (!gaEnabled || typeof window === "undefined") return;
  if (
    !pathname ||
    window.location.pathname !== pathname ||
    gaChoice() !== true
  ) {
    window[disableKey] = true;
    previousPage = undefined;
    return;
  }
  if (pathname === previousPage) return;
  window[disableKey] = false;
  try {
    sendPageView(pathname);
    previousPage = pathname;
  } catch {
    // Privacy tools can replace the tag or lock its queue. Keep solving.
    window[disableKey] = true;
    previousPage = undefined;
  }
}

function sendPageView(pathname: string) {
  window.dataLayer ??= [];
  // gtag.js expects an Arguments object for each command.
  const gtag = (window.gtag ??= function () {
    window.dataLayer!.push(arguments);
  });
  if (!configured) {
    gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    gtag("js", new Date());
  }
  const page = {
    page_location: window.location.origin + pathname,
    page_title: pathname === "/" ? "Quick Crossword Solver" : pathname.slice(1),
    page_referrer: configured ? "" : searchOrigin(document.referrer),
  };
  // Use sanitised page fields for built-in session events too.
  gtag("set", page);
  if (!configured) {
    gtag("config", gaId, {
      send_page_view: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      ignore_referrer: !page.page_referrer,
      cookie_domain: window.location.hostname,
      cookie_expires: 90 * 86400,
      cookie_update: false,
    });
    configured = true;
  }
  gtag("event", "page_view", { ...page, send_to: gaId });
}

// Only a consented page view can initialise analytics. During navigation the
// URL can change before the layout checks whether the next page is public.
function sendAction(name: string, fields: Record<string, string> = {}) {
  if (!previousPage || gaChoice() !== true) return false;
  try {
    if (
      window[disableKey] ||
      window.location.pathname !== previousPage ||
      !window.gtag
    )
      return false;
    window.gtag("event", name, { ...fields, send_to: gaId });
    return true;
  } catch {
    // A blocked tag must never interrupt a search or a game.
    return false;
  }
}

const searchTools = [
  "crossword",
  "anagram",
  "finder",
  "cryptic",
  "code",
  "wheel",
  "rhymes",
  "synonyms",
] as const;
const searchSources = [
  "form",
  "example",
  "history",
  "handoff",
  "suggestion",
] as const;
export type SearchSource = (typeof searchSources)[number];

export function gaSearch(
  stage: "submitted" | "completed" | "failed",
  tool: (typeof searchTools)[number],
  source: SearchSource,
  count?: number,
) {
  if (!searchTools.includes(tool) || !searchSources.includes(source))
    return false;
  const fields = { solver_tool: tool, search_source: source };
  switch (stage) {
    case "submitted":
      return sendAction("search_submitted", fields);
    case "failed":
      return sendAction("search_failed", fields);
    case "completed":
      if (count === undefined || !Number.isSafeInteger(count) || count < 0)
        return false;
      return sendAction("search_completed", {
        ...fields,
        result_range: count === 0 ? "none" : count <= 10 ? "1-10" : "11+",
      });
    default:
      return false;
  }
}

const basicActions = [
  "word_saved",
  "word_removed",
  "word_copied",
  "results_filtered",
  "results_sorted",
  "results_paged",
] as const;
const puzzleActions = [
  "puzzle_checked",
  "puzzle_hint",
  "puzzle_letter_revealed",
  "puzzle_revealed",
  "puzzle_completed",
  "puzzle_shared",
] as const;
const games = ["daily", "mini", "weekly"] as const;
type Action =
  | [(typeof basicActions)[number]]
  | [(typeof puzzleActions)[number], { game: (typeof games)[number] }]
  | ["menu_selected", { menu_destination: DirectorySlug | "tools" }]
  | ["theme_changed", { colour_theme: "light" | "dark" }]
  | ["language_changed", { interface_language: Language }];

// Rebuild the payload from a closed set of values. Never spread a caller's
// object, read a DOM label or derive event names from visitor input.
export function gaAction(...[name, detail]: Action) {
  if (!detail)
    return basicActions.some((event) => event === name) && sendAction(name);
  switch (name) {
    case "menu_selected": {
      const target = detail.menu_destination;
      if (
        typeof target !== "string" ||
        (target !== "tools" && !Object.hasOwn(directoryLinks, target))
      )
        return false;
      return sendAction(name, { menu_destination: target });
    }
    case "theme_changed": {
      const theme = detail.colour_theme;
      if (theme !== "light" && theme !== "dark") return false;
      return sendAction(name, { colour_theme: theme });
    }
    case "language_changed": {
      const language = detail.interface_language;
      if (typeof language !== "string" || !Object.hasOwn(languages, language))
        return false;
      return sendAction(name, { interface_language: language });
    }
    default:
      if (
        !puzzleActions.some((event) => event === name) ||
        !games.includes(detail.game)
      )
        return false;
      return sendAction(name, { game: detail.game });
  }
}
