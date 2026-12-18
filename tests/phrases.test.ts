import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import phrases from "../data/phrases.json";
import {
  getDefinition,
  getClues,
  readDictionary,
  readPhrases,
} from "../lib/dictionary";
import {
  createSearchEngine,
  type SearchQuery,
  type WordResult,
} from "../lib/engine";
import { parseEnumeration, enumerationOf } from "../lib/enumeration";

const search = createSearchEngine(
  async (n) => readDictionary(n),
  async () => readPhrases(),
);
const answers = (results: WordResult[]) => results.map(({ word }) => word);

test("printed length parsing preserves clue text and trims group separators", () => {
  assert.deepEqual(parseEnumeration("  Fruit (5) "), {
    clue: "Fruit",
    length: 5,
    enumeration: "5",
    groups: [5],
  });
  assert.deepEqual(parseEnumeration("Frozen dessert ( 3 , 5 )"), {
    clue: "Frozen dessert",
    length: 8,
    enumeration: "3,5",
    groups: [3, 5],
  });
  assert.deepEqual(parseEnumeration("(6‑2–3)"), {
    clue: "",
    length: 11,
    enumeration: "6-2-3",
    groups: [6, 2, 3],
  });
  assert.deepEqual(parseEnumeration("River (in London)"), {
    clue: "River (in London)",
  });
  assert.equal(parseEnumeration("(1,3)").length, 4);
  assert.equal(parseEnumeration("Clue (8-2,10)").length, 20);
  for (const bad of [
    "(0)",
    "(1)",
    "(0,5)",
    "(1,,2)",
    "(3,-4)",
    "(5,)",
    "(6 4)",
    "(21)",
    "(9-5,7)",
  ])
    assert.ok(parseEnumeration(bad).error, bad);
});

test("all reviewed phrases exist in the checked-in WordNet shard and can be enumerated", () => {
  const rows = readPhrases();
  assert.ok(rows.length > 20000);
  const phraseWords = new Set(rows.map((r) => r[0]));
  assert.equal(phraseWords.size, rows.length);
  for (const word of phraseWords) {
    assert.match(word, /^[A-Z]+([ -][A-Z]+)+$/);
    assert.equal(
      parseEnumeration("(" + enumerationOf(word) + ")").length,
      word.replace(/[ -]/g, "").length,
    );
  }
  for (const [word, hints] of Object.entries(phrases)) {
    assert.ok(phraseWords.has(word), word);
    assert.ok(hints.length && hints.every((h) => !!h.trim()));
    // The supplementary packs append new clues after the original collection.
    assert.deepEqual(getClues(word).slice(0, hints.length), hints);
  }
  assert.match(getDefinition("ice cream")!, /frozen dessert/);
  const { notices } = JSON.parse(
    readFileSync("public/dictionary/phrases.json", "utf8"),
  );
  for (const name of ["WordNet", "SCOWL"])
    assert.ok(
      notices.includes(
        readFileSync("public/dictionary/" + name + ".txt", "utf8"),
      ),
    );
});

test("a clue ending in (5) only loads the five-letter file and conflicting inputs never search", async () => {
  const loads: number[] = [];
  const engine = createSearchEngine(async (n) => {
    loads.push(n);
    return readDictionary(n);
  });
  const fruit = await engine({ mode: "crossword", clue: "Fruit (5)" });
  assert.equal(fruit[0].word, "APPLE");
  assert.ok(fruit.every((r) => r.word.length === 5));
  const colour = await engine({ mode: "crossword", clue: "Shade or hue (5)" });
  assert.deepEqual(answers(colour), ["COLOR"]);
  assert.equal(colour[0].variant, "US");
  assert.equal(colour[0].reason, "Exact clue match");
  for (const q of [
    { clue: "Fruit (6)", length: 5 },
    { clue: "Fruit (6)", pattern: "A????" },
    { clue: "Fruit (21)" },
    { clue: "Frozen dessert (3,5)", enumeration: "3-5" },
    { clue: "Frozen dessert", enumeration: "abc" },
    { clue: "(3,5)", pattern: "I??C?????" },
  ]) {
    assert.deepEqual(await engine({ mode: "crossword", ...q }), []);
  }
  assert.deepEqual(loads, [5]);
});

test("phrase matching handles comma and hyphen boundaries without treating spaces as word breaks", async () => {
  const ice = await search({ mode: "crossword", clue: "Frozen dessert (3,5)" });
  assert.equal(ice[0].word, "ICE CREAM");
  assert.equal(ice[0].reason, "Exact clue match");
  assert.ok(
    answers(
      await search({ mode: "crossword", clue: "Frozen dessert" }),
    ).includes("ICE CREAM"),
  );
  assert.ok(
    !answers(
      await search({ mode: "crossword", clue: "Frozen dessert (8)" }),
    ).includes("ICE CREAM"),
  );
  const family = await search({
    mode: "crossword",
    clue: "Spouse’s mother (6-2-3)",
    pattern: "M TH_R??L?W",
  });
  assert.equal(family[0].word, "MOTHER-IN-LAW");
  assert.equal(family[0].definition, "the mother of your spouse");
  assert.ok(family.every((r) => enumerationOf(r.word) === "6-2-3"));
  const query: SearchQuery = {
    mode: "crossword",
    pattern: "I?EC????",
    enumeration: "3,5",
  };
  const list = await search(query);
  assert.equal(list[0].word, "ICE CREAM");
  assert.ok(
    list.every((r) => /^I.E C....$/.test(r.word) && r.match === "letters"),
  );
  const hyphen = await search({ ...query, enumeration: "3-5" });
  assert.ok(!answers(hyphen).includes("ICE CREAM"));
  assert.ok(hyphen.every((r) => /^I.E-C....$/.test(r.word)));
  assert.ok(
    answers(await search({ mode: "crossword", clue: "(3,5)" })).includes(
      "ICE CREAM",
    ),
  );
  assert.deepEqual(await search({ ...query, pattern: "QXYZYYYY" }), []);
});

test("phrase data loads only when necessary, retries after failure and caches across different groups", async () => {
  let calls = 0;
  const engine = createSearchEngine(
    async () => {
      throw new Error("Unneeded single-word data");
    },
    async () => {
      calls++;
      if (calls === 1) throw new Error("offline");
      return readPhrases();
    },
  );
  const q: SearchQuery = { mode: "crossword", clue: "Frozen dessert (3,5)" };
  await assert.rejects(engine(q), /offline/);
  const results = await Promise.all([
    engine(q),
    engine({ mode: "crossword", clue: "Relative by marriage (6-2-3)" }),
  ]);
  assert.deepEqual(
    results.map((list) => list[0].word),
    ["ICE CREAM", "MOTHER-IN-LAW"],
  );
  assert.equal(calls, 2);
});

test("word evidence is shown for real clue matches and names are identified", async () => {
  const names = await search({ mode: "crossword", clue: "British river" });
  for (const word of "AVON DEE OUSE EXE TAY CLYDE THAMES TRENT SEVERN MERSEY TYNE SPEY WYE".split(
    " ",
  )) {
    const entry = names.find((r) => r.word === word);
    assert.equal(entry?.reason, "Exact clue match", word);
    assert.equal(entry?.variant, "name", word);
    assert.equal((await search({ mode: "finder", pattern: word })).length, 0);
  }
  assert.match(getDefinition("ACE")!, /playing cards/);
  assert.match(getDefinition("KITE")!, /hawks/);
  const bird = await search({ mode: "crossword", clue: "Bird (4)" });
  assert.equal(bird[0].word, "KITE");
  assert.equal(bird[0].reason, "Exact clue match");
  const colour = await search({
    mode: "crossword",
    clue: "Shade or hue",
    pattern: "C?L?U?",
  });
  assert.equal(colour[0].variant, "GB");
  assert.ok(colour.some((r) => r.match === "letters" && !r.reason));
  const engine = createSearchEngine(async () => [
    ["OAK", 100, "", "a tree"],
    ["RED", 300, "", "a colour", "crimson"],
  ]);
  const matched = await engine({
    mode: "crossword",
    clue: "crimson",
    length: 3,
  });
  assert.equal(matched[0].reason, "Synonym");
  const letterOnly = await engine({ mode: "crossword", pattern: "O??" });
  assert.equal(letterOnly[0].rare, true);
});
