"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Lightbulb } from "lucide-react";
import type { SearchQuery, WordResult } from "@/lib/engine";
import { parseEnumeration } from "@/lib/enumeration";
import { stageAnagram } from "@/lib/handoff";
import { suggestionFor } from "@/lib/solve-help";

type Crossword = Extract<SearchQuery, { mode: "crossword" }>;
export type Alternatives = { index: number; pattern: string }[];

export function TransferCrossings({ pattern }: { pattern: string }) {
  return (
    <Link href="/anagram-solver" onClick={() => stageAnagram("", pattern)}>
      Use crossings in Anagram Solver <ArrowRight size={15} />
    </Link>
  );
}

export function SearchHelp({
  query,
  replay,
  alternatives = [],
}: {
  query: Crossword;
  replay: (q: SearchQuery) => void;
  alternatives?: Alternatives;
}) {
  const { clue, length } = parseEnumeration(query.clue ?? "");
  const letters = suggestionFor(query);
  const anyLength = clue && (length || query.length || query.pattern);
  return (
    <div className="search-help">
      {alternatives.length > 0 && (
        <>
          <p>
            The following changes each give a match. Check the crossing in your
            grid.
          </p>
          {alternatives.map(({ index, pattern }) => (
            <button key={index} onClick={() => replay({ ...query, pattern })}>
              Clear letter {index + 1} · {pattern}
            </button>
          ))}
        </>
      )}
      {anyLength && (
        <button onClick={() => replay({ mode: "crossword", clue })}>
          Search clue at any length
        </button>
      )}
      {query.pattern && clue && (
        <button
          onClick={() =>
            replay({
              ...query,
              clue: undefined,
              enumeration:
                query.enumeration ||
                parseEnumeration(query.clue ?? "").enumeration,
            })
          }
        >
          Try letters only
        </button>
      )}
      {letters && (
        <Link
          href="/anagram-solver"
          onClick={() => stageAnagram(letters, query.pattern)}
        >
          Try {letters} as an anagram <ArrowRight size={15} />
        </Link>
      )}
      {!letters && query.pattern && (
        <TransferCrossings pattern={query.pattern} />
      )}
      {clue && (
        <Link href="/cryptic-crossword-helper">Check for cryptic wordplay</Link>
      )}
    </div>
  );
}

export function HintsOnly({
  entry,
  query,
  show,
}: {
  entry: WordResult;
  query: Crossword;
  show: () => void;
}) {
  const [revealed, set] = useState(0);
  let pos = 0,
    unknown = 0;
  const letters = Array.from(entry.word, (char) => {
    if (!/[A-Z]/.test(char)) return char;
    const known = query.pattern?.[pos++];
    if (known && /[A-Z]/.test(known)) return known;
    unknown++;
    return unknown <= revealed ? char : "_";
  });
  const definition =
    entry.definition && !entry.definition.toUpperCase().includes(entry.word)
      ? entry.definition
      : undefined;
  return (
    <div className="hints-only">
      <p className="small">
        <Lightbulb size={18} />{" "}
        {entry.match === "clue" ? "Best clue match" : "First letter match"} ·{" "}
        {pos} letters
      </p>
      <p className="masked-word" aria-live="polite">
        {letters.join("")}
      </p>
      {definition && (
        <details>
          <summary>Show a dictionary hint</summary>
          <p>{definition}</p>
        </details>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          className="secondary"
          disabled={revealed >= unknown}
          onClick={() => set(revealed + 1)}
        >
          Reveal one letter
        </button>
        <button className="primary" onClick={show}>
          Show answers
        </button>
      </div>
      <p className="small">
        These hints follow the first suggestion. Check each letter against your
        grid.
      </p>
    </div>
  );
}
