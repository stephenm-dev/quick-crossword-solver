import assert from "node:assert/strict";
import test from "node:test";
import { addDays, checkAnswer, londonDay, puzzleFor } from "../lib/daily";
import { miniGrids } from "../lib/mini-grids";
import {
  adjacentCell,
  checkMini,
  gridMistakes,
  miniFor,
  miniScore,
  resumeMini,
  revealCell,
} from "../lib/mini";
import {
  monday,
  resumeWeekly,
  weeklyCount,
  weeklyFor,
  weeklyScore,
} from "../lib/weekly";
import { readDictionary } from "../lib/dictionary";

const words = new Set(
  [3, 4, 5, 6].flatMap((size) => readDictionary(size).map((row) => row[0])),
);
const today = "2026-12-16";

test("all 373 unique Mini grids intersect, use dictionary words and avoid daily spoilers", () => {
  const seen = new Set<string>();
  assert.equal(miniGrids.length, 373);
  for (let i = 0; i < miniGrids.length; i++) {
    const day = addDays("2025-01-01", i);
    const { entries, solution } = miniFor(day);
    assert.match(solution, /^[A-Z#]{25}$/);
    assert.equal(solution.replaceAll("#", "").length, 21);
    const group = entries.map((item) => item.answer);
    assert.equal(new Set(group).size, 6);
    assert.ok(!group.includes(puzzleFor(day).answer));
    seen.add(group.sort().join(" "));
    for (const entry of entries) {
      assert.ok(words.has(entry.answer), entry.answer);
      assert.ok(entry.clue?.trim());
      assert.equal(entry.cells.map((i) => solution[i]).join(""), entry.answer);
    }
  }
  assert.equal(seen.size, miniGrids.length);
});

test("Mini navigation skips blocks and checks only the entered letters", () => {
  const mini = miniFor(today);
  const empty = resumeMini(mini, null);
  assert.equal(adjacentCell(5, 1), 7);
  assert.equal(adjacentCell(4, 1), 4);
  assert.equal(adjacentCell(11, -5), 1);
  assert.equal(adjacentCell(24, 5), 24);
  assert.deepEqual(gridMistakes(mini, empty), []);
  const shown = revealCell(mini, empty, 0);
  assert.equal(shown.letters[0], mini.solution[0]);
  assert.deepEqual(shown.shown, [0]);
  assert.equal(revealCell(mini, shown, 0), shown);
  assert.equal(revealCell(mini, shown, 6), shown);
  const incorrect = {
    ...shown,
    letters:
      shown.letters.slice(0, 1) +
      (mini.solution[1] === "Z" ? "A" : "Z") +
      shown.letters.slice(2),
  };
  assert.deepEqual(gridMistakes(mini, incorrect), [1]);
  const checked = checkMini(mini, incorrect);
  assert.equal(checked.solved, false);
  assert.equal(resumeMini(mini, checked), checked);
  const solved = checkMini(mini, { ...checked, letters: mini.solution });
  assert.ok(solved.solved);
  assert.equal(solved.checks, 2);
  for (const { answer } of mini.entries)
    assert.ok(!miniScore(solved).toUpperCase().includes(answer));
  assert.deepEqual(resumeMini(mini, { ...solved, letters: "???" }), empty);
  assert.deepEqual(resumeMini(mini, { ...solved, day: "2026-12-15" }), empty);
  assert.equal(checkMini(mini, solved), solved);
});

test("every week contains three different solvable clues with valid checks, anagrams and cryptic explanations", () => {
  assert.equal(weeklyCount, 52);
  const seen = new Set<string>();
  for (let i = 0; i < weeklyCount; i++) {
    const day = addDays("2025-01-06", 7 * i);
    const rounds = weeklyFor(day);
    const answers = rounds.map((q) => q.answer);
    assert.equal(new Set(answers).size, 3);
    assert.equal(rounds[1].rack, answers[1].split("").sort().join(""));
    assert.notEqual(rounds[1].rack, answers[1]);
    assert.ok(rounds[2].explanation?.includes(answers[2]));
    const cryptic = rounds[2];
    if (cryptic.explanation?.includes(" hides "))
      assert.ok(
        cryptic.clue
          .replace(/[^a-z]/gi, "")
          .toUpperCase()
          .includes(cryptic.answer),
      );
    seen.add(answers.join(" "));
    for (const { clue, hint, answer } of rounds) {
      assert.ok(clue && hint);
      assert.ok(words.has(answer), answer);
      assert.ok(answer.length >= 3 && answer.length <= 6);
    }
  }
  assert.equal(seen.size, 52);
});

test("weekly rounds reset on UK Mondays and scores contain no solutions", () => {
  assert.equal(
    monday(londonDay(Date.parse("2026-03-29T22:59:59Z"))),
    "2026-03-23",
  );
  assert.equal(
    monday(londonDay(Date.parse("2026-03-29T23:00:00Z"))),
    "2026-03-30",
  );
  assert.equal(monday("2027-01-01"), "2026-12-28");
  const progress = resumeWeekly(today, null);
  const clues = weeklyFor(today);
  progress.rounds = progress.rounds.map((round, i) =>
    checkAnswer({ ...round, letters: clues[i].answer }, clues[i].answer, false),
  );
  assert.deepEqual(resumeWeekly("2026-12-20", progress), progress);
  assert.deepEqual(
    resumeWeekly("2026-12-21", progress),
    resumeWeekly("2026-12-21", null),
  );
  for (const { answer } of clues)
    assert.ok(!weeklyScore(progress).toUpperCase().includes(answer));
});
