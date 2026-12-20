import { expect, test } from "@playwright/test";
import { createHash } from "node:crypto";
import { staticSlugs } from "../../lib/catalogue";

test.skip(
  !!process.env.PLAYWRIGHT_BASE_URL,
  "Checks the production build with integrations disabled",
);

const pagesPreview = process.env.PAGES_PREVIEW === "1";

test("every static page has a restrictive HTTP policy and hashes for only its inline scripts", async ({
  request,
}) => {
  test.setTimeout(90_000);
  for (const path of [
    "/",
    ...staticSlugs.map((slug) => "/" + slug),
    "/daily-crossword/archive",
    "/unknown-route",
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(path === "/unknown-route" ? 404 : 200);
    const headers = response.headers();
    expect(headers["x-frame-options"], path).toBe("DENY");
    expect(headers["x-content-type-options"], path).toBe("nosniff");
    expect(headers["referrer-policy"], path).toBe("no-referrer");
    expect(headers["cross-origin-opener-policy"], path).toBe("same-origin");
    expect(headers["strict-transport-security"], path).toContain("max-age=");
    expect(headers["x-powered-by"], path).toBeUndefined();
    const policy = headers["content-security-policy"];
    expect(policy.split("; "), path).toEqual(
      expect.arrayContaining([
        "default-src 'none'",
        "object-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
        "script-src-attr 'none'",
        "frame-ancestors 'none'",
        "frame-src 'none'",
        "worker-src 'self'",
        "connect-src 'self'",
      ]),
    );
    expect(policy, path).not.toMatch(/unsafe-eval|https?:|\*/);
    const html = await response.text();
    if (pagesPreview) {
      expect(headers["x-robots-tag"], path).toMatch(/\bnoindex\b/i);
      expect(html, path).not.toContain('name="google-adsense-account"');
      if (path === "/unknown-route") {
        expect(html).toContain("Open Crossword Solver");
      }
    }
    const tag = html.match(
      /<meta http-equiv="Content-Security-Policy" content="([^"]+)"\/>/,
    );
    expect(tag?.index, path).toBeLessThan(html.indexOf("<script"));
    const hashes = new Set<string>();
    for (const [, attrs, js] of html.matchAll(
      /<script\b([^>]*)>(.*?)<\/script>/gs,
    )) {
      if (attrs.includes("src=") || attrs.includes("ld+json")) continue;
      hashes.add(
        "'sha256-" + createHash("sha256").update(js).digest("base64") + "'",
      );
    }
    expect(hashes.size, path).toBeGreaterThan(0);
    expect(tag?.[1], path).toBe("script-src 'self' " + [...hashes].join(" "));
    await response.dispose();
  }
});

test("worker code and public dictionaries have the expected download policies", async ({
  request,
}) => {
  const worker = await request.get("/sw.js");
  expect(worker.ok()).toBe(true);
  expect(worker.headers()["cache-control"]).toMatch(/no-cache/);
  expect(worker.headers()["content-security-policy"]).toContain(
    "connect-src 'self'",
  );
  expect(worker.headers()["content-security-policy"]).not.toMatch(
    /unsafe-inline|unsafe-eval/,
  );
  const data = await request.get("/dictionary/6.json");
  expect(data.ok()).toBe(true);
  expect(data.headers()["content-type"]).toMatch(/^application\/json/);
  expect(data.headers()["x-content-type-options"]).toBe("nosniff");
  expect(data.headers()["cross-origin-resource-policy"]).toBe("same-origin");
  const clues = await request.get("/dictionary/clues/5.json.gz");
  expect(clues.ok()).toBe(true);
  expect(clues.headers()["content-type"]).toMatch(
    /^application\/(?:gzip|x-gzip|octet-stream)/,
  );
  expect(clues.headers()["x-robots-tag"]).toBe("noindex");
  expect(clues.headers()["cross-origin-resource-policy"]).toBe("same-origin");
  const local = await request.get("/.clue-data/crossword.sqlite3");
  expect(local.status()).toBe(404);
});
