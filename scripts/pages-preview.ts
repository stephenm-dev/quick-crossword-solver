// Build only. Wrangler serves out/ locally without a Cloudflare account.
import { execFileSync } from "node:child_process";
import { readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { domain } from "../lib/brand";
import { dictionaryCache, guideRedirects, workerHeaders } from "../lib/hosting";
import { securityHeaders } from "../lib/security";

// Explicitly override production settings, including values in local .env files.
execFileSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
  stdio: "inherit",
  env: {
    ...process.env,
    CF_PAGES_PREVIEW: "1",
    NEXT_PUBLIC_PAGES_PREVIEW: "1",
    NEXT_PUBLIC_SITE_URL: "https://" + domain,
    NEXT_PUBLIC_ADSENSE_CLIENT: "",
    NEXT_PUBLIC_GA_MEASUREMENT_ID: "",
    NEXT_PUBLIC_SEARCH_METRICS_PATH: "",
  },
});

// Next exports an empty body for the disabled publisher's 404 response.
// Leave the file absent so the static host returns a real 404 as well.
rmSync("out/ads.txt", { force: true });

function headers(lines: { key: string; value: string }[]) {
  return lines.map(({ key, value }) => "  " + key + ": " + value);
}

// Pages combines matching headers. Remove the inherited document CSP before
// applying the service worker's stricter script policy.
writeFileSync(
  "out/_headers",
  [
    "/*",
    ...headers(securityHeaders(false, false)),
    "  X-Robots-Tag: noindex",
    "/sw.js",
    "  ! Content-Security-Policy",
    ...headers(workerHeaders),
    "/dictionary/*",
    "  Cache-Control: " + dictionaryCache,
    "/extra/*",
    "  Cache-Control: " + dictionaryCache,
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
console.log("Prepared " + count + " files for the static Pages preview.");
