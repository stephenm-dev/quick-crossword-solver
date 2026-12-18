import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import stats from "../data/generated/clue-stats.json";
import {
  fetchSenses,
  normalise,
  SenseLibrary,
  senseShards,
  shardFor,
  type SenseRow,
  type SenseShard,
} from "../lib/clue-index";
import { readDictionary, readPhrases } from "../lib/dictionary";
import {
  createSearchEngine,
  editorial,
  lengths,
  phraseClues,
} from "../lib/engine";
import { puzzles } from "../lib/puzzles";

function readFile(shard: SenseShard): {
  notices: string[];
  rows: SenseRow[];
  version: number;
} {
  return JSON.parse(
    gunzipSync(
      readFileSync("public/dictionary/clues/" + shard + ".json.gz"),
    ).toString(),
  );
}
const primary = async (length: number) => readDictionary(length);
const phrases = async () => readPhrases();
const library = new SenseLibrary(async (shard) => readFile(shard).rows);
const search = createSearchEngine(primary, phrases, library);

test("shipped clues agree with all source packs, daily editions, licences and published totals", () => {
  const vocabulary = new Set(
    [...lengths.flatMap(readDictionary), ...readPhrases()].map(
      ([word]) => word,
    ),
  );
  const pairs = new Set<string>();
  const answers = new Set<string>();
  const project = new Set<string>();
  const wordnet = new Set<string>();
  function record(word: string, text: string, source: Set<string>) {
    const key = normalise(text);
    assert.ok(vocabulary.has(word), word);
    assert.ok(
      key && !(" " + key + " ").includes(" " + normalise(word) + " "),
      text,
    );
    const pair = word + "|" + key;
    assert.ok(!pairs.has(pair), pair);
    pairs.add(pair);
    source.add(key);
    answers.add(word);
  }
  for (const [word, hints] of [...editorial, ...phraseClues])
    for (const hint of hints) record(word, hint, project);
  const originals = new Set<string>();
  for (const file of [
    "data/clues.json",
    "data/phrases.json",
    ...readdirSync("data/clue-packs")
      .filter((f) => f.endsWith(".json"))
      .map((f) => "data/clue-packs/" + f),
  ]) {
    const pack: Record<string, string[]> = JSON.parse(
      readFileSync(file, "utf8"),
    );
    for (const [word, hints] of Object.entries(pack))
      for (const hint of hints) originals.add(word + "|" + normalise(hint));
  }
  for (const [word, hint] of puzzles)
    originals.add(word + "|" + normalise(hint));
  assert.deepEqual(pairs, originals);
  for (const shard of senseShards) {
    const { version, notices, rows } = readFile(shard);
    assert.equal(version, 1);
    assert.ok(rows.length);
    for (const name of ["WordNet", "SCOWL"])
      assert.ok(
        notices.includes(
          readFileSync("public/dictionary/" + name + ".txt", "utf8"),
        ),
      );
    const keys = new Set<string>();
    for (const [text, ...words] of rows) {
      assert.ok(words.length);
      assert.ok(!keys.has(normalise(text)));
      keys.add(normalise(text));
      for (const word of words) {
        // WordNet writes these phrases with underscores in the exclusion list.
        assert.ok(!["ON AIR", "BOXING DAY", "BIG BEN"].includes(word));
        assert.equal(
          /[ -]/.test(word) ? "phrases" : shardFor(word.length),
          shard,
        );
        record(word, text, wordnet);
      }
    }
  }
  assert.deepEqual(stats, {
    uniqueClues: new Set([...project, ...wordnet]).size,
    pairs: pairs.size,
    answers: answers.size,
    projectClues: project.size,
    wordnetClues: wordnet.size,
  });
  assert.ok(stats.uniqueClues >= 25000);
});

test("an exact project clue outranks another answer's definition and one stray word is ignored", async () => {
  const engine = createSearchEngine(
    async () => [
      ["COLOUR", 200],
      ["ORANGE", 700],
    ],
    undefined,
    new SenseLibrary(async () => [["Shade or hue", "ORANGE"]]),
  );
  const hits = await engine({ mode: "crossword", clue: "SHADE or hue! (6)" });
  assert.deepEqual(
    hits.map((hit) => hit.word),
    ["COLOUR", "ORANGE"],
  );
  assert.equal(hits[0].reason, "Exact clue match");
  assert.equal(hits[1].reason, "WordNet · Exact definition");
  const single = await engine({ mode: "crossword", clue: "Hue (6)" });
  assert.ok(!single.some((hit) => hit.word === "ORANGE"));
});

test("additional senses find answers missing from the primary definitions", async () => {
  const baseline = createSearchEngine(primary, phrases);
  for (const [clue, word] of [
    ["A small portable timepiece (5)", "WATCH"],
    ["Freedom of access (4,4)", "OPEN DOOR"],
    ["A dense crowd of people (3)", "JAM"],
    ["The link between two lenses (6)", "BRIDGE"],
    ["A paragon of excellence (4,8)", "GOLD STANDARD"],
  ]) {
    const query = { mode: "crossword", clue } as const;
    assert.ok(!(await baseline(query)).some((hit) => hit.word === word), word);
    const [first] = await search(query);
    assert.equal(first?.word, word);
    assert.equal(first.match, "clue");
    assert.equal(first.reason, "WordNet · Exact definition");
    assert.equal(
      first.definition?.toLowerCase(),
      clue.split(" (")[0].toLowerCase(),
    );
  }
  const [watch] = await search({
    mode: "crossword",
    clue: "portable timepiece",
    pattern: "W?T??",
  });
  assert.equal(watch.word, "WATCH");
  assert.equal(watch.reason, "WordNet · Definition match");
  const [reverse] = await search({
    mode: "crossword",
    clue: "timepiece portable",
    pattern: "W?T??",
  });
  assert.equal(reverse.reason, "WordNet · Words in definition");
  const crossed = await search({
    mode: "crossword",
    clue: "portable timepiece",
    pattern: "W?R??",
  });
  assert.ok(!crossed.some((hit) => hit.word === "WATCH"));
  const phrase = await search({
    mode: "crossword",
    clue: "an act of betrayal",
  });
  assert.ok(
    phrase.some((hit) => hit.word === "DOUBLE CROSS" && hit.match === "clue"),
  );
  const wrongGroups = await search({
    mode: "crossword",
    clue: "an act of betrayal (6-5)",
  });
  assert.ok(!wrongGroups.some((hit) => hit.word === "DOUBLE CROSS"));
});

test("new project clues rank first and skip unrelated dictionary meanings", async () => {
  for (const [clue, answer] of [
    ["Cricket series between England and Australia (5)", "ASHES"],
    ["Space between two intersecting lines (5)", "ANGLE"],
    ["Friend, informally (4)", "MATE"],
    ["Short film extract (4)", "CLIP"],
    ["Door fastener (4)", "BOLT"],
    ["Cost of a journey (4)", "FARE"],
  ]) {
    const [first] = await search({ mode: "crossword", clue });
    assert.equal(first.word, answer);
    assert.equal(first.reason, "Exact clue match");
    assert.doesNotMatch(
      first.definition ?? "",
      /intercourse|cartridge|thunder|agenda/,
    );
  }
});

test("clue files load on demand, share concurrent requests and retry after failure", async () => {
  const calls: SenseShard[] = [];
  const engine = createSearchEngine(
    primary,
    phrases,
    new SenseLibrary(async (shard) => {
      calls.push(shard);
      if (calls.length === 1) throw new Error("network unavailable");
      return readFile(shard).rows;
    }),
  );
  await engine({ mode: "finder", length: 5, startsWith: "wa" });
  await engine({ mode: "anagram", letters: "WATCH", length: 5 });
  await engine({ mode: "crossword", pattern: "W?T??" });
  assert.equal(calls.length, 0);
  const fallback = await engine({
    mode: "crossword",
    clue: "Shade or hue (5)",
  });
  assert.equal(fallback[0].word, "COLOR");
  const q = {
    mode: "crossword",
    clue: "a small portable timepiece (5)",
  } as const;
  const both = await Promise.all([engine(q), engine(q)]);
  for (const hits of both) assert.equal(hits[0].word, "WATCH");
  await engine(q);
  assert.deepEqual(calls, ["5", "5"]);
  await engine({ mode: "crossword", clue: "A paragon of excellence (4,8)" });
  assert.deepEqual(calls, ["5", "5", "phrases"]);
});

test("compressed data requests are restricted to valid local files and reject corrupt rows", async (t) => {
  let type = "application/gzip";
  let data: unknown = readFile("5");
  const mock = t.mock.method(
    globalThis,
    "fetch",
    async (path: string, options: RequestInit) => {
      assert.equal(path, "/dictionary/clues/5.json.gz");
      assert.equal(options.mode, "same-origin");
      assert.equal(options.redirect, "error");
      assert.equal(options.credentials, "omit");
      return new Response(new Uint8Array(gzipSync(JSON.stringify(data))), {
        headers: { "content-type": type },
      });
    },
  );
  await assert.rejects(
    fetchSenses("../invalid" as SenseShard),
    /Unknown clue file/,
  );
  assert.equal(mock.mock.callCount(), 0);
  assert.deepEqual(await fetchSenses("5"), readFile("5").rows);
  type = "text/html";
  await assert.rejects(fetchSenses("5"), /unavailable/);
  type = "application/octet-stream";
  data = { version: 1, rows: [["A clue", "<script>"]] };
  await assert.rejects(fetchSenses("5"), /Invalid clue index/);
  data = { version: 2, rows: [["Other version", "WATCH"]] };
  await assert.rejects(fetchSenses("5"), /Invalid clue index/);
});
