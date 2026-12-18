"use client";
import { createContext, useContext } from "react";
import type { Code, Language } from "@/lib/i18n/locales";
import type { Messages } from "@/lib/i18n/messages";
import { parseEnumeration } from "@/lib/enumeration";
import type { dailyLabels } from "@/lib/i18n/daily-copy";
type Translation = {
  code: Language;
  t?: Messages;
  dayText?: (typeof dailyLabels)[Code];
  clues?: Record<string, string>;
};
const Context = createContext<Translation>({ code: "en" });
export function TranslationProvider({
  code,
  t,
  dayText,
  clues,
  children,
}: Translation & { children: React.ReactNode }) {
  return (
    <Context.Provider value={{ code, t, dayText, clues }}>
      {children}
    </Context.Provider>
  );
}
export const useTranslation = () => useContext(Context);

// Only the text of an English clue is translated. Its printed word lengths
// and the exact text used by the worker are independent of the interface.
export function clueTranslation(clues: Translation["clues"], text?: string) {
  if (!clues || !text) return;
  const key = parseEnumeration(text).clue.toLowerCase().replace(/\s+/g, " ");
  return Object.hasOwn(clues, key) ? clues[key] : undefined;
}
