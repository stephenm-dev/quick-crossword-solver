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
import { editions } from "../lib/puzzles";
import { getWords } from "../lib/dictionary";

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
  assert.deepEqual(
    restore(
      JSON.stringify({
        [day]: play,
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
