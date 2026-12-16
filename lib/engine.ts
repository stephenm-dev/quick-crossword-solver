import clues from "../data/clues.json";
import phrases from "../data/phrases.json";
import { enumerationOf, parseEnumeration } from "./enumeration";
import { puzzles } from "./puzzles";

export type SearchQuery = (
  | { mode: "crossword"; clue?: string; enumeration?: string }
  | { mode: "anagram"; letters: string; includeOriginal?: boolean }
  | {
      mode: "finder";
      startsWith?: string;
      endsWith?: string;
      contains?: string;
      excludes?: string;
      required?: string;
      optional?: string;
      double?: boolean;
      noVowels?: boolean;
    }
) & { length?: number; pattern?: string };

export type WordResult = {
  word: string;
  definition?: string;
  match: "clue" | "letters" | "exact" | "shorter";
  reason?: string;
  rare?: boolean;
  variant?: "GB" | "US" | "name";
  blanks?: number[];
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

// Both strings are sorted. Advance through the available letters once, spending
// a blank only when there is no matching letter left in the rack.
function fits(needed: string, available: string, blanks = 0) {
  let index = 0;
  for (const letter of needed) {
    while (index < available.length && available[index] < letter) index++;
    if (available[index] === letter) index++;
    else if (blanks > 0) blanks--;
    else return false;
  }
  return true;
}

// Identify the actual missing positions, taking ordinary tiles first for repeats.
function blankIndices(word: string, rack: string) {
  const indices: number[] = [];
  for (let i = 0; i < word.length; i++) {
    const position = rack.indexOf(word[i]);
    if (position < 0) indices.push(i);
    else rack = rack.slice(0, position) + rack.slice(position + 1);
  }
  return indices;
}

function normalise(text: string) {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const phraseClues = new Map(Object.entries(phrases));
const suggestedPhrases = new Map<string, Set<string>>();
for (const [answer, hints] of phraseClues) {
  for (const hint of hints) {
    const key = normalise(hint);
    const suggestions = suggestedPhrases.get(key) ?? new Set<string>();
    suggestions.add(answer);
    suggestedPhrases.set(key, suggestions);
  }
}

type Evidence = { score: number; reason: string };
function clueScorer(clue: string, hintsByWord: Map<string, string[]>) {
  const keywords = clue
    .split(" ")
    .filter(
      (word) =>
        !/^(a|an|and|or|to|of|in|for|on|the|is|with|from|by|at)$/.test(word),
    );
  const phrase = " " + clue + " ";
  // Avoid treating "not fast" as evidence for FAST.
  const negated =
    keywords.length === 1
      ? new RegExp(
          "\\b(?:not|without|lacking|absence of|opposite of|free of) " +
            keywords[0] +
            "\\b",
        )
      : undefined;
  const evidence = new Map<string, Evidence>();
  for (const [word, hints] of hintsByWord) {
    for (const hint of hints) {
      const text = normalise(hint);
      if (text === clue) {
        evidence.set(word, { score: 1000, reason: "Exact clue match" });
        break;
      }
      const score = 600 - text.length;
      if (
        keywords.length &&
        !negated?.test(text) &&
        score > (evidence.get(word)?.score ?? 0) &&
        keywords.every((term) => (" " + text + " ").includes(" " + term + " "))
      ) {
        evidence.set(word, { score, reason: "Related clue “" + hint + "”" });
      }
    }
  }
  return ([word, , , definition, synonyms]: DictionaryRow):
    Evidence | undefined => {
    const prior = evidence.get(word);
    if (prior?.score === 1000) return prior;
    if (synonyms && ("|" + synonyms + "|").includes("|" + clue + "|"))
      return { score: 850, reason: "Synonym" };
    if (!definition || !keywords.length || word.toLowerCase() === clue)
      return prior;
    const gloss = " " + normalise(definition) + " ";
    if (negated?.test(gloss)) return prior;
    if (gloss === phrase) return { score: 900, reason: "Exact definition" };
    if (prior) return prior;
    if (gloss.includes(phrase))
      return { score: 500 - gloss.length, reason: "Definition match" };
    if (keywords.every((term) => gloss.includes(" " + term + " ")))
      return { score: 250 - gloss.length, reason: "Words in definition" };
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

function patternTest(pattern: string) {
  return new RegExp("^" + pattern.replaceAll("?", ".") + "$");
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
    const test = patternTest(pattern);
    return (groups.get(pattern[position]) ?? []).filter(([word]) =>
      test.test(word),
    );
  }

  anagrams(rack: string, exact: boolean, blanks: number) {
    this.signatures ??= groupRows(this.rows, signature);
    if (exact && !blanks) return this.signatures.get(rack) ?? [];
    const rows: DictionaryRow[] = [];
    for (const [sig, group] of this.signatures) {
      if (fits(sig, rack, blanks)) rows.push(...group);
    }
    return rows;
  }
}

function byInput(query: SearchQuery) {
  const pattern = (query.pattern ?? "").toUpperCase().replace(/[_ ]/g, "?");
  if (!/^[A-Z?]*$/.test(pattern)) return;
  const crossword = query.mode === "crossword" ? query : undefined;
  const printed = parseEnumeration(crossword?.clue ?? "");
  const manual = crossword?.enumeration
    ? parseEnumeration("(" + crossword.enumeration + ")")
    : undefined;
  if (
    printed.error ||
    (manual && !manual.enumeration) ||
    (printed.enumeration &&
      manual &&
      printed.enumeration !== manual.enumeration)
  )
    return;
  const parsed = manual ?? printed;
  const length = parsed.length ?? query.length ?? (pattern.length || undefined);
  if (
    length !== undefined &&
    (!lengths.includes(length) ||
      (query.length !== undefined && query.length !== length) ||
      (pattern && length !== pattern.length))
  )
    return;
  const groups =
    parsed.groups && parsed.groups.length > 1 ? parsed.enumeration : undefined;
  const clue = normalise(printed.clue);
  const finder = query.mode === "finder" ? query : undefined;
  const letters =
    query.mode === "anagram"
      ? query.letters.replace(/\s/g, "").toUpperCase().replaceAll("_", "?")
      : "";
  const blanks = letters.split("?").length - 1;
  if (
    query.mode === "anagram" &&
    (!/^[A-Z?]{2,20}$/.test(letters) || blanks > 2)
  )
    return;
  const start = finder?.startsWith?.toUpperCase() ?? "";
  const end = finder?.endsWith?.toUpperCase() ?? "";
  const part = finder?.contains?.toUpperCase() ?? "";
  const excluded =
    (finder?.excludes?.toUpperCase() ?? "") + (finder?.noVowels ? "AEIOU" : "");
  const required = signature(finder?.required?.toUpperCase() ?? "");
  const optional = finder?.optional?.toUpperCase() ?? "";
  const filters = start + end + part + excluded + required + optional;
  if (
    !/^[A-Z]*$/.test(filters) ||
    (!length && !clue && !filters && !letters && !finder?.double)
  )
    return;
  const pool = letters || (optional ? required + optional : "");
  const rack = signature(pool.replaceAll("?", ""));
  const capacity = rack.length + blanks;
  const min = Math.max(start.length, end.length, part.length, required.length);
  const sizes = lengths.filter(
    (n) =>
      (!length || n === length) && n >= min && (!capacity || n <= capacity),
  );
  const banned = new Set(excluded);
  const crossingLetters =
    capacity && pattern ? patternTest(pattern) : undefined;
  const accepts = (word: string) => {
    if (!word.startsWith(start) || !word.endsWith(end) || !word.includes(part))
      return false;
    if (finder?.double && !/([A-Z])\1/.test(word)) return false;
    if (excluded && [...word].some((letter) => banned.has(letter)))
      return false;
    if (crossingLetters && !crossingLetters.test(word)) return false;
    return !required || fits(required, signature(word));
  };
  return {
    pattern,
    sizes,
    letters,
    rack,
    blanks,
    capacity,
    accepts,
    clue,
    groups,
    length,
  };
}

type Scored = { result: WordResult; score: number };
function resultFor(
  row: DictionaryRow,
  match: WordResult["match"],
  locale: Locale,
  score: number,
  reason?: string,
): Scored {
  const [word, frequency, variant, definition] = row;
  const result: WordResult = { word, match };
  if (definition) result.definition = definition;
  if (reason) result.reason = reason;
  if (variant) result.variant = variant;
  // Bands 60 and 70 have scores below 300, independently of spelling preference.
  if (frequency < 300 && variant !== "name") result.rare = true;
  return { result, score: score * 1000 + frequencyRank(row, locale) };
}

// Local custom engines may opt into the full phrase file with a second loader.
// The small reviewed phrase list always remains available to test fixtures.
export function createSearchEngine(
  load: (length: number) => Promise<DictionaryRow[]>,
  loadPhrases: () => Promise<DictionaryRow[]> = async () =>
    [...phraseClues.keys()].map((word) => [word, 600]),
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
  let phraseIndex: Promise<Map<string, DictionaryRow[]>> | undefined;
  function phraseBuckets() {
    return (phraseIndex ??= loadPhrases()
      .then((rows) => groupRows(rows, enumerationOf))
      .catch((error) => {
        phraseIndex = undefined;
        throw error;
      }));
  }

  return async function searchWords(
    query: SearchQuery,
    locale: Locale = "en-GB",
  ): Promise<WordResult[]> {
    const input = byInput(query);
    if (!input) return [];
    const {
      pattern,
      sizes,
      letters,
      rack,
      blanks,
      capacity,
      accepts,
      clue,
      groups,
      length,
    } = input;
    const allowLetters = !clue || /[A-Z]/.test(pattern);
    const ranked: Scored[] = [];
    const suggestions =
      clue && !length ? suggestedPhrases.get(clue) : undefined;
    const [buckets, byEnumeration] = await Promise.all([
      Promise.all(groups ? [] : sizes.map(bucket)),
      groups || suggestions ? phraseBuckets() : undefined,
    ]);
    if (byEnumeration) {
      // Word boundaries are part of the answer. Only compare crossing letters
      // after the enumeration has matched every separator and group length.
      const scorePhrase = clue ? clueScorer(clue, phraseClues) : undefined;
      const keys = groups
        ? [groups]
        : new Set(Array.from(suggestions ?? [], enumerationOf));
      const test = pattern ? patternTest(pattern) : undefined;
      for (const key of keys) {
        for (const row of byEnumeration.get(key) ?? []) {
          const word = row[0];
          if (suggestions && !suggestions.has(word)) continue;
          if (test && !test.test(word.replace(/[ -]/g, ""))) continue;
          const evidence = scorePhrase?.(row);
          if (!evidence && !allowLetters) continue;
          ranked.push(
            resultFor(
              row,
              evidence ? "clue" : "letters",
              locale,
              evidence?.score ?? 0,
              evidence?.reason,
            ),
          );
        }
      }
    }

    const scoreClue = clue && !groups ? clueScorer(clue, editorial) : undefined;
    for (const [i, index] of buckets.entries()) {
      const exact = sizes[i] === capacity;
      const rows = capacity
        ? index.anagrams(rack, exact, blanks)
        : index.matching(pattern);
      for (const row of rows) {
        const [word, , variant] = row;
        if (variant === "name" && query.mode !== "crossword") continue;
        if (
          query.mode === "anagram" &&
          !query.includeOriginal &&
          letters === word
        )
          continue;
        if (!accepts(word)) continue;
        const evidence = scoreClue?.(row);
        if (!evidence && !allowLetters) continue;
        const match = letters
          ? exact
            ? "exact"
            : "shorter"
          : evidence
            ? "clue"
            : "letters";
        const score = letters ? word.length : (evidence?.score ?? 0);
        const hit = resultFor(row, match, locale, score, evidence?.reason);
        if (blanks) {
          const indices = blankIndices(word, rack);
          if (indices.length) hit.result.blanks = indices;
        }
        ranked.push(hit);
      }
    }
    ranked.sort(
      (a, b) =>
        b.score - a.score || a.result.word.localeCompare(b.result.word, "en"),
    );
    return ranked.map(({ result }) => result);
  };
}

async function fetchRows(key: number | string): Promise<DictionaryRow[]> {
  const response = await fetch(`/dictionary/${key}.json`);
  if (!response.ok)
    throw new Error(
      "Dictionary unavailable. Check your connection and try again.",
    );
  const { rows } = await response.json();
  if (!Array.isArray(rows) || !rows.length)
    throw new Error("This dictionary file could not be read.");
  return rows;
}

export const searchWords = createSearchEngine(fetchRows, () =>
  fetchRows("phrases"),
);
