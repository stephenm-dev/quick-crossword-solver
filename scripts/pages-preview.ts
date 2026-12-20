// The default export is an isolated preview. Only the production command
// enables indexing on the live domain, GA consent and AdSense verification.
import { execFileSync } from "node:child_process";
import { readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { adsenseAccount, publisher } from "../lib/advertising";
import { domain } from "../lib/brand";
import { gaEnabled, gaId } from "../lib/google-analytics";
import { dictionaryCache, guideRedirects, workerHeaders } from "../lib/hosting";
import { securityHeaders } from "../lib/security";

const production = process.argv.includes("--production");
if (production && !gaEnabled)
  throw Error(
    "Set a valid NEXT_PUBLIC_GA_MEASUREMENT_ID for Pages production.",
  );
if (production && !adsenseAccount)
  throw Error("Set a valid NEXT_PUBLIC_ADSENSE_CLIENT for Pages production.");

// Override local .env files too. Neither build should serve ad units or
// submit search metrics, even if the build environment contains slot IDs.
execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    CF_PAGES_PREVIEW: "1",
    NEXT_PUBLIC_PAGES_PREVIEW: "1",
    NEXT_PUBLIC_PAGES_PRODUCTION: production ? "1" : "",
    NEXT_PUBLIC_SITE_URL: "https://" + domain,
    NEXT_PUBLIC_ADSENSE_CLIENT: production ? publisher : "",
    NEXT_PUBLIC_ADSENSE_BELOW_SOLVER: "",
    NEXT_PUBLIC_ADSENSE_SIDEBAR: "",
    NEXT_PUBLIC_ADSENSE_IN_CONTENT: "",
    NEXT_PUBLIC_ADSENSE_MOBILE: "",
    NEXT_PUBLIC_ADSENSE_FOOTER: "",
    NEXT_PUBLIC_GA_MEASUREMENT_ID: production ? gaId : "",
    NEXT_PUBLIC_SEARCH_METRICS_PATH: "",
  },
});

// Next exports an empty body for the disabled publisher's 404 response.
// Leave the file absent so the static host returns a real 404 as well.
if (!production) rmSync("out/ads.txt", { force: true });

function headers(lines: { key: string; value: string }[]) {
  return lines.map(({ key, value }) => "  " + key + ": " + value);
}

// Match only Pages hostnames for the production site's copies. The apex
// inherits no site-wide indexing restriction. Preview builds never index.
const noindex = "  X-Robots-Tag: noindex";
const indexing = production
  ? [
      "https://:project.pages.dev/*",
      noindex,
      "https://:version.:project.pages.dev/*",
      noindex,
    ]
  : [noindex];

// Pages combines matching headers. Remove the inherited document CSP before
// applying the service worker's stricter script policy.
writeFileSync(
  "out/_headers",
  [
    "/*",
    ...headers(securityHeaders(false, false, production)),
    ...indexing,
    "/sw.js",
    "  ! Content-Security-Policy",
    ...headers(workerHeaders),
    "/dictionary/*",
    "  Cache-Control: " + dictionaryCache,
    ...(production ? [noindex] : []),
    "/extra/*",
    "  Cache-Control: " + dictionaryCache,
    ...(production ? [noindex] : []),
    "/_next/static/*",
    "  Cache-Control: public, max-age=31536000, immutable",
    "",
  ].join("\n"),
);
writeFileSync(
  "out/_redirects",
  guideRedirects
    .map(({ source, destination }) => source + " " + destination + " 308\n")
    .join(""),
);

for (const script of ["secure-pages", "offline"]) {
  execFileSync(process.execPath, ["scripts/" + script + ".mjs", "--pages"], {
    stdio: "inherit",
  });
}

// Guard against accidentally uploading a Worker or exceeding Pages Free limits.
const files = readdirSync("out", { recursive: true, withFileTypes: true });
let count = 0;
for (const file of files) {
  const path = join(file.parentPath, file.name);
  if (
    file.isSymbolicLink() ||
    ["_worker.js", "_routes.json", "functions"].includes(file.name)
  )
    throw Error("Expected only static Pages assets, found " + path);
  if (!file.isFile()) continue;
  if (statSync(path).size > 25 * 1024 * 1024)
    throw Error("File exceeds 25 MiB on Pages Free " + path);
  count++;
}
if (count > 20000) throw Error("Too many files for Pages Free");
if (production)
  execFileSync(process.execPath, ["scripts/check-pages-production.mjs"], {
    stdio: "inherit",
  });
console.log(
  "Prepared " +
    count +
    " static files for Pages " +
    (production ? "production." : "preview."),
);
