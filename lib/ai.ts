/** Server-side extension point only. Ordinary searches never import a provider. */
export type ClueRequest = {
  clue: string;
  pattern?: string;
  locale?: "en-GB" | "en-US";
};

export type ClueProvider = (query: Readonly<ClueRequest>) => Promise<unknown>;

type ServiceOptions = {
  /** Maximum upstream requests per UTC day per service instance. Zero disables. */
  dailyLimit?: number;
  cacheSize?: number;
  ttlMs?: number;
  now?: () => number;
};

export function createClueService(
  provider: ClueProvider,
  {
    dailyLimit = 0,
    cacheSize = 250,
    ttlMs = 3_600_000,
    now = Date.now,
  }: ServiceOptions = {},
) {
  if (
    ![dailyLimit, cacheSize, ttlMs].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    )
  ) {
    throw new RangeError(
      "Usage and cache limits must be non-negative integers.",
    );
  }

  const cache = new Map<
    string,
    { words: readonly string[]; expires: number }
  >();
  const pending = new Map<string, Promise<readonly string[]>>();
  let day = -1;
  let requests = 0;

  return async function suggest(
    input: ClueRequest,
  ): Promise<readonly string[]> {
    if (!dailyLimit) return [];
    const clue = input.clue.trim().replace(/\s+/g, " ").toLowerCase();
    const pattern = input.pattern?.toUpperCase().replace(/[_ ]/g, "?");
    const locale = input.locale === "en-US" ? "en-US" : "en-GB";
    if (
      !clue ||
      clue.length > 200 ||
      (pattern && !/^[A-Z?]{2,20}$/.test(pattern))
    ) {
      throw new RangeError(
        "Enter a clue of up to 200 characters and an optional 2–20 letter pattern.",
      );
    }

    const query: ClueRequest = { clue, pattern: pattern || undefined, locale };
    const key = JSON.stringify(query);
    const time = now();
    const hit = cache.get(key);
    if (hit && hit.expires > time) return hit.words;
    cache.delete(key);
    const existing = pending.get(key);
    if (existing) return existing;

    const today = Math.floor(time / 86_400_000);
    if (day !== today) {
      requests = 0;
      day = today;
    }
    if (requests >= dailyLimit)
      throw new Error("Daily clue suggestion limit reached.");
    requests += 1; // Count failures too. Upstream providers can charge for failed requests.

    const task = Promise.resolve()
      .then(async () => {
        const response = await provider(query);
        if (!Array.isArray(response))
          throw new TypeError("Expected an array of suggested words.");
        const words = new Set<string>();
        for (const candidate of response.slice(0, 100)) {
          if (
            typeof candidate !== "string" ||
            !/^[a-zA-Z]{2,20}$/.test(candidate)
          )
            continue;
          const word = candidate.toUpperCase();
          if (
            pattern &&
            (word.length !== pattern.length ||
              [...pattern].some((c, i) => c !== "?" && c !== word[i]))
          )
            continue;
          words.add(word);
          if (words.size === 10) break;
        }
        const result = Object.freeze([...words]);
        if (cacheSize && ttlMs) {
          if (cache.size >= cacheSize) cache.delete(cache.keys().next().value!);
          cache.set(key, { words: result, expires: now() + ttlMs });
        }
        return result;
      })
      .finally(() => pending.delete(key));
    pending.set(key, task);
    return task;
  };
}
