"use client";
import { useSearchParams } from "next/navigation";
import { DailyPuzzle, DailyArchive } from "./DailyPuzzle";

export function Archive() {
  const day = useSearchParams().get("day");
  return day === null ? <DailyArchive /> : <DailyPuzzle key={day} day={day} />;
}
