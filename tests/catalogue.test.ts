import test from "node:test";
import assert from "node:assert/strict";
import { featuredWords, wordLists, staticSlugs } from "../lib/catalogue";
import {
  getClues,
  getDefinition,
  getWords,
  getRelatedWords,
  readDictionary,
} from "../lib/dictionary";
import { createSearchEngine } from "../lib/engine";
test("every curated word has a definition, an example, related words and working links", () => {
  const words = new Set(getWords());
  assert.equal(staticSlugs.length, new Set(staticSlugs).size);
  for (const word of featuredWords) {
    assert.ok(words.has(word));
    assert.ok(getDefinition(word));
    assert.ok(getRelatedWords(word).length > 0);
    assert.ok(getClues(word).length > 0);
    assert.ok(staticSlugs.includes(word.length + "-letter-words"));
    assert.ok(
      staticSlugs.includes("words-starting-with/" + word[0].toLowerCase()),
    );
  }
});
test("all public word list filters produce useful results", async () => {
  const search = createSearchEngine(async (n) => readDictionary(n));
  for (const list of wordLists) {
    const result = await search(list.query);
    assert.ok(result.length >= 42, list.slug);
  }
});

test("crossing examples return every named answer with the list filters applied", async () => {
  const search = createSearchEngine(async (n) => readDictionary(n));
  for (const { example, slug, query } of wordLists) {
    if (!example) continue;
    const { pattern, tip } = example;
    const result = await search({ ...query, pattern });
    const answers = new Set(result.map(({ word }) => word));
    const examples = tip.match(/\b[A-Z]{3,}\b/g) ?? [];
    assert.ok(examples.length, slug);
    for (const word of examples) {
      if (word.length === pattern.length) {
        assert.ok(
          answers.has(word),
          `${slug} should find ${word} with ${pattern}`,
        );
      }
    }
  }
});
