"use client";
import { useState, useRef, useEffect } from "react";
import {
  History,
  LoaderCircle,
  RotateCcw,
  Search,
  Lightbulb,
} from "lucide-react";
import type { SearchQuery, WordResult } from "@/lib/engine";
import { useHistory, useSpelling } from "@/lib/preferences";
import { rememberSearches, recordSearch } from "@/lib/analytics";
import { CrosswordFields } from "./CrosswordFields";
import { AnagramFields, LengthFilter } from "./AnagramFields";
import { crosswordLayout } from "@/lib/solve-help";
import { takeAnagram } from "@/lib/handoff";
import { useDraft } from "@/lib/preferences";
import { Results } from "./Results";
import { AdSlot } from "./AdSlot";

const samples: Record<SearchQuery["mode"], SearchQuery[]> = {
  crossword: [
    { mode: "crossword", clue: "Shade or hue", pattern: "C?L?U?" },
    { mode: "crossword", clue: "Very happy", pattern: "E???E?" },
    { mode: "crossword", clue: "Frozen dessert (3,5)", pattern: "I?EC???M" },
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
      ? q.clue?.includes("(")
        ? q.clue
        : q.clue + " (" + q.pattern?.length + ")"
      : [
          q.clue,
          q.enumeration,
          q.pattern ||
            (!q.clue?.endsWith(")") && q.length && q.length + " letters"),
        ]
          .filter(Boolean)
          .join(" · ");
  if (q.mode === "anagram")
    return (
      q.letters +
      (q.pattern ? " · " + q.pattern : q.length ? " (" + q.length + ")" : "")
    );
  return [
    q.pattern,
    q.startsWith && q.startsWith + "…",
    q.endsWith && "…" + q.endsWith,
    q.double && "Double letters",
    q.noVowels && "No vowels",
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

const finderFields = [
  ["startsWith", "Starts with", "BR"],
  ["endsWith", "Ends with", "ING"],
  ["contains", "Contains in order", "OU"],
  ["excludes", "Exclude letters", "XYZ"],
  ["pattern", "Pattern", "?A??E"],
  ["required", "Required letters", "AE"],
  ["optional", "Optional letters", "RSTLN"],
] as const;

export function Solver({
  initial,
  rememberDraft = false,
}: {
  initial: SearchQuery;
  rememberDraft?: boolean;
}) {
  const { mode } = initial;
  const [query, setQuery] = useState(initial);
  const [locale] = useSpelling();
  const [hints, setHints] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const { draft, saveDraft } = useDraft(mode);
  const [hideDraft, setHideDraft] = useState(false);
  const unscramble = initial.mode === "anagram" && initial.includeOriginal;
  useEffect(() => {
    if (mode !== "anagram" || !rememberDraft || unscramble) return;
    // Delay consumption until mount is committed, even in development Strict Mode.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const next = takeAnagram();
      if (!next) return;
      setQuery(next);
      setHideDraft(true);
      if (next.letters) run(next);
    });
    return () => {
      cancelled = true;
    };
  }, [mode, rememberDraft, unscramble]);
  const [completed, setCompleted] = useState<{
    results: WordResult[];
    query: SearchQuery;
    id: number;
    alternatives?: { pattern: string; index: number }[];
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
    setHideDraft(true);
    if (rememberDraft)
      saveDraft(q === initial || !describe(q).trim() ? undefined : q);
    counter.current++;
    setError("");
    setBusy(false);
    setCompleted(null);
    setQuery(q);
  }
  function run(input: SearchQuery) {
    const q = { ...input };
    if (q.mode === "crossword") {
      const layout = crosswordLayout(q);
      if (layout.error || layout.conflict || (q.enumeration && !layout.length))
        return setError(
          layout.error ??
            "Check the lengths and crossing letters before searching.",
        );
      q.clue = q.clue?.trim() || undefined;
      q.length = layout.length ?? q.length;
      if (!q.pattern?.match(/[a-z]/i)) {
        q.pattern = undefined;
        if (!q.clue && !q.length)
          return setError(
            "Enter a clue, add a known letter or choose an answer length.",
          );
      }
    } else if (q.mode === "anagram") {
      q.letters = q.letters.replaceAll(" ", "").toUpperCase();
      if (!/^[A-Z?]{2,20}$/.test(q.letters) || q.letters.split("?").length > 3)
        return setError("Enter 2 to 20 letters, with at most two blanks.");
      if ((q.pattern?.length ?? q.length ?? 0) > q.letters.length)
        return setError(
          "The answer needs more letters than you supplied. Add letters or a blank.",
        );
      if (unscramble) q.includeOriginal = true;
      else delete q.includeOriginal;
    } else {
      if (
        !q.length &&
        !q.double &&
        !q.noVowels &&
        !finderFields.some(([k]) => q[k])
      )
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
        setCompleted({
          results: data.results,
          query: q,
          id,
          alternatives: data.alternatives,
        });
        if (rememberDraft) saveDraft();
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
    setFormKey((k) => k + 1);
    update(q);
    run(q);
  }
  return (
    <div className="min-w-0">
      {rememberDraft && draft && !hideDraft && (
        <div className="resume panel">
          <button className="text-action" onClick={() => update(draft)}>
            <History size={17} />
            Continue solving
          </button>
          <span className="small">{describe(draft)}</span>
          <button className="text-action" onClick={() => saveDraft()}>
            Discard
          </button>
        </div>
      )}
      <form
        key={formKey}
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
            <CrosswordFields
              query={query}
              set={update}
              hints={hints}
              onHints={setHints}
            />
          ) : query.mode === "anagram" ? (
            <AnagramFields query={query} set={update} />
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
              <div className="flex gap-x-6 flex-wrap mt-3">
                <label className="hint-switch">
                  <input
                    type="checkbox"
                    checked={!!query.double}
                    onChange={(e) =>
                      update({ ...query, double: e.target.checked })
                    }
                  />
                  Double letters
                </label>
                <label className="hint-switch">
                  <input
                    type="checkbox"
                    checked={!!query.noVowels}
                    onChange={(e) =>
                      update({ ...query, noVowels: e.target.checked })
                    }
                  />
                  No vowels (A E I O U)
                </label>
              </div>
              <p className="small mt-2">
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
                      ? unscramble
                        ? "Unscramble"
                        : "Find Anagrams"
                      : "Find Words"}
                </>
              )}
            </button>
            <button
              className="secondary reset"
              type="button"
              onClick={() => {
                setFormKey((k) => k + 1);
                setHints(false);
                update(initial);
              }}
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
            key={completed.id + "-" + hints}
            {...completed}
            summary={describe(completed.query)}
            edit={edit}
            replay={replay}
            hints={hints}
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
