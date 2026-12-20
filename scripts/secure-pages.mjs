import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The HTTP policy applies everywhere. Tighten it for each static document
// with hashes of its exact Next.js boot code, without a per-request server.
// Read the compiled policy so .env.local and hosted builds agree on ads.
const preview = process.argv.includes("--pages");
const policy = preview
  ? readFileSync("out/_headers", "utf8").match(
      /^  Content-Security-Policy: (.+)$/m,
    )?.[1]
  : JSON.parse(readFileSync(".next/routes-manifest.json", "utf8"))
      .headers.find(({ source }) => source === "/:path*")
      ?.headers.find(({ key }) => key === "Content-Security-Policy")?.value;
const source = policy
  ?.split("; ")
  .find((part) => part.startsWith("script-src "));
if (
  !source ||
  !/^script-src 'self' 'unsafe-inline'( https:\/\/[a-z0-9.-]+)*$/.test(source)
)
  throw Error("Review the production script policy before building.");

function protect(html, file) {
  const hashes = new Set();
  for (const [, attributes, body] of html.matchAll(
    /<script\b([^>]*)>(.*?)<\/script>/gs,
  )) {
    if (
      /\ssrc=/.test(attributes) ||
      attributes.includes('type="application/ld+json"')
    )
      continue;
    // Only our pre-paint preferences and Next's static bootstrap are expected.
    if (
      !body.startsWith("try{if(localStorage.getItem('cluefold.largeText')") &&
      !body.startsWith('(globalThis["TURBOPACK"]') &&
      !body.startsWith("(self.__next_f=") &&
      !body.startsWith("self.__next_f.push(")
    )
      throw Error("Review unexpected inline script in " + file);
    const hash = createHash("sha256")
      .update(body.replace(/\r\n?/g, "\n"))
      .digest("base64");
    hashes.add("'sha256-" + hash + "'");
  }
  const start = '<head><meta charSet="utf-8"/>';
  if (
    !hashes.size ||
    !html.includes(start) ||
    html.indexOf("<script") < html.indexOf(start)
  )
    throw Error("Review unexpected static page format in " + file);
  const scripts =
    source.replace(" 'unsafe-inline'", "") + " " + [...hashes].join(" ");
  const tag =
    '<meta http-equiv="Content-Security-Policy" content="' + scripts + '"/>';
  return html.replace(start, start + tag);
}

// Include error pages and Next's cached copies used by next start.
const dir = preview ? "out" : ".next/server";
const pages = readdirSync(dir, { recursive: true }).filter((name) =>
  name.endsWith(".html"),
);
if (!pages.includes(preview ? "index.html" : join("app", "index.html")))
  throw Error("No static homepage found");
for (const page of pages) {
  const file = join(dir, page);
  writeFileSync(file, protect(readFileSync(file, "utf8"), file));
}
console.log(
  "Protected " +
    pages.length +
    " static HTML files with per-page script hashes.",
);
