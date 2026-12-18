import { brand } from "./brand";
import type { DictionaryRow, WordResult } from "./engine";
import { frequencyRank, editorial, lengths } from "./engine";
import { analyseClue } from "./extraClues";
import { parseEnumeration } from "./enumeration";

type Load = (n: number) => Promise<DictionaryRow[]>;
export type Dialect = "en-GB" | "en-US";
export type ExtraQuery =
  | { mode: "code"; codes: number[]; key: Record<number, string> }
  | { mode: "wheel"; letters: string; minimum: number; repeat: boolean }
  | { mode: "synonyms" | "rhymes"; word: string }
  | { mode: "cryptic"; clue: string; pattern: string };
export type ExtraOutcome = {
  results: WordResult[];
  feedback?: string;
  anagrams?: string[];
};
export type ExtraRequest = { id: number; query: ExtraQuery; locale: Dialect };
export type ExtraResponse = {
  id: number;
  outcome?: ExtraOutcome;
  error?: string;
};

const validCode = /^([1-9]|1[0-9]|2[0-6])$/;

export function parseNumbers(text: string) {
  const digits = text.trim().split(/[\s,.-]+/);
  if (
    digits.length < 2 ||
    digits.length > 20 ||
    digits.some((n) => !validCode.test(n))
  )
    return [];
  return digits.map(Number);
}

export function readKey(text: string): {
  key: Record<number, string>;
  error?: string;
} {
  const key: Record<number, string> = {};
  const invalid = {
    key: {},
    error: "Use a number from 1 to 26 and one letter, for example 3=A, 7=R.",
  };
  if (!text.trim()) return { key };
  for (const pair of text
    .toUpperCase()
    .trim()
    .replace(/\s*[:=]\s*/g, "=")
    .split(/[\s,;]+/)) {
    const match = /^([1-9]|1[0-9]|2[0-6])=([A-Z])$/.exec(pair);
    if (!match) return invalid;
    const code = +match[1],
      letter = match[2];
    if (key[code] === letter) continue;
    if (key[code])
      return {
        key: {},
        error:
          "Each number must have just one letter. Check number " + code + ".",
      };
    if (Object.values(key).includes(letter))
      return {
        key: {},
        error:
          "Two numbers use " + letter + ". Each letter has its own number.",
      };
    key[code] = letter;
  }
  return { key };
}

export function keyForWord(
  codes: number[],
  word: string,
  key: Record<number, string>,
) {
  const updated = { ...key };
  codes.forEach((n, i) => {
    updated[n] = word[i];
  });
  return Object.entries(updated)
    .map(([n, l]) => n + "=" + l)
    .join(", ");
}

// A code and its plaintext letter must map both ways, including known codes elsewhere.
export function matchesCode(
  word: string,
  codes: number[],
  key: Record<number, string>,
) {
  if (word.length !== codes.length) return false;
  const used = new Set(Object.values(key));
  const assignments = new Map<number, string>();
  for (const [i, n] of codes.entries()) {
    const known = key[n] ?? assignments.get(n);
    if (known) {
      if (known !== word[i]) return false;
    } else {
      if (used.has(word[i])) return false;
      assignments.set(n, word[i]);
      used.add(word[i]);
    }
  }
  return true;
}

export function wheelFits(word: string, letters: string, repeat: boolean) {
  if (!word.includes(letters[0])) return false;
  let available = letters;
  for (const char of word) {
    const i = available.indexOf(char);
    if (i < 0) return false;
    if (!repeat) available = available.slice(0, i) + available.slice(i + 1);
  }
  return true;
}

function entry(row: DictionaryRow, reason?: string): WordResult {
  const [word, , variant, definition] = row;
  return {
    word,
    definition: definition || undefined,
    match: "letters",
    reason,
    variant: variant || undefined,
  };
}
function compare(locale: Dialect) {
  return (a: DictionaryRow, b: DictionaryRow) =>
    frequencyRank(b, locale) - frequencyRank(a, locale) ||
    a[0].localeCompare(b[0], "en");
}
function groupIndex(groups: string[]) {
  const index = new Map<string, string[][]>();
  for (const group of groups) {
    const words = group.split(" ");
    for (const word of words) {
      const variants = index.get(word) ?? [];
      variants.push(words);
      index.set(word, variants);
    }
  }
  return index;
}

// Extra near-synonyms in their common puzzle senses, kept separate from WordNet.
const similar = [
  "HAPPY GLAD CHEERFUL MERRY JOYFUL PLEASED DELIGHTED",
  "UNHAPPY SAD MISERABLE SORROWFUL GLUM",
  "FAST QUICK RAPID SPEEDY SWIFT",
  "SLOW UNHURRIED LEISURELY",
  "GOOD FINE EXCELLENT GREAT",
  "BAD POOR TERRIBLE AWFUL",
  "BIG HUGE LARGE ENORMOUS VAST GIANT",
  "SMALL LITTLE TINY MINUTE",
  "BEAUTIFUL LOVELY PRETTY GORGEOUS ATTRACTIVE",
  "BEGIN START COMMENCE",
  "END FINISH CONCLUDE",
  "CALM STILL TRANQUIL PEACEFUL SERENE",
  "QUIET SILENT HUSHED SOUNDLESS",
  "BRAVE BOLD COURAGEOUS FEARLESS",
  "BRIGHT RADIANT LUMINOUS SHINING",
  "COLOUR COLOR HUE SHADE TINT",
  "COLD CHILLY COOL FROSTY",
  "EASY SIMPLE STRAIGHTFORWARD",
  "DIFFICULT HARD TOUGH TRICKY",
  "CROSS ANGRY ANNOYED IRRITATED",
  "WALK STROLL WANDER RAMBLE",
  "CLEVER SMART INTELLIGENT BRIGHT",
  "ANSWER REPLY RESPONSE",
  "OLD ANCIENT AGED",
  "LOVE ADORE CHERISH",
  "SHUT CLOSE SEAL",
  "LOOK SEE WATCH OBSERVE",
].map((line) => line.split(" "));

async function lookupWords(words: Set<string>, load: Load) {
  const lengths = new Set([...words].map((w) => w.length));
  const batches = await Promise.all(
    [...lengths].filter((n) => n >= 2 && n <= 20).map(load),
  );
  return batches.flatMap((rows) =>
    rows.filter((r) => r[2] !== "name" && words.has(r[0])),
  );
}

function crypticCandidates(
  clue: string,
  length: number,
  rows: DictionaryRow[],
  pattern: string,
): ExtraOutcome {
  const cues = analyseClue(clue);
  const joins = (text: string) => text.toUpperCase().replace(/[^A-Z]/g, "");
  const sortLetters = (text: string) => [...text].sort().join("");
  const anagrams = new Map<string, string>();
  const possibilities = new Map<string, string>();
  for (const cue of cues) {
    const before: string[] =
      clue
        .slice(0, cue.start)
        .toUpperCase()
        .match(/[A-Z]+/g) ?? [];
    const after: string[] =
      clue
        .slice(cue.end)
        .toUpperCase()
        .match(/[A-Z]+/g) ?? [];
    if (cue.kind === "Hidden word") {
      for (const words of [before, after]) {
        const run = words.join("");
        for (let i = 0; i <= run.length - length; i++) {
          const possible = run.slice(i, i + length);
          if (words.includes(possible)) continue;
          const from =
            run.slice(Math.max(i - 3, 0), i).toLowerCase() +
            possible +
            run.slice(i + length, i + length + 3).toLowerCase();
          possibilities.set(
            possible,
            "Hidden in “" + from + "” after removing spaces.",
          );
        }
      }
    }
    for (const words of [[...before].reverse(), after]) {
      let text = "";
      for (const word of words) {
        text = words === after ? text + word : word + text;
        if (text.length >= length) break;
      }
      if (text.length === length) {
        if (cue.kind === "Anagram") anagrams.set(sortLetters(text), text);
        if (cue.kind === "Reversal")
          possibilities.set(
            [...text].reverse().join(""),
            "Read " + text + " backwards.",
          );
      }
      if (
        (cue.kind === "First letters" || cue.kind === "Last letters") &&
        words.length >= length
      ) {
        const source = words.slice(0, length);
        if (words !== after) source.reverse();
        const takeFirst = cue.kind === "First letters";
        const value = source
          .map((w) => (takeFirst ? w[0] : w[w.length - 1]))
          .join("");
        possibilities.set(
          value,
          "Take the " +
            (takeFirst ? "first" : "last") +
            " letters of “" +
            source.join(" ").toLowerCase() +
            "”.",
        );
      }
    }
  }
  const rowsFound = rows.flatMap((row) => {
    const word = row[0];
    if (
      row[2] === "name" ||
      (pattern &&
        [...pattern].some((letter, i) => letter !== "?" && letter !== word[i]))
    )
      return [];
    const letters = anagrams.size ? anagrams.get(sortLetters(word)) : undefined;
    const reason =
      possibilities.get(word) ??
      (letters && letters !== word
        ? "Rearrange " + letters + " to make " + word + "."
        : undefined);
    if (!reason) return [];
    const examples = editorial.get(word) ?? [];
    const definition = examples.find(
      (hint) =>
        joins(hint) !== word &&
        (" " + clue.toLowerCase().replace(/[^a-z]+/g, " ") + " ").includes(
          " " + hint.toLowerCase() + " ",
        ),
    );
    return [
      {
        result: entry(
          row,
          reason +
            (definition
              ? " “" + definition + "” is a possible definition."
              : ""),
        ),
        definition,
      },
    ];
  });
  rowsFound.sort((a, b) => Number(!!b.definition) - Number(!!a.definition));
  return {
    results: rowsFound.map((r) => r.result),
    anagrams: [...anagrams.values()],
    feedback: rowsFound.length
      ? undefined
      : "No wordplay match found. Try another reading of the clue or check your crossing letters.",
  };
}

export function makeExtraSearch(loader: Load, rhymes: () => Promise<string[]>) {
  const cached = new Map<number, Promise<DictionaryRow[]>>();
  const load = (n: number) => {
    const request =
      cached.get(n) ??
      loader(n).catch((error) => {
        cached.delete(n);
        throw error;
      });
    cached.set(n, request);
    return request;
  };
  let soundGroups: Promise<Map<string, string[][]>> | undefined;
  return async function search(
    q: ExtraQuery,
    locale: Dialect = "en-GB",
  ): Promise<ExtraOutcome> {
    const order = compare(locale);
    if (
      (q.mode === "synonyms" || q.mode === "rhymes") &&
      (typeof q.word !== "string" || !/^[A-Z]{2,20}$/.test(q.word))
    )
      return { results: [] };
    switch (q.mode) {
      case "code": {
        if (
          !Array.isArray(q.codes) ||
          !lengths.includes(q.codes.length) ||
          !q.codes.every((n) => Number.isInteger(n) && n >= 1 && n <= 26) ||
          !q.key ||
          typeof q.key !== "object" ||
          Array.isArray(q.key) ||
          Object.entries(q.key).some(
            ([code, letter]) =>
              !validCode.test(code) ||
              typeof letter !== "string" ||
              !/^[A-Z]$/.test(letter),
          )
        )
          return { results: [] };
        const rows = (await load(q.codes.length))
          .filter(
            (row) => row[2] !== "name" && matchesCode(row[0], q.codes, q.key),
          )
          .sort(order);
        return { results: rows.map((row) => entry(row)) };
      }
      case "wheel": {
        if (
          !lengths.includes(q.minimum) ||
          typeof q.letters !== "string" ||
          !/^[A-Z]{4,9}$/.test(q.letters) ||
          typeof q.repeat !== "boolean"
        )
          return { results: [] };
        // Choose from known dictionary files, never allocate from a supplied count.
        const sizes = lengths.filter(
          (n) => n >= q.minimum && (q.repeat || n <= q.letters.length),
        );
        const rows = await Promise.all(
          sizes.map(async (n) =>
            (await load(n))
              .filter(
                (row) =>
                  row[2] !== "name" && wheelFits(row[0], q.letters, q.repeat),
              )
              .sort(order),
          ),
        );
        return {
          results: rows
            .reverse()
            .flat()
            .map((row) => entry(row)),
        };
      }
      case "synonyms": {
        const found = (await load(q.word.length)).find(
          (r) => r[0] === q.word && r[2] !== "name",
        );
        const synonyms = new Set(
          found?.[4]
            ?.toUpperCase()
            .split("|")
            .filter((w) => /^[A-Z]+$/.test(w)) ?? [],
        );
        const bank = new Set(
          similar.filter((group) => group.includes(q.word)).flat(),
        );
        const combined = new Set([...bank, ...synonyms]);
        combined.delete(q.word);
        const rows = await lookupWords(combined, load);
        rows.sort(
          (a, b) =>
            Number(bank.has(b[0])) - Number(bank.has(a[0])) || order(a, b),
        );
        return {
          results: rows.map((row) =>
            entry(
              row,
              synonyms.has(row[0]) ? "WordNet" : `${brand} suggestion`,
            ),
          ),
          feedback: rows.length
            ? undefined
            : "No single-word alternatives found. Check the spelling or try the base form of the word.",
        };
      }
      case "rhymes": {
        soundGroups ??= rhymes()
          .then(groupIndex)
          .catch((error) => {
            soundGroups = undefined;
            throw error;
          });
        const groups = (await soundGroups).get(q.word);
        if (!groups)
          return {
            results: [],
            feedback:
              "No pronunciation found for this spelling. Try another form of the word.",
          };
        const matches = new Set(groups.flat());
        matches.delete(q.word);
        const rows = await lookupWords(matches, load);
        return {
          results: rows.sort(order).map((row) => entry(row)),
          feedback: rows.length
            ? undefined
            : "No other words share this sound ending in our dictionary.",
        };
      }
      case "cryptic": {
        if (
          typeof q.clue !== "string" ||
          q.clue.length > 160 ||
          typeof q.pattern !== "string" ||
          (q.pattern && !/^[A-Z?]{2,20}$/.test(q.pattern))
        )
          return { results: [] };
        const data = parseEnumeration(q.clue);
        const n = data.length || q.pattern.length;
        if (data.error || (q.pattern && q.pattern.length !== n))
          return { results: [] };
        if (data.groups && data.groups.length > 1)
          return {
            results: [],
            feedback:
              "Use the hints for this phrase. Wordplay matching currently checks one word at a time.",
          };
        if (!n)
          return {
            results: [],
            feedback:
              "Add the answer length, for example (6), to check possible words.",
          };
        return crypticCandidates(
          data.clue,
          n,
          [...(await load(n))].sort(order),
          q.pattern,
        );
      }
    }
  };
}
