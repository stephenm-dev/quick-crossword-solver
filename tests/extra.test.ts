import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { readDictionary } from "../lib/dictionary";
import {
  abbreviations,
  analyseClue,
  findAbbreviations,
  indicators,
} from "../lib/extraClues";
import {
  keyForWord,
  makeExtraSearch,
  matchesCode,
  parseNumbers,
  readKey,
  wheelFits,
  type ExtraQuery,
} from "../lib/extraSearch";

const rhymes = JSON.parse(readFileSync("public/extra/rhymes.json", "utf8"));
const run = makeExtraSearch(
  async (n) => readDictionary(n),
  async () => rhymes.groups,
);

test("cryptic glossary matches whole words, gives longest phrases priority and keeps offsets", () => {
  assert.equal(indicators.length, 12);
  const clue = "Bird found in car park item (4)";
  const cues = analyseClue(clue);
  assert.deepEqual(
    cues.map((e) => e.kind),
    ["Hidden word"],
  );
  assert.equal(clue.slice(cues[0].start, cues[0].end), "found in");
  assert.equal(analyseClue("Winking")[0], undefined);
  assert.equal(analyseClue("The doctor")[0].kind, "Abbreviation");
  assert.ok(analyseClue("Love")[0].explanation.includes("tennis"));
  assert.equal(analyseClue("Mixed up")[0].kind, "Anagram");
});
test("abbreviations can be searched by phrase or the actual letters", () => {
  assert.deepEqual(
    findAbbreviations("DOCTOR")
      .map((e) => e.letters)
      .sort(),
    ["DR", "MD", "MO"],
  );
  assert.ok(findAbbreviations("D.R.").some((e) => e.clue === "doctor"));
  assert.ok(findAbbreviations("R").every((e) => e.letters === "R"));
  assert.ok(findAbbreviations("north-east").some((e) => e.letters === "NE"));
  assert.equal(
    new Set(abbreviations.map((e) => e.clue + ":" + e.letters)).size,
    abbreviations.length,
  );
});
test("cryptic examples check dictionary words, enumeration, pattern and reveal explanations", async () => {
  const check = (clue: string, pattern = "") =>
    run({ mode: "cryptic", clue, pattern });
  const { results, anagrams } = await check("Quiet, listen out (6)", "SI????");
  assert.deepEqual(anagrams, ["LISTEN"]);
  assert.deepEqual(
    results.map((r) => r.word),
    ["SILENT"],
  );
  assert.match(results[0].reason!, /Rearrange LISTEN/);
  assert.equal(
    (await check("Quiet, listen out (6)", "X?????")).results.length,
    0,
  );
  assert.ok(
    (await check("Bird found in car park item (4)")).results.some(
      (r) => r.word === "KITE",
    ),
  );
  assert.equal(
    (await check("Draw back for a hospital room (4)")).results[0].word,
    "WARD",
  );
  assert.equal(
    (await check("Animal initially chasing a tail (3)")).results[0].word,
    "CAT",
  );
  assert.match((await check("Mixed letters")).feedback!, /length/);
  assert.match((await check("Mixed letters (3,4)")).feedback!, /phrase/);
});
test("codeword key respects spaces, rejects conflicting assignments and applies clues elsewhere", async () => {
  const codes = parseNumbers("1-2 2,3 4");
  assert.deepEqual(codes, [1, 2, 2, 3, 4]);
  assert.deepEqual(parseNumbers("1 27 1"), []);
  assert.deepEqual(parseNumbers("1 2q 4"), []);
  assert.ok(readKey("1=A 2=A").error);
  assert.ok(readKey("2=R 2=B").error);
  assert.ok(readKey("27=Q").error);
  const { key } = readKey("1 = a, 3:L");
  assert.equal(matchesCode("APPLE", codes, key), true);
  assert.equal(matchesCode("AMPLE", codes, key), false);
  assert.equal(matchesCode("APPLE", codes, { ...key, 9: "P" }), false);
  assert.equal(matchesCode("APPLE", [1, 2, 3, 4, 5], {}), false);
  const fromPrevious = keyForWord(codes, "APPLE", { 6: "N", ...key });
  assert.equal(fromPrevious, "1=A, 2=P, 3=L, 4=E, 6=N");
  const matches = await run({
    mode: "code",
    codes: parseNumbers("2 3 1 6 4"),
    key: readKey(fromPrevious).key,
  });
  assert.deepEqual(
    matches.results.map((e) => e.word),
    ["PLANE"],
  );
});
test("word wheel requires the centre, supports repeated tiles and honours minimum length", async () => {
  assert.ok(wheelFits("PAINTER", "PAINTER", false));
  assert.ok(!wheelFits("TEAR", "PAINTER", true));
  assert.ok(!wheelFits("PIPER", "PAINTER", false));
  assert.ok(wheelFits("PIPER", "PAINTER", true));
  const outcome = await run({
    mode: "wheel",
    letters: "PAINTER",
    minimum: 4,
    repeat: false,
  });
  assert.ok(
    outcome.results.every(
      (e) => e.word.includes("P") && e.word.length >= 4 && e.word.length <= 7,
    ),
  );
  assert.ok(outcome.results.some((e) => e.word === "REPAINT"));
});
test("synonym sources are labelled and the entered word is excluded", async () => {
  const { results } = await run({ mode: "synonyms", word: "QUICK" });
  assert.ok(results.some((r) => r.word === "SPEEDY" && r.reason === "WordNet"));
  assert.ok(
    results.some(
      (r) =>
        r.word === "RAPID" && r.reason === "Quick Crossword Solver suggestion",
    ),
  );
  assert.ok(results.every((r) => r.word !== "QUICK"));
  assert.ok((await run({ mode: "synonyms", word: "ZZZZZZ" })).feedback);
});
test("rhyme dictionary uses stressed sound groups, preserves licences and considers pronunciation variants", async () => {
  assert.equal(
    rhymes.notices[0],
    readFileSync("public/extra/CMUdict.txt", "utf8"),
  );
  assert.equal(
    rhymes.notices[1],
    readFileSync("public/dictionary/SCOWL.txt", "utf8"),
  );
  const { results } = await run({ mode: "rhymes", word: "LIGHT" });
  assert.ok(results.some((w) => w.word === "WHITE"));
  assert.ok(results.every((w) => !["LIGHT", "WEIGHT"].includes(w.word)));
  const read = (await run({ mode: "rhymes", word: "READ" })).results.map(
    (w) => w.word,
  );
  assert.ok(read.includes("NEED") && read.includes("RED"));
  assert.match(
    (await run({ mode: "rhymes", word: "ZZZZZ" })).feedback!,
    /pronunciation/,
  );
});
test("invalid extra tool requests never load dictionary files", async () => {
  const noLoad = async () => assert.fail("Unexpected dictionary request");
  const search = makeExtraSearch(noLoad, noLoad);
  const invalid: ExtraQuery[] = [
    { mode: "wheel", letters: "PAINTER", minimum: -1, repeat: true },
    { mode: "wheel", letters: "PAINTER", minimum: 3.5, repeat: false },
    { mode: "wheel", letters: "A".repeat(21), minimum: 4, repeat: false },
    { mode: "code", codes: [1, 27], key: {} },
    { mode: "code", codes: [1, 2], key: { 1: "AB" } },
    { mode: "code", codes: Array(21).fill(1), key: {} },
    { mode: "rhymes", word: "A" },
    { mode: "synonyms", word: "A".repeat(21) },
    { mode: "cryptic", clue: "Quiet, listen out (6)".padEnd(161), pattern: "" },
    { mode: "cryptic", clue: "Quiet, listen out (6)", pattern: "S????" },
    { mode: "cryptic", clue: "Quiet, listen out", pattern: "?".repeat(21) },
  ];
  for (const query of invalid)
    assert.deepEqual((await search(query)).results, []);
});

test("failed dictionary loads can be retried", async () => {
  let attempts = 0;
  const search = makeExtraSearch(
    async (n) => {
      if (!attempts++) throw Error("offline");
      return readDictionary(n);
    },
    async () => [],
  );
  const query = {
    mode: "code" as const,
    codes: [1, 2, 2, 3, 4],
    key: { 1: "A" },
  };
  await assert.rejects(search(query), /offline/);
  assert.ok((await search(query)).results.length);
  await search(query);
  assert.equal(attempts, 2);
});
