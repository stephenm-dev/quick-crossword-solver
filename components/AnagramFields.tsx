"use client";
import { useTranslation } from "@/components/i18n/Translation";
import { fieldCopy, letterCount } from "@/lib/i18n/fields";
import { Plus } from "lucide-react";
import type { SearchQuery } from "@/lib/engine";
import { LetterTiles } from "./LetterTiles";

type Anagram = Extract<SearchQuery, { mode: "anagram" }>;
export function LengthFilter({
  length,
  set,
}: {
  length?: number;
  set: (n?: number) => void;
}) {
  const { code, t } = useTranslation();
  return (
    <label className="field">
      {t?.length ?? "Word length"}
      <select
        className="control"
        value={length || ""}
        onChange={(e) => set(+e.target.value || undefined)}
      >
        <option value="">{t?.any ?? "Any length"}</option>
        {Array.from({ length: 19 }, (_, i) => (
          <option key={i} value={i + 2}>
            {letterCount(code, i + 2)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AnagramFields({
  query: q,
  set,
}: {
  query: Anagram;
  set: (q: Anagram) => void;
}) {
  const { code, t } = useTranslation();
  const f = fieldCopy(code);
  const count = q.letters.replaceAll(" ", "").length;
  function resize(length?: number) {
    set({
      ...q,
      length,
      pattern:
        length && q.pattern
          ? q.pattern.padEnd(length, "?").slice(0, length)
          : undefined,
    });
  }
  return (
    <>
      <div className="rack-label">
        <label className="field" htmlFor="rack">
          {t?.letters ?? "Scrambled letters"}
        </label>
        <button
          className="text-action"
          type="button"
          disabled={
            count >= 20 ||
            q.letters.length >= 30 ||
            q.letters.split("?").length >= 3
          }
          onClick={() => set({ ...q, letters: q.letters + "?" })}
        >
          <Plus size={17} /> {f?.blank ?? "Add blank"}
        </button>
      </div>
      <input
        id="rack"
        lang="en"
        dir="ltr"
        className="control tracking-wider"
        maxLength={30}
        placeholder={t ? "LISTEN" : "e.g. LISTEN"}
        spellCheck={false}
        value={q.letters}
        onChange={(e) =>
          set({
            ...q,
            letters: e.target.value.toUpperCase().replaceAll("_", "?"),
          })
        }
      />
      <p className="small my-4">
        {f?.blankTip ??
          "Use up to two question marks for blank tiles. Each blank stands for one letter."}
      </p>
      <LengthFilter length={q.length} set={resize} />
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4">
        <label className="hint-switch py-3">
          <input
            type="checkbox"
            checked={!!q.includeOriginal}
            onChange={(e) =>
              set({ ...q, includeOriginal: e.target.checked || undefined })
            }
          />
          {f?.includeOriginal ?? "Include original word"}
        </label>
        <button
          className="text-action"
          type="button"
          aria-expanded={!!q.pattern}
          onClick={() => {
            if (q.pattern) set({ ...q, pattern: undefined, length: undefined });
            else {
              const n = q.length ?? (count >= 2 && count <= 20 ? count : 6);
              set({ ...q, pattern: "?".repeat(n), length: n });
            }
          }}
        >
          {q.pattern
            ? (f?.removeCross ?? "Remove crossing letters")
            : (f?.addCross ?? "Add crossing letters")}
        </button>
      </div>
      {q.pattern && (
        <>
          <LetterTiles
            value={q.pattern}
            label={f?.cross ?? "Anagram crossing letters"}
            onChange={(pattern) =>
              set({ ...q, pattern, length: pattern.length })
            }
          />
          <p className="tile-tip">
            {f?.crossTip ??
              "These positions must match letters from your rack."}
          </p>
        </>
      )}
    </>
  );
}
