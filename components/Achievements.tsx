"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Award,
  Check,
  Crosshair,
  Flame,
  Grid2X2,
  Medal,
  Puzzle,
  Share2,
  Trophy,
} from "lucide-react";
import { londonDay, nextMidnight, type dailyStats } from "@/lib/daily";
import { gaAction } from "@/lib/google-analytics";
import { usePreference } from "@/lib/preferences";
import "./daily.css";
import { useTranslation } from "./i18n/Translation";

export function useLondonDay() {
  const [today, setToday] = useState("");
  useEffect(() => {
    let timer: number;
    function update() {
      clearTimeout(timer);
      const now = Date.now();
      const day = londonDay(now);
      setToday(day);
      timer = window.setTimeout(update, nextMidnight(day) - now + 10);
    }
    update();
    document.addEventListener("visibilitychange", update);
    window.addEventListener("pageshow", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("pageshow", update);
    };
  }, []);
  return today;
}

export function dateLabel(day: string, year = false) {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(year ? { year: "numeric" } : {}),
    timeZone: "UTC",
  })
    .format(new Date(day))
    .replace(/^([A-Za-z]+),?\s+/, "$1, ");
}

export function useAchievement() {
  const [awards, setAwards] = usePreference<string[]>("awards.v1", []);
  function unlock(key: "mini" | "weekly") {
    setAwards((previous) =>
      previous.includes(key) ? previous : [...previous, key],
    );
  }
  return { awards, unlock };
}

export function Achievements({
  stats,
}: {
  stats: ReturnType<typeof dailyStats>;
}) {
  const { dayText: d } = useTranslation();
  const { awards } = useAchievement();
  const milestones = [
    {
      title: "First solve",
      text: "Solve a daily clue",
      icon: Award,
      done: stats.solved >= 1,
    },
    {
      title: "On target",
      text: "Get one right first try without help",
      icon: Crosshair,
      done: stats.firstTry >= 1,
    },
    {
      title: "On a roll",
      text: "Reach a 3-day streak",
      icon: Flame,
      done: stats.best >= 3,
    },
    {
      title: "Seven in a row",
      text: "Reach a 7-day streak",
      icon: Medal,
      done: stats.best >= 7,
    },
    {
      title: "Grid finisher",
      text: "Complete a mini crossword",
      icon: Grid2X2,
      done: awards.includes("mini"),
    },
    {
      title: "Hat-trick",
      text: "Finish all three weekly rounds",
      icon: Trophy,
      done: awards.includes("weekly"),
    },
  ];
  return (
    <section className="achievements" id="achievements">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2>{d?.achievements ?? "Achievements"}</h2>
        <span>
          {milestones.filter((b) => b.done).length} {d ? "/" : "of"}{" "}
          {milestones.length} {d ? "" : "earned"}
        </span>
      </div>
      <ul>
        {milestones.map(({ title, text, icon: Icon, done }, index) => (
          <li key={title} data-earned={done}>
            <div aria-hidden="true">
              <Icon size={23} />
              {done && <Check size={17} strokeWidth={3} />}
            </div>
            <strong>
              {d?.badges[index] ?? title}
              <span className="sr-only">
                {done
                  ? (d?.earned ?? ", earned")
                  : (d?.pending ?? ", yet to earn")}
              </span>
            </strong>
            {!d && <p>{text}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function ShareScore({
  score,
  game,
}: {
  score: string;
  game: "mini" | "weekly";
}) {
  const [status, setStatus] = useState("");
  async function share() {
    const path = game === "mini" ? "/mini-crossword" : "/weekly-challenge";
    const text = score + "\n" + window.location.origin + path;
    try {
      if (navigator.share) await navigator.share({ text });
      else {
        await navigator.clipboard.writeText(text);
        setStatus("Result copied.");
      }
      gaAction("puzzle_shared", { game });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        setStatus(text);
    }
  }
  return (
    <>
      <button type="button" className="primary" onClick={share}>
        <Share2 size={18} aria-hidden />
        Share result
      </button>
      <p className="daily-feedback" role="status">
        {status}
      </p>
    </>
  );
}

export function PuzzleLinks({
  current,
  children,
}: {
  current: "daily" | "mini" | "weekly";
  children?: React.ReactNode;
}) {
  const { t, dayText: d } = useTranslation();
  return (
    <nav className="daily-nav" aria-label={t?.more ?? "More puzzles"}>
      {children}
      {current !== "daily" && (
        <Link href="/daily-crossword">
          <Puzzle size={18} aria-hidden />
          Daily Puzzle
        </Link>
      )}
      {current !== "mini" && (
        <Link href="/mini-crossword">
          <Grid2X2 size={18} aria-hidden />
          {d ? d.mini + " (EN)" : "Mini Crossword"}
        </Link>
      )}
      {current !== "weekly" && (
        <Link href="/weekly-challenge">
          <Trophy size={18} aria-hidden />
          {d ? d.weekly + " (EN)" : "Weekly Challenge"}
        </Link>
      )}
      {current !== "daily" && (
        <Link href="/daily-crossword#achievements">
          <Medal size={18} aria-hidden />
          Achievements
        </Link>
      )}
    </nav>
  );
}
