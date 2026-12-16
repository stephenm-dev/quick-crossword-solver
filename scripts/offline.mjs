import { readFileSync, readdirSync, writeFileSync } from "node:fs";

// This runs after Next has named all client chunks, including the search workers.
// Only public, anonymous resources belong in the opt-in download.
const buildId = readFileSync(".next/BUILD_ID", "utf8").trim();
const assets = readdirSync(".next/static", {
  recursive: true,
  withFileTypes: true,
})
  .filter((file) => file.isFile() && /\.(js|woff2|css)$/.test(file.name))
  .map(
    (file) =>
      "/_next/" +
      (file.parentPath + "/" + file.name)
        .replaceAll("\\", "/")
        .split(".next/")
        .pop(),
  );
const pages = [
  "/",
  "/tools",
  "/crossword-solver",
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
const dictionary = readdirSync("public/dictionary").map(
  (name) => "/dictionary/" + name,
);
const paths = [
  ...assets,
  ...pages,
  ...dictionary,
  "/quick-crossword-solver-192.png",
  "/quick-crossword-solver-512.png",
  "/manifest.webmanifest",
  "/icon.svg",
  "/favicon.ico",
  "/extra/rhymes.json",
  "/extra/CMUdict.txt",
];
if (!assets.length || !paths.includes("/dictionary/phrases.json"))
  throw Error("Offline assets missing");
const source = readFileSync("scripts/worker.js", "utf8");
writeFileSync(
  "public/sw.js",
  "const CACHE=" +
    JSON.stringify("cluefold-offline-" + buildId) +
    ", PATHS=" +
    JSON.stringify(paths) +
    ";\n" +
    source,
);
console.log(
  "Prepared optional offline download with " + paths.length + " public files.",
);
