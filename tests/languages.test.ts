import assert from "node:assert/strict";
import test from "node:test";
import {
  codes,
  languageAlternates,
  languageKeys,
  languageTag,
  localRoute,
  localSlugs,
  pageLanguage,
  routeFor,
  tools,
} from "../lib/i18n/locales";
import { getMessages } from "../lib/i18n/messages";
import { clueBank, dailyClues } from "../lib/i18n/clue-bank";
import { puzzles } from "../lib/puzzles";

test("each interface has the same controls, with explicit English puzzle guidance", () => {
  const keys = Object.keys(getMessages("es")).sort();
  for (const code of codes) {
    const t = getMessages(code);
    assert.deepEqual(Object.keys(t).sort(), keys);
    assert.ok(
      Object.values(t).every(
        (value) => typeof value === "string" && value.trim(),
      ),
    );
    assert.notEqual(t.languageInfo, t.language);
  }
  assert.throws(() => getMessages("__proto__"));
  assert.throws(() => getMessages("other"));
});

test("every daily clue and crossword example has a local translation without an English answer spoiler", () => {
  const examples = ["Shade or hue", "Very happy", "Frozen dessert"];
  for (const code of codes) {
    const bank = clueBank(code);
    assert.deepEqual(
      Object.keys(dailyClues[code]).sort(),
      puzzles.map(([answer]) => answer).sort(),
      code,
    );
    for (const [answer, english] of puzzles) {
      const text = bank[english.toLowerCase()];
      assert.ok(text && text.trim().length > 0, code + " " + english);
      assert.notEqual(
        text.toLowerCase(),
        english.toLowerCase(),
        code + " " + answer,
      );
      assert.doesNotMatch(
        text,
        new RegExp("\\b" + answer + "\\b", "i"),
        code + " " + answer,
      );
    }
    for (const example of examples)
      assert.ok(bank[example.toLowerCase()], code + " " + example);
  }
});

test("changing the interface language preserves the tool, with reciprocal SEO links", () => {
  assert.equal(new Set(localSlugs).size, codes.length * tools.length);
  for (const tool of tools) {
    const map = languageAlternates(tool);
    assert.equal(map["x-default"], routeFor("en", tool));
    for (const code of languageKeys) {
      const path = routeFor(code, tool);
      assert.equal(map[languageTag(code)], path);
      assert.deepEqual(pageLanguage(path), { code, tool });
    }
  }
  for (const key of [
    "en",
    "unknown",
    "es/unknown",
    "de/word-finder/anything",
    "__proto__",
  ])
    assert.equal(localRoute(key), undefined);
});
