import { puzzles } from "../puzzles";
import type { Code } from "./locales";
import { getMessages } from "./messages";
import ar from "./clues/ar.json";
import de from "./clues/de.json";
import es from "./clues/es.json";
import fr from "./clues/fr.json";
import it from "./clues/it.json";
import nl from "./clues/nl.json";
import pt from "./clues/pt.json";
import ru from "./clues/ru.json";
import zh from "./clues/zh.json";
import zhHant from "./clues/zh-hant.json";

// This module runs during static generation. Send only the selected language
// to the page, keyed by the English clue so no translation supplies an answer.
export const dailyClues: Record<Code, Record<string, string>> = {
  ar,
  de,
  es,
  fr,
  it,
  nl,
  pt,
  ru,
  zh,
  "zh-hant": zhHant,
};

export function clueBank(code: Code): Record<string, string> {
  const t = getMessages(code);
  const translations = dailyClues[code];
  const bank: Record<string, string> = {
    "shade or hue": t.exampleShade,
    "very happy": t.exampleHappy,
    "frozen dessert": t.exampleDessert,
  };
  for (const [answer, clue] of puzzles) {
    const key = clue.toLowerCase();
    if (translations[answer]) bank[key] = translations[answer];
  }
  return bank;
}
