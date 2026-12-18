import { getPermission, type slots } from "./advertising";
const endpoint = process.env.NEXT_PUBLIC_SEARCH_METRICS_PATH ?? "";
export const metricsEnabled = /^\/[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*$/.test(
  endpoint,
);
const analyticsKey = "cluefold.analytics.v2";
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
  if (!allowed) {
    localStorage.removeItem("cluefold.history");
    localStorage.removeItem("cluefold.drafts");
  }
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
  clueMatches?: number;
};

function resultRange(count: number) {
  return count === 0 ? "none" : count <= 10 ? "1-10" : "11+";
}

/** Only report coarse performance figures, never the text, pattern, URL or words. */
export function recordSearch({ mode, ms, count, clueMatches }: Timing) {
  report({
    mode,
    ms: Math.round(ms / 10) * 10,
    results: resultRange(count),
    ...(mode === "crossword" && clueMatches !== undefined
      ? { clueMatches: resultRange(clueMatches) }
      : {}),
  });
}

export function recordVital({ name, value }: { name: string; value: number }) {
  if (!["CLS", "LCP", "INP"].includes(name) || !Number.isFinite(value)) return;
  report({
    vital: name,
    value:
      name === "CLS"
        ? Math.round(value * 100) / 100
        : Math.round(value / 10) * 10,
  });
}

export function recordAdTiming(
  placement: keyof typeof slots,
  state: string,
  ms: number,
) {
  if (getPermission() !== "granted" || !["filled", "unfilled"].includes(state))
    return;
  report({ placement, state, ms: Math.round(ms / 100) * 100 });
}

function report(body: Record<string, string | number>) {
  if (!allowsMetrics()) return;
  void fetch(endpoint, {
    method: "POST",
    mode: "same-origin",
    redirect: "error",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {}); // A metrics outage must have no effect on word searches.
}
