import assert from "node:assert/strict";
import test from "node:test";
import { contactAddress, siteOrigin } from "../lib/brand";
import { fetchWordData } from "../lib/engine";
import { takeAnagram } from "../lib/handoff";
import { securityHeaders } from "../lib/security";

test("only public site origins and a single plain contact mailbox are accepted", () => {
  assert.equal(
    siteOrigin("https://www.example.co.uk/").origin,
    "https://www.example.co.uk",
  );
  assert.equal(siteOrigin("http://localhost:3100").port, "3100");
  for (const value of [
    "http://www.example.co.uk",
    "https://name:password@example.com",
    "https://example.com/tools",
    "https://example.com/?preview=yes",
    "https://example.com/#section",
    "file:///folder",
    "broken",
  ])
    assert.throws(() => siteOrigin(value), /NEXT_PUBLIC_SITE_URL/);
  const mailbox = "contact+tools@example.co.uk";
  assert.equal(contactAddress(mailbox), mailbox);
  for (const value of [
    "name",
    "name@@example.com",
    "name@example.com?subject=Hello",
    "name%20other@example.com",
    "name@example.com,second@example.com",
    "name\n@example.com",
  ])
    assert.throws(() => contactAddress(value), /NEXT_PUBLIC_CONTACT_EMAIL/);
});

test("development and optional advertising permissions stay out of default production builds", () => {
  const policy = (development: boolean, ads: boolean) =>
    securityHeaders(development, ads).find(
      (h) => h.key === "Content-Security-Policy",
    )!.value;
  const standard = policy(false, false);
  assert.doesNotMatch(standard, /unsafe-eval|https?:|ws:|blob:|\*/);
  assert.ok(standard.includes("frame-src 'none'"));
  assert.ok(standard.includes("connect-src 'self';"));
  assert.match(policy(true, false), /unsafe-eval/);
  const withAds = policy(false, true);
  assert.match(withAds, /https:\/\/pagead2\.googlesyndication\.com/);
  assert.doesNotMatch(withAds, /unsafe-eval/);
  assert.ok(withAds.includes("frame-ancestors 'none'"));
});

test("both workers limit downloads to packaged JSON and reject partial or unexpected responses", async (t) => {
  const body = JSON.stringify({
    rows: [["COLOUR", 15]],
    groups: ["TOOL POOL"],
  });
  const success = () =>
    new Response(body, {
      headers: { "content-type": "application/json; charset=utf-8" },
    });
  const get = t.mock.method(globalThis, "fetch", async () => success());
  await assert.rejects(fetchWordData(21), RangeError);
  assert.equal(get.mock.callCount(), 0);
  assert.deepEqual(await fetchWordData(6), [["COLOUR", 15]]);
  assert.deepEqual(await fetchWordData("rhymes"), ["TOOL POOL"]);
  assert.deepEqual(
    get.mock.calls.map((c) => c.arguments[0]),
    ["/dictionary/6.json", "/extra/rhymes.json"],
  );
  for (const {
    arguments: [, options],
  } of get.mock.calls) {
    assert.equal(options?.mode, "same-origin");
    assert.equal(options?.redirect, "error");
    assert.equal(options?.referrerPolicy, "no-referrer");
  }
  const redirected = success();
  Object.defineProperty(redirected, "redirected", { value: true });
  for (const response of [
    redirected,
    new Response(body, { headers: { "content-type": "text/html" } }),
    Response.json({ rows: [] }),
    Response.json({ rows: [["COLOUR", 15]] }, { status: 206 }),
  ]) {
    get.mock.mockImplementationOnce(async () => response);
    await assert.rejects(fetchWordData("phrases"));
  }
});

test("offline anagram transfers are short-lived, bounded and removed on read", () => {
  let value: string | null = null;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {},
  });
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: {
      getItem: () => value,
      removeItem: () => {
        value = null;
      },
    },
  });
  try {
    const query = { mode: "anagram", letters: "LISTEN", pattern: "S?????" };
    for (const expires of [Date.now() - 1000, Date.now() + 100_000, "later"]) {
      value = JSON.stringify({ query, expires });
      assert.equal(takeAnagram(), undefined);
      assert.equal(value, null);
    }
    value = JSON.stringify({ query, expires: Date.now() + 15_000 });
    assert.deepEqual(takeAnagram(), { ...query, length: 6 });
    assert.equal(takeAnagram(), undefined);
  } finally {
    Reflect.deleteProperty(globalThis, "window");
    Reflect.deleteProperty(globalThis, "sessionStorage");
  }
});
