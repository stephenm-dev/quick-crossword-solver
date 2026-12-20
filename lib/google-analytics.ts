import { domain } from "./brand";

// Keep GA consent independent of both first-party timings and advertising.
const key = "cluefold.ga.v1";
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
    return choice === null ? null : choice === "yes";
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
  if (event.key === key || event.key === null) onChoiceChange();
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
