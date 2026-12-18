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
test("every published clue guide has independently searchable answers", () => {
  for (const { title } of cluePages)
    assert.ok(
      Object.values(clues).some((list) =>
        list.some((item) => item.toLowerCase() === title.toLowerCase()),
      ),
      title,
    );
});

test("related guides lead to different clues on the same topic", () => {
  for (const [title, expected] of [
    ["Fruit", "Stone fruit"],
    ["Colour", "Primary colour"],
    ["English city", "Scottish city"],
    ["British river", "River"],
  ]) {
    const related = relatedClueGuides(title).map((page) => page.title);
    assert.ok(related.includes(expected), title);
    assert.ok(!related.includes(title));
    assert.equal(new Set(related).size, related.length);
  }
});
