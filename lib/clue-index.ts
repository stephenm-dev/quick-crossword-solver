// The companion files contain additional WordNet senses, grouped by clue.
export type SenseRow = [definition: string, ...answers: string[]];
export const senseShards = ["short", "5", "6", "7", "long", "phrases"] as const;
export type SenseShard = (typeof senseShards)[number];
type Loader = (shard: SenseShard) => Promise<SenseRow[]>;
export type Evidence = {
  score: number;
  reason: string;
  // null deliberately suppresses an unrelated primary meaning.
  definition?: string | null;
};

export function normalise(text: string) {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
export function shardFor(n: number): SenseShard {
  return n < 5
    ? "short"
    : n === 5
      ? "5"
      : n === 6
        ? "6"
        : n === 7
          ? "7"
          : "long";
}

export async function fetchSenses(shard: SenseShard): Promise<SenseRow[]> {
  if (!senseShards.includes(shard)) throw new RangeError("Unknown clue file");
  // Old browsers retain project clues and primary dictionary senses.
  if (typeof DecompressionStream === "undefined") return [];
  const response = await fetch("/dictionary/clues/" + shard + ".json.gz", {
    mode: "same-origin",
    redirect: "error",
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (
    response.status !== 200 ||
    response.redirected ||
    !response.body ||
    !/^application\/(?:gzip|x-gzip|octet-stream)(?:;|$)/i.test(
      response.headers.get("content-type") ?? "",
    )
  )
    throw new Error("Clue file unavailable");
  const body = response.body.pipeThrough(new DecompressionStream("gzip"));
  const data = await new Response(body).json();
  if (
    data?.version !== 1 ||
    !Array.isArray(data.rows) ||
    !data.rows.length ||
    data.rows.some(
      (row: unknown) =>
        !Array.isArray(row) ||
        row.length < 2 ||
        typeof row[0] !== "string" ||
        !row[0].trim() ||
        row[0].length > 140 ||
        row
          .slice(1)
          .some(
            (word) =>
              typeof word !== "string" || !/^[A-Z]+(?:[ -][A-Z]+)*$/.test(word),
          ),
    )
  )
    throw new Error("Invalid clue index");
  return data.rows;
}

type Entry = { key: string; text: string; answers: string[] };
class SenseIndex {
  readonly exact = new Map<string, Entry>();
  private readonly tokens = new Map<string, Entry[]>();
  constructor(rows: SenseRow[]) {
    for (const [text, ...answers] of rows) {
      const key = normalise(text);
      const entry = { key, text, answers };
      this.exact.set(key, entry);
      for (const term of new Set(key.split(" "))) {
        const bucket = this.tokens.get(term);
        if (bucket) bucket.push(entry);
        else this.tokens.set(term, [entry]);
      }
    }
  }

  collect(clue: string, keywords: string[], hits: Map<string, Evidence>) {
    const exact = this.exact.get(clue);
    if (exact) {
      for (const word of exact.answers)
        hits.set(word, {
          score: 910,
          reason: "WordNet · Exact definition",
          definition: exact.text,
        });
    }
    // Match all significant tokens, starting with the smallest posting list.
    // A lone word in an obscure secondary sense is too weak as evidence.
    const terms = [...new Set(keywords)];
    if (terms.length < 2) return;
    let candidates: Entry[] | undefined;
    for (const term of terms) {
      const bucket = this.tokens.get(term);
      if (!bucket) return;
      if (!candidates || bucket.length < candidates.length) candidates = bucket;
    }
    for (const { key, text, answers } of candidates ?? []) {
      const padded = " " + key + " ";
      if (
        clue === key ||
        !terms.every((term) => padded.includes(" " + term + " "))
      )
        continue;
      const contiguous = padded.includes(" " + clue + " ");
      const score = (contiguous ? 495 : 245) - key.length;
      for (const word of answers) {
        if (score <= (hits.get(word)?.score ?? 0)) continue;
        hits.set(word, {
          score,
          reason: contiguous
            ? "WordNet · Definition match"
            : "WordNet · Words in definition",
          definition: text,
        });
      }
    }
  }
}

// One cache per worker. Nothing is fetched for pattern-only or other tools.
export class SenseLibrary {
  private readonly cache = new Map<SenseShard, Promise<SenseIndex>>();
  constructor(private readonly load: Loader) {}
  private get(shard: SenseShard) {
    let task = this.cache.get(shard);
    if (!task) {
      task = this.load(shard)
        .then((rows) => new SenseIndex(rows))
        .catch((error) => {
          this.cache.delete(shard);
          throw error;
        });
      this.cache.set(shard, task);
    }
    return task;
  }
  async lookup(
    clue: string,
    keywords: string[],
    length?: number,
    groups?: string,
  ) {
    const hits = new Map<string, Evidence>();
    const phrases = new Set<string>();
    const shards: readonly SenseShard[] = groups
      ? ["phrases"]
      : length
        ? [shardFor(length)]
        : senseShards;
    await Promise.all(
      shards.map(async (shard) => {
        // Preserve primary definitions and original clues if one optional file
        // is unavailable. The evicted shard can be retried on the next search.
        const index = await this.get(shard).catch(() => undefined);
        if (!index) return;
        if (shard === "phrases" && !groups) {
          for (const word of index.exact.get(clue)?.answers ?? [])
            phrases.add(word);
        }
        index.collect(clue, keywords, hits);
      }),
    );
    return { hits, phrases };
  }
}
