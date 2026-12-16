import { test, expect } from "@playwright/test";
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
  expect(await (await request.get("/robots.txt")).text()).toContain(
    origin + "/sitemap.xml",
  );
  const paths = urls.map((url) => url.pathname);
  expect(paths.sort()).toEqual(
    [
      "/",
      ...staticSlugs
        .filter((key) => key !== "saved-words")
        .map((key) => "/" + key),
    ].sort(),
  );
  const permitted = new Set([
    ...paths,
    "/saved-words",
    "/daily-crossword/archive",
    "/dictionary/WordNet.txt",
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
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
    expect(canonical && new URL(canonical).href, path).toBe(url.href);
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1];
    const description = html.match(
      /<meta name="description" content="([^"]+)"/,
    )?.[1];
    expect(title, path).toBeTruthy();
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
  ])
    expect((await request.get(path)).status(), path).toBe(404);
});
