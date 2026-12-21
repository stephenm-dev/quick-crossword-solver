import assert from "node:assert/strict";
import test from "node:test";
import clues from "../data/generated/editorial.json";
import { getClues, readDictionary, readPhrases } from "../lib/dictionary";
import { clueGuideMeta, cluePages, relatedClueGuides } from "../lib/directory";
import { createSearchEngine } from "../lib/engine";
import { countLetters } from "../lib/solve-help";

function answers(title: string) {
  return Object.entries(clues)
    .filter(([, hints]) => hints.includes(title))
    .map(([word]) => word);
}

test("UK clue hints and search results agree at the advertised lengths", async () => {
  const search = createSearchEngine(
    async (length) => readDictionary(length),
    async () => readPhrases(),
  );
  for (const [clue, pattern, word] of [
    ["Garden bird", "?O?I?", "ROBIN"],
    ["Garden bird", "?I??H", "FINCH"],
    ["Garden bird", "??NN???", "DUNNOCK"],
    ["Garden bird", "???RR??", "SPARROW"],
    ["River", "RH?NE", "RHINE"],
    ["English city", "???", "ELY"],
    ["English city", "?A??", "BATH"],
    ["English city", "?O??", "YORK"],
    ["English county", "?E?O?", "DEVON"],
    ["Scottish city", "D???EE", "DUNDEE"],
    ["Welsh city", "???X???", "WREXHAM"],
    ["British river", "?I?E", "AIRE"],
    ["British river", "?U?E", "OUSE"],
    ["Citrus fruit", "???S???", "SATSUMA"],
    ["Citrus fruit", "???Q???", "KUMQUAT"],
  ]) {
    const results = await search({
      mode: "crossword",
      clue,
      pattern,
      length: pattern.length,
    });
    assert.ok(
      results.some((r) => r.word === word && r.reason === "Exact clue match"),
      `${clue} ${pattern} should match ${word}`,
    );
  }
  assert.equal(getClues("AIRE")[0], "River through Leeds");
  assert.equal(getClues("OUSE")[0], "River through York");
});

test("guide titles only promote lengths with real answers", () => {
  const titles = new Set<string>();
  for (const guide of cluePages) {
    const [title, description] = clueGuideMeta(guide);
    assert.ok(!titles.has(title), title);
    titles.add(title);
    const lengths = new Set(answers(guide.title).map(countLetters));
    for (const n of title.match(/\d+/g) ?? []) {
      assert.ok(lengths.has(Number(n)), title);
    }
    if (guide.title === "Garden bird") {
      assert.match(title, /5 Letters/);
      assert.match(description, /ROBIN and FINCH/);
    }
  }
});

test("new guides have distinct answer sets and links in both directions", () => {
  for (const [title, neighbour] of [
    ["Seabird", "Water bird"],
    ["Water bird", "Garden bird"],
    ["Welsh city", "English city"],
    ["European capital", "Capital of France"],
    ["Citrus fruit", "Fruit"],
  ]) {
    assert.ok(answers(title).length >= 4, title);
    assert.notDeepEqual(answers(title), answers(neighbour));
    assert.ok(relatedClueGuides(title).some((p) => p.title === neighbour));
    assert.ok(relatedClueGuides(neighbour).some((p) => p.title === title));
  }
});
