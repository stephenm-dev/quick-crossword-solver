"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { featuredWords } from "@/lib/featured";
import { useTranslation } from "@/components/i18n/Translation";
import { routeFor } from "@/lib/i18n/locales";
import { letterCount, resultText } from "@/lib/i18n/results";
import { WordActions } from "./Results";
import { LetterTiles } from "./LetterTiles";
import { countLetters } from "@/lib/solve-help";
import { enumerationOf } from "@/lib/enumeration";

export function ClueMatches({
  answers,
}: {
  answers: { word: string; definition?: string; related: string[] }[];
}) {
  const { code, t } = useTranslation();
  const r = resultText[code];
  const sizes = [...new Set(answers.map((w) => countLetters(w.word)))].sort(
    (a, b) => a - b,
  );
  const [n, setLength] = useState(0);
  const [pattern, setPattern] = useState("");
  function select(length: number) {
    setLength(length);
    setPattern("?".repeat(length));
  }
  const filtered = answers.filter(({ word }) => {
    const letters = word.replace(/[ -]/g, "");
    return (
      !n ||
      (letters.length === n &&
        Array.from(pattern).every((l, i) => l === "?" || letters[i] === l))
    );
  });
  return (
    <div className="panel preview clue-matches">
      <div className="flex gap-2 flex-wrap items-center">
        <button type="button" onClick={() => select(0)} aria-pressed={n === 0}>
          {r.allLengths}
        </button>
        {sizes.map((size) => (
          <button
            type="button"
            key={size}
            onClick={() => select(size)}
            aria-pressed={n === size}
          >
            {letterCount(code, size)}
          </button>
        ))}
      </div>
      {n > 0 && (
        <div className="mt-5">
          <span className="form-label">{t?.known ?? "Known letters"}</span>
          <LetterTiles
            label={t?.known}
            value={pattern}
            fixedLength
            onChange={setPattern}
          />
        </div>
      )}
      <div aria-live="polite">
        {filtered.length === 0 && (
          <p className="my-5">
            {r.noFit}{" "}
            <Link
              href={
                code === "en"
                  ? "/crossword-solver"
                  : routeFor(code, "crossword")
              }
              className="text-action"
            >
              {r.full}
            </Link>
          </p>
        )}
        {sizes
          .filter((size) => filtered.some((a) => countLetters(a.word) === size))
          .map((size) => (
            <section key={size}>
              <h2 className="result-group mt-6">{letterCount(code, size)}</h2>
              {filtered
                .filter((a) => countLetters(a.word) === size)
                .map(({ word, definition, related }) => (
                  <div className="word-row" key={word}>
                    <div className="min-w-0">
                      <strong className="match-word" lang="en" dir="ltr">
                        {featuredWords.includes(word) ? (
                          <Link href={"/word/" + word.toLowerCase()}>
                            {word}
                          </Link>
                        ) : (
                          word
                        )}
                      </strong>
                      {/[ -]/.test(word) && (
                        <span className="small"> ({enumerationOf(word)})</span>
                      )}
                      {related.length > 0 && (
                        <p className="definition">
                          {r.also}{" "}
                          {related.map((clue, index) => (
                            <Fragment key={clue}>
                              {index > 0 && " " + r.or + " "}
                              <bdi lang="en" dir="ltr">
                                “{clue}”
                              </bdi>
                            </Fragment>
                          ))}
                          {code === "zh" || code === "zh-hant" ? "。" : "."}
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
