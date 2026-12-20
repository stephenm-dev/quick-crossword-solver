import assert from "node:assert/strict";
import test from "node:test";
import {
  countLetters,
  crosswordLayout,
  suggestionFor,
  withClue,
} from "../lib/solve-help";
import { stageAnagram, takeAnagram } from "../lib/handoff";
import { cluePages, relatedClueGuides } from "../lib/directory";
import { readDictionary, readPhrases } from "../lib/dictionary";
import { createSearchEngine } from "../lib/engine";
import { enumerationOf } from "../lib/enumeration";
import clues from "../data/generated/editorial.json";

test("a pasted enumeration resizes empty tiles and protects existing letters", () => {
  const q = withClue(
    { mode: "crossword", pattern: "??????" },
    "Frozen dessert (3,5)",
  );
  assert.equal(q.length, 8);
  assert.deepEqual(crosswordLayout(q).groups, [3, 5]);
  assert.equal(withClue(q, "Frozen dessert").length, undefined);
  const changed = withClue({ ...q, pattern: "I??C????" }, "Frozen dessert (5)");
  assert.equal(changed.pattern, "I??C????");
  assert.ok(crosswordLayout(changed).conflict);
  assert.deepEqual(
    crosswordLayout({ mode: "crossword", enumeration: "6-2-3" }).groups,
    [6, 2, 3],
  );
  assert.equal(countLetters("MOTHER-IN-LAW"), 11);
});
test("wordplay suggestions fit the enumeration and transfer once", () => {
  const letters = suggestionFor({
    mode: "crossword",
    clue: "Quiet, listen out (6)",
  });
  assert.equal(letters, "LISTEN");
  assert.equal(
    suggestionFor({ mode: "crossword", clue: "Quiet, listen out (5)" }),
    undefined,
  );
  stageAnagram(letters!, "S?????");
  assert.deepEqual(takeAnagram(), {
    mode: "anagram",
    letters: "LISTEN",
    pattern: "S?????",
    length: 6,
  });
  assert.equal(takeAnagram(), undefined);
});
test("each guide example singles out one answer and ranks it first in the solver", async () => {
  const search = createSearchEngine(
    async (length) => readDictionary(length),
    async () => readPhrases(),
  );
  for (const { title, example } of cluePages) {
    assert.match(example, /^(?=.*[A-Z])(?=.*\?)[A-Z?]{2,20}$/, title);
    const pattern = new RegExp("^" + example.replaceAll("?", ".") + "$");
    const matches = Object.entries(clues).filter(
      ([word, list]) =>
        pattern.test(word.replace(/[ -]/g, "")) &&
        list.some((item) => item.toLowerCase() === title.toLowerCase()),
    );
    assert.equal(matches.length, 1, title + " " + example);
    const [[answer]] = matches;
    const [first] = await search({
      mode: "crossword",
      clue: title,
      enumeration: enumerationOf(answer),
      pattern: example,
    });
    assert.equal(first?.word, answer, title);
    assert.equal(first.match, "clue", title);
  }
});

test("related guides lead to different clues on the same topic", () => {
  for (const [title, expected] of [
    ["Fruit", "Stone fruit"],
    ["Colour", "Primary colour"],
    ["English city", "Scottish city"],
    ["British river", "River"],
    ["Small stream", "River"],
    ["Garden tool", "Flower"],
    ["Woodwind instrument", "Brass instrument"],
    ["Type of cheese", "Kitchen utensil"],
  ]) {
    const related = relatedClueGuides(title).map((page) => page.title);
    assert.ok(related.includes(expected), title);
    assert.ok(!related.includes(title));
    assert.equal(new Set(related).size, related.length);
  }
});
