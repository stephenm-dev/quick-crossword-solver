import { brand } from "./brand";
import { editions } from "./puzzles";
import { extraClues, miniGrids } from "./mini-grids";

// Freeze the original clue choices, including the Mini-specific alternatives.
const clues = new Map(
  editions[0].entries.map(([answer, clue]) => [answer, clue]),
);
export const miniSlots = [
  { number: 1, direction: "Across", cells: [0, 1, 2, 3, 4] },
  { number: 4, direction: "Across", cells: [10, 11, 12, 13, 14] },
  { number: 5, direction: "Across", cells: [20, 21, 22, 23, 24] },
  { number: 1, direction: "Down", cells: [0, 5, 10, 15, 20] },
  { number: 2, direction: "Down", cells: [2, 7, 12, 17, 22] },
  { number: 3, direction: "Down", cells: [4, 9, 14, 19, 24] },
];

export function miniFor(day: string) {
  const offset = (Date.parse(day) - Date.UTC(2025, 0, 1)) / 86400000;
  const index =
    ((offset % miniGrids.length) + miniGrids.length) % miniGrids.length;
  const answers = miniGrids[index].split(" ");
  const solution = Array<string>(25).fill("#");
  const entries = miniSlots.map((slot, i) => {
    const answer = answers[i];
    slot.cells.forEach((cell, j) => {
      solution[cell] = answer[j];
    });
    return { ...slot, answer, clue: clues.get(answer) ?? extraClues[answer] };
  });
  return { day, entries, solution: solution.join("") };
}

export type Mini = ReturnType<typeof miniFor>;
export type MiniProgress = {
  day: string;
  letters: string;
  shown: number[];
  checks: number;
  solved: boolean;
};

export function resumeMini(
  mini: Mini,
  value: MiniProgress | null,
): MiniProgress {
  if (
    value?.day === mini.day &&
    typeof value.letters === "string" &&
    /^[A-Z?#]{25}$/.test(value.letters) &&
    Array.from(value.letters).every(
      (letter, i) => (letter === "#") === (mini.solution[i] === "#"),
    ) &&
    Number.isSafeInteger(value.checks) &&
    value.checks >= 0 &&
    Array.isArray(value.shown) &&
    value.shown.every(
      (i) =>
        Number.isInteger(i) &&
        i >= 0 &&
        i < 25 &&
        mini.solution[i] !== "#" &&
        mini.solution[i] === value.letters[i],
    ) &&
    typeof value.solved === "boolean" &&
    (!value.solved || value.letters === mini.solution)
  )
    return value;
  return {
    day: mini.day,
    letters: mini.solution.replace(/[A-Z]/g, "?"),
    shown: [],
    checks: 0,
    solved: false,
  };
}

export function revealCell(
  mini: Mini,
  play: MiniProgress,
  cell: number,
): MiniProgress {
  if (
    play.solved ||
    !Number.isInteger(cell) ||
    cell < 0 ||
    cell >= 25 ||
    mini.solution[cell] === "#" ||
    play.shown.includes(cell) ||
    play.shown.length >= 20
  )
    return play;
  const chars = play.letters.split("");
  chars[cell] = mini.solution[cell];
  return { ...play, letters: chars.join(""), shown: [...play.shown, cell] };
}

export function gridMistakes(mini: Mini, play: MiniProgress) {
  return Array.from(play.letters).flatMap((letter, i) =>
    letter !== "?" && letter !== mini.solution[i] ? [i] : [],
  );
}

export function checkMini(mini: Mini, play: MiniProgress): MiniProgress {
  if (play.solved) return play;
  return {
    ...play,
    checks: play.checks + 1,
    solved: play.letters === mini.solution,
  };
}

// Horizontal arrows stay on their row. Vertical arrows stay on their column.
export function adjacentCell(cell: number, delta: number) {
  for (let next = cell + delta; next >= 0 && next < 25; next += delta) {
    if (Math.abs(delta) === 1 && Math.floor(next / 5) !== Math.floor(cell / 5))
      break;
    if (miniSlots.some((slot) => slot.cells.includes(next))) return next;
  }
  return cell;
}

export function miniScore(play: MiniProgress) {
  return [
    `${brand} Mini · ${play.day}`,
    play.checks +
      " " +
      (play.checks === 1 ? "check" : "checks") +
      " · " +
      play.shown.length +
      " revealed",
    ...Array.from({ length: 5 }, (_, row) =>
      Array.from(play.letters.slice(5 * row, 5 * row + 5), (letter, i) =>
        letter === "#" ? "⬛" : play.shown.includes(5 * row + i) ? "🟨" : "🟪",
      ).join(""),
    ),
  ].join("\n");
}
