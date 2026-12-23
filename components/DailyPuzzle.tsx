"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Eye,
  Flame,
  Lightbulb,
  Share2,
  SpellCheck,
} from "lucide-react";
import { DailyArt } from "@/components/Art";
import { LetterTiles } from "@/components/LetterTiles";
import { gaAction } from "@/lib/google-analytics";
import { routePrefetch } from "@/lib/prefetch";
import {
  addDays,
  archiveSize,
  checkAnswer,
  countdown,
  dailyKey,
  dailyStats,
  inArchive,
  londonDay,
  nextMidnight,
  puzzleFor,
  restore,
  revealLetter,
  shareText,
  start,
  type Play,
  type Plays,
} from "@/lib/daily";
import {
  Achievements,
  dateLabel,
  PuzzleLinks,
  useLondonDay,
} from "./Achievements";
import "./daily.css";
import { clueTranslation, useTranslation } from "./i18n/Translation";
import { ClueTranslation } from "./i18n/ClueTranslation";
import { routeFor } from "@/lib/i18n/locales";

const archive = "/daily-crossword/archive";
const daily = "/daily-crossword";

function usePuzzles() {
  const today = useLondonDay();
  const [plays, setPlays] = useState<Plays>({});
  const [temporary, setTemporary] = useState(false);

  useEffect(() => {
    function restorePlays() {
      try {
        setPlays(restore(localStorage.getItem(dailyKey)));
      } catch {
        setTemporary(true);
      }
    }
    function sync(event: StorageEvent) {
      if (event.key === dailyKey || event.key === null) restorePlays();
    }
    restorePlays();
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("storage", sync);
    };
  }, []);

  function save(day: string, play: Play) {
    const updated = { ...plays, [day]: play };
    setPlays(updated);
    try {
      localStorage.setItem(dailyKey, JSON.stringify(updated));
    } catch {
      setTemporary(true);
    }
  }
  return { today, plays, save, temporary };
}

function Timer({ day }: { day: string }) {
  const { t } = useTranslation();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const timer = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  return (
    <span role="timer" aria-label={t?.nextPuzzle ?? "Next puzzle in"} dir="ltr">
      <Clock3 aria-hidden size={16} />
      {countdown(nextMidnight(day) - now)}
    </span>
  );
}

function PuzzleForm({
  day,
  play,
  save,
  compact,
  past,
}: {
  day: string;
  play: Play;
  save: (play: Play) => void;
  compact: boolean;
  past: boolean;
}) {
  const { t, dayText: d, clues } = useTranslation();
  const { answer, clue, hint } = puzzleFor(day);
  const translated = clueTranslation(clues, clue);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [feedback, setFeedback] = useState("");
  const complete = play.result !== "playing";
  const solved = play.result === "solved";

  function check() {
    if (complete) return;
    if (play.letters.includes("?")) {
      setError(t?.retry ?? "Fill in all the letters first.");
      return;
    }
    const next = checkAnswer(
      play,
      answer,
      !past && day === londonDay(Date.now()),
    );
    save(next);
    if (!past) {
      gaAction("puzzle_checked", { game: "daily" });
      if (next.result === "solved")
        gaAction("puzzle_completed", { game: "daily" });
    }
    setConfirm(false);
    setError(
      next.result === "solved"
        ? ""
        : (t?.retry ?? "Not quite. Try a different answer."),
    );
  }

  async function share() {
    const text = shareText(day, play, window.location.origin);
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setFeedback(t?.copied ?? "Result copied.");
      }
      if (!past) gaAction("puzzle_shared", { game: "daily" });
    } catch (e) {
      if (!(e instanceof Error && e.name === "AbortError")) setFeedback(text);
    }
  }

  return (
    <form
      className="daily-body"
      onSubmit={(event) => {
        event.preventDefault();
        check();
      }}
    >
      {translated && <p className="daily-translation">{translated}</p>}
      <p className="daily-clue" lang="en" dir="ltr">
        {clue}&nbsp;<span>({answer.length})</span>
      </p>
      <LetterTiles
        compact
        fixedLength
        label={t?.daily ?? "Daily puzzle answer"}
        locked={play.locked}
        disabled={complete}
        invalid={!!error}
        value={play.letters}
        onChange={(letters) => {
          setError("");
          setConfirm(false);
          save({ ...play, letters });
        }}
      />
      <div className="daily-alert" role="status">
        {error ? (
          <p className="daily-error">{error}</p>
        ) : complete ? (
          <p className="daily-finish">
            {solved ? (
              <>
                <CheckCircle2 aria-hidden size={18} />
                {t && d ? (
                  t.solved + " " + d.attempts + " · " + play.guesses
                ) : (
                  <>
                    Solved in {play.guesses}{" "}
                    {play.guesses === 1 ? "guess" : "guesses"}!
                  </>
                )}
              </>
            ) : (
              (t?.revealed ?? "Answer revealed")
            )}
          </p>
        ) : null}
      </div>
      {complete ? (
        <>
          <button type="button" className="primary" onClick={share}>
            <Share2 aria-hidden size={18} />
            {t?.share ?? "Share result"}
          </button>
          <p className="daily-feedback" role="status">
            {feedback}
          </p>
        </>
      ) : (
        <>
          {play.hint && (
            <div className="daily-hint">
              <p lang="en" dir="ltr" role="status">
                {hint}
              </p>
              {t && <ClueTranslation text={hint} />}
            </div>
          )}
          <div className="daily-aids">
            <button
              type="button"
              aria-expanded={play.hint}
              disabled={play.hint}
              onClick={() => {
                setError("");
                save({ ...play, hint: true });
                if (!past) gaAction("puzzle_hint", { game: "daily" });
              }}
            >
              <Lightbulb aria-hidden size={18} />
              {t?.hint ?? (play.hint ? "Hint used" : "Get hint")}
            </button>
            <button
              type="button"
              disabled={
                !play.letters.includes("?") ||
                play.locked.length >= answer.length - 1
              }
              onClick={() => {
                setError("");
                setConfirm(false);
                save(revealLetter(play, answer));
                if (!past)
                  gaAction("puzzle_letter_revealed", { game: "daily" });
              }}
            >
              <SpellCheck aria-hidden size={19} />
              {t?.revealLetter ?? "Reveal letter"}
            </button>
          </div>
          <button className="primary" type="submit">
            <Check aria-hidden size={20} strokeWidth={2.4} />
            {t?.check ?? "Check answer"}
          </button>
          {!compact &&
            (confirm ? (
              <div className="daily-confirm">
                <p>
                  {t?.confirmReveal ??
                    "Revealing the answer ends this puzzle. It won’t count as solved."}
                </p>
                <button type="button" onClick={() => setConfirm(false)}>
                  {t?.keepPlaying ?? "Keep playing"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirm(false);
                    setError("");
                    save({ ...play, result: "revealed", letters: answer });
                    if (!past) gaAction("puzzle_revealed", { game: "daily" });
                  }}
                >
                  {t?.reveal ?? "Show answer"}
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="daily-mini-link"
                onClick={() => setConfirm(true)}
              >
                <Eye size={17} aria-hidden />
                {t?.reveal ?? "Reveal answer"}
              </button>
            ))}
        </>
      )}
    </form>
  );
}

function Stats({ plays, today }: { plays: Plays; today: string }) {
  const { t, dayText: d } = useTranslation();
  const stats = dailyStats(plays, today);
  const labels = [
    [stats.solved, d?.solved ?? "Solved"],
    [stats.firstTry, d?.first ?? "First try"],
    [stats.streak, t?.streak ?? "Day streak"],
    [stats.best, d?.best ?? "Best streak"],
  ];
  return (
    <section className="daily-stats">
      <h2>{d?.stats ?? "Your daily puzzle stats"}</h2>
      <dl>
        {labels.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {t ? (
        <p>{t.data}</p>
      ) : (
        <>
          {" "}
          <p>
            Keep your streak by solving a new puzzle each day before midnight UK
            time. Hints and revealed letters are fine. First tries count only
            unaided solves.
          </p>
          <p>
            Past puzzles count towards your total, but can’t extend a streak.
            Stats stay in this browser.
          </p>
        </>
      )}
      <Achievements stats={stats} />
    </section>
  );
}

export function DailyPuzzle({
  compact = false,
  day,
}: {
  compact?: boolean;
  day?: string;
}) {
  const { code, t, dayText: d } = useTranslation();
  const dailyPath = routeFor(code, "daily");
  const { today, plays, save, temporary } = usePuzzles();
  const past = day !== undefined;
  const target = day ?? today;
  if (past && today && !inArchive(target, today))
    return (
      <section className="daily-list">
        <h1>Puzzle unavailable</h1>
        <p>Choose a puzzle from the past {archiveSize} days.</p>
        <Link href={archive}>Browse the archive</Link>
      </section>
    );
  return (
    <>
      <section
        className={`daily-card ${compact ? "daily-compact" : "daily-full"}`}
      >
        <header className="daily-head">
          <div>
            {compact ? (
              <h2>
                <Link href={dailyPath} prefetch={routePrefetch}>
                  {t?.daily ?? "Daily Puzzle"}
                </Link>
              </h2>
            ) : (
              <h1>{past ? "Past puzzle" : (t?.daily ?? "Daily Puzzle")}</h1>
            )}
            <p>
              {today
                ? t
                  ? new Intl.DateTimeFormat(code, {
                      month: "long",
                      day: "numeric",
                      weekday: "long",
                      timeZone: "UTC",
                    }).format(new Date(target))
                  : dateLabel(target, !compact)
                : "\u00a0"}
            </p>
          </div>
          <div className="daily-art">
            <DailyArt />
          </div>
        </header>
        {today ? (
          <PuzzleForm
            day={target}
            key={target}
            play={plays[target] ?? start(puzzleFor(target).answer)}
            save={(play) => save(target, play)}
            compact={compact}
            past={past}
          />
        ) : (
          <div
            className="daily-body daily-placeholder"
            role="status"
            aria-label={t?.daily ?? "Loading puzzle"}
          >
            <span />
            <span />
          </div>
        )}
        {temporary && (
          <p className="daily-warning">
            {d?.storage ?? "This browser couldn’t save your progress."}
          </p>
        )}
        <div className="daily-foot">
          <Link
            href={dailyPath}
            prefetch={routePrefetch}
            title={t?.dailyLink ?? "See your daily puzzle and streak"}
          >
            <Flame
              size={19}
              aria-hidden
              fill="#ffcb48"
              color="#d76112"
              strokeWidth={1.8}
            />
            {today ? dailyStats(plays, today).streak : "–"}{" "}
            {t?.streak ?? "day streak"}
          </Link>
          <div title={t?.nextPuzzle ?? "Time until the next puzzle"}>
            <span>{t?.nextPuzzle ?? "Next in"}</span>
            {today ? <Timer day={today} /> : "––:––:––"}
          </div>
        </div>
      </section>
      {!compact && (
        <>
          <PuzzleLinks current="daily">
            <Link href={archive}>
              <CalendarDays size={19} aria-hidden />
              {d ? d.archive + " (EN)" : "Puzzle archive"}
            </Link>
            {past && (
              <Link href={daily}>
                Today’s puzzle <ChevronRight size={18} aria-hidden />
              </Link>
            )}
          </PuzzleLinks>
          {today && <Stats plays={plays} today={today} />}
        </>
      )}
    </>
  );
}

export function DailyArchive() {
  const { today, plays } = usePuzzles();
  const [count, setCount] = useState(15);
  return (
    <section className="daily-list">
      <h1>Daily puzzle archive</h1>
      <p>
        Catch up on the last {archiveSize} days of clues. Try a past puzzle or{" "}
        <Link href={daily}>play today’s puzzle</Link>.
      </p>
      {today && (
        <>
          <ul>
            {Array.from({ length: count }, (_, i) => {
              const day = addDays(today, -i - 1);
              const result = plays[day]?.result;
              return (
                <li key={day}>
                  <Link href={`${archive}?day=${day}`}>
                    <div>
                      <strong>{dateLabel(day, true)}</strong>
                      <p>{puzzleFor(day).clue}</p>
                    </div>
                    <span>
                      {result === "solved"
                        ? "Solved"
                        : result === "revealed"
                          ? "Revealed"
                          : result
                            ? "Resume"
                            : "Play"}
                      <ChevronRight size={18} aria-hidden />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {count < archiveSize && (
            <button
              className="secondary"
              onClick={() => setCount(Math.min(archiveSize, count + 15))}
            >
              More puzzles
            </button>
          )}
          <Stats plays={plays} today={today} />
        </>
      )}
    </section>
  );
}
