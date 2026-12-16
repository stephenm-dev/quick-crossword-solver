"use client";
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

export function AnagramFields({
  query: q,
  set,
}: {
  query: Anagram;
  set: (q: Anagram) => void;
}) {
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
          Scrambled letters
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
          <Plus size={17} /> Add blank
        </button>
      </div>
      <input
        id="rack"
        className="control tracking-wider"
        maxLength={30}
        placeholder="e.g. LISTEN"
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
        Use up to two question marks for blank tiles. Each blank stands for one
        letter.
      </p>
      <LengthFilter length={q.length} set={resize} />
      <button
        className="text-action mt-3"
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
        {q.pattern ? "Remove crossing letters" : "Add crossing letters"}
      </button>
      {q.pattern && (
        <>
          <LetterTiles
            value={q.pattern}
            label="Anagram crossing letters"
            onChange={(pattern) =>
              set({ ...q, pattern, length: pattern.length })
            }
          />
          <p className="tile-tip">
            These positions must match letters from your rack.
          </p>
        </>
      )}
    </>
  );
}
