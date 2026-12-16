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
  const pattern = query && "pattern" in query ? query.pattern : undefined;
  return (
    <div className="word-row">
      <div className="word-body min-w-0">
        <div className="flex flex-wrap gap-x-3 gap-y-1 items-center">
          <strong className="match-word">
            {Array.from(word, (letter, i) =>
              pattern && /[?_ ]/.test(pattern[i]) ? (
                <mark key={i}>{letter}</mark>
              ) : (
                letter
              ),
            )}
          </strong>
          <span className="small">{word.length} letters</span>
          {query && query.mode !== "finder" && (
            <span className={"tag " + (match === "letters" ? "plain" : "")}>
              {labels[match]}
            </span>
          )}
        </div>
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
}: {
  results: WordResult[];
  query: SearchQuery;
  summary: string;
  edit: () => void;
}) {
  const [length, setLength] = useState("");
  const [kind, setKind] = useState("");
  const [sort, setSort] = useState("");
  const [page, setPage] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const lengths = useMemo(
    () => [...new Set(results.map((w) => w.word.length))].sort((a, b) => a - b),
    [results],
  );
  const list = useMemo(() => {
    const rows = results.filter(
      (w) =>
        (!length || w.word.length === +length) && (!kind || kind === w.match),
    );
    if (sort === "az") rows.sort((a, b) => a.word.localeCompare(b.word));
    if (sort === "za") rows.sort((a, b) => b.word.localeCompare(a.word));
    if (sort === "length") rows.sort((a, b) => b.word.length - a.word.length);
    return rows;
  }, [results, length, kind, sort]);
  const crossword = query.mode === "crossword";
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
      {results.length > 0 && (
        <>
          {crossword &&
            query.clue &&
            !results.some((w) => w.match === "clue") && (
              <p className="small mt-2">
                No clue match in our dictionary. These answers fit your letters.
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
      {list.slice(page * size, (page + 1) * size).map((entry, i) => (
        <Fragment key={entry.word}>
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
