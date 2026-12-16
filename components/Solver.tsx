"use client";
import { useState, useRef, useEffect } from "react";
import {
  Eraser,
  History,
  LoaderCircle,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Lightbulb,
} from "lucide-react";
import type { SearchQuery, WordResult } from "@/lib/engine";
import { useHistory, useSpelling } from "@/lib/preferences";
import { rememberSearches, recordSearch } from "@/lib/analytics";
import { LetterTiles } from "./LetterTiles";
import { Results } from "./Results";
import { AdSlot } from "./AdSlot";

const samples: Record<SearchQuery["mode"], SearchQuery[]> = {
  crossword: [
    { mode: "crossword", clue: "Shade or hue", pattern: "C?L?U?" },
    { mode: "crossword", clue: "Very happy", pattern: "E???E?" },
    { mode: "crossword", clue: "Capital of France", pattern: "P???S" },
  ],
  anagram: ["LISTEN", "GARDEN", "RESCUE"].map((letters) => ({
    mode: "anagram",
    letters,
  })),
  finder: [
    { mode: "finder", startsWith: "BR", length: 5 },
    { mode: "finder", endsWith: "ING", length: 7 },
    { mode: "finder", pattern: "C?L?U?" },
  ],
};
function describe(q: SearchQuery, example = false) {
  if (q.mode === "crossword")
    return example
      ? q.clue + " (" + q.pattern?.length + ")"
      : [q.clue, q.pattern || (q.length && q.length + " letters")]
          .filter(Boolean)
          .join(" · ");
  if (q.mode === "anagram")
    return q.letters + (q.length ? " (" + q.length + ")" : "");
  return [
    q.pattern,
    q.startsWith && q.startsWith + "…",
    q.endsWith && "…" + q.endsWith,
    q.contains && "…" + q.contains + "…",
    q.required && "with " + q.required,
    q.optional && "using " + q.optional,
    q.excludes && "without " + q.excludes,
    q.length && q.length + " letters",
  ]
    .filter(Boolean)
    .join(" · ");
}

function scrollBehaviour() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "instant"
    : "smooth";
}

type Crossword = Extract<SearchQuery, { mode: "crossword" }>;
function CrosswordFields({
  query: q,
  set,
}: {
  query: Crossword;
  set: (q: Crossword) => void;
}) {
  const pattern = q.pattern || "?".repeat(q.length ?? 6);
  const n = pattern.length;
  function resize(length: number) {
    set({
      ...q,
      length,
      pattern: pattern.padEnd(length, "?").slice(0, length),
    });
  }
  return (
    <>
      <div className="cross-fields">
        <label className="field">
          {" "}
          <span>
            Crossword clue <span className="optional">(optional)</span>
          </span>
          <input
            className="control"
            type="text"
            maxLength={140}
            value={q.clue || ""}
            onChange={(e) => set({ ...q, clue: e.target.value })}
            placeholder="e.g. Shade or hue"
          />
        </label>
        <div className="field">
          <span id="length-label">Answer length</span>
          <div className="stepper">
            <button
              type="button"
              aria-label="Decrease answer length"
              disabled={n <= 2}
              onClick={() => resize(n - 1)}
            >
              <Minus size={20} />
            </button>
            <label className="length-choice">
              {n}
              <select
                aria-labelledby="length-label"
                value={q.length || q.pattern ? n : ""}
                onChange={(e) => resize(+e.target.value)}
              >
                <option value="" hidden>
                  {n} tiles (any length for a clue)
                </option>
                {Array.from({ length: 19 }, (_, i) => (
                  <option key={i} value={i + 2}>
                    {i + 2}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              aria-label="Increase answer length"
              disabled={n >= 20}
              onClick={() => resize(n + 1)}
            >
              <Plus size={20} />
            </button>
          </div>
        </div>
      </div>
      <div className="known">
        <div className="flex items-center justify-between">
          <span className="form-label">Known letters</span>
          <button
            className="text-action"
            type="button"
            onClick={() => set({ ...q, pattern: undefined, length: n })}
          >
            <Eraser size={16} /> Clear
          </button>
        </div>
        <LetterTiles
          value={pattern}
          onChange={(value) =>
            set({ ...q, pattern: value, length: value.length })
          }
        />
        <div className="tile-tip">
          {q.clue?.trim() && !q.length && !q.pattern ? (
            "Searching all lengths until you set a length or add letters."
          ) : (
            <>
              Use <b>?</b> or a space for each unknown letter.
            </>
          )}
        </div>
      </div>
    </>
  );
}

function LengthFilter({
  length,
  set,
}: {
  length?: number;
  set: (n?: number) => void;
}) {
  return (
    <label className="field">
      Word length
      <select
        className="control"
        value={length || ""}
        onChange={(e) => set(+e.target.value || undefined)}
      >
        <option value="">Any length</option>
        {Array.from({ length: 19 }, (_, i) => (
          <option key={i} value={i + 2}>
            {i + 2} letters
          </option>
        ))}
      </select>
    </label>
  );
}

const finderFields = [
  ["startsWith", "Starts with", "BR"],
  ["endsWith", "Ends with", "ING"],
  ["contains", "Contains in order", "OU"],
  ["excludes", "Exclude letters", "XYZ"],
  ["pattern", "Pattern", "?A??E"],
  ["required", "Required letters", "AE"],
  ["optional", "Optional letters", "RSTLN"],
] as const;

export function Solver({ initial }: { initial: SearchQuery }) {
  const { mode } = initial;
  const [query, setQuery] = useState(initial);
  const [locale] = useSpelling();
  const [completed, setCompleted] = useState<{
    results: WordResult[];
    query: SearchQuery;
    id: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const target = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const worker = useRef<Worker | null>(null);
  const counter = useRef(0);
  const { history, record, clearHistory } = useHistory();
  const searches = history.filter((item) => item.mode === mode);
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
    },
    [],
  );
  useEffect(() => {
    if (completed && target.current) {
      target.current.querySelector("h2")?.focus({ preventScroll: true });
      target.current.scrollIntoView({
        block: "start",
        behavior: scrollBehaviour(),
      });
    }
  }, [completed]);
  function update(q: SearchQuery) {
    counter.current++;
    setError("");
    setBusy(false);
    setCompleted(null);
    setQuery(q);
  }
  function run(input: SearchQuery) {
    const q = { ...input };
    if (q.mode === "crossword") {
      q.clue = q.clue?.trim() || undefined;
      if (!q.pattern?.match(/[a-z]/i)) {
        q.pattern = undefined;
        if (!q.clue && !q.length)
          return setError(
            "Enter a clue, add a known letter or choose an answer length.",
          );
      }
    } else if (q.mode === "anagram") {
      q.letters = q.letters.replaceAll(" ", "").toUpperCase();
      if (!/^[A-Z]{2,20}$/.test(q.letters))
        return setError("Enter between 2 and 20 letters.");
    } else {
      if (!q.length && !finderFields.some(([k]) => q[k]))
        return setError("Enter some letters or choose a word length.");
      if (
        q.pattern &&
        (q.pattern.length < 2 || (q.length && q.pattern.length !== q.length))
      )
        return setError(
          "Use one character per letter in your pattern, including question marks. Check the word length.",
        );
    }
    const id = ++counter.current;
    const start = performance.now();
    setError("");
    setCompleted(null);
    setBusy(true);
    function failed() {
      worker.current?.terminate();
      worker.current = null;
      if (id !== counter.current) return;
      setBusy(false);
      setError(
        "The dictionary could not load. Check your connection and try again.",
      );
    }
    try {
      const w = (worker.current ??= new Worker(
        new URL("../lib/search.worker.ts", import.meta.url),
        { type: "module" },
      ));
      w.onmessage = ({ data }) => {
        if (data.id !== counter.current) return;
        if (data.error) return failed();
        setBusy(false);
        setCompleted({ results: data.results, query: q, id });
        if (rememberSearches()) record(q);
        recordSearch({
          mode,
          ms: performance.now() - start,
          count: data.results.length,
        });
      };
      w.onerror = failed;
      w.postMessage({ query: q, locale, id });
    } catch {
      failed();
    }
  }
  function edit() {
    form.current?.querySelector("input")?.focus({ preventScroll: true });
    form.current?.scrollIntoView({
      block: "start",
      behavior: scrollBehaviour(),
    });
  }
  function replay(q: SearchQuery) {
    update(q);
    run(q);
  }
  return (
    <div className="min-w-0">
      <form
        ref={form}
        className="panel solver"
        aria-label={
          mode === "crossword"
            ? "Crossword solver"
            : mode === "anagram"
              ? "Anagram solver"
              : "Word finder"
        }
        onSubmit={(e) => {
          e.preventDefault();
          run(query);
        }}
        autoComplete="off"
      >
        <div className="solver-body">
          {query.mode === "crossword" ? (
            <CrosswordFields query={query} set={update} />
          ) : query.mode === "anagram" ? (
            <>
              <label className="field">
                Scrambled letters
                <input
                  className="control tracking-wider"
                  maxLength={30}
                  placeholder="e.g. LISTEN"
                  value={query.letters}
                  onChange={(e) =>
                    update({ ...query, letters: e.target.value.toUpperCase() })
                  }
                />
              </label>
              <p className="small my-4">
                Find exact anagrams and shorter words. Each letter can only be
                used as many times as it appears.
              </p>
              <LengthFilter
                length={query.length}
                set={(length) => update({ ...query, length })}
              />
            </>
          ) : (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                {finderFields.map(([key, label, sample]) => (
                  <label className="field" key={key}>
                    {label}
                    <input
                      className="control"
                      maxLength={20}
                      value={query[key] || ""}
                      placeholder={"e.g. " + sample}
                      onChange={(e) =>
                        update({
                          ...query,
                          [key]: e.target.value
                            .toUpperCase()
                            .replace(
                              key === "pattern" ? /[^A-Z? _]/g : /[^A-Z]/g,
                              "",
                            ),
                        })
                      }
                    />
                  </label>
                ))}
                <LengthFilter
                  length={query.length}
                  set={(length) => update({ ...query, length })}
                />
              </div>
              <p className="small mt-4">
                Use ? for each unknown in a pattern. Required letters must all
                appear. Adding optional letters limits the word to your combined
                supply of letters.
              </p>
            </>
          )}
          {error && (
            <p role="alert" className="error mt-4">
              {error}
            </p>
          )}
          <div className="solver-actions">
            <button className="primary" disabled={busy} type="submit">
              {busy ? (
                <>
                  <LoaderCircle size={20} className="animate-spin" /> Searching…
                </>
              ) : (
                <>
                  <Search size={21} strokeWidth={2.5} />
                  {mode === "crossword"
                    ? "Find Answers"
                    : mode === "anagram"
                      ? "Find Anagrams"
                      : "Find Words"}
                </>
              )}
            </button>
            <button
              className="secondary reset"
              type="button"
              onClick={() => update(initial)}
            >
              <RotateCcw size={18} /> Reset
            </button>
          </div>
        </div>
        <div className="examples">
          <span>
            <Lightbulb size={18} />
            Try an example
          </span>
          {samples[mode].map((q, i) => (
            <button type="button" key={i} onClick={() => replay(q)}>
              {describe(q, true)}
            </button>
          ))}
        </div>
      </form>
      <AdSlot placement="below-solver" />
      <AdSlot placement="mobile" />
      <div className="results-anchor" ref={target}>
        {completed && (
          <Results
            key={completed.id}
            {...completed}
            summary={describe(completed.query)}
            edit={edit}
          />
        )}
      </div>
      {!!searches.length && (
        <details className="history">
          <summary>
            <History size={17} /> Recent searches
          </summary>
          <div className="flex gap-2 flex-wrap">
            {searches.map((q, i) => (
              <button key={i} onClick={() => replay(q)}>
                {describe(q)}
              </button>
            ))}
          </div>
          <button onClick={clearHistory} className="text-action">
            Clear all search history
          </button>
        </details>
      )}
    </div>
  );
}
