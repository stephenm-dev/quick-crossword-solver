import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import suggestions from "../data/related.json";
import {
  createSearchEngine,
  editorial,
  lengths,
  type DictionaryRow,
  type SearchQuery,
  type WordResult,
} from "../lib/engine";
import {
  getClues,
  getDefinition,
  getRelatedWords,
  getWords,
  readDictionary,
} from "../lib/dictionary";

const search = createSearchEngine(async (n) => readDictionary(n));
const words = (results: WordResult[]) => results.map((result) => result.word);

test("all local shards contain distinct words of the correct length and both licences", () => {
  const entries = new Set<string>();
  let count = 0;
  let definitions = 0;
  const notices = ["SCOWL", "WordNet"].map((name) =>
    readFileSync(`public/dictionary/${name}.txt`, "utf8"),
  );
  for (const n of lengths) {
    const data: { notices: string[]; rows: DictionaryRow[] } = JSON.parse(
      readFileSync(`public/dictionary/${n}.json`, "utf8"),
    );
    assert.deepEqual(data.notices.slice(0, 2), notices);
    assert.ok(data.rows.length);
    for (const [word, rank, , definition] of data.rows) {
      assert.match(word, /^[A-Z]+$/);
      assert.equal(word.length, n);
      assert.ok(Number.isFinite(rank));
      if (definition) definitions++;
      entries.add(word);
      count++;
    }
  }
  assert.equal(entries.size, count);
  assert.ok(definitions >= 50000);
  for (const [word, examples] of editorial) {
    assert.ok(entries.has(word), `Unknown clue answer: ${word}`);
    assert.ok(examples.length && examples.every((s) => s.trim()));
  }
});

test("server word lists and word pages use real UK entries", () => {
  const vocabulary = new Set(getWords());
  assert.ok(vocabulary.size >= 100000);
  for (const word of ["COLOUR", "FAVOURITE", "CENTRE", "ORGANISE", "THEATRE"]) {
    assert.ok(vocabulary.has(word));
    assert.ok(getDefinition(word));
    assert.ok(getClues(word.toLowerCase()).length);
  }
  for (const [answer, related] of Object.entries(suggestions)) {
    assert.ok(vocabulary.has(answer));
    assert.equal(new Set(related).size, related.length);
    assert.deepEqual(getRelatedWords(answer), related);
    for (const word of related)
      assert.ok(vocabulary.has(word) && word !== answer, word);
  }
  assert.ok(getRelatedWords("colour").includes("HUE"));
  assert.ok(
    getRelatedWords("colour").every(
      (word) => vocabulary.has(word) && word !== "COLOUR",
    ),
  );
  assert.equal(getDefinition("ZXQZXQ"), undefined);
  assert.deepEqual(getRelatedWords("ZXQZXQ"), []);
});

test("patterns support question marks, underscores, spaces, mixed case and edge positions", async () => {
  const patterns = ["C?L?U?", "c_l u_", "C L U "];
  for (const pattern of patterns) {
    const results = await search({ mode: "crossword", pattern });
    assert.equal(results[0].word, "COLOUR");
    assert.ok(
      results.every(
        ({ word, match }) => /^C.L.U.$/.test(word) && match === "letters",
      ),
    );
  }
  const results = await search({ mode: "crossword", pattern: " ?lour" });
  assert.ok(words(results).includes("COLOUR"));
  assert.ok(results.every(({ word }) => /^..LOUR$/.test(word)));
});

test("clue alone, normalisation, spelling preference and a chosen length", async () => {
  const query: SearchQuery = { mode: "crossword", clue: "  Shade or HUE!  " };
  const gb = await search(query);
  const us = await search(query, "en-US");
  assert.deepEqual(words(gb).slice(0, 2), ["COLOUR", "COLOR"]);
  assert.deepEqual(words(us).slice(0, 2), ["COLOR", "COLOUR"]);
  assert.equal(gb[0].definition, getDefinition("colour"));
  assert.ok(gb.every(({ match }) => match === "clue"));
  assert.deepEqual(words(await search({ ...query, length: 5 })), ["COLOR"]);
  assert.deepEqual(
    words(
      await search({
        mode: "crossword",
        clue: "Very happy",
        pattern: "E???E?",
      }),
    ).slice(0, 1),
    ["ELATED"],
  );
});

test("proper names are available for crossword clues only", async () => {
  const puzzle = await search({
    mode: "crossword",
    clue: "Capital of France",
    pattern: "P???S",
  });
  assert.equal(puzzle[0].word, "PARIS");
  assert.equal(puzzle[0].match, "clue");
  assert.equal(puzzle[1].match, "letters");
  assert.deepEqual(await search({ mode: "finder", pattern: "PARIS" }), []);
});

test("unknown clues fall back to actual fixed letters only", async () => {
  const query: SearchQuery = { mode: "crossword", clue: "zxqrrt" };
  assert.deepEqual(await search(query), []);
  assert.deepEqual(await search({ ...query, pattern: "??????" }), []);
  const matches = await search({ ...query, pattern: "c?l?u?" });
  assert.ok(matches.length > 1);
  assert.ok(matches.every((x) => x.match === "letters"));
  assert.deepEqual(
    await search({
      mode: "crossword",
      clue: "Shade or hue",
      pattern: "ZZZZZZ",
    }),
    [],
  );
});

test("synonyms, whole-word glosses and negation rank above unrelated frequent words", async () => {
  const engine = createSearchEngine(async () => [
    ["TEST", 600, "", "a trial"],
    ["WEST", 600, "", "not fast"],
    ["REST", 600, "", "steadfast"],
    ["ZEST", 100, "", "very fast"],
    ["BEST", 110, "", "of the highest quality", "ideal|fast"],
  ]);
  const matches = await engine({
    mode: "crossword",
    pattern: "?EST",
    clue: "fast",
  });
  assert.deepEqual(words(matches), ["BEST", "ZEST", "REST", "TEST", "WEST"]);
  assert.deepEqual(
    matches.map((r) => r.match),
    ["clue", "clue", "letters", "letters", "letters"],
  );
});

test("anagrams rank exact rearrangements before shorter words and honour length", async () => {
  const matches = await search({ mode: "anagram", letters: "Li sTen" });
  const exact = matches.filter((x) => x.match === "exact");
  assert.deepEqual(
    new Set(words(exact)),
    new Set(["SILENT", "ENLIST", "TINSEL", "INLETS"]),
  );
  assert.ok(
    matches
      .slice(exact.length)
      .every((x) => x.match === "shorter" && x.word.length < 6),
  );
  assert.ok(words(matches).includes("LINE"));
  assert.ok(!words(matches).includes("LISTEN"));
  const shorter = await search({
    mode: "anagram",
    letters: "LISTEN",
    length: 3,
  });
  assert.ok(shorter.length);
  assert.ok(shorter.every((x) => x.word.length === 3));
});

test("repeated letters cannot be spent twice in sub-anagrams", async () => {
  const matches = await search({ mode: "anagram", letters: "PEEL" });
  assert.ok(words(matches).includes("EEL"));
  assert.ok(!words(matches).includes("PEEP"));
  assert.ok(
    !words(await search({ mode: "anagram", letters: "PELT" })).includes("EEL"),
  );
});

test("word finder intersects every constraint and treats a contained sequence as contiguous", async () => {
  const query: SearchQuery = {
    mode: "finder",
    startsWith: "c",
    endsWith: "r",
    contains: "ou",
    length: 6,
    excludes: "xzy",
    pattern: "?o__u?",
    required: "oo",
    optional: "clrux",
  };
  assert.deepEqual(words(await search(query)), ["COLOUR"]);
  for (const change of [
    { startsWith: "b" },
    { endsWith: "t" },
    { contains: "uo" },
    { excludes: "u" },
    { length: 5 },
    { pattern: "?a__u?" },
    { required: "ooo" },
    { optional: "clrx" },
  ])
    assert.deepEqual(await search({ ...query, ...change }), []);
});

test("required letters alone allow additional letters and count repeats", async () => {
  const query: SearchQuery = { mode: "finder", required: "pp", length: 5 };
  const matches = words(await search(query));
  assert.ok(matches.includes("APPLE"));
  assert.ok(matches.every((w) => /P.*P/.test(w)));
  assert.ok(
    !words(await search({ ...query, required: "ppp" })).includes("APPLE"),
  );
  const optional = words(await search({ mode: "finder", optional: "elppa" }));
  assert.ok(optional.includes("APPLE") && optional.includes("PALE"));
  assert.ok(!optional.includes("PEEL"));
});

test("length bounds, malformed patterns and blank requests are handled safely", async () => {
  const invalid: SearchQuery[] = [
    { mode: "crossword" },
    { mode: "finder" },
    { mode: "anagram", letters: "" },
    { mode: "anagram", letters: "ABC!" },
    { mode: "anagram", letters: "X".repeat(21) },
    { mode: "finder", pattern: "[a-z].*" },
    { mode: "finder", contains: "a?" },
    { mode: "crossword", length: 1 },
    { mode: "crossword", length: 21 },
    { mode: "finder", length: 5, pattern: "????" },
  ];
  for (const q of invalid) assert.deepEqual(await search(q), []);
  for (const length of [2, 20]) {
    const matches = await search({ mode: "finder", length });
    assert.ok(
      matches.length && matches.every((entry) => entry.word.length === length),
    );
  }
});

test("oversized worker inputs stop before dictionary loading", async () => {
  const noLoad = async () => assert.fail("Unexpected dictionary request");
  const engine = createSearchEngine(noLoad, noLoad);
  const invalid: SearchQuery[] = [
    { mode: "crossword", clue: "fruit".padEnd(141) },
    { mode: "crossword", enumeration: "3,5".padEnd(40) },
    { mode: "anagram", letters: "LISTEN".padEnd(31) },
    { mode: "finder", optional: "A".repeat(21) },
    { mode: "finder", excludes: "E".repeat(21) },
  ];
  for (const q of invalid) assert.deepEqual(await engine(q), []);
});

test("only possible lengths are loaded, overlapping requests share work and failed loads retry", async () => {
  const requested: number[] = [];
  const engine = createSearchEngine(async (n) => {
    requested.push(n);
    if (requested.length === 1) throw new Error("offline");
    return readDictionary(n);
  });
  const q: SearchQuery = { mode: "crossword", pattern: "C?L?U?" };
  await assert.rejects(engine(q), /offline/);
  await Promise.all([engine(q), engine(q)]);
  await engine({ mode: "finder", length: 6 });
  assert.deepEqual(requested, [6, 6]);
  await engine({ mode: "anagram", letters: "ABCD" });
  assert.deepEqual(requested, [6, 6, 2, 3, 4]);
});

test("anagram crossing letters are fixed and the optional original is distinct from exact anagrams", async () => {
  const query: SearchQuery = { mode: "anagram", letters: "LISTEN" };
  assert.deepEqual(words(await search({ ...query, pattern: "SI????" })), [
    "SILENT",
  ]);
  const included = await search({
    ...query,
    letters: "lis ten",
    includeOriginal: true,
  });
  assert.deepEqual(words(included.filter((w) => w.match === "original")), [
    "LISTEN",
  ]);
  assert.deepEqual(
    included.filter((w) => w.match !== "original"),
    await search(query),
  );
  assert.equal(included.find((w) => w.word === "SILENT")?.match, "exact");
  assert.deepEqual(
    await search({ ...query, pattern: "SI????", includeOriginal: true }),
    await search({ ...query, pattern: "SI????" }),
  );
  assert.ok(!words(await search(query)).includes("LISTEN"));
  assert.deepEqual(
    await search({ ...query, length: 4, pattern: "SI????" }),
    [],
  );
  assert.ok(
    !words(await search({ ...query, pattern: "SI___ " })).includes("TINSEL"),
  );
  const shortened = await search({ ...query, pattern: "?IN?" });
  assert.ok(shortened.some((r) => r.word === "LINE"));
  assert.ok(
    shortened.every((r) => r.match === "shorter" && /^.[I][N].$/.test(r.word)),
  );
});

test("up to two blank tiles can fill missing letters, including repeats and known crossings", async () => {
  const query: SearchQuery = { mode: "anagram", letters: "ST?NE" };
  const result = await search(query);
  assert.equal(result[0].word, "STONE");
  assert.deepEqual(result[0].blanks, [2]);
  assert.ok(result.some((r) => r.word === "NET" && !r.blanks));
  const repeat = await search({ ...query, letters: "A?L?P", pattern: "APPLE" });
  assert.deepEqual(repeat[0].blanks, [2, 4]);
  assert.equal(repeat[0].match, "exact");
  const pair = await search({ ...query, letters: "??" });
  assert.ok(pair.length);
  assert.ok(
    pair.every((r) => r.blanks?.join(",") === "0,1" && r.word.length === 2),
  );
  assert.deepEqual(await search({ ...query, letters: "A???P" }), []);
  assert.deepEqual(
    await search({ ...query, letters: "A?XXX", pattern: "APPLE" }),
    [],
  );
  assert.deepEqual(await search({ ...query, letters: "A?", length: 3 }), []);
});

test("blank matching agrees with a separate letter-count implementation for every result", async () => {
  const dir = ["??", "A?A", "B?QQ", "R?A?", "D??L", "NO?T?"];
  const rows = [2, 3, 4, 5]
    .flatMap(readDictionary)
    .filter((row) => row[2] !== "name");
  for (const letters of dir) {
    const blanks = letters.split("?").length - 1;
    const fits = rows
      .filter(([word]) => {
        let missing = 0;
        for (const c of new Set(word)) {
          missing += Math.max(
            0,
            word.split(c).length - letters.split(c).length,
          );
        }
        return missing <= blanks;
      })
      .map((row) => row[0]);
    const result = await search({ mode: "anagram", letters });
    assert.deepEqual(new Set(words(result)), new Set(fits));
    for (const { word, blanks: indices = [] } of result) {
      assert.ok(indices.length <= blanks);
      let pool = letters;
      for (let i = 0; i < word.length; i++) {
        const take = indices.includes(i) ? "?" : word[i];
        assert.ok(pool.includes(take));
        pool = pool.replace(take, "");
      }
    }
  }
});

test("double-letter and no-vowel lists intersect with other finder filters", async () => {
  const doubles = await search({
    mode: "finder",
    double: true,
    startsWith: "AP",
    length: 5,
  });
  assert.ok(words(doubles).includes("APPLE"));
  assert.ok(
    doubles.every(
      (r) =>
        /([A-Z])\1/.test(r.word) &&
        r.word.startsWith("AP") &&
        r.word.length === 5,
    ),
  );
  const noVowels = await search({ mode: "finder", noVowels: true });
  assert.ok(words(noVowels).includes("RHYTHM"));
  assert.ok(noVowels.every((r) => !/[AEIOU]/.test(r.word)));
  assert.deepEqual(
    await search({ mode: "finder", noVowels: true, required: "A" }),
    [],
  );
});
