"use client";

import { useState } from "react";
import Link from "next/link";
import { featuredWords } from "@/lib/featured";
import { WordActions } from "./Results";
import { LetterTiles } from "./LetterTiles";

export function ClueMatches({
  answers,
}: {
  answers: { word: string; definition?: string; related: string[] }[];
}) {
  const sizes = [...new Set(answers.map((w) => w.word.length))].sort(
    (a, b) => a - b,
  );
  const [n, setLength] = useState(0);
  const [pattern, setPattern] = useState("");
  function select(length: number) {
    setLength(length);
    setPattern("?".repeat(length));
  }
  const filtered = answers.filter(
    ({ word }) =>
      !n ||
      (word.length === n &&
        Array.from(pattern).every((l, i) => l === "?" || word[i] === l)),
  );
  return (
    <div className="panel preview clue-matches">
      <div className="flex gap-2 flex-wrap items-center">
        <button type="button" onClick={() => select(0)} aria-pressed={n === 0}>
          All lengths
        </button>
        {sizes.map((size) => (
          <button
            type="button"
            key={size}
            onClick={() => select(size)}
            aria-pressed={n === size}
          >
            {size} letters
          </button>
        ))}
      </div>
      {n > 0 && (
        <div className="mt-5">
          <span className="form-label">Known letters</span>
          <LetterTiles value={pattern} fixedLength onChange={setPattern} />
        </div>
      )}
      <div aria-live="polite">
        {filtered.length === 0 && (
          <p className="my-5">
            None of these answers fits your letters.{" "}
            <Link href="/crossword-solver" className="text-action">
              Try the full solver
            </Link>
          </p>
        )}
        {sizes
          .filter((size) => filtered.some((a) => a.word.length === size))
          .map((size) => (
            <section key={size}>
              <h2 className="result-group mt-6">{size} letters</h2>
              {filtered
                .filter((a) => a.word.length === size)
                .map(({ word, definition, related }) => (
                  <div className="word-row" key={word}>
                    <div className="min-w-0">
                      <strong className="match-word">
                        {featuredWords.includes(word) ? (
                          <Link href={"/word/" + word.toLowerCase()}>
                            {word}
                          </Link>
                        ) : (
                          word
                        )}
                      </strong>
                      {related.length > 0 && (
                        <p className="definition">
                          Also clued as{" "}
                          {related.map((t) => "“" + t + "”").join(" or ")}.
                        </p>
                      )}
                    </div>
                    <WordActions entry={{ word, definition, match: "clue" }} />
                  </div>
                ))}
            </section>
          ))}
      </div>
    </div>
  );
}
