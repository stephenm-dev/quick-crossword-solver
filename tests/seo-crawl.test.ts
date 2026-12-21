import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { crawlSite } from "../scripts/seo/crawl";

const origin = "https://quickcrosswordsolver.com";
const sitemap = (...paths: string[]) =>
  `<urlset>${paths.map((path) => `<url><loc>${origin}${path}</loc></url>`).join("")}</urlset>`;
const html = (path: string, extra = "", robots = "all") =>
  new Response(
    `<title>${path}</title><meta content="About ${path}" name="description">
     <link href='${origin}${path}' rel='canonical'>${extra}`,
    { headers: { "Content-Type": "text/html", "X-Robots-Tag": robots } },
  );

function fixture(t: TestContext, routes: Record<string, Response>) {
  const pages: Record<string, Response> = {
    "/robots.txt": new Response(
      `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml`,
    ),
    ...routes,
  };
  const calls: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      calls.push(url);
      if (
        options.credentials !== "omit" ||
        options.redirect !== "manual" ||
        !options.signal
      )
        throw Error("Use bounded first-party requests without redirects");
      return (
        pages[url.slice(origin.length)] ??
        new Response("Missing", { status: 404 })
      );
    },
  );
  return calls;
}

test("crawls each public target once, skipping masked email, search data and external links", async (t) => {
  const calls = fixture(t, {
    "/sitemap.xml": new Response(sitemap("/", "/guide")),
    "/": html(
      "/",
      `
      <a href="/guide#answer">Guide</a><a href="/guide?q=private">Again</a>
      <a href="https://x.example/other">Outside</a><a href="//127.0.0.1/">External</a>
      <a href="/cdn-cgi/l/email-protection#123">Email</a>
      <a href="mailto:hello@example.com">Contact</a>
      <script>const link = '<a href="/ghost">';</script>
      <!-- <meta name="robots" content="noindex"> -->`,
    ),
    "/guide": html(
      "/guide",
      `<a href="/">Home</a><a href="saved-words">Saved</a>`,
    ),
    "/saved-words": html("/saved-words", "", "noindex"),
  });
  assert.deepEqual(await crawlSite(), {
    pages: 2,
    checkedLinks: 3,
    issues: [],
    guides: {},
    warnings: [],
  });
  assert.deepEqual(
    calls.sort(),
    ["/", "/guide", "/robots.txt", "/saved-words", "/sitemap.xml"].map(
      (p) => origin + p,
    ),
  );
});

test("reports redirects, broken links, duplicate metadata, orphan pages and noindex via HTML and headers", async (t) => {
  fixture(t, {
    "/sitemap.xml": new Response(
      sitemap("/", "/alias", "/blocked", "/orphan", "/redirect"),
    ),
    "/": html(
      "/",
      `<a href="/missing">Broken</a><a href="/alias">Alias</a>
       <a href="/blocked">Blocked</a><a href="/redirect">Redirect</a>`,
    ),
    "/alias": html("/", `<meta content="NOINDEX, follow" name="googlebot">`),
    "/blocked": html("/blocked", "", "none"),
    "/orphan": html("/orphan", '<a href="/orphan">Self</a>'),
    "/redirect": Response.redirect("https://example.com", 308),
  });
  const { issues, warnings } = await crawlSite();
  const messages = issues.join("\n");
  assert.match(messages, /missing — HTTP 404 \(linked from \/\)/);
  assert.match(messages, /redirect — HTTP 308/);
  assert.match(messages, /alias — missing or incorrect canonical/);
  assert.match(messages, /same title/);
  assert.match(messages, /same description/);
  assert.match(messages, /alias — noindex/);
  assert.match(messages, /blocked — noindex/);
  assert.match(warnings.join(""), /orphan — no incoming link/);
});

test("flags robots and sitemap errors without sending requests to unsafe or duplicate locations", async (t) => {
  const calls = fixture(t, {
    "/robots.txt": new Response("User-agent: *\nDisallow: /"),
    "/sitemap.xml": new Response(
      sitemap("/", "/", "/?private=true", "@example.com/", ".test/").replace(
        "</urlset>",
        "<loc>http://localhost</loc></urlset>",
      ),
    ),
    "/": html("/"),
  });
  const { issues } = await crawlSite();
  assert.deepEqual(calls, [
    origin + "/robots.txt",
    origin + "/sitemap.xml",
    origin + "/",
  ]);
  assert.match(issues.join("\n"), /missing sitemap declaration/);
  assert.match(issues.join("\n"), /crawl restrictions/);
  assert.match(issues.join("\n"), /duplicate in sitemap/);
  assert.match(issues.join("\n"), /invalid, external or parameterised/);
});

test("uses only published clue guide lists and flags missing or damaged answers", async (t) => {
  const list = (title: string, ...words: string[]) =>
    `<script type="application/ld+json">${JSON.stringify({
      "@type": "ItemList",
      name: title + " crossword answers",
      itemListElement: words.map((name) => ({ "@type": "ListItem", name })),
    })}</script>`;
  const routes = {
    "/": list("Ignore", "HOME"),
    "/crossword-clue/garden-bird":
      '<script type="application/ld+json">{"@type":"BreadcrumbList"}</script>' +
      list("Garden bird", "WREN", "ROBIN"),
    "/clue/frozen-dessert": list("Frozen dessert", "ICE CREAM"),
    "/crossword-clues/british-rivers": list("British river", "TAY"),
    "/clue/missing": "",
    "/clue/empty": list("Empty"),
    "/clue/damaged": list("Damaged", "OK", "<invalid>"),
  };
  fixture(t, {
    "/sitemap.xml": new Response(sitemap(...Object.keys(routes))),
    ...Object.fromEntries(
      Object.entries(routes).map(([path, tags]) => [path, html(path, tags)]),
    ),
  });
  const { guides, issues } = await crawlSite();
  assert.deepEqual(guides, {
    "Garden bird": ["WREN", "ROBIN"],
    "Frozen dessert": ["ICE CREAM"],
    "British river": ["TAY"],
  });
  assert.equal(issues.length, 3);
  for (const path of ["missing", "empty", "damaged"])
    assert.ok(
      issues.some((issue) =>
        issue.startsWith(
          "/clue/" + path + " — missing or invalid guide answers",
        ),
      ),
    );
});
