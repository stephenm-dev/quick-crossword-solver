// Run after the Pages production export. Pass the public origin after cutover.
// Only inspect first-party files. Consent and tag execution are tested by Playwright.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const origin = "https://quickcrosswordsolver.com";
const live = process.argv[2];
assert(
  !live || live === origin || live === origin + "/",
  `Usage: node scripts/check-pages-production.mjs [${origin}]`,
);

async function get(path) {
  if (!live) {
    const file = path === "/" ? "/index.html" : path;
    return { text: await readFile("out" + file, "utf8") };
  }
  const response = await fetch(origin + path, {
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  assert.equal(response.status, 200, `Failed to fetch ${path}`);
  return { text: await response.text(), headers: response.headers };
}

const { text: html, headers } = await get("/");
let policy;
if (live) {
  assert(
    !headers.has("x-vercel-id") && headers.has("cf-ray"),
    "Check the Pages cutover",
  );
  assert(
    !/noindex|none/i.test(headers.get("x-robots-tag")),
    "Homepage is blocked",
  );
  policy = headers.get("content-security-policy");
} else {
  // Only the global block applies to the apex homepage. pages.dev and
  // dictionary URLs deliberately have separate noindex rules.
  const rules = (await get("/_headers")).text.split(/\n(?=\S)/);
  const global = rules.find((block) => block.startsWith("/*\n"));
  assert(
    global && !/x-robots-tag:.*noindex/i.test(global),
    "Check global indexing rules",
  );
  policy = global.match(/Content-Security-Policy: (.+)/i)?.[1];
  assert(
    rules.some(
      (block) => block.includes(".pages.dev/") && /noindex/i.test(block),
    ),
    "Exclude pages.dev from indexing",
  );
}

const { text: robots } = await get("/robots.txt");
assert(
  robots.includes(`Sitemap: ${origin}/sitemap.xml`) &&
    !/^Disallow:\s*\/$/im.test(robots),
  "Check robots.txt",
);
const { text: sitemap } = await get("/sitemap.xml");
const urls = Array.from(sitemap.matchAll(/<loc>([^<]+)<\/loc>/g), (m) => m[1]);
assert(
  urls.includes(origin + "/") &&
    urls.includes(origin + "/crossword-solver") &&
    urls.every((url) => url.startsWith(origin + "/")),
  "Check production sitemap URLs",
);
assert(
  html.includes(`<link rel="canonical" href="${origin}"`),
  "Check canonical URL",
);
assert(
  !/<meta name="robots"[^>]*noindex|\.pages\.dev|\.vercel\.app/i.test(html),
  "Remove preview URLs and indexing restrictions",
);

const publisher = html.match(
  /<meta name="google-adsense-account" content="(ca-pub-\d{16})"/,
)?.[1];
assert(publisher, "AdSense verification tag missing");
if (process.env.NEXT_PUBLIC_ADSENSE_CLIENT)
  assert(
    publisher === process.env.NEXT_PUBLIC_ADSENSE_CLIENT,
    "Unexpected AdSense publisher",
  );
const ads = await get("/ads.txt");
assert.equal(
  ads.text.trim(),
  `google.com, ${publisher.slice(3)}, DIRECT, f08c47fec0942fa0`,
  "ads.txt must match the publisher tag",
);
if (live)
  assert(
    ads.headers.get("content-type")?.startsWith("text/plain"),
    "Check ads.txt MIME type",
  );

const tag = "https://www.googletagmanager.com";
const meta = html.match(
  /<meta http-equiv="Content-Security-Policy" content="([^"]+)"/,
)?.[1];
assert(
  policy?.match(/script-src [^;]*https:\/\/www\.googletagmanager\.com/) &&
    policy.includes("https://*.google-analytics.com") &&
    meta?.includes(tag) &&
    meta.includes("'sha256-") &&
    !meta.includes("unsafe-inline"),
  "Check GA4 permissions and page script hashes in both CSP policies",
);
assert(
  !/adsbygoogle\.js|googlesyndication\.com|class="ad-space|googletagmanager\.com\/gtag\/js/.test(
    html,
  ),
  "Unexpected ads or analytics script before consent",
);

// GA4 is consent-gated, so the ID should be compiled into a first-party script.
const chunks = html.matchAll(
  /<script src="(\/_next\/static\/chunks\/[\w.-]+\.js)"/g,
);
let ga;
for (const [, path] of chunks) {
  const { text } = await get(path);
  if (!text.includes("cluefold.ga.v2")) continue;
  ga = text.match(/\bG-[A-Z0-9]{10}\b/)?.[0];
  if (ga) break;
}
assert(ga, "GA4 measurement ID missing from the client bundle");
if (process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID)
  assert(
    ga === process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
    "Unexpected GA4 measurement ID",
  );
console.log(
  `Verified ${live || "out/"} with ${urls.length} sitemap URLs, GA4 and AdSense verification.`,
);
