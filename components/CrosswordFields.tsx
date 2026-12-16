"use client";
import { useState } from "react";
import { Eraser, Minus, Plus } from "lucide-react";
import type { SearchQuery } from "@/lib/engine";
import { crosswordLayout, withClue } from "@/lib/solve-help";
import { LetterTiles } from "./LetterTiles";

type Crossword = Extract<SearchQuery, { mode: "crossword" }>;
export function CrosswordFields({
  query: q,
  set,
  hints,
  onHints,
}: {
  query: Crossword;
  set: (q: Crossword) => void;
  hints: boolean;
  onHints: (next: boolean) => void;
}) {
  const [custom, setCustom] = useState(false);
  const { length, groups, conflict, clue, enumeration } = crosswordLayout(q);
  const pattern = q.pattern || "?".repeat(length ?? q.length ?? 6);
  const n = pattern.length;
  const multipart = !!groups && groups.length > 1;
  function resize(size: number) {
    setCustom(false);
    set({
      ...q,
      clue: clue || undefined,
      length: size,
      enumeration: undefined,
      pattern: pattern.padEnd(size, "?").slice(0, size),
    });
  }
  function split() {
    if (custom || multipart) {
      setCustom(false);
      set({ ...q, clue, enumeration: undefined, length: n });
    } else setCustom(true);
  }
  return (
    <>
      <div className="cross-fields">
        <label className="field">
          <span>
            Crossword clue <span className="optional">(optional)</span>
          </span>
          <input
            className="control"
            maxLength={140}
            value={q.clue || ""}
            onChange={(e) => {
              const next = withClue(q, e.target.value);
              if (next.clue?.match(/\(\d[^)]*\)$/)) {
                setCustom(false);
                next.enumeration = undefined;
              }
              set(next);
            }}
            placeholder="e.g. Shade or hue (6)"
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
                value={q.length || q.pattern || length ? n : ""}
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
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <span className="form-label">Known letters</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              className="text-action"
              aria-expanded={custom || multipart}
              onClick={split}
            >
              {custom || multipart ? "Single word" : "Split words"}
            </button>
            <button
              className="text-action"
              type="button"
              onClick={() =>
                set({ ...q, pattern: undefined, length: length ?? n })
              }
            >
              <Eraser size={16} /> Clear
            </button>
          </div>
        </div>
        {(custom || q.enumeration) && (
          <label className="small split-word">
            Word lengths
            <input
              className="control"
              placeholder="3,5 or 6-2-3"
              maxLength={39}
              value={q.enumeration ?? ""}
              onChange={(e) => {
                const part = e.target.value.replace(/[^0-9,-]/g, "");
                const next = { ...q, clue, enumeration: part };
                const size = crosswordLayout(next).length;
                set(
                  size && !/[A-Z]/.test(pattern)
                    ? { ...next, length: size, pattern: undefined }
                    : next,
                );
              }}
            />
          </label>
        )}
        {conflict && (
          <div role="alert" className="conflict">
            The clue asks for {length} letters. Your pattern has {n}.
            <button
              type="button"
              onClick={() => set({ ...q, length, pattern: undefined })}
            >
              Use clue length and clear letters
            </button>
            <button type="button" onClick={() => resize(n)}>
              Keep my letters
            </button>
          </div>
        )}
        <LetterTiles
          value={pattern}
          groups={groups}
          separators={enumeration}
          onChange={(value) =>
            set({ ...q, pattern: value, length: value.length })
          }
        />
        <div className="tip-row">
          <div className="tile-tip">
            {multipart ? (
              "Answer split into " +
              enumeration +
              ". Leave unknown tiles blank."
            ) : q.clue?.trim() && !q.length && !q.pattern && !length ? (
              "Searching all lengths. Add a number like (5) to limit results."
            ) : (
              <>
                Use <b>?</b> or a space for each unknown letter.
              </>
            )}
          </div>
          <label className="hint-switch">
            <input
              type="checkbox"
              checked={hints}
              onChange={(e) => onHints(e.target.checked)}
            />{" "}
            Hints only
          </label>
        </div>
      </div>
    </>
  );
}
