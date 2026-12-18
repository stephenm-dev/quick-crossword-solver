"use client";
import { useTranslation } from "@/components/i18n/Translation";
import { ClueTranslation } from "./i18n/ClueTranslation";
import { fieldCopy } from "@/lib/i18n/fields";
import { useRef, useState } from "react";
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
  patternFirst,
}: {
  query: Crossword;
  set: (q: Crossword) => void;
  hints: boolean;
  onHints: (next: boolean) => void;
  patternFirst: boolean;
}) {
  const { code, t } = useTranslation();
  const f = fieldCopy(code);
  const clueInput = useRef<HTMLInputElement>(null);
  const [showClue, setShowClue] = useState(false);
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
  const clueField = (
    <label className="field">
      <span>
        {t?.clue ?? "Crossword clue"}{" "}
        <span className="optional">({t?.optional ?? "optional"})</span>
      </span>
      <input
        className="control"
        lang="en"
        dir="ltr"
        ref={clueInput}
        onFocus={patternFirst ? () => setShowClue(true) : undefined}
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
        placeholder={
          t ? `Shade or hue (6) · ${t.exampleShade}` : "e.g. Shade or hue (6)"
        }
      />
    </label>
  );
  return (
    <>
      <div className={patternFirst ? "pattern-first" : "cross-fields"}>
        {!patternFirst && clueField}
        <div className="field">
          <span id="length-label">{t?.length ?? "Answer length"}</span>
          <div className="stepper" dir="ltr">
            <button
              type="button"
              aria-label={t?.lengthMinus ?? "Decrease answer length"}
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
                  {t ? `${n} (${t.any})` : `${n} tiles (any length for a clue)`}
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
              aria-label={t?.lengthPlus ?? "Increase answer length"}
              disabled={n >= 20}
              onClick={() => resize(n + 1)}
            >
              <Plus size={20} />
            </button>
          </div>
        </div>
      </div>
      {t && clue && <ClueTranslation text={clue} />}
      <div className="known">
        <div className="flex flex-wrap items-center justify-between gap-x-2">
          <span className="form-label">{t?.known ?? "Known letters"}</span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              className="text-action"
              aria-expanded={custom || multipart}
              onClick={split}
            >
              {custom || multipart
                ? (f?.single ?? "Single word")
                : (f?.split ?? "Split words")}
            </button>
            <button
              className="text-action"
              type="button"
              onClick={() =>
                set({ ...q, pattern: undefined, length: length ?? n })
              }
            >
              <Eraser size={16} /> {t?.clear ?? "Clear"}
            </button>
          </div>
        </div>
        {(custom || q.enumeration) && (
          <label className="small split-word">
            {f?.lengths ?? "Word lengths"}
            <input
              className="control"
              lang="en"
              dir="ltr"
              placeholder={t ? "3,5 / 6-2-3" : "3,5 or 6-2-3"}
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
            {f?.conflict(length ?? n, n) ??
              `The clue asks for ${length} letters. Your pattern has ${n}.`}
            <button
              type="button"
              onClick={() => set({ ...q, length, pattern: undefined })}
            >
              {f?.useLength ?? "Use clue length and clear letters"}
            </button>
            <button type="button" onClick={() => resize(n)}>
              {f?.keep ?? "Keep my letters"}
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
              (f?.divided(enumeration ?? "") ??
              "Answer split into " +
                enumeration +
                ". Leave unknown tiles blank.")
            ) : q.clue?.trim() && !q.length && !q.pattern && !length ? (
              (f?.allLengths ??
              "Searching all lengths. Add a number like (5) to limit results.")
            ) : t ? (
              t.unknown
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
            {f?.hints ?? "Hints only"}
          </label>
        </div>
      </div>
      {patternFirst && (
        <div className="mt-3">
          {showClue || q.clue ? (
            clueField
          ) : (
            <button
              className="text-action"
              type="button"
              onClick={() => {
                setShowClue(true);
                requestAnimationFrame(() => clueInput.current?.focus());
              }}
            >
              <Plus size={17} aria-hidden /> Add a crossword clue
            </button>
          )}
        </div>
      )}
    </>
  );
}
