"use client";
import { clueTranslation, useTranslation } from "@/components/i18n/Translation";
import { fieldCopy, letterCount } from "@/lib/i18n/fields";
import { useState, useRef, useEffect } from "react";
import {
  History,
  LoaderCircle,
  RotateCcw,
  Search,
  Lightbulb,
} from "lucide-react";
import type { SearchQuery, WordResult } from "@/lib/engine";
import { pagesPreview } from "@/lib/prefetch";
import { useHistory, useSpelling } from "@/lib/preferences";
import { rememberSearches, recordSearch } from "@/lib/analytics";
import { gaSearch, type SearchSource } from "@/lib/google-analytics";
import { CrosswordFields } from "./CrosswordFields";
import { AnagramFields, LengthFilter } from "./AnagramFields";
import { crosswordLayout } from "@/lib/solve-help";
import { takeAnagram } from "@/lib/handoff";
import { takeSearch, trackSearch } from "@/lib/i18n/switch";
import { useDraft } from "@/lib/preferences";
import { Results } from "./Results";
import { AdSlot } from "./AdSlot";

const patternExamples: SearchQuery[] = ["A??LE", "C?L?U?", "P?R?S"].map(
  (pattern) => ({ mode: "crossword", pattern }),
);
const rackExamples: SearchQuery[] = ["ST?NE", "APEL?", "LISTEN"].map(
  (letters) => ({ mode: "anagram", letters }),
);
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
function describeQuery(
  q: SearchQuery,
  { code, t, clues }: ReturnType<typeof useTranslation>,
  example = false,
) {
  const f = fieldCopy(code);
  if (q.mode === "crossword")
    return example && q.clue
      ? q.clue?.includes("(")
        ? q.clue
        : q.clue + " (" + q.pattern?.length + ")"
      : [
          clueTranslation(clues, q.clue),
          q.clue,
          q.enumeration,
          q.pattern ||
            (!q.clue?.endsWith(")") && q.length && letterCount(code, q.length)),
        ]
          .filter(Boolean)
          .join(" · ");
  if (q.mode === "anagram")
    return (
      q.letters +
      (q.pattern ? " · " + q.pattern : q.length ? " (" + q.length + ")" : "") +
      (q.includeOriginal && q.letters.trim()
        ? " · " + (f?.includeOriginal ?? "Include original word")
        : "")
    );
  return [
    q.pattern,
    q.startsWith && q.startsWith + "…",
    q.endsWith && "…" + q.endsWith,
    q.double && (f?.double ?? "Double letters"),
    q.noVowels && (f?.noVowels ?? "No vowels"),
    q.contains && "…" + q.contains + "…",
    q.required && (t?.required ?? "with") + " " + q.required,
    q.optional && (t?.available ?? "using") + " " + q.optional,
    q.excludes && (t?.excludes ?? "without") + " " + q.excludes,
    q.length && letterCount(code, q.length),
  ]
    .filter(Boolean)
    .join(" · ");
}

function scrollBehaviour() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? "instant"
    : "smooth";
}

function startSearchWorker() {
  return new Worker(new URL("../lib/search.worker.ts", import.meta.url), {
    type: "module",
  });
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
  patternFirst = false,
  examplePattern,
}: {
  initial: SearchQuery;
  rememberDraft?: boolean;
  patternFirst?: boolean;
  examplePattern?: string;
}) {
  const { mode } = initial;
  const examples: SearchQuery[] =
    examplePattern && mode === "finder"
      ? [{ ...initial, pattern: examplePattern }]
      : patternFirst
        ? patternExamples
        : initial.mode === "anagram" && initial.includeOriginal
          ? rackExamples
          : samples[mode];
  const language = useTranslation();
  const { code, t } = language;
  const f = fieldCopy(code);
  const describe = (q: SearchQuery, example = false) =>
    describeQuery(q, language, example);
  const labels = {
    startsWith: t?.starts,
    endsWith: t?.ends,
    contains: t?.contains,
    excludes: t?.excludes,
    pattern: f?.pattern,
    required: t?.required,
    optional: t?.available,
  };
  const [query, setQuery] = useState(initial);
  const [locale] = useSpelling();
  const [hints, setHints] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const { draft, saveDraft } = useDraft(mode);
  const [hideDraft, setHideDraft] = useState(false);
  useEffect(() => {
    if (!rememberDraft) return;
    // Delay consumption until mount is committed, even in development Strict Mode.
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      const transfer = takeSearch(location.pathname, mode);
      if (transfer) {
        setQuery(transfer.query);
        setHideDraft(!!describe(transfer.query).trim());
        setHints(transfer.hints);
        if (transfer.submitted)
          run(transfer.query, transfer.restoring ? "restore" : "handoff");
        return;
      }
      if (mode !== "anagram") return;
      const next = takeAnagram();
      if (!next) return;
      setQuery(next);
      setHideDraft(true);
      if (next.letters) run(next, "handoff");
    });
    return () => {
      cancelled = true;
    };
  }, [mode, rememberDraft]);
  const [completed, setCompleted] = useState<{
    results: WordResult[];
    query: SearchQuery;
    id: number;
    alternatives?: { pattern: string; index: number }[];
  } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!rememberDraft) return;
    // The unscrambler preset must follow a language switch even before typing.
    if (
      query === initial &&
      !(query.mode === "anagram" && query.includeOriginal)
    )
      return;
    return trackSearch({ query, submitted: !!completed || busy, hints });
  }, [query, completed, busy, hints, rememberDraft, initial]);
  const [error, setError] = useState("");
  const target = useRef<HTMLDivElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const worker = useRef<Worker | null>(null);
  const counter = useRef(0);
  const { history, record, clearHistory } = useHistory();
  const searches = history.filter((item) => item.mode === mode);
  useEffect(() => {
    // On dedicated tool pages, fetch just the worker scripts in idle time.
    // The worker requests dictionary data only when handed a valid search.
    let idle: number | undefined;
    function prepare() {
      if (worker.current || document.hidden) return;
      try {
        const pending = startSearchWorker();
        worker.current = pending;
        pending.onerror = () => {
          pending.terminate();
          if (worker.current === pending) worker.current = null;
        };
      } catch {
        // A normal search will retry and show the existing error if needed.
      }
    }
    function schedule() {
      idle = window.requestIdleCallback(prepare);
    }
    const connection = (
      navigator as Navigator & {
        connection?: { saveData?: boolean };
      }
    ).connection;
    if (
      pagesPreview &&
      rememberDraft &&
      !connection?.saveData &&
      typeof window.requestIdleCallback === "function"
    ) {
      if (document.readyState === "complete") schedule();
      else window.addEventListener("load", schedule, { once: true });
    }
    return () => {
      window.removeEventListener("load", schedule);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      worker.current?.terminate();
      worker.current = null;
    };
  }, [rememberDraft]);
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
  function run(input: SearchQuery, source: SearchSource | "restore" = "form") {
    const q = { ...input };
    if (q.mode === "crossword") {
      const layout = crosswordLayout(q);
      if (layout.error || layout.conflict || (q.enumeration && !layout.length))
        return setError(
          layout.error
            ? (f?.invalidLength ?? layout.error)
            : (f?.checkLength ??
                "Check the lengths and crossing letters before searching."),
        );
      q.clue = q.clue?.trim() || undefined;
      q.length = layout.length ?? q.length;
      if (!q.pattern?.match(/[a-z]/i)) {
        q.pattern = undefined;
        if (!q.clue && !q.length)
          return setError(
            t?.invalid ??
              "Enter a clue, add a known letter or choose an answer length.",
          );
      }
    } else if (q.mode === "anagram") {
      q.letters = q.letters.replaceAll(" ", "").toUpperCase();
      if (!/^[A-Z?]{2,20}$/.test(q.letters) || q.letters.split("?").length > 3)
        return setError(
          f?.invalidRack ?? "Enter 2 to 20 letters, with at most two blanks.",
        );
      if ((q.pattern?.length ?? q.length ?? 0) > q.letters.length)
        return setError(
          f?.need ??
            "The answer needs more letters than you supplied. Add letters or a blank.",
        );
    } else {
      if (
        !q.length &&
        !q.double &&
        !q.noVowels &&
        !finderFields.some(([k]) => q[k])
      )
        return setError(
          f?.noFilters ?? "Enter some letters or choose a word length.",
        );
      if (
        q.pattern &&
        (q.pattern.length < 2 || (q.length && q.pattern.length !== q.length))
      )
        return setError(
          f?.invalidPattern ??
            "Use one character per letter in your pattern, including question marks. Check the word length.",
        );
    }
    const id = ++counter.current;
    // A language switch restores an existing search. Only report an outcome
    // when the visitor had already opted in at submission time.
    const trackedSource =
      source !== "restore" && gaSearch("submitted", mode, source)
        ? source
        : null;
    const start = performance.now();
    setError("");
    setCompleted(null);
    setBusy(true);
    function failed() {
      worker.current?.terminate();
      worker.current = null;
      if (id !== counter.current) return;
      counter.current++;
      if (trackedSource) gaSearch("failed", mode, trackedSource);
      setBusy(false);
      setError(
        t?.error ??
          "The dictionary could not load. Check your connection and try again.",
      );
    }
    try {
      const w = (worker.current ??= startSearchWorker());
      w.onmessage = ({ data }) => {
        if (data.id !== id || id !== counter.current) return;
        if (data.error) return failed();
        counter.current++;
        setBusy(false);
        setCompleted({
          results: data.results,
          query: q,
          id,
          alternatives: data.alternatives,
        });
        if (source === "restore") return;
        if (trackedSource)
          gaSearch("completed", mode, trackedSource, data.results.length);
        if (rememberDraft) saveDraft();
        if (rememberSearches()) record(q);
        recordSearch({
          mode,
          ms: performance.now() - start,
          count: data.results.length,
          clueMatches:
            q.mode === "crossword" && q.clue
              ? data.results.filter(
                  (result: WordResult) => result.match === "clue",
                ).length
              : undefined,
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
  function replay(
    q: SearchQuery,
    source: "history" | "example" | "suggestion",
  ) {
    setFormKey((k) => k + 1);
    update(q);
    run(q, source);
  }
  return (
    <div className="min-w-0">
      {rememberDraft && draft && !hideDraft && (
        <div className="resume panel">
          <button className="text-action" onClick={() => update(draft)}>
            <History size={17} />
            {f?.resume ?? "Continue solving"}
          </button>
          <span className="small">{describe(draft)}</span>
          <button className="text-action" onClick={() => saveDraft()}>
            {f?.discard ?? "Discard"}
          </button>
        </div>
      )}
      <form
        key={formKey}
        ref={form}
        className="panel solver"
        aria-label={
          t?.[mode] ??
          (mode === "crossword"
            ? "Crossword solver"
            : mode === "anagram"
              ? "Anagram solver"
              : "Word finder")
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
              patternFirst={patternFirst}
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
                    {labels[key] ?? label}
                    <input
                      lang="en"
                      dir="ltr"
                      className="control"
                      maxLength={20}
                      value={query[key] || ""}
                      placeholder={t ? sample : "e.g. " + sample}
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
                  {f?.double ?? "Double letters"}
                </label>
                <label className="hint-switch">
                  <input
                    type="checkbox"
                    checked={!!query.noVowels}
                    onChange={(e) =>
                      update({ ...query, noVowels: e.target.checked })
                    }
                  />
                  {f?.noVowels ?? "No vowels"} (A E I O U)
                </label>
              </div>
              <p className="small mt-2">
                {f?.finderTip ??
                  "Use ? for each unknown in a pattern. Required letters must all appear. Adding optional letters limits the word to your combined supply of letters."}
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
                  <LoaderCircle size={20} className="animate-spin" />{" "}
                  {t?.loading ?? "Searching…"}
                </>
              ) : (
                <>
                  <Search size={21} strokeWidth={2.5} />
                  {mode === "crossword"
                    ? (f?.answers ?? "Find Answers")
                    : mode === "anagram"
                      ? (f?.anagrams ?? "Find Anagrams")
                      : (t?.submit ?? "Find Words")}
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
              <RotateCcw size={18} /> {t?.reset ?? "Reset"}
            </button>
          </div>
        </div>
        <div className="examples">
          <span>
            <Lightbulb size={18} />
            {t?.examples ?? "Try an example"}
          </span>
          {examples.map((q, i) => {
            const translated =
              q.mode === "crossword" && clueTranslation(language.clues, q.clue);
            return (
              <button
                type="button"
                key={i}
                lang={mode === "finder" || translated ? undefined : "en"}
                dir={translated ? undefined : "ltr"}
                onClick={() =>
                  replay(
                    q.mode === "anagram" &&
                      query.mode === "anagram" &&
                      query.includeOriginal
                      ? { ...q, includeOriginal: true }
                      : q,
                    "example",
                  )
                }
              >
                {translated ? (
                  <>
                    {translated}
                    <small lang="en" dir="ltr">
                      {describe(q, true)}
                    </small>
                  </>
                ) : q.mode === "finder" && examplePattern ? (
                  examplePattern
                ) : (
                  describe(q, true)
                )}
              </button>
            );
          })}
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
            replay={(q) => replay(q, "suggestion")}
            hints={hints}
          />
        )}
      </div>
      {!!searches.length && (
        <details className="history">
          <summary>
            <History size={17} /> {t?.recent ?? "Recent searches"}
          </summary>
          <div className="flex gap-2 flex-wrap">
            {searches.map((q, i) => (
              <button key={i} dir="auto" onClick={() => replay(q, "history")}>
                {describe(q)}
              </button>
            ))}
          </div>
          <button onClick={clearHistory} className="text-action">
            {t?.forget ?? "Clear all search history"}
          </button>
        </details>
      )}
    </div>
  );
}
