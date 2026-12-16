import clues from "../data/clues.json";
import { puzzles } from "./puzzles";

export type SearchQuery = (
  | { mode: "crossword"; clue?: string; pattern?: string }
  | { mode: "anagram"; letters: string }
  | {
      mode: "finder";
      startsWith?: string;
      endsWith?: string;
      contains?: string;
      excludes?: string;
      pattern?: string;
      required?: string;
      optional?: string;
    }
) & { length?: number };

export type WordResult = {
  word: string;
  definition?: string;
  match: "clue" | "letters" | "exact" | "shorter";
};

type Locale = "en-GB" | "en-US";
export type DictionaryRow = [
  word: string,
  frequency: number,
  variant?: "GB" | "US" | "name" | "",
  definition?: string,
  synonyms?: string,
];

export const lengths = Array.from({ length: 19 }, (_, i) => i + 2);
export const editorial = new Map<string, string[]>(Object.entries(clues));
for (const [answer, clue] of puzzles) {
  const examples = editorial.get(answer) ?? [];
  if (!examples.includes(clue)) editorial.set(answer, [...examples, clue]);
}

// WordNet tag counts contribute at most 49 points. A dialect preference wins
// between otherwise equally common variants, without hiding either spelling.
export function frequencyRank(row: DictionaryRow, locale: Locale) {
  if (row[2] === "name") return row[1] - 250;
  return row[1] - (row[2] && !locale.endsWith(row[2]) ? 60 : 0);
}

function signature(word: string) {
  return word.split("").sort().join("");
}

// Sorted letters allow a linear multiset check, including repeated characters.
function fits(needed: string, available: string) {
  let index = 0;
  for (let i = 0; i < needed.length; i++) {
    index = available.indexOf(needed[i], index) + 1;
    if (!index) return false;
  }
  return true;
}

function normalise(text: string) {
  return text
    .toLowerCase()
    .replace(/\(\d+\)\s*$/, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function clueScorer(clue: string) {
  const keywords = clue
    .split(" ")
    .filter(
      (word) =>
        !/^(a|an|and|or|to|of|in|for|on|the|is|with|from|by|at)$/.test(word),
    );
  const phrase = " " + clue + " ";
  // For one-word queries avoid treating "not fast" as evidence for FAST.
  const negated =
    keywords.length === 1
      ? new RegExp(
          "\\b(?:not|without|lacking|absence of|opposite of|free of) " +
            keywords[0] +
            "\\b",
        )
      : undefined;
  const scores = new Map<string, number>();
  for (const [word, hints] of editorial) {
    let score = 0;
    for (const hint of hints) {
      const text = normalise(hint);
      if (text === clue) score = 1000;
      else if (
        keywords.length &&
        !negated?.test(text) &&
        keywords.every((term) => (" " + text + " ").includes(" " + term + " "))
      ) {
        score = Math.max(score, 600 - text.length);
      }
    }
    if (score) scores.set(word, score);
  }

  return ([word, , , definition, synonyms]: DictionaryRow) => {
    const score = scores.get(word) ?? 0;
    if (score === 1000 || !definition) return score;
    if (synonyms && ("|" + synonyms + "|").includes("|" + clue + "|"))
      return 850;
    if (!keywords.length || word.toLowerCase() === clue) return score;
    const gloss = " " + normalise(definition) + " ";
    if (negated?.test(gloss)) return score;
    if (gloss === phrase) return 900;
    if (gloss.includes(phrase)) return Math.max(score, 500 - gloss.length);
    if (keywords.every((term) => gloss.includes(" " + term + " "))) {
      return Math.max(score, 250 - gloss.length);
    }
    return score;
  };
}

function groupRows(rows: DictionaryRow[], key: (word: string) => string) {
  const map = new Map<string, DictionaryRow[]>();
  for (const row of rows) {
    const value = key(row[0]);
    const group = map.get(value);
    if (group) group.push(row);
    else map.set(value, [row]);
  }
  return map;
}

// Construct positional and signature indexes lazily, per requested length.
class Bucket {
  private readonly positions = new Map<number, Map<string, DictionaryRow[]>>();
  private signatures?: Map<string, DictionaryRow[]>;
  constructor(readonly rows: DictionaryRow[]) {}

  matching(pattern: string) {
    const position = pattern.search(/[A-Z]/);
    if (position < 0) return this.rows;
    let groups = this.positions.get(position);
    if (!groups) {
      groups = groupRows(this.rows, (word) => word[position]);
      this.positions.set(position, groups);
    }
    const test = new RegExp("^" + pattern.replaceAll("?", ".") + "$");
    return (groups.get(pattern[position]) ?? []).filter(([word]) =>
      test.test(word),
    );
  }

  anagrams(rack: string, exact: boolean) {
    this.signatures ??= groupRows(this.rows, signature);
    if (exact) return this.signatures.get(rack) ?? [];
    const rows: DictionaryRow[] = [];
    for (const [sig, group] of this.signatures) {
      if (fits(sig, rack)) rows.push(...group);
    }
    return rows;
  }
}

function byInput(query: SearchQuery) {
  const pattern =
    query.mode === "anagram"
      ? ""
      : (query.pattern ?? "").toUpperCase().replace(/[_ ]/g, "?");
  if (!/^[A-Z?]*$/.test(pattern)) return;
  const length = query.length ?? (pattern.length || undefined);
  if (
    length !== undefined &&
    (!lengths.includes(length) || (pattern && length !== pattern.length))
  )
    return;

  const clue = query.mode === "crossword" ? normalise(query.clue ?? "") : "";
  const finder = query.mode === "finder" ? query : undefined;
  const letters =
    query.mode === "anagram"
      ? query.letters.replace(/\s/g, "").toUpperCase()
      : "";
  const start = finder?.startsWith?.toUpperCase() ?? "";
  const end = finder?.endsWith?.toUpperCase() ?? "";
  const part = finder?.contains?.toUpperCase() ?? "";
  const excluded = finder?.excludes?.toUpperCase() ?? "";
  const required = signature(finder?.required?.toUpperCase() ?? "");
  const optional = finder?.optional?.toUpperCase() ?? "";
  const filters = letters + start + end + part + excluded + required + optional;
  if (!/^[A-Z]*$/.test(filters) || (!length && !clue && !filters)) return;
  if (query.mode === "anagram" && (letters.length < 2 || letters.length > 20))
    return;
  const rack = signature(letters || (optional && required + optional));
  const min = Math.max(start.length, end.length, part.length, required.length);
  const sizes = lengths.filter(
    (n) => (!length || n === length) && n >= min && (!rack || n <= rack.length),
  );
  const scoreClue = clue && clueScorer(clue);
  const allowLetters = !clue || /[A-Z]/.test(pattern);
  const banned = new Set(excluded);
  const accepts = (word: string) => {
    if (!word.startsWith(start) || !word.endsWith(end) || !word.includes(part))
      return false;
    if (excluded && [...word].some((letter) => banned.has(letter)))
      return false;
    return !required || fits(required, signature(word));
  };
  return { pattern, sizes, letters, rack, accepts, scoreClue, allowLetters };
}

export function createSearchEngine(
  load: (length: number) => Promise<DictionaryRow[]>,
) {
  const cache = new Map<number, Promise<Bucket>>();
  function bucket(length: number) {
    let task = cache.get(length);
    if (!task) {
      task = load(length)
        .then((rows) => new Bucket(rows))
        .catch((error) => {
          cache.delete(length);
          throw error;
        });
      cache.set(length, task);
    }
    return task;
  }

  return async function searchWords(
    query: SearchQuery,
    locale: Locale = "en-GB",
  ): Promise<WordResult[]> {
    const input = byInput(query);
    if (!input) return [];
    const { pattern, sizes, letters, rack, accepts, scoreClue, allowLetters } =
      input;
    const buckets = await Promise.all(sizes.map(bucket));
    const ranked: { result: WordResult; score: number }[] = [];
    for (const [i, index] of buckets.entries()) {
      const exact = sizes[i] === rack.length;
      const rows = rack ? index.anagrams(rack, exact) : index.matching(pattern);
      for (const row of rows) {
        const [word, , variant, definition] = row;
        if (variant === "name" && query.mode !== "crossword") continue;
        if (letters === word || !accepts(word)) continue;
        if (
          rack &&
          pattern &&
          [...pattern].some((c, j) => c !== "?" && c !== word[j])
        )
          continue;
        const relevance = scoreClue ? scoreClue(row) : 0;
        if (!relevance && !allowLetters) continue;
        const match = letters
          ? exact
            ? "exact"
            : "shorter"
          : relevance
            ? "clue"
            : "letters";
        const score =
          (relevance + (letters ? word.length : 0)) * 1000 +
          frequencyRank(row, locale);
        ranked.push({
          result: { word, definition: definition || undefined, match },
          score,
        });
      }
    }
    ranked.sort(
      (a, b) =>
        b.score - a.score || a.result.word.localeCompare(b.result.word, "en"),
    );
    return ranked.map(({ result }) => result);
  };
}

export const searchWords = createSearchEngine(async (length) => {
  const response = await fetch(`/dictionary/${length}.json`);
  if (!response.ok)
    throw new Error(
      "Dictionary unavailable. Check your connection and try again.",
    );
  const { rows } = await response.json();
  if (!Array.isArray(rows) || !rows.length)
    throw new Error("This dictionary file could not be read.");
  return rows;
});
