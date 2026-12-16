/** A crossword enumeration describes the letter groups at the end of a clue. */
export type ParsedEnumeration = {
  clue: string;
  enumeration?: string;
  groups?: number[];
  length?: number;
  error?: string;
};

export function parseEnumeration(text: string): ParsedEnumeration {
  const source = text.trim();
  // Leave ordinary parenthetical clue text intact.
  const suffix = /\(\s*(\d[\d\s,\-‐‑–]*)\)$/.exec(source);
  if (!suffix) return { clue: source };
  const enumeration = suffix[1]
    .trim()
    .replace(/[‐‑–]/g, "-")
    .replace(/\s*([,-])\s*/g, "$1");
  const clue = source.slice(0, suffix.index).trimEnd();
  if (!/^[1-9]\d?(?:[,-][1-9]\d?)*$/.test(enumeration)) {
    return { clue, error: "Use a length such as (6), (3,5) or (6-2-3)." };
  }
  const groups = enumeration.split(/[,-]/).map(Number);
  const length = groups.reduce((sum, n) => sum + n, 0);
  if (length < 2 || length > 20) {
    return { clue, error: "The answer must have 2 to 20 letters in total." };
  }
  return { clue, enumeration, groups, length };
}

export function enumerationOf(word: string): string {
  return word
    .replace(/[A-Z]+/g, (part) => String(part.length))
    .replaceAll(" ", ",");
}
