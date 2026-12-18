import { searchWords, type SearchQuery } from "./engine";

self.onmessage = async ({
  data,
}: {
  data: { query: SearchQuery; locale: "en-GB" | "en-US"; id: number };
}) => {
  const { query, locale, id } = data;
  try {
    const results = await searchWords(query, locale);
    const alternatives: { pattern: string; index: number }[] = [];
    // Try releasing one crossing at a time. Every retry uses the same cached length.
    if (
      query.mode === "crossword" &&
      typeof query.pattern === "string" &&
      /^[A-Z?]{2,20}$/.test(query.pattern) &&
      !results.length
    ) {
      const letters = query.pattern;
      for (let i = 0; i < letters.length && alternatives.length < 3; i++) {
        if (!/[A-Z]/.test(letters[i])) continue;
        const pattern = letters.slice(0, i) + "?" + letters.slice(i + 1);
        if (!/[A-Z]/.test(pattern) && !query.clue) continue;
        const found = await searchWords({ ...query, pattern }, locale);
        if (found.length) alternatives.push({ pattern, index: i });
      }
    }
    self.postMessage({ id, results, alternatives });
  } catch {
    self.postMessage({ id, error: true });
  }
};
