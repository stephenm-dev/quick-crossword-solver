import { brand } from "./brand";
import { editions } from "./puzzles";

const dayMs = 86_400_000;
const london = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function londonDay(time: number): string {
  const [date, month, year] = london.format(time).split("/");
  return [year, month, date].join("-");
}

// These are calendar operations on ISO dates, not 24-hour shifts in local time.
export function addDays(day: string, delta: number): string {
  return new Date(Date.parse(day) + delta * dayMs).toISOString().slice(0, 10);
}

export function nextMidnight(day: string): number {
  // UK midnight falls at 00:00 UTC in winter or at 23:00 UTC during BST.
  // Check the offset at the boundary to handle both clock-change Sundays.
  const utc = Date.parse(day) + dayMs;
  const bst = utc - 3_600_000;
  return londonDay(bst) === day ? utc : bst;
}

export function countdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60]
    .map((value) => String(value).padStart(2, "0"))
    .join(":");
}

export const archiveSize = 90;

export function inArchive(day: string, today: string): boolean {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    Number.isFinite(Date.parse(day)) &&
    day >= addDays(today, -archiveSize) &&
    day < today &&
    addDays(day, 0) === day
  );
}

export function puzzleFor(day: string) {
  const { from, entries } =
    editions.findLast((edition) => day >= edition.from) ?? editions[0];
  const index = Math.floor((Date.parse(day) - Date.parse(from)) / dayMs);
  const [answer, clue, hint] =
    entries[((index % entries.length) + entries.length) % entries.length];
  return { answer, clue, hint };
}

export const dailyKey = "cluefold.daily.v1";

export type Play = {
  letters: string;
  hint: boolean;
  locked: number[];
  guesses: number;
  result: "playing" | "solved" | "revealed";
  onDay: boolean;
};

export type Plays = Record<string, Play>;

export function start(answer: string): Play {
  return {
    letters: "?".repeat(answer.length),
    hint: false,
    locked: [],
    guesses: 0,
    result: "playing",
    onDay: false,
  };
}

export function restore(text: string | null): Plays {
  // More than 30 years of daily progress fits within this bound.
  if (!text || text.length > 2_000_000) return {};
  try {
    const decoded = JSON.parse(text);
    if (!decoded || typeof decoded !== "object" || Array.isArray(decoded))
      return {};
    const plays: Plays = {};
    for (const [day, play] of Object.entries<Play>(decoded)) {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        !Number.isFinite(Date.parse(day)) ||
        addDays(day, 0) !== day ||
        !play
      )
        continue;
      const { answer } = puzzleFor(day);
      if (
        typeof play.letters === "string" &&
        play.letters.length === answer.length &&
        /^[A-Z?]+$/.test(play.letters) &&
        (play.result === "playing" ||
          (["solved", "revealed"].includes(play.result) &&
            play.letters === answer)) &&
        Number.isSafeInteger(play.guesses) &&
        play.guesses >= 0 &&
        typeof play.hint === "boolean" &&
        typeof play.onDay === "boolean" &&
        Array.isArray(play.locked) &&
        play.locked.length < answer.length &&
        new Set(play.locked).size === play.locked.length &&
        play.locked.every(
          (i) =>
            Number.isInteger(i) &&
            i >= 0 &&
            i < answer.length &&
            play.letters[i] === answer[i],
        )
      ) {
        const { letters, hint, locked, guesses, result, onDay } = play;
        plays[day] = { letters, hint, locked, guesses, result, onDay };
      }
    }
    return plays;
  } catch {
    return {};
  }
}

export function revealLetter(play: Play, answer: string): Play {
  if (play.result !== "playing") return play;
  const index = play.letters.indexOf("?");
  if (index < 0 || play.locked.length >= answer.length - 1) return play;
  const letters =
    play.letters.slice(0, index) +
    answer[index] +
    play.letters.slice(index + 1);
  return { ...play, letters, locked: [...play.locked, index] };
}

export function checkAnswer(play: Play, answer: string, onDay: boolean): Play {
  if (play.result !== "playing" || play.letters.includes("?")) return play;
  return {
    ...play,
    guesses: play.guesses + 1,
    result: play.letters === answer ? "solved" : "playing",
    onDay: onDay && play.letters === answer,
  };
}

export function dailyStats(plays: Plays, today: string) {
  const days = Object.keys(plays)
    .filter((day) => day <= today)
    .sort();
  let solved = 0,
    best = 0,
    run = 0,
    firstTry = 0;
  let last: string | undefined;
  for (const day of days) {
    const play = plays[day];
    if (play.result !== "solved") continue;
    solved++;
    if (play.guesses === 1 && !play.hint && !play.locked.length) firstTry++;
    if (play.onDay) {
      run = last && addDays(last, 1) === day ? run + 1 : 1;
      best = Math.max(run, best);
      last = day;
    }
  }
  const streak = last && last >= addDays(today, -1) ? run : 0;
  return { solved, best, streak, firstTry };
}

export function shareText(day: string, play: Play, origin: string) {
  const score =
    play.result === "revealed"
      ? "Answer revealed"
      : `Solved in ${play.guesses} ${play.guesses === 1 ? "guess" : "guesses"}`;
  const squares = Array.from(play.letters, (_, i) =>
    play.locked.includes(i) ? "🟨" : "🟪",
  ).join("");
  return [
    `${brand} Daily Puzzle · ${day}`,
    score,
    squares + (play.hint ? " 💡" : ""),
    origin + "/daily-crossword",
  ].join("\n");
}
