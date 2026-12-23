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
import { gaAction } from "@/lib/google-analytics";
import { useTranslation } from "@/components/i18n/Translation";
import { routeFor, type Language } from "@/lib/i18n/locales";
import { fieldCopy } from "@/lib/i18n/fields";
import { resultText, letterCount, matchReason } from "@/lib/i18n/results";
import type { Messages } from "@/lib/i18n/messages";
import { AdSlot } from "./AdSlot";
import { ClueSuggestion } from "./ClueSuggestion";

import { featuredWords } from "@/lib/featured";
import { countLetters } from "@/lib/solve-help";
import {
  SearchHelp,
  HintsOnly,
  TransferCrossings,
  type Alternatives,
} from "./SearchHelp";

function matchLabel(match: WordResult["match"], code: Language, t?: Messages) {
  switch (match) {
    case "clue":
      return t?.clueMatch ?? "Clue match";
    case "letters":
      return t?.lettersOnly ?? "Letters only";
    case "exact":
      return t?.exact ?? "Exact anagram";
    case "original":
      return fieldCopy(code)?.original ?? "Original word";
    case "shorter":
      return t?.shorter ?? "Shorter word";
  }
}
export function WordActions({ entry }: { entry: WordResult }) {
  const { code, t } = useTranslation();
  const { saved, toggle } = useSaved();
  const active = saved.some((item) => item.word === entry.word);
  const [message, setMessage] = useState("");
  const word = entry.word;
  const copied = t?.copied ?? "Copied";
  const bookmark = active ? (t?.remove ?? "Remove") : (t?.save ?? "Save");
  async function copy() {
    try {
      await navigator.clipboard.writeText(word);
      setMessage(copied);
      gaAction("word_copied");
    } catch {
      setMessage(t?.copyFailed ?? "Select the word to copy it");
    }
    setTimeout(() => setMessage(""), 2300);
  }
  return (
    <div className="word-actions flex items-center gap-1">
      <button
        className="icon-button"
        onClick={copy}
        aria-label={(t?.copy ?? "Copy") + " " + word}
        title={t?.copy ?? "Copy word"}
      >
        {message === copied ? <Check size={19} /> : <Copy size={18} />}
      </button>
      <span
        role="status"
        style={
          t
            ? {
                maxWidth: "min(70vw, 22rem)",
                whiteSpace: "normal",
                width: "max-content",
                ...(code === "ar" && { left: 0, right: "auto" }),
              }
            : undefined
        }
      >
        {message}
      </span>
      <button
        className="icon-button"
        aria-pressed={active}
        onClick={() => {
          toggle(entry);
          gaAction(active ? "word_removed" : "word_saved");
        }}
        title={t ? bookmark : active ? "Remove from saved words" : "Save word"}
        aria-label={bookmark + " " + word}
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
  const { code, t } = useTranslation();
  const r = resultText[code];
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
      <mark key={i} title={blank ? r.blank : r.missing}>
        {letter}
      </mark>
    ) : (
      letter
    );
  });
  const locale =
    entry.variant === "GB"
      ? r.british
      : entry.variant === "US"
        ? r.us
        : entry.variant === "name"
          ? r.name
          : "";
  const evidence = [
    query && matchReason(code, entry.reason),
    locale,
    entry.rare && entry.variant !== "name" && r.rare,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <div className="word-row">
      <div className="word-body min-w-0">
        <div className="flex flex-wrap gap-x-3 gap-y-1 items-center">
          <strong className="match-word" lang="en" dir="ltr">
            {featuredWords.includes(word) ? (
              <Link
                href={"/word/" + word.toLowerCase()}
                prefetch={false}
                aria-label={word + " " + r.definition}
              >
                {text}
              </Link>
            ) : (
              text
            )}
          </strong>
          <span className="small">{letterCount(code, countLetters(word))}</span>
          {query && query.mode !== "finder" && (
            <span className={"tag " + (match === "letters" ? "plain" : "")}>
              {matchLabel(match, code, t)}
            </span>
          )}
        </div>
        {evidence && <p className="evidence">{evidence}</p>}
        {definition && (
          <p className="definition" lang="en" dir="ltr">
            {definition}
          </p>
        )}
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
  const { code, t } = useTranslation();
  const r = resultText[code];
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
    r.top,
    results.some((entry) => entry.match === "clue") ? r.other : r.possible,
    r.uncommon,
    r.names,
  ];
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
  const kinds: WordResult["match"][] = crossword
    ? ["clue", "letters"]
    : ["exact", "shorter"];
  if (
    query.mode === "anagram" &&
    query.includeOriginal &&
    results.some((w) => w.match === "original")
  )
    kinds.push("original");
  function changePage(n: number) {
    gaAction("results_paged");
    setPage(n);
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "start" });
  }
  return (
    <section className="panel results">
      <div className="result-head">
        <div>
          <h2 ref={heading} tabIndex={-1} aria-live="polite">
            {!list.length
              ? r.none
              : t
                ? t.results + " (" + list.length.toLocaleString(code) + ")"
                : list.length.toLocaleString("en-GB") +
                  (list.length === 1 ? " match" : " matches")}
          </h2>
          <p className="small mt-1" dir="auto">
            {summary}
          </p>
        </div>
        <button className="text-action" onClick={edit}>
          <ArrowUp size={17} /> {r.edit}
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
                  <p className="small mt-2">{r.noClue}</p>
                )}
              {query.mode === "anagram" && query.letters.includes("?") && (
                <p className="small mt-2">{r.blanks}</p>
              )}
              <div className="result-controls flex flex-wrap gap-2 my-4 [&>select]:max-w-full">
                {query.mode !== "finder" && (!crossword || query.clue) && (
                  <select
                    aria-label={r.byKind}
                    value={kind}
                    onChange={(e) => {
                      setKind(e.target.value);
                      gaAction("results_filtered");
                      setPage(0);
                    }}
                  >
                    <option value="">{r.allMatches}</option>
                    {kinds.map((k) => (
                      <option key={k} value={k}>
                        {matchLabel(k, code, t)}
                      </option>
                    ))}
                  </select>
                )}
                {crossword && !query.clue && (
                  <select
                    aria-label={r.byType}
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      gaAction("results_filtered");
                      setPage(0);
                    }}
                  >
                    <option value="">{r.allTypes}</option>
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
                    aria-label={t?.length ?? "Filter by word length"}
                    value={length}
                    onChange={(e) => {
                      setLength(e.target.value);
                      gaAction("results_filtered");
                      setPage(0);
                    }}
                  >
                    <option value="">{r.allLengths}</option>
                    {lengths.map((n) => (
                      <option key={n} value={n}>
                        {letterCount(code, n)}
                      </option>
                    ))}
                  </select>
                )}
                <select
                  aria-label={t?.sort ?? "Sort results"}
                  value={sort}
                  onChange={(e) => {
                    setSort(e.target.value);
                    gaAction("results_sorted");
                    setPage(0);
                  }}
                >
                  <option value="">{t?.best ?? "Best matches"}</option>
                  <option value="az">{t?.alphabet ?? "A to Z"}</option>
                  <option value="za">{r.reverse}</option>
                  <option value="length">
                    {t?.longest ?? "Longest first"}
                  </option>
                </select>
              </div>
            </>
          )}
          {list.length === 0 && (
            <div className="empty">
              <SearchX size={34} aria-hidden="true" />
              <p>
                {results.length
                  ? r.tryFilter
                  : crossword
                    ? r.tryClue
                    : query.mode === "anagram"
                      ? r.tryRack
                      : r.tryFinder}
              </p>
            </div>
          )}
          {crossword &&
            (!results.length ||
              (query.clue && !results.some((w) => w.match === "clue"))) && (
              <>
                <SearchHelp
                  query={query}
                  replay={replay}
                  alternatives={alternatives}
                />
                {code === "en" && <ClueSuggestion initialClue={query.clue} />}
              </>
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
                aria-label={t?.previous ?? "Previous results"}
                onClick={() => changePage(page - 1)}
                disabled={!page}
              >
                {code === "ar" ? <ChevronRight /> : <ChevronLeft />}
              </button>
              {r.page
                .replace("{n}", (page + 1).toLocaleString(code))
                .replace(
                  "{total}",
                  Math.ceil(list.length / size).toLocaleString(code),
                )}
              <button
                className="icon-button"
                aria-label={t?.next ?? "Next results"}
                onClick={() => changePage(page + 1)}
                disabled={(page + 1) * size >= list.length}
              >
                {code === "ar" ? <ChevronLeft /> : <ChevronRight />}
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
  const { code, t } = useTranslation();
  const { saved } = useSaved();
  return (
    <div className="panel results">
      {saved.length ? (
        saved.map((entry) => <WordRow key={entry.word} entry={entry} />)
      ) : (
        <div className="empty">
          <Bookmark size={36} />
          <p>
            {t?.empty ?? "Tap the bookmark beside a result to save it here."}
          </p>
          <Link
            href={
              code === "en" ? "/crossword-solver" : routeFor(code, "crossword")
            }
            className="primary"
          >
            {t?.submit ?? "Find a word"}
          </Link>
        </div>
      )}
    </div>
  );
}
