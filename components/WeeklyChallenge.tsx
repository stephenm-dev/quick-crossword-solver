"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Lightbulb,
  SpellCheck,
  Trophy,
} from "lucide-react";
import { addDays, checkAnswer, revealLetter, type Play } from "@/lib/daily";
import { gaAction } from "@/lib/google-analytics";
import {
  monday,
  resumeWeekly,
  weeklyFor,
  weeklyScore,
  type WeeklyProgress,
} from "@/lib/weekly";
import { usePreference } from "@/lib/preferences";
import { LetterTiles } from "./LetterTiles";
import {
  PuzzleLinks,
  ShareScore,
  useAchievement,
  useLondonDay,
} from "./Achievements";
import "./Weekly.css";

function weekLabel(week: string) {
  const format = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
  return (
    format.format(new Date(week)) +
    " – " +
    format.format(new Date(addDays(week, 6)))
  );
}

function Rounds({ week }: { week: string }) {
  const [stored, set] = usePreference<WeeklyProgress | null>("weekly.v1", null);
  const { unlock } = useAchievement();
  const progress = resumeWeekly(week, stored);
  const [error, setError] = useState("");
  const clues = weeklyFor(week);
  const { rounds, selected } = progress;
  const current = clues[selected];
  const play = rounds[selected];
  const solved = play.result === "solved";
  const complete = rounds.every((p) => p.result === "solved");

  function choose(index: number) {
    setError("");
    set({ ...progress, selected: index });
  }
  function save(updated: Play) {
    const next = rounds.map((p, index) => (index === selected ? updated : p));
    setError("");
    set({ ...progress, rounds: next });
    if (!complete && next.every((p) => p.result === "solved")) {
      gaAction("puzzle_completed", { game: "weekly" });
      unlock("weekly");
    }
  }
  function check() {
    if (solved) return;
    if (play.letters.includes("?")) {
      setError("Fill in all the letters first.");
      return;
    }
    const next = checkAnswer(play, current.answer, false);
    gaAction("puzzle_checked", { game: "weekly" });
    save(next);
    if (next.result !== "solved")
      setError("Not quite. Try a different answer.");
  }

  return (
    <>
      <div className="weekly-steps" role="group" aria-label="Challenge rounds">
        {clues.map((round, i) => (
          <button
            key={round.title}
            onClick={() => choose(i)}
            aria-pressed={selected === i}
          >
            <span className="weekly-number">
              {rounds[i].result === "solved" ? (
                <>
                  <Check size={18} aria-hidden />
                  <span className="sr-only">Solved</span>
                </>
              ) : (
                i + 1
              )}
            </span>
            <span>
              <b>{round.title}</b>
              <small>{round.difficulty}</small>
            </span>
          </button>
        ))}
      </div>
      <form
        key={selected}
        className="weekly-round"
        onSubmit={(e) => {
          e.preventDefault();
          check();
        }}
      >
        <p className="weekly-progress">
          {rounds.filter((p) => p.result === "solved").length} of 3 solved
        </p>
        {current.rack && (
          <>
            <p className="weekly-rack" aria-label={"Rearrange " + current.rack}>
              {current.rack}
            </p>
            <p className="small mb-2">
              Rearrange these letters to match the clue.
            </p>
          </>
        )}
        <h2>
          {current.clue} ({current.answer.length})
        </h2>
        <LetterTiles
          compact
          fixedLength
          value={play.letters}
          label={current.title + " answer"}
          disabled={solved}
          locked={play.locked}
          invalid={!!error}
          onChange={(letters) => save({ ...play, letters })}
        />
        <div role="status" className="daily-alert">
          {error && <p className="daily-error">{error}</p>}
          {solved && (
            <p className="daily-finish">
              <CheckCircle2 size={18} aria-hidden />
              Solved in {play.guesses}{" "}
              {play.guesses === 1 ? "guess" : "guesses"}!
            </p>
          )}
        </div>
        {!solved ? (
          <>
            {play.hint && (
              <p role="status" className="daily-hint">
                {current.hint}
              </p>
            )}
            <div className="daily-aids">
              <button
                type="button"
                disabled={play.hint}
                onClick={() => {
                  save({ ...play, hint: true });
                  gaAction("puzzle_hint", { game: "weekly" });
                }}
              >
                <Lightbulb size={18} aria-hidden />
                {play.hint ? "Hint used" : "Get hint"}
              </button>
              <button
                type="button"
                disabled={
                  !play.letters.includes("?") ||
                  play.locked.length >= current.answer.length - 1
                }
                onClick={() => {
                  save(revealLetter(play, current.answer));
                  gaAction("puzzle_letter_revealed", { game: "weekly" });
                }}
              >
                <SpellCheck size={19} aria-hidden />
                Reveal letter
              </button>
            </div>
            <button className="primary" type="submit">
              <Check size={19} aria-hidden />
              Check answer
            </button>
          </>
        ) : (
          <>
            {current.explanation && (
              <p className="daily-hint mb-4">{current.explanation}</p>
            )}
            {complete ? (
              <>
                <p className="weekly-award">
                  <Trophy size={22} aria-hidden />
                  Weekly challenge complete!
                </p>
                <ShareScore score={weeklyScore(progress)} game="weekly" />
              </>
            ) : (
              <button
                type="button"
                className="primary"
                onClick={() =>
                  choose(rounds.findIndex((p) => p.result !== "solved"))
                }
              >
                Next round <ArrowRight size={18} aria-hidden />
              </button>
            )}
          </>
        )}
      </form>
    </>
  );
}

export function WeeklyChallenge() {
  const today = useLondonDay();
  const week = today && monday(today);
  return (
    <>
      <h1>Weekly Challenge</h1>
      <p className="weekly-date">
        {week ? weekLabel(week) : "This week"} · Three new rounds every Monday
      </p>
      <div className="panel weekly-panel">
        {week ? (
          <Rounds key={week} week={week} />
        ) : (
          <p className="weekly-loading" role="status">
            Preparing the challenge…
          </p>
        )}
      </div>
      <PuzzleLinks current="weekly" />
      <section className="weekly-rules">
        <h2>How to play</h2>
        <p>
          Play the rounds in any order. Start with a short crossword clue,
          rearrange six letters in the anagram and solve the wordplay in the
          cryptic clue. A hint or a revealed letter still counts towards a
          finish.
        </p>
        <p>
          Complete all three by midnight on Sunday, UK time, to earn the
          Hat-trick badge. Your progress stays in this browser. Weekly rounds
          don’t affect your daily streak.
        </p>
      </section>
    </>
  );
}
