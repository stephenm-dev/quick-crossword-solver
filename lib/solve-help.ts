import type { SearchQuery } from "./engine";
import { parseEnumeration } from "./enumeration";

type Crossword = Extract<SearchQuery, { mode: "crossword" }>;

export function withClue(q: Crossword, text: string): Crossword {
  const parsed = parseEnumeration(text);
  const hadPrintedLength = parseEnumeration(q.clue ?? "").length;
  const crossings = q.pattern && /[a-z]/i.test(q.pattern);
  // An explicit printed length may resize empty tiles. Never discard existing letters.
  if (parsed.length && !crossings)
    return {
      ...q,
      clue: text,
      length: parsed.length,
      pattern: undefined,
      enumeration: undefined,
    };
  if (hadPrintedLength && !parsed.length && !crossings)
    return { ...q, clue: text, pattern: undefined, length: undefined };
  return { ...q, clue: text };
}
export function crosswordLayout(q: Crossword) {
  const printed = parseEnumeration(q.clue ?? "");
  const parsed =
    q.enumeration && !printed.enumeration
      ? parseEnumeration("(" + q.enumeration + ")")
      : printed;
  const length = parsed.length;
  const conflict =
    !!length &&
    !!q.pattern &&
    /[a-z]/i.test(q.pattern) &&
    q.pattern.length !== length;
  return {
    ...parsed,
    clue: printed.clue,
    conflict,
    length,
    groups: conflict ? undefined : parsed.groups,
  };
}

export function suggestionFor(q: Crossword) {
  const { clue, length } = crosswordLayout(q);
  const n = length ?? q.pattern?.length ?? q.length;
  const words = clue.toUpperCase().match(/[A-Z]+/g) ?? [];
  const index = words.findIndex((w) =>
    /^(BROKEN|WILD|OUT|JUMBLED|ODDLY|MIXED|CONFUSED|SCRAMBLED|REARRANGED|DISORDERED|TWISTED|ANEW)$/.test(
      w,
    ),
  );
  if (index < 0) return;
  const before = words[index - 1],
    after = words[index + 1];
  return [before, after].find(
    (w) =>
      w &&
      w.length >= 2 &&
      w.length <= 20 &&
      (n ? w.length === n : w.length >= 4),
  );
}

export function countLetters(word: string) {
  return word.replace(/[^A-Z]/g, "").length;
}
