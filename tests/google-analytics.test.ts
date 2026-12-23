import assert from "node:assert/strict";
import test from "node:test";
import { securityHeaders } from "../lib/security";

const id = "G-A123456789";
const key = "cluefold.ga.v2";
process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = id;

test("only a recognised search origin survives referrer filtering", async () => {
  const { searchOrigin } = await import("../lib/google-analytics");
  assert.equal(
    searchOrigin("https://www.google.co.uk/search?q=secret"),
    "https://www.google.co.uk/",
  );
  assert.equal(searchOrigin("https://www.google.com.example.org/"), "");
  assert.equal(searchOrigin("https://www.bing.com@fake.example.com/"), "");
  assert.equal(searchOrigin("https://example.org/secret"), "");
  assert.equal(searchOrigin(""), "");
});

test("Google Analytics requires its own permission, sends clean page views and stops on withdrawal", async (t) => {
  const {
    gaAction,
    gaSearch,
    gaChoice,
    gaEnabled,
    gaPageView,
    saveGAChoice,
    subscribeGA,
  } = await import("../lib/google-analytics");
  const values = new Map([["cluefold.analytics.v2", "yes"]]);
  const cookies: string[] = [];
  const origin = "https://quickcrosswordsolver.com";
  const reload = t.mock.fn();
  const tab = Object.assign(new EventTarget(), {
    localStorage: {
      getItem: (name: string) => values.get(name) ?? null,
      setItem: (name: string, value: string) => values.set(name, value),
    },
    location: {
      hostname: "quickcrosswordsolver.com",
      origin,
      pathname: "/",
      href: origin + "/?clue=secret#private",
      reload,
    },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: tab,
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      title: "secret title",
      referrer: "https://example.com/private",
      set cookie(value: string) {
        cookies.push(value);
      },
    },
  });
  const changed = t.mock.fn();
  const unsubscribe = subscribeGA(changed);
  t.after(() => {
    unsubscribe();
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "document");
  });

  assert.ok(gaEnabled);
  assert.equal(gaChoice(), null);
  values.set("cluefold.ga.v1", "no");
  assert.equal(gaChoice(), false);
  values.set("cluefold.ga.v1", "yes");
  assert.equal(gaChoice(), null);
  gaPageView("/");
  assert.equal(gaSearch("submitted", "crossword", "form"), false);
  assert.equal(saveGAChoice(false), true);
  assert.equal(values.get("cluefold.ga.v1"), "no");
  gaPageView("/");
  assert.equal(gaAction("word_saved"), false);
  assert.equal(gaChoice(), false);
  assert.equal(window.dataLayer, undefined);
  assert.equal(reload.mock.callCount(), 0);
  assert.ok(saveGAChoice(true));
  assert.equal(gaChoice(), true);
  assert.equal(changed.mock.callCount(), 2);
  assert.equal(values.get(key), "yes");
  assert.equal(gaAction("word_saved"), false);
  const previousFlag = process.env.NEXT_PUBLIC_PAGES_PRODUCTION;
  try {
    process.env.NEXT_PUBLIC_PAGES_PRODUCTION = "1";
    tab.location.hostname = "quick-crossword-solver.pages.dev";
    assert.equal(gaChoice(), false);
    gaPageView("/");
    assert.equal(window.dataLayer, undefined);
    tab.location.hostname = "quickcrosswordsolver.com";
    assert.equal(gaChoice(), true);
  } finally {
    if (previousFlag === undefined)
      delete process.env.NEXT_PUBLIC_PAGES_PRODUCTION;
    else process.env.NEXT_PUBLIC_PAGES_PRODUCTION = previousFlag;
  }
  gaPageView("/");
  gaPageView("/");
  gaPageView("/?clue=secret#private");
  tab.location.pathname = "/anagram-solver";
  gaPageView("/anagram-solver");
  const commands = () =>
    (window.dataLayer ?? []).map((args) => Array.from(args));
  assert.deepEqual(commands()[0], [
    "consent",
    "default",
    {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    },
  ]);
  const configs = commands().filter(([cmd]) => cmd === "config");
  assert.equal(configs.length, 1);
  assert.equal(configs[0][1], id);
  assert.equal(configs[0][2].send_page_view, false);
  assert.equal(configs[0][2].allow_google_signals, false);
  assert.equal(configs[0][2].allow_ad_personalization_signals, false);
  assert.equal(configs[0][2].cookie_expires, 90 * 86400);
  const views = () => commands().filter(([cmd]) => cmd === "event");
  assert.deepEqual(
    views().map(([, name, info]) => [name, info.page_location]),
    [
      ["page_view", origin + "/"],
      ["page_view", origin + "/anagram-solver"],
    ],
  );
  assert.doesNotMatch(JSON.stringify(commands()), /secret|private|clue=/);
  const submitted = {
    solver_tool: "anagram",
    search_source: "form",
    send_to: id,
  };
  assert.ok(gaSearch("submitted", "anagram", "form"));
  for (const count of [0, 1, 10, 11])
    assert.ok(gaSearch("completed", "anagram", "form", count));
  assert.ok(gaSearch("failed", "anagram", "form"));
  const extra = { game: "daily" as const, answer: "secret" };
  assert.ok(gaAction("puzzle_completed", extra));
  assert.ok(gaAction("word_saved"));
  assert.deepEqual(views().slice(2), [
    ["event", "search_submitted", submitted],
    ...["none", "1-10", "1-10", "11+"].map((result_range) => [
      "event",
      "search_completed",
      { ...submitted, result_range },
    ]),
    ["event", "search_failed", submitted],
    ["event", "puzzle_completed", { game: "daily", send_to: id }],
    ["event", "word_saved", { send_to: id }],
  ]);
  const total = views().length;
  for (const count of [undefined, -1, NaN, Infinity, 1.5])
    assert.equal(gaSearch("completed", "anagram", "form", count), false);
  assert.equal(gaSearch("submitted", "secret" as never, "form"), false);
  assert.equal(gaSearch("submitted", "anagram", "secret" as never), false);
  assert.equal(gaAction("private" as never), false);
  assert.equal(
    gaAction("theme_changed", { colour_theme: "secret" as never }),
    false,
  );
  assert.equal(
    gaAction("language_changed", { interface_language: "secret" as never }),
    false,
  );
  assert.equal(
    gaAction("menu_selected", { menu_destination: "saved-words" as never }),
    false,
  );
  assert.equal(
    gaAction("puzzle_completed", { game: "secret" as never }),
    false,
  );
  tab.location.pathname = "/saved-words";
  assert.equal(gaAction("word_removed"), false);
  gaPageView(null);
  assert.equal(gaAction("word_copied"), false);
  assert.equal(views().length, total);
  assert.doesNotMatch(JSON.stringify(commands()), /secret|private|clue=/);
  assert.equal(window[`ga-disable-${id}`], true);
  tab.location.pathname = "/anagram-solver";
  gaPageView("/anagram-solver");
  assert.equal(window[`ga-disable-${id}`], false);
  assert.equal(views().length, total + 1);
  Object.freeze(window.dataLayer);
  assert.equal(gaAction("word_saved"), false);
  tab.location.pathname = "/word-finder";
  assert.doesNotThrow(() => gaPageView("/word-finder"));
  assert.equal(window[`ga-disable-${id}`], true);
  assert.equal(views().length, total + 1);
  cookies.length = 0;
  values.delete(key);
  tab.dispatchEvent(Object.assign(new Event("storage"), { key: null }));
  assert.equal(changed.mock.callCount(), 3);
  assert.equal(window[`ga-disable-${id}`], true);
  assert.ok(cookies.includes("_ga=; Max-Age=0; Path=/"));
  assert.ok(cookies.includes("_ga_A123456789=; Max-Age=0; Path=/"));
  assert.equal(reload.mock.callCount(), 1);
  gaPageView("/anagram-solver");
  assert.equal(gaAction("word_copied"), false);
  assert.equal(views().length, total + 1);
  unsubscribe();
  tab.dispatchEvent(Object.assign(new Event("storage"), { key }));
  assert.equal(changed.mock.callCount(), 3);

  // A failed opt-out write must not reload a stale affirmative choice.
  values.set(key, "yes");
  tab.localStorage.setItem = () => {
    throw Error("Storage blocked");
  };
  assert.equal(saveGAChoice(false), false);
  assert.equal(gaChoice(), false);
  assert.equal(reload.mock.callCount(), 1);
});

test("GA adds no advertising hosts or frame permissions to the script policy", () => {
  const policy = (ga: boolean) =>
    securityHeaders(false, false, ga).find(
      (h) => h.key === "Content-Security-Policy",
    )!.value;
  assert.doesNotMatch(policy(false), /google/);
  assert.match(
    policy(true),
    /script-src 'self' 'unsafe-inline' https:\/\/www\.googletagmanager\.com;/,
  );
  assert.match(policy(true), /connect-src [^;]+google-analytics\.com/);
  assert.match(policy(true), /frame-src 'none'/);
  assert.doesNotMatch(
    policy(true),
    /unsafe-eval|syndication|googleadservices|doubleclick/,
  );
});
