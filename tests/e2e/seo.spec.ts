import { test, expect } from "@playwright/test";
import { codes, localRoute, languageTag } from "../../lib/i18n/locales";
import { brand } from "../../lib/brand";
import { staticSlugs } from "../../lib/catalogue";

test("sitemap resolves to unique, linked, server-rendered pages", async ({
  request,
}) => {
  test.setTimeout(90000);
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  const urls = Array.from(
    xml.matchAll(/<loc>([^<]+)<\/loc>/g),
    (m) => new URL(m[1]),
  );
  const origin = urls[0].origin;
  if (process.env.PAGES_PREVIEW === "1")
    expect(origin).toBe("https://quickcrosswordsolver.com");
  expect(await (await request.get("/robots.txt")).text()).toContain(
    origin + "/sitemap.xml",
  );
  const paths = urls.map((url) => url.pathname);
  expect(paths.sort()).toEqual(
    [
      "/",
      ...staticSlugs
        .filter((key) => !key.endsWith("saved-words"))
        .map((key) => "/" + key),
    ].sort(),
  );
  const permitted = new Set([
    ...paths,
    "/saved-words",
    ...codes.map((code) => "/" + code + "/saved-words"),
    "/daily-crossword/archive",
    "/dictionary/WordNet.txt",
    "/extra/CMUdict.txt",
    "/dictionary/SCOWL.txt",
  ]);
  const titles = new Set<string>(),
    descriptions = new Set<string>(),
    linked = new Set<string>();
  for (const url of urls) {
    const path = url.pathname;
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    const html = await response.text();
    const translated = localRoute(path.slice(1));
    if (translated) {
      expect(html, path).toContain(
        '<html lang="' + languageTag(translated.code) + '"',
      );
      expect(html, path).toContain(
        'dir="' + (translated.code === "ar" ? "rtl" : "ltr") + '"',
      );
      const alternates = html.match(/<link rel="alternate" [^>]+>/g) ?? [];
      expect(alternates, path).toHaveLength(codes.length + 2);
      expect(alternates.join(" "), path).toMatch(/hreflang="zh-Hant"/i);
      expect(alternates.join(" "), path).toMatch(/hreflang="zh-Hans"/i);
    }
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    expect(canonical && new URL(canonical).href, path).toBe(url.href);
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
    const description = html.match(
      /<meta name="description" content="([^"]+)"/,
    )?.[1];
    expect(title, path).toBeTruthy();
    expect(title, path).toContain(brand);
    expect(html, path).toContain(
      'property="og:site_name" content="' + brand + '"',
    );
    expect(description, path).toBeTruthy();
    expect(titles.has(title!), path + " duplicate title").toBeFalsy();
    expect(
      descriptions.has(description!),
      path + " duplicate description",
    ).toBeFalsy();
    titles.add(title!);
    descriptions.add(description!);
    expect(html, path).not.toContain('name="robots" content="noindex');
    expect(html.match(/<h1\b/g), path).toHaveLength(1);
    const json = [
      ...html.matchAll(
        /<script type="application\/ld\+json">([^<]+)<\/script>/g,
      ),
    ];
    expect(json.length, path).toBeGreaterThan(0);
    for (const block of json)
      expect(JSON.parse(block[1])["@context"]).toBe("https://schema.org");
    for (const match of html.matchAll(/<a [^>]*?href="(\/[^"#?]*)/g)) {
      // The Cloudflare edge rewrites public mailto links before serving HTML.
      if (match[1] === "/cdn-cgi/l/email-protection") {
        expect(response.headers()["cf-ray"]).toBeTruthy();
        expect(["/contact", "/privacy"]).toContain(path);
        expect(html.slice(match.index)).toMatch(
          /^<a [^>]*href="\/cdn-cgi\/l\/email-protection#[0-9a-f]+"/i,
        );
        continue;
      }
      expect(
        permitted.has(match[1]),
        path + " links to " + match[1],
      ).toBeTruthy();
      if (match[1] !== path) linked.add(match[1]);
    }
  }
  expect(paths.filter((path) => !linked.has(path))).toEqual([]);
  for (const path of ["/saved-words", "/daily-crossword/archive?day=bad"])
    expect(await (await request.get(path)).text()).toContain(
      'name="robots" content="noindex',
    );
  for (const path of [
    "/word/madeupunused",
    "/words-ending-in/bad-parameter",
    "/search/unknown",
    "/es/not-a-tool",
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(404);
    expect(await response.text(), path).toContain("Open Crossword Solver");
  }
});

test("site name is consistent across the install manifest, links and homepage", async ({
  request,
  page,
}) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.name).toBe("Quick Crossword Solver");
  for (const icon of manifest.icons) {
    const response = await request.get(icon.src);
    expect(response.ok()).toBeTruthy();
    expect(response.headers()["content-type"]).toContain("image/png");
  }
  await page.goto("/");
  await expect(page.getByRole("link", { name: brand + " home" })).toHaveCount(
    2,
  );
  const schemas = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  expect(schemas.map((json) => JSON.parse(json))).toContainEqual(
    expect.objectContaining({ "@type": "WebSite", name: brand }),
  );
  await page.evaluate(() => document.fonts.ready);
  for (const width of [
    1440, 1211, 1180, 1151, 1150, 1021, 981, 980, 540, 390, 366, 320,
  ]) {
    await page.setViewportSize({ width, height: 800 });
    const margins = await page.evaluate(() => {
      const pos = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect();
      const menu = pos(".menu-icon");
      const language = pos(".language-button");
      const edge = menu.width ? menu.right : language.right;
      const firstControl = menu.width
        ? language
        : pos(".topbar nav :is(button, a)");
      return [
        window.innerWidth - edge,
        firstControl.left - pos("header .brand").right,
      ];
    });
    expect(Math.min(...margins), String(width)).toBeGreaterThanOrEqual(12);
  }
});
