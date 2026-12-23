"use client";
import { brand } from "@/lib/brand";

import { useEffect, useState, useRef, Fragment, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  LoaderCircle,
  RotateCcw,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useSpelling } from "@/lib/preferences";
import { gaAction, gaSearch } from "@/lib/google-analytics";
import { parseEnumeration } from "@/lib/enumeration";
import { stageAnagram } from "@/lib/handoff";
import { analyseClue, findAbbreviations } from "@/lib/extraClues";
import {
  keyForWord,
  parseNumbers,
  readKey,
  type ExtraQuery,
  type ExtraOutcome,
  type ExtraResponse,
} from "@/lib/extraSearch";
import { WordRow } from "./Results";
import "./extra.css";

type Completed = { query: ExtraQuery; outcome: ExtraOutcome };
type LookupSource = "form" | "example";
function useLookup() {
  const [locale] = useSpelling();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Completed>();
  const counter = useRef(0);
  const worker = useRef<Worker | null>(null);
  function invalidate(message = "") {
    counter.current++;
    setDone(undefined);
    setBusy(false);
    setError(message);
  }
  useEffect(
    () => () => {
      worker.current?.terminate();
      worker.current = null;
    },
    [],
  );
  function submit(query: ExtraQuery, source: LookupSource = "form") {
    invalidate();
    const id = counter.current;
    const tracked = gaSearch("submitted", query.mode, source);
    setBusy(true);
    const failed = () => {
      worker.current?.terminate();
      worker.current = null;
      if (id !== counter.current) return;
      if (tracked) gaSearch("failed", query.mode, source);
      invalidate(
        "Dictionary unavailable. Check your connection and try again.",
      );
    };
    try {
      const client = (worker.current ??= new Worker(
        new URL("../lib/extra.worker.ts", import.meta.url),
        { type: "module" },
      ));
      client.onmessage = ({ data }: MessageEvent<ExtraResponse>) => {
        if (data.id !== id || id !== counter.current) return;
        if (!data.outcome) return failed();
        counter.current++;
        if (tracked)
          gaSearch(
            "completed",
            query.mode,
            source,
            data.outcome.results.length,
          );
        setDone({ query, outcome: data.outcome });
        setBusy(false);
      };
      client.onerror = failed;
      client.postMessage({ query, id, locale });
    } catch {
      failed();
    }
  }
  return { busy, error, done, submit, invalidate };
}

function Examples({
  samples,
  choose,
}: {
  samples: string[];
  choose: (value: string) => void;
}) {
  return (
    <div className="examples">
      <span>
        <Lightbulb size={18} aria-hidden />
        Try an example
      </span>
      {samples.map((sample) => (
        <button key={sample} type="button" onClick={() => choose(sample)}>
          {sample}
        </button>
      ))}
    </div>
  );
}

function SearchPanel({
  children,
  action,
  search,
  run,
  reset,
  samples,
  choose,
  useCode,
}: {
  children: ReactNode;
  action: string;
  search: ReturnType<typeof useLookup>;
  run: () => void;
  reset: () => void;
  samples: string[];
  choose: (value: string) => void;
  useCode?: (word: string) => void;
}) {
  const { done, busy, error } = search;
  const results = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = results.current;
    if (done && panel) {
      panel.focus({ preventScroll: true });
      if (panel.getBoundingClientRect().top > window.innerHeight * 0.55)
        panel.scrollIntoView({ block: "start" });
    }
  }, [done]);
  return (
    <>
      <form
        className="panel solver"
        autoComplete="off"
        onSubmit={(e) => {
          e.preventDefault();
          run();
        }}
        onReset={() => {
          reset();
          search.invalidate();
        }}
      >
        <div className="solver-body">
          {children}
          {error && (
            <p className="error mt-4" role="alert">
              {error}
            </p>
          )}
          <div className="solver-actions">
            <button className="primary" disabled={busy} type="submit">
              {busy ? (
                <>
                  <LoaderCircle
                    size={19}
                    aria-hidden
                    className="animate-spin"
                  />
                  Searching…
                </>
              ) : (
                <>
                  <Search size={19} aria-hidden />
                  {action}
                </>
              )}
            </button>
            <button className="secondary reset" type="reset">
              <RotateCcw size={17} aria-hidden />
              Reset
            </button>
          </div>
        </div>
        <Examples samples={samples} choose={choose} />
      </form>
      {done && (
        <div className="extra-output panel" tabIndex={-1} ref={results}>
          {done.query.mode === "cryptic" ? (
            <ClueHints
              clue={done.query.clue}
              pattern={done.query.pattern}
              outcome={done.outcome}
            />
          ) : (
            <Matches outcome={done.outcome} apply={useCode} />
          )}
        </div>
      )}
    </>
  );
}

function Matches({
  outcome,
  apply,
}: {
  outcome: ExtraOutcome;
  apply?: (word: string) => void;
}) {
  const [length, pickLength] = useState("");
  const [sort, pickSort] = useState("");
  const [page, setPage] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const sizes = [...new Set(outcome.results.map((r) => r.word.length))].sort(
    (a, b) => a - b,
  );
  const filtered = outcome.results.filter(
    (row) => !length || row.word.length === +length,
  );
  if (sort === "az")
    filtered.sort((a, b) => a.word.localeCompare(b.word, "en"));
  if (sort === "long") filtered.sort((a, b) => b.word.length - a.word.length);
  const step = 10;
  function jump(next: number) {
    gaAction("results_paged");
    setPage(next);
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start" });
  }
  return (
    <>
      <h2 ref={heading} aria-live="polite" tabIndex={-1}>
        {filtered.length
          ? filtered.length.toLocaleString("en-GB") +
            (filtered.length === 1 ? " match" : " matches")
          : "No matches found"}
      </h2>
      {!filtered.length ? (
        <p className="mt-3">
          {outcome.feedback ??
            (apply
              ? "Check for a wrong code or remove a known letter."
              : "Try a shorter minimum length or choose a different centre letter.")}
        </p>
      ) : (
        <>
          {apply && (
            <p className="small mt-2">
              Choose a word to fill the key. Then enter another number sequence
              to keep working on your puzzle.
            </p>
          )}
          <div className="result-controls flex flex-wrap gap-2 my-4">
            {sizes.length > 1 && (
              <select
                aria-label="Filter by word length"
                value={length}
                onChange={(e) => {
                  pickLength(e.target.value);
                  gaAction("results_filtered");
                  setPage(0);
                }}
              >
                <option value="">All lengths</option>
                {sizes.map((n) => (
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
                pickSort(e.target.value);
                gaAction("results_sorted");
                setPage(0);
              }}
            >
              <option value="">Best matches</option>
              <option value="az">A to Z</option>
              <option value="long">Longest first</option>
            </select>
          </div>
          {filtered.slice(step * page, step * (page + 1)).map((row) => (
            <div className="extra-match" key={row.word}>
              <WordRow entry={row} query={{ mode: "finder" }} />
              {apply && (
                <button
                  type="button"
                  className="text-action"
                  onClick={() => apply(row.word)}
                >
                  <Check size={17} />
                  Use {row.word}
                </button>
              )}
            </div>
          ))}
          {filtered.length > step && (
            <div className="flex items-center justify-between mt-5 small">
              <button
                className="icon-button"
                disabled={page < 1}
                onClick={() => jump(page - 1)}
                aria-label="Previous results"
              >
                <ChevronLeft />
              </button>
              Page {page + 1} of {Math.ceil(filtered.length / step)}
              <button
                className="icon-button"
                disabled={(page + 1) * step >= filtered.length}
                onClick={() => jump(page + 1)}
                aria-label="Next results"
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}

function ClueHints({
  clue,
  pattern,
  outcome,
}: {
  clue: string;
  pattern: string;
  outcome: ExtraOutcome;
}) {
  const cues = analyseClue(clue);
  return (
    <>
      <h2>Possible wordplay</h2>
      <p className="marked-clue">
        {cues.map((cue, i) => (
          <Fragment key={cue.start}>
            {clue.slice(i ? cues[i - 1].end : 0, cue.start)}
            <mark>{cue.phrase}</mark>
          </Fragment>
        ))}
        {clue.slice(cues.at(-1)?.end ?? 0)}
      </p>
      {cues.length ? (
        <>
          <p className="small">
            These words can have several uses. Check the start and end of the
            clue for the definition.
          </p>
          <dl className="extra-cues">
            {cues.map((cue) => (
              <div key={cue.start}>
                <dt>
                  <b>{cue.phrase}</b>
                  <span className="tag">{cue.kind}</span>
                </dt>
                <dd>{cue.explanation}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p>
          No indicators stood out. Try looking for two definitions of the same
          word.
        </p>
      )}
      {outcome.results.length ? (
        <details className="extra-reveal">
          <summary>
            Show possible answers ({outcome.results.length})
            <ChevronDown size={18} />
          </summary>
          <p className="small">
            These words fit a letter trick. Check their meaning against the rest
            of the clue.
          </p>
          {outcome.results.map((entry) => (
            <WordRow
              key={entry.word}
              entry={entry}
              query={{ mode: "finder", pattern }}
            />
          ))}
        </details>
      ) : (
        <p className="small mt-3">{outcome.feedback}</p>
      )}
      {outcome.anagrams?.map((letters) => (
        <Link
          className="text-action mt-3"
          href="/anagram-solver"
          key={letters}
          onClick={() => stageAnagram(letters, pattern || undefined)}
        >
          Try {letters} in Anagram Solver <ArrowRight size={16} />
        </Link>
      ))}
    </>
  );
}

function Cryptic() {
  const [value, setValue] = useState("");
  const [pattern, setPattern] = useState("");
  const search = useLookup();
  function run(clue: string, letters: string, source?: LookupSource) {
    const parsed = parseEnumeration(clue);
    if (parsed.error) return search.invalidate(parsed.error);
    if (!parsed.clue.match(/[A-Za-z]/))
      return search.invalidate("Enter your crossword clue first.");
    if (
      letters &&
      (!/^[A-Z?]{2,20}$/.test(letters) ||
        (parsed.length && parsed.length !== letters.length))
    )
      return search.invalidate(
        "Check that the pattern and clue length agree. Use ? for each missing letter.",
      );
    search.submit(
      { mode: "cryptic", clue: clue.trim(), pattern: letters },
      source,
    );
  }
  return (
    <SearchPanel
      search={search}
      action="Get hints"
      run={() => run(value, pattern)}
      reset={() => {
        setValue("");
        setPattern("");
      }}
      samples={[
        "Quiet, listen out (6)",
        "Bird found in car park item (4)",
        "Draw back for a hospital room (4)",
      ]}
      choose={(sample) => {
        setValue(sample);
        setPattern("");
        run(sample, "", "example");
      }}
    >
      <div className="extra-fields">
        <label className="field">
          Cryptic clue
          <input
            className="control"
            maxLength={160}
            value={value}
            placeholder="e.g. Quiet, listen out (6)"
            onChange={(e) => {
              setValue(e.target.value);
              search.invalidate();
            }}
          />
        </label>
        <label className="field">
          Known letters
          <input
            className="control"
            maxLength={20}
            value={pattern}
            placeholder="Optional, e.g. S????T"
            onChange={(e) => {
              setPattern(e.target.value.toUpperCase().replace(/[. _]/g, "?"));
              search.invalidate();
            }}
          />
        </label>
      </div>
      <p className="small mt-4">
        Include the answer length in brackets or add a pattern with ? for gaps.
        We’ll flag possible wordplay and hide any suggestions until you open
        them.
      </p>
    </SearchPanel>
  );
}

function Abbreviations() {
  const [term, setTerm] = useState("");
  const items = findAbbreviations(term);
  return (
    <>
      <div className="panel solver">
        <div className="solver-body">
          <label className="field">
            Clue word or abbreviation
            <input
              className="control"
              type="search"
              maxLength={40}
              value={term}
              placeholder="e.g. Doctor or DR"
              onChange={(e) => setTerm(e.target.value)}
            />
          </label>
          <p className="small mt-3">
            Search either way. A single letter looks up clues for that letter.
          </p>
        </div>
        <Examples
          samples={["Doctor", "Love", "Quiet", "King", "R", "ST"]}
          choose={setTerm}
        />
      </div>
      <section className="extra-output panel">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 aria-live="polite">
            {items.length} {items.length === 1 ? "reading" : "readings"}
          </h2>
          {term && (
            <button className="text-action" onClick={() => setTerm("")}>
              Show all
            </button>
          )}
        </div>
        {!items.length ? (
          <p className="mt-3">
            No matching entry. Try fewer letters or search for the full clue
            word.
          </p>
        ) : (
          <dl className="extra-abbreviations">
            {items.map(({ letters, clue, note }) => (
              <div key={letters + clue}>
                <dt>
                  <b>{letters}</b> {clue}
                </dt>
                <dd>{note}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>
    </>
  );
}

function Lookup({ rhymes }: { rhymes: boolean }) {
  const [word, setWord] = useState("");
  const search = useLookup();
  function run(input: string, source?: LookupSource) {
    const word = input.trim().toUpperCase();
    if (!/^[A-Z]{2,20}$/.test(word))
      return search.invalidate("Enter a single word of 2 to 20 letters.");
    search.submit({ mode: rhymes ? "rhymes" : "synonyms", word }, source);
  }
  return (
    <SearchPanel
      search={search}
      action={rhymes ? "Find rhymes" : "Find synonyms"}
      run={() => run(word)}
      reset={() => setWord("")}
      samples={
        rhymes
          ? ["Light", "Sky", "Love", "Rain"]
          : ["Quick", "Happy", "Brave", "Calm"]
      }
      choose={(sample) => {
        setWord(sample);
        run(sample, "example");
      }}
    >
      <label className="field">
        {rhymes ? "Word to rhyme with" : "Word to look up"}
        <input
          className="control"
          type="text"
          value={word}
          onChange={(e) => {
            setWord(e.target.value);
            search.invalidate();
          }}
          maxLength={20}
          placeholder={rhymes ? "e.g. light" : "e.g. quick"}
        />
      </label>
      {rhymes ? (
        <p className="small mt-4">
          We compare sounds from the last stressed vowel. Carnegie Mellon’s{" "}
          <a href="/extra/CMUdict.txt">CMUdict</a> uses US pronunciations, so
          some rhymes will differ in UK accents.
        </p>
      ) : (
        <p className="small mt-4">
          Explore single-word alternatives from{" "}
          <Link href="/dictionary-sources">WordNet</Link> and {brand}. Different
          senses of your word may appear together.
        </p>
      )}
    </SearchPanel>
  );
}

function Codeword() {
  const [text, setText] = useState("");
  const [known, setKnown] = useState("");
  const [message, setMessage] = useState("");
  const sequence = useRef<HTMLInputElement>(null);
  const search = useLookup();
  const codes = parseNumbers(text);
  const { key } = readKey(known);
  function changeKey(text: string) {
    setKnown(text.toUpperCase());
    setMessage("");
    search.invalidate();
  }
  function run(numbers: string, letters: string, source?: LookupSource) {
    const codes = parseNumbers(numbers);
    const { error, key } = readKey(letters);
    if (!codes.length)
      return search.invalidate(
        "Enter 2 to 20 numbers between 1 and 26, separated by spaces.",
      );
    if (error) return search.invalidate(error);
    search.submit({ mode: "code", codes, key }, source);
  }
  function apply(word: string) {
    const updated = keyForWord(codes, word, key);
    changeKey(updated);
    setMessage(
      "Added " +
        word +
        " to your key. Enter the next sequence or edit the key below.",
    );
    sequence.current?.select();
    sequence.current?.scrollIntoView({ block: "center" });
  }
  const samples: Record<string, string> = {
    "1 2 2 3 4": "1=A, 3=L",
    "4 2 3 3 2 1": "4=L, 2=E",
    "5 1 4 2 5": "5=R, 4=V",
  };
  return (
    <SearchPanel
      search={search}
      action="Find words"
      run={() => run(text, known)}
      reset={() => {
        setText("");
        setKnown("");
        setMessage("");
      }}
      samples={Object.keys(samples)}
      choose={(sample) => {
        setText(sample);
        changeKey(samples[sample]);
        run(sample, samples[sample], "example");
      }}
      useCode={apply}
    >
      <label className="field">
        Number sequence
        <input
          className="control"
          ref={sequence}
          maxLength={80}
          placeholder="e.g. 1 2 2 3 4"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setMessage("");
            search.invalidate();
          }}
        />
      </label>
      <p className="small mt-3">
        Enter one word with spaces between its numbers. Each number from 1 to 26
        belongs to a different letter.
      </p>
      {codes.length > 0 && (
        <ol className="extra-codes" aria-label="Decoded letters">
          {codes.map((n, i) => (
            <li key={i}>
              <span>{n}</span>
              {key[n] ?? "?"}
            </li>
          ))}
        </ol>
      )}
      {message && (
        <p role="status" className="mt-3">
          {message}
        </p>
      )}
      <label className="field mt-4">
        Known numbers and letters
        <input
          className="control"
          value={known}
          maxLength={180}
          placeholder="Optional, e.g. 1=A, 3=L"
          onChange={(e) => changeKey(e.target.value)}
        />
      </label>
      <p className="small mt-2">
        Include any numbers you’ve already solved, even those in other words.
      </p>
    </SearchPanel>
  );
}

function Wheel() {
  const [letters, setLetters] = useState("");
  const [minimum, setMinimum] = useState(4);
  const [repeat, setRepeat] = useState(false);
  const search = useLookup();
  const ring = letters.padEnd(Math.max(letters.length, 5), "?").slice(1);
  function run(
    letters: string,
    minimum: number,
    repeat: boolean,
    source?: LookupSource,
  ) {
    if (!/^[A-Z]{4,9}$/.test(letters))
      return search.invalidate(
        "Enter 4 to 9 letters, with the centre letter first.",
      );
    if (minimum > letters.length && !repeat)
      return search.invalidate(
        "Reduce the minimum length or allow repeated tiles.",
      );
    search.submit({ mode: "wheel", letters, minimum, repeat }, source);
  }
  const change = (next: string) => {
    setLetters(next);
    search.invalidate();
  };
  return (
    <SearchPanel
      search={search}
      action="Find words"
      run={() => run(letters, minimum, repeat)}
      reset={() => {
        setLetters("");
        setMinimum(4);
        setRepeat(false);
      }}
      samples={["PAINTER", "STATION", "TREASURES"]}
      choose={(sample) => {
        change(sample);
        setMinimum(4);
        setRepeat(false);
        run(sample, 4, false, "example");
      }}
    >
      <div className="extra-wheel-layout">
        <div
          className="extra-wheel"
          role="group"
          aria-label="Choose the centre letter"
        >
          <b aria-label={"Centre letter " + (letters[0] ?? "not set")}>
            {letters[0] ?? "?"}
          </b>
          {[...ring].map((letter, index) => {
            const angle = (2 * Math.PI * index) / ring.length;
            return (
              <button
                style={{
                  left: 50 + Math.sin(angle) * 39 + "%",
                  top: 50 - Math.cos(angle) * 39 + "%",
                }}
                key={index}
                type="button"
                disabled={letter === "?"}
                aria-label={"Move " + letter + " to the centre"}
                onClick={() => {
                  const tiles = [...letters];
                  tiles[index + 1] = letters[0];
                  tiles[0] = letter;
                  change(tiles.join(""));
                }}
              >
                {letter}
              </button>
            );
          })}
        </div>
        <div className="min-w-0">
          <label className="field">
            Wheel letters
            <input
              className="control"
              spellCheck={false}
              maxLength={9}
              placeholder="e.g. PAINTER"
              value={letters}
              onChange={(e) =>
                change(e.target.value.toUpperCase().replace(/[^A-Z]/g, ""))
              }
            />
          </label>
          <p className="small mt-2">
            Enter 4 to 9 letters. The centre letter is required. Type it first
            or tap a tile to move it to the centre.
          </p>
          <label className="field mt-4">
            Minimum length
            <select
              className="control"
              value={minimum}
              onChange={(e) => {
                setMinimum(+e.target.value);
                search.invalidate();
              }}
            >
              {[3, 4, 5, 6, 7, 8, 9].map((n) => (
                <option value={n} key={n}>
                  {n} letters
                </option>
              ))}
            </select>
          </label>
          <label className="extra-repeat">
            <input
              type="checkbox"
              checked={repeat}
              onChange={(e) => {
                setRepeat(e.target.checked);
                search.invalidate();
              }}
            />
            Allow repeated use of a tile
          </label>
        </div>
      </div>
    </SearchPanel>
  );
}

export function ExtraTool({ slug }: { slug: string }) {
  return (
    <div className="extras" key={slug}>
      {slug === "cryptic-crossword-helper" ? (
        <Cryptic />
      ) : slug === "crossword-abbreviations" ? (
        <Abbreviations />
      ) : slug === "codeword-solver" ? (
        <Codeword />
      ) : slug === "word-wheel-solver" ? (
        <Wheel />
      ) : (
        <Lookup rhymes={slug === "rhyming-dictionary"} />
      )}
    </div>
  );
}
