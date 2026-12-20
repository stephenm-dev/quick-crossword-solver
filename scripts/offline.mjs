import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

// This runs after Next has named all client chunks, including the search workers.
// Only public, anonymous resources belong in the opt-in download.
const preview = process.argv.includes("--pages");
const assetDir = preview ? "out" : "public";
const chunkDir = preview ? "out/_next" : ".next";
const buildId = readFileSync(".next/BUILD_ID", "utf8").trim();
const chunks = readdirSync(chunkDir + "/static", {
  recursive: true,
  withFileTypes: true,
})
  .filter((file) => file.isFile() && /\.(js|woff2|css)$/.test(file.name))
  .map((file) => {
    const path = relative(chunkDir, join(file.parentPath, file.name));
    return "/_next/" + path.split(sep).join("/");
  });
const pages = [
  "/",
  "/tools",
  "/crossword-solver",
  "/crossword-clues",
  "/crossword-solver/missing-letters",
  "/anagram-solver",
  "/word-unscrambler",
  "/word-finder",
  "/daily-crossword",
  "/daily-crossword/archive",
  "/mini-crossword",
  "/weekly-challenge",
  "/saved-words",
  "/cryptic-crossword-helper",
  "/synonym-finder",
  "/codeword-solver",
  "/word-wheel-solver",
  "/rhyming-dictionary",
  "/crossword-abbreviations",
  "/privacy",
  "/cookies",
];
// Localised pages use the same English workers and dictionary.
const translated = readdirSync("lib/i18n/messages").filter((name) =>
  /^[a-z]{2}(?:-[a-z]{4})?\.ts$/.test(name),
);
for (const file of translated) {
  const prefix = "/" + file.slice(0, -3);
  for (const path of [
    "",
    "/anagram-solver",
    "/word-finder",
    "/daily-crossword",
    "/saved-words",
  ])
    pages.push(prefix + path);
}
const publicFiles = [
  ...readdirSync("public/dictionary/clues")
    .filter((file) => file.endsWith(".json.gz"))
    .sort()
    .map((file) => "/dictionary/clues/" + file),
  ...Array.from({ length: 19 }, (_, i) => `/dictionary/${i + 2}.json`),
  "/dictionary/phrases.json",
  "/dictionary/SCOWL.txt",
  "/dictionary/WordNet.txt",
  "/quick-crossword-solver-192.png",
  "/quick-crossword-solver-512.png",
  "/extra/rhymes.json",
  "/extra/CMUdict.txt",
];
if (!chunks.length) throw Error("Offline assets missing");

// Pin the bytes of files served directly from disk. Next renders the HTML
// and metadata routes, so their responses are checked at download time.
function integrity(filename) {
  return (
    "sha256-" +
    createHash("sha256").update(readFileSync(filename)).digest("base64")
  );
}
const assets = {
  "/manifest.webmanifest": "",
  "/icon.svg": "",
  "/favicon.ico": "",
};
for (const path of chunks)
  assets[path] = integrity(path.replace("/_next/", chunkDir + "/"));
for (const path of publicFiles) assets[path] = integrity(assetDir + path);

const source = readFileSync("scripts/worker.js", "utf8");
const manifest = `const PAGES=${JSON.stringify(pages)}, ASSETS=${JSON.stringify(assets)};\n`;
// An updated worker must never install over the active cache, even on a
// rebuild with the same Next build ID.
const revision = createHash("sha256")
  .update(buildId)
  .update(manifest)
  .update(source)
  .digest("hex");
writeFileSync(
  assetDir + "/sw.js",
  `const CACHE="cluefold-offline-${revision}";\n` + manifest + source,
);
console.log(
  "Prepared optional offline download with " +
    (pages.length + Object.keys(assets).length) +
    " public files.",
);
