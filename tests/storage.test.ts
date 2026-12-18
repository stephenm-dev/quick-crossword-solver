import assert from "node:assert/strict";
import test from "node:test";
import {
  restoreDrafts,
  restoreHistory,
  restoreSaved,
} from "../lib/stored-searches";

test("bookmarks preserve valid phrases and drop invalid optional metadata", () => {
  const phrase = {
    word: "ICE CREAM",
    match: "clue",
    definition: "Frozen dessert",
  };
  const anagram = {
    word: "COLOUR",
    match: "exact",
    blanks: [1, 5],
    variant: "GB",
  };
  const items = [
    null,
    {},
    { word: 1 },
    { word: "A".repeat(21) },
    { word: "A--B" },
    phrase,
    anagram,
    { word: "LISTEN", match: "original" },
    { word: "COLOUR" },
    {
      word: "APPLE",
      blanks: {},
      definition: [],
      variant: true,
      rare: "no",
      extra: {},
    },
    { word: "MOTHER-IN-LAW", blanks: [11], reason: {} },
  ];
  assert.deepEqual(restoreSaved(items), [
    phrase,
    anagram,
    { word: "LISTEN", match: "original" },
    { word: "APPLE", match: "letters" },
    { word: "MOTHER-IN-LAW", match: "letters" },
  ]);
});

test("only recognised fields and matching value types survive search restoration", () => {
  const valid = [
    {
      mode: "crossword",
      clue: "Frozen dessert",
      enumeration: "3,5",
      pattern: "I?EC__ M",
    },
    { mode: "anagram", letters: "SI LEN?", includeOriginal: false },
    { mode: "finder", startsWith: "BR", noVowels: true, length: 5 },
  ];
  const items = [
    null,
    [],
    { mode: "other" },
    { mode: "crossword", clue: ["shade"] },
    { mode: "crossword", length: 2.5 },
    { mode: "crossword", length: 21 },
    { mode: "crossword", clue: "X".repeat(141) },
    { mode: "crossword", pattern: "A".repeat(21) },
    { mode: "finder", double: "false" },
    { mode: "finder", contains: "!" },
    { mode: "anagram" },
    { mode: "anagram", letters: "ABC", includeOriginal: "yes" },
    { mode: "crossword", required: "ABC" },
    { mode: "finder", unknown: "field" },
    ...valid,
  ];
  assert.deepEqual(restoreHistory(items), valid);
  assert.deepEqual(restoreDrafts(items), valid);
});

test("restore at most twenty recent searches and the newest draft for each tool", () => {
  const queries = Array.from({ length: 30 }, (_, i) => ({
    mode: "crossword",
    clue: String(i),
  }));
  const draft = { mode: "anagram", letters: "" };
  assert.deepEqual(restoreHistory([null, ...queries]), queries.slice(0, 20));
  assert.deepEqual(restoreDrafts([...queries, draft]), [queries[0], draft]);
});
