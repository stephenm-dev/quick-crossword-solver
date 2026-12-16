const endpoint = process.env.NEXT_PUBLIC_SEARCH_METRICS_PATH ?? "";
export const metricsEnabled = /^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(
  endpoint,
);
const analyticsKey = "cluefold.analytics.v1";
const historyKey = "cluefold.remember";

export function rememberSearches() {
  try {
    return localStorage.getItem(historyKey) !== "no";
  } catch {
    return false;
  }
}

export function saveHistoryChoice(allowed: boolean) {
  localStorage.setItem(historyKey, allowed ? "yes" : "no");
  if (!allowed) localStorage.removeItem("cluefold.history");
  window.dispatchEvent(new Event("cluefold-storage"));
}

export function allowsMetrics() {
  try {
    return metricsEnabled && localStorage.getItem(analyticsKey) === "yes";
  } catch {
    return false;
  }
}

export function saveMetricsChoice(allowed: boolean) {
  if (metricsEnabled)
    localStorage.setItem(analyticsKey, allowed ? "yes" : "no");
}

type Timing = {
  mode: "crossword" | "finder" | "anagram";
  ms: number;
  count: number;
};

/** Only report coarse performance figures, never the text, pattern, URL or words. */
export function recordSearch({ mode, ms, count }: Timing) {
  if (!allowsMetrics()) return;
  void fetch(endpoint, {
    method: "POST",
    mode: "same-origin",
    redirect: "error",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      mode,
      ms: Math.round(ms / 10) * 10,
      results: count === 0 ? "none" : count <= 10 ? "1-10" : "11+",
    }),
  }).catch(() => {}); // A metrics outage must have no effect on word searches.
}
