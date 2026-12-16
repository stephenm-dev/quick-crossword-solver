"use client";
import { useReportWebVitals } from "next/web-vitals";
import { recordVital } from "@/lib/analytics";

export function WebVitals() {
  useReportWebVitals(recordVital);
  return null;
}
