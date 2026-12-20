"use client";
import { useTranslation } from "@/components/i18n/Translation";
import { fieldCopy, letterCount } from "@/lib/i18n/fields";
import { routeFor } from "@/lib/i18n/locales";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Lightbulb } from "lucide-react";
import type { SearchQuery, WordResult } from "@/lib/engine";
import { parseEnumeration } from "@/lib/enumeration";
import { stageAnagram } from "@/lib/handoff";
import { routePrefetch } from "@/lib/prefetch";
import { suggestionFor } from "@/lib/solve-help";

type Crossword = Extract<SearchQuery, { mode: "crossword" }>;
export type Alternatives = { index: number; pattern: string }[];

export function TransferCrossings({ pattern }: { pattern: string }) {
  const { code } = useTranslation();
  return (
    <Link
      href={routeFor(code, "anagram")}
      prefetch={routePrefetch}
      onClick={() => stageAnagram("", pattern)}
    >
      {fieldCopy(code)?.transfer ?? "Use crossings in Anagram Solver"}{" "}
      <ArrowRight size={15} className="rtl:rotate-180" />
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
  const { code, t } = useTranslation();
  const f = fieldCopy(code);
  const { clue, length } = parseEnumeration(query.clue ?? "");
  const letters = suggestionFor(query);
  const anyLength = clue && (length || query.length || query.pattern);
  return (
    <div className="search-help">
      {alternatives.length > 0 && (
        <>
          <p>
            {f?.relax ??
              "The following changes each give a match. Check the crossing in your grid."}
          </p>
          {alternatives.map(({ index, pattern }) => (
            <button key={index} onClick={() => replay({ ...query, pattern })}>
              {f?.clearOne ?? "Clear letter"} {index + 1} ·{" "}
              <bdi lang="en" dir="ltr">
                {pattern}
              </bdi>
            </button>
          ))}
        </>
      )}
      {anyLength && (
        <button onClick={() => replay({ mode: "crossword", clue })}>
          {f?.anyLength ?? "Search clue at any length"}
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
          {t?.lettersOnly ?? "Try letters only"}
        </button>
      )}
      {letters && (
        <Link
          href={routeFor(code, "anagram")}
          prefetch={routePrefetch}
          onClick={() => stageAnagram(letters, query.pattern)}
        >
          {f?.tryAnagram(letters) ?? `Try ${letters} as an anagram`}{" "}
          <ArrowRight size={15} className="rtl:rotate-180" />
        </Link>
      )}
      {!letters && query.pattern && (
        <TransferCrossings pattern={query.pattern} />
      )}
      {clue && (
        <Link href="/cryptic-crossword-helper" prefetch={routePrefetch}>
          {f?.cryptic ?? "Check for cryptic wordplay"}
        </Link>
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
  const { code, t } = useTranslation();
  const f = fieldCopy(code);
  const [revealed, set] = useState(0);
  let pos = 0,
    unknown = 0;
  const letters = Array.from(entry.word, (char) => {
    if (!/[A-Z]/.test(char)) return char;
    const known = query.pattern?.[pos];
    pos++;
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
        {entry.match === "clue"
          ? (f?.best ?? "Best clue match")
          : (f?.first ?? "First letter match")}{" "}
        · {letterCount(code, pos)}
      </p>
      <p className="masked-word" lang="en" dir="ltr" aria-live="polite">
        {letters.join("")}
      </p>
      {definition && (
        <details>
          <summary>{f?.showHint ?? "Show a dictionary hint"}</summary>
          <p lang="en" dir="ltr">
            {definition}
          </p>
        </details>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          className="secondary"
          disabled={revealed >= unknown}
          onClick={() => set(revealed + 1)}
        >
          {t?.revealLetter ?? "Reveal one letter"}
        </button>
        <button className="primary" onClick={show}>
          {f?.show ?? "Show answers"}
        </button>
      </div>
      <p className="small">
        {f?.check ??
          "These hints follow the first suggestion. Check each letter against your grid."}
      </p>
    </div>
  );
}
