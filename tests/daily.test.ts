import assert from "node:assert/strict";
import test from "node:test";
import {
  addDays,
  archiveSize,
  checkAnswer,
  countdown,
  dailyStats,
  inArchive,
  londonDay,
  nextMidnight,
  puzzleFor,
  restore,
  revealLetter,
  shareText,
  start,
  type Plays,
} from "../lib/daily";
import { editions, puzzles } from "../lib/puzzles";
import { getClues, getWords } from "../lib/dictionary";
import { miniFor } from "../lib/mini";
import { miniGrids } from "../lib/mini-grids";
import additions from "../data/daily/2026-12-19.json";

test("the database edition leaves all old dates alone and opens with 746 new answers", () => {
  const [original, expanded] = editions;
  assert.equal(original.entries.length, 373);
  assert.equal(expanded.from, "2026-12-19");
  assert.equal(additions.length, 746);
  assert.equal(expanded.entries.length, 1119);
  assert.deepEqual(expanded.entries.slice(0, additions.length), additions);
  const prior = new Set(original.entries.map(([word]) => word));
  for (const [word, clue] of additions) {
    assert.ok(!prior.has(word), word);
    assert.ok(getClues(word).includes(clue), word);
  }
  const cutoff = Date.parse(expanded.from);
  assert.equal(londonDay(cutoff - 1), "2026-12-18");
  assert.equal(londonDay(cutoff), expanded.from);
  for (let i = 0; addDays(original.from, i) < expanded.from; i++) {
    const { answer, clue, hint } = puzzleFor(addDays(original.from, i));
    assert.deepEqual(
      [answer, clue, hint],
      original.entries[i % original.entries.length],
    );
  }
  // At launch, even the preceding 373 results must be distinct from the
  // following 746. After that the old rotation resumes at its next entry.
  const recent = Array.from(
    { length: 1119 },
    (_, i) =>
      puzzleFor(addDays(expanded.from, i - original.entries.length)).answer,
  );
  assert.equal(new Set(recent).size, 1119);
  assert.equal(puzzleFor("2029-01-03").answer, "MOUTH");
  assert.deepEqual(puzzleFor("2030-01-11"), puzzleFor(expanded.from));
});

test("the whole current rotation stays aligned with the Mini without same-day answers", () => {
  const active = editions[editions.length - 1];
  assert.equal(puzzles.length % miniGrids.length, 0);
  for (const [i, [word]] of puzzles.entries()) {
    const day = addDays(active.from, i);
    assert.ok(
      !miniFor(day).entries.some(({ answer }) => answer === word),
      day + " " + word,
    );
  }
});

test("each edition has distinct daily clues without repeats or spoilers", () => {
  const words = new Set(getWords());
  for (const [number, { from, entries: puzzles }] of editions.entries()) {
    assert.ok(puzzles.length > 0);
    assert.equal(addDays(from, 0), from);
    if (number > 0) assert.ok(from > editions[number - 1].from);
    const answers = new Set();
    const clues = new Set();
    for (const [word, clue, hint] of puzzles) {
      assert.ok(words.has(word), word);
      assert.match(word, /^[A-Z]{4,6}$/);
      assert.ok(clue.trim() && hint.trim());
      assert.ok(
        ![clue, hint].some((text) => text.toUpperCase().includes(word)),
        word,
      );
      answers.add(word);
      clues.add(clue);
    }
    assert.equal(clues.size, puzzles.length);
    assert.equal(answers.size, puzzles.length);
    const seen = new Set<string>();
    const until = editions[number + 1]?.from;
    for (let index = 0; index < puzzles.length; index++) {
      const day = addDays(from, index);
      if (until && day >= until) break;
      const { answer } = puzzleFor(day);
      assert.ok(!seen.has(answer));
      seen.add(answer);
    }
    if (!until) {
      assert.deepEqual(
        puzzleFor(from),
        puzzleFor(addDays(from, puzzles.length)),
      );
    }
  }
});

test("London rotation survives both clock changes and year end", () => {
  const cases = [
    ["2026-03-29", "2026-03-29T23:00:00Z", "23:00:00"],
    ["2026-10-25", "2026-10-26T00:00:00Z", "25:00:00"],
    ["2026-12-31", "2027-01-01T00:00:00Z", "24:00:00"],
    ["2028-02-29", "2028-03-01T00:00:00Z", "24:00:00"],
  ];
  for (const [day, midnight, duration] of cases) {
    const next = nextMidnight(day);
    assert.equal(next, Date.parse(midnight));
    assert.equal(londonDay(next - 1), day);
    assert.equal(londonDay(next), addDays(day, 1));
    assert.equal(countdown(next - nextMidnight(addDays(day, -1))), duration);
  }
  assert.equal(countdown(1501), "00:00:02");
  assert.equal(countdown(-2), "00:00:00");
});

test("archive accepts only valid past puzzle dates in range", () => {
  const current = "2026-04-15";
  assert.ok(inArchive(addDays(current, -archiveSize), current));
  assert.ok(inArchive(addDays(current, -1), current));
  for (const d of [
    current,
    "2026-04-16",
    addDays(current, -archiveSize - 1),
    "2026-02-30",
    "2026-03-99",
    "not-a-date",
    "",
  ]) {
    assert.equal(inArchive(d, current), false);
  }
});

test("reveal locks blanks only, never hands out a whole solution, and invalid guesses don't count", () => {
  const answer = "BLUE";
  const one = revealLetter(start(answer), answer);
  assert.equal(one.letters, "B???");
  const two = revealLetter({ ...one, letters: "BL?E" }, answer);
  assert.equal(two.letters, answer);
  assert.deepEqual(two.locked, [0, 2]);
  const three = revealLetter(revealLetter(one, answer), answer);
  assert.equal(revealLetter(three, answer).letters, "BLU?");
  assert.equal(checkAnswer(three, answer, true).guesses, 0);
  const wrong = checkAnswer({ ...three, letters: "BLUR" }, answer, true);
  assert.equal(wrong.result, "playing");
  const solved = checkAnswer({ ...wrong, letters: answer }, answer, true);
  assert.equal(solved.guesses, 2);
  assert.equal(solved.result, "solved");
  assert.equal(checkAnswer(solved, answer, true), solved);
});

test("streaks span yesterday, expire after missing a day, and exclude archive and full reveals", () => {
  const solved = checkAnswer(
    { ...start("WORD"), letters: "WORD" },
    "WORD",
    true,
  );
  const plays: Plays = {
    "2026-03-28": solved,
    "2026-03-29": { ...solved, hint: true },
    "2026-03-30": { ...solved, locked: [1] },
    "2026-03-31": { ...solved, onDay: false },
    "2026-04-01": { ...solved, result: "revealed" },
    "2026-04-02": solved,
  };
  assert.deepEqual(dailyStats(plays, "2026-03-30"), {
    solved: 3,
    firstTry: 1,
    best: 3,
    streak: 3,
  });
  assert.equal(dailyStats(plays, "2026-03-31").streak, 3);
  assert.equal(dailyStats(plays, "2026-04-01").streak, 0);
  assert.deepEqual(dailyStats(plays, "2026-04-02"), {
    solved: 5,
    firstTry: 3,
    best: 3,
    streak: 1,
  });
});

test("daily progress restores safely and share text contains no answer", () => {
  const day = "2026-03-29";
  const { answer } = puzzleFor(day);
  const play = checkAnswer({ ...start(answer), letters: answer }, answer, true);
  assert.deepEqual(restore("null"), {});
  assert.deepEqual(restore("{"), {});
  assert.deepEqual(restore(JSON.stringify("a".repeat(120_000))), {});
  assert.deepEqual(
    restore(JSON.stringify({ [day]: { ...play, locked: [0, 0] } })),
    {},
  );
  assert.deepEqual(
    restore(
      JSON.stringify({
        [day]: { ...play, extra: "discard" },
        foo: play,
        "2026-04-09": { ...play, letters: "??", locked: [-1] },
      }),
    ),
    { [day]: play },
  );
  const text = shareText(day, play, "https://example.org");
  assert.equal(text.toUpperCase().includes(answer), false);
  assert.ok(text.includes("1 guess") && text.includes(day));
});
