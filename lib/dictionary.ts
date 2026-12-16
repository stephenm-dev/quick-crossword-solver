// Server-only dictionary access for static word lists and metadata.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import suggestions from "../data/related.json";
import phrases from "../data/phrases.json";
import {
  editorial,
  frequencyRank,
  lengths,
  type DictionaryRow,
} from "./engine";

export function readDictionary(length: number): DictionaryRow[] {
  if (!lengths.includes(length)) return [];
  const path = join(process.cwd(), "public", "dictionary", `${length}.json`);
  return JSON.parse(readFileSync(path, "utf8")).rows;
}

export function readPhrases(): DictionaryRow[] {
  const path = join(process.cwd(), "public", "dictionary", "phrases.json");
  return JSON.parse(readFileSync(path, "utf8")).rows;
}

let byWord: Map<string, DictionaryRow> | undefined;
let byPhrase: Map<string, DictionaryRow> | undefined;
let ordered: string[] | undefined;

function dictionary() {
  if (!byWord) {
    const rows = lengths.flatMap(readDictionary);
    byWord = new Map(rows.map((row) => [row[0], row]));
  }
  return byWord;
}

export function getWords() {
  ordered ??= [...dictionary().values()]
    .filter((row) => row[2] !== "name")
    .sort(
      (a, b) =>
        frequencyRank(b, "en-GB") - frequencyRank(a, "en-GB") ||
        a[0].localeCompare(b[0], "en"),
    )
    .map(([word]) => word);
  return ordered.slice();
}

export function getDefinition(word: string) {
  if (/[ -]/.test(word)) {
    byPhrase ??= new Map(readPhrases().map((row) => [row[0], row]));
    return byPhrase.get(word.toUpperCase())?.[3] || undefined;
  }
  return dictionary().get(word.toUpperCase())?.[3] || undefined;
}

export function getClues(word: string) {
  if (/[ -]/.test(word)) {
    const key = word.toUpperCase();
    return Object.hasOwn(phrases, key)
      ? phrases[key as keyof typeof phrases].slice()
      : [];
  }
  return editorial.get(word.toUpperCase())?.slice() ?? [];
}

export function getRelatedWords(word: string) {
  const key = word.toUpperCase();
  const row = dictionary().get(key);
  if (!row) return [];
  const reviewed = suggestions[key as keyof typeof suggestions];
  if (reviewed)
    return reviewed.filter((candidate) => dictionary().has(candidate));
  const related = new Set<string>();
  const hints = getClues(key).map((hint) => hint.toLowerCase());
  for (const [candidate, examples] of editorial) {
    if (
      candidate !== key &&
      examples.some((clue) => hints.includes(clue.toLowerCase()))
    )
      related.add(candidate);
  }
  for (const form of row[4]?.toUpperCase().split("|") ?? []) {
    if (form !== key && dictionary().has(form)) related.add(form);
  }
  // Complete sparse synonym lists with genuine words sharing this stem.
  if (related.size < 8 && key.length >= 4) {
    for (const candidate of getWords()) {
      if (candidate !== key && candidate.startsWith(key))
        related.add(candidate);
      if (related.size >= 8) break;
    }
  }
  return [...related].slice(0, 8);
}
