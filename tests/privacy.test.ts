import assert from "node:assert/strict";
import test from "node:test";

test("history opt-out clears prior data, and analytics requires explicit opt-in", async (t) => {
  process.env.NEXT_PUBLIC_SEARCH_METRICS_PATH = "/metrics/test";
  const {
    allowsMetrics,
    rememberSearches,
    saveHistoryChoice,
    saveMetricsChoice,
    recordSearch,
  } = await import("../lib/analytics");
  const store = new Map([["cluefold.history", "previous searches"]]);
  const events = new EventTarget();
  let notified = false;
  events.addEventListener("cluefold-storage", () => {
    notified = true;
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: events,
  });
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
  });
  const send = t.mock.method(globalThis, "fetch", async () => new Response());
  assert.ok(rememberSearches());
  saveHistoryChoice(false);
  assert.equal(rememberSearches(), false);
  assert.equal(store.has("cluefold.history"), false);
  assert.ok(notified);
  const report = {
    mode: "crossword" as const,
    ms: 72,
    count: 54,
    clue: "private clue",
  };
  recordSearch(report);
  assert.equal(send.mock.callCount(), 0);
  saveMetricsChoice(true);
  assert.ok(allowsMetrics());
  recordSearch(report);
  assert.equal(send.mock.callCount(), 1);
  const [path, options] = send.mock.calls[0].arguments;
  assert.equal(path, "/metrics/test");
  assert.equal(options?.referrerPolicy, "no-referrer");
  assert.equal(options?.credentials, "omit");
  assert.deepEqual(JSON.parse(String(options?.body)), {
    mode: "crossword",
    ms: 70,
    results: "11+",
  });
  saveMetricsChoice(false);
  recordSearch(report);
  assert.equal(send.mock.callCount(), 1);
});

test("configured placements wait for consent and stop when withdrawn", async () => {
  process.env.NEXT_PUBLIC_ADSENSE_CLIENT = "ca-pub-0000000000000000";
  process.env.NEXT_PUBLIC_ADSENSE_FOOTER = "0000000000";
  const { getPermission, updateAdConsent, changeAdChoices, hasSlot } =
    await import("../lib/advertising");
  let reloaded = false;
  let reopened = false;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      location: {
        reload: () => {
          reloaded = true;
        },
      },
    },
  });
  const manage = () => {
    reopened = true;
  };
  assert.equal(hasSlot("placeholder"), false);
  assert.equal(getPermission(), "unavailable");
  updateAdConsent(false, manage);
  assert.equal(getPermission(), "denied");
  assert.equal(reloaded, false);
  updateAdConsent(true, manage);
  assert.equal(getPermission(), "granted");
  changeAdChoices();
  assert.equal(reopened, true);
  updateAdConsent(false, manage);
  assert.equal(reloaded, true);
  assert.equal(getPermission(), "denied");
});
