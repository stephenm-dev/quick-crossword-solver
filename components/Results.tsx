"use client";
import { useMemo, useState, Fragment, useRef } from "react";
import {
  ArrowUp,
  Bookmark,
  Check,
  Copy,
  ChevronLeft,
  ChevronRight,
  SearchX,
} from "lucide-react";
import Link from "next/link";
import type { WordResult, SearchQuery } from "@/lib/engine";
import { useSaved } from "@/lib/preferences";
import { AdSlot } from "./AdSlot";

import { featuredWords } from "@/lib/featured";
import { countLetters } from "@/lib/solve-help";
import {
  SearchHelp,
  HintsOnly,
  TransferCrossings,
  type Alternatives,
} from "./SearchHelp";

const labels = {
  clue: "Clue match",
  letters: "Letters only",
  exact: "Exact anagram",
  shorter: "Shorter word",
};
export function WordActions({ entry }: { entry: WordResult }) {
  const { saved, toggle } = useSaved();
  const active = saved.some((item) => item.word === entry.word);
  const [message, setMessage] = useState("");
  const word = entry.word;
  async function copy() {
    try {
      await navigator.clipboard.writeText(word);
      setMessage("Copied");
    } catch {
      setMessage("Select the word to copy it");
    }
    setTimeout(() => setMessage(""), 2300);
  }
  return (
    <div className="word-actions flex items-center gap-1">
      <button
        className="icon-button"
        onClick={copy}
        aria-label={"Copy " + word}
        title="Copy word"
      >
        {message === "Copied" ? <Check size={19} /> : <Copy size={18} />}
      </button>
      <span role="status">{message}</span>
      <button
        className="icon-button"
        aria-pressed={active}
        onClick={() => toggle(entry)}
        title={active ? "Remove from saved words" : "Save word"}
        aria-label={(active ? "Remove " : "Save ") + word}
      >
        {active ? (
          <Bookmark size={20} fill="currentColor" />
        ) : (
          <Bookmark size={20} />
        )}
      </button>
    </div>
  );
}
export function WordRow({
  entry,
  query,
}: {
  entry: WordResult;
  query?: SearchQuery;
}) {
  const { word, definition, match } = entry;
  const pattern = query?.pattern;
  let index = -1;
  const text = Array.from(word, (letter, i) => {
    if (!/[A-Z]/.test(letter)) return letter;
    index++;
    const blank = entry.blanks?.includes(index);
    return query &&
      (blank ||
        (query.mode !== "anagram" &&
          pattern &&
          /[?_ ]/.test(pattern[index]))) ? (
      <mark key={i} title={blank ? "Blank tile" : "Missing letter"}>
        {letter}
      </mark>
    ) : (
      letter
    );
  });
  const locale =
    entry.variant === "GB"
      ? "British spelling"
      : entry.variant === "US"
        ? "US spelling"
        : entry.variant === "name"
          ? "Proper name"
          : "";
  const evidence = [
    query && entry.reason !== "Exact clue match" && entry.reason,
    locale,
    entry.rare && entry.variant !== "name" && "Less common",
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="word-row">
      <div className="word-body min-w-0">
        <div className="flex flex-wrap gap-x-3 gap-y-1 items-center">
          <strong className="match-word">
            {featuredWords.includes(word) ? (
              <Link
                href={"/word/" + word.toLowerCase()}
                prefetch={false}
                aria-label={word + " clues and definition"}
              >
                {text}
              </Link>
            ) : (
              text
            )}
          </strong>
          <span className="small">{countLetters(word)} letters</span>
          {query && query.mode !== "finder" && (
            <span className={"tag " + (match === "letters" ? "plain" : "")}>
              {labels[match]}
            </span>
          )}
        </div>
        {evidence && <p className="evidence">{evidence}</p>}
        {definition && <p className="definition">{definition}</p>}
      </div>
      <WordActions entry={entry} />
    </div>
  );
}

const size = 10;
export function Results({
  results,
  query,
  summary,
  edit,
  replay,
  hints,
  alternatives,
}: {
  results: WordResult[];
  query: SearchQuery;
  summary: string;
  edit: () => void;
  replay: (q: SearchQuery) => void;
  hints: boolean;
  alternatives?: Alternatives;
}) {
  const [length, setLength] = useState("");
  const [hidden, setHidden] = useState(hints);
  const [category, setCategory] = useState("");
  const [kind, setKind] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const lengths = useMemo(
    () =>
      [...new Set(results.map((w) => countLetters(w.word)))].sort(
        (a, b) => a - b,
      ),
    [results],
  );
  const crossword = query.mode === "crossword";
  function group(w: WordResult) {
    return w.match === "clue" ? 0 : w.variant === "name" ? 3 : w.rare ? 2 : 1;
  }
  const headings = [
    "Best clue matches",
    "Other possible answers",
    "Less common words",
    "Proper names",
  ];
  if (!results.some((r) => r.match === "clue"))
    headings[1] = "Possible answers";
  const list = useMemo(() => {
    const rows = results.filter(
      (w) =>
        (!length || countLetters(w.word) === +length) &&
        (!kind || kind === w.match) &&
        (!category || group(w) === Number(category)),
    );
    if (sort === "az") rows.sort((a, b) => a.word.localeCompare(b.word));
    if (sort === "za") rows.sort((a, b) => b.word.localeCompare(a.word));
    if (sort === "length")
      rows.sort((a, b) => countLetters(b.word) - countLetters(a.word));
    if (!sort && crossword) rows.sort((a, b) => group(a) - group(b));
    return rows;
  }, [results, length, kind, sort, category, crossword]);
  const kinds = crossword
    ? (["clue", "letters"] as const)
    : (["exact", "shorter"] as const);
  function changePage(n: number) {
    setPage(n);
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "start" });
  }
  return (
    <section className="panel results">
      <div className="result-head">
        <div>
          <h2 ref={heading} tabIndex={-1} aria-live="polite">
            {list.length
              ? list.length.toLocaleString("en-GB") +
                (list.length === 1 ? " match" : " matches")
              : "No matches found"}
          </h2>
          <p className="small mt-1">{summary}</p>
        </div>
        <button className="text-action" onClick={edit}>
          <ArrowUp size={17} /> Edit search
        </button>
      </div>
      {hidden && crossword && results.length > 0 ? (
        <HintsOnly
          query={query}
          entry={results[0]}
          show={() => setHidden(false)}
        />
      ) : (
        <>
          {results.length > 0 && (
            <>
              {crossword &&
                query.clue &&
                !results.some((w) => w.match === "clue") && (
                  <p className="small mt-2">
                    No clue match in our dictionary. These answers fit your
                    letters.
                  </p>
                )}
              {query.mode === "anagram" && query.letters.includes("?") && (
                <p className="small mt-2">
                  Underlined letters use your blank tiles.
                </p>
              )}
              <div className="result-controls flex flex-wrap gap-2 my-4">
                {query.mode !== "finder" && (!crossword || query.clue) && (
                  <select
                    aria-label="Filter by match type"
                    value={kind}
                    onChange={(e) => {
                      setKind(e.target.value);
                      setPage(0);
                    }}
                  >
                    <option value="">All matches</option>
                    {kinds.map((k) => (
                      <option key={k} value={k}>
                        {labels[k]}
                      </option>
                    ))}
                  </select>
                )}
                {crossword && !query.clue && (
                  <select
                    aria-label="Filter by word type"
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      setPage(0);
                    }}
                  >
                    <option value="">All word types</option>
                    {headings.map(
                      (label, i) =>
                        results.some((w) => group(w) === i) && (
                          <option key={label} value={i}>
                            {label}
                          </option>
                        ),
                    )}
                  </select>
                )}
                {lengths.length > 1 && (
                  <select
                    aria-label="Filter by word length"
                    value={length}
                    onChange={(e) => {
                      setLength(e.target.value);
                      setPage(0);
                    }}
                  >
                    <option value="">All lengths</option>
                    {lengths.map((n) => (
                      <option key={n} value={n}>
                        {n} letters
                      </option>
                    ))}
                  </select>
                )}
                <select
                  aria-label="Sort results"
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="">Best matches</option>
                  <option value="az">A to Z</option>
                  <option value="za">Z to A</option>
                  <option value="length">Longest first</option>
                </select>
              </div>
            </>
          )}
          {list.length === 0 && (
            <div className="empty">
              <SearchX size={34} aria-hidden="true" />
              <p>
                {results.length
                  ? "Try a different length or match type."
                  : crossword
                    ? "Check the crossing letters, try a shorter clue or leave a few more tiles blank."
                    : query.mode === "anagram"
                      ? "Try a different set of letters or allow other word lengths."
                      : "Remove one of the filters or replace a letter with a question mark."}
              </p>
            </div>
          )}
          {crossword &&
            (!results.length ||
              (query.clue && !results.some((w) => w.match === "clue"))) && (
              <SearchHelp
                query={query}
                replay={replay}
                alternatives={alternatives}
              />
            )}
          {list.slice(page * size, (page + 1) * size).map((entry, i) => (
            <Fragment key={entry.word}>
              {crossword &&
                !sort &&
                (i === 0 ||
                  group(list[page * size + i - 1]) !== group(entry)) && (
                  <h3 className="result-group">{headings[group(entry)]}</h3>
                )}
              <WordRow entry={entry} query={query} />
              {i === 4 && list.length > page * size + 5 && (
                <AdSlot placement="in-content" />
              )}
            </Fragment>
          ))}
          {list.length > size && (
            <div className="flex items-center justify-between mt-5 small">
              <button
                className="icon-button"
                aria-label="Previous results"
                onClick={() => changePage(page - 1)}
                disabled={!page}
              >
                <ChevronLeft />
              </button>
              Page {page + 1} of {Math.ceil(list.length / size)}
              <button
                className="icon-button"
                aria-label="Next results"
                onClick={() => changePage(page + 1)}
                disabled={(page + 1) * size >= list.length}
              >
                <ChevronRight />
              </button>
            </div>
          )}
          {crossword &&
            results.length > 0 &&
            query.pattern &&
            (!query.clue || results.some((w) => w.match === "clue")) && (
              <div className="search-help mt-5">
                <TransferCrossings pattern={query.pattern} />
              </div>
            )}
        </>
      )}
    </section>
  );
}

export function SavedWords() {
  const { saved } = useSaved();
  return (
    <div className="panel results">
      {saved.length ? (
        saved.map((entry) => <WordRow key={entry.word} entry={entry} />)
      ) : (
        <div className="empty">
          <Bookmark size={36} />
          <p>Tap the bookmark beside a result to save it here.</p>
          <Link href="/crossword-solver" className="primary">
            Find a word
          </Link>
        </div>
      )}
    </div>
  );
}
