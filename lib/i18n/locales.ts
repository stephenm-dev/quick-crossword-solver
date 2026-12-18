export const languages = {
  en: "English",
  es: "Español",
  fr: "Français",
  de: "Deutsch",
  pt: "Português",
  it: "Italiano",
  nl: "Nederlands",
  ru: "Русский",
  ar: "العربية",
  zh: "简体中文",
  "zh-hant": "繁體中文",
} as const;
export type Language = keyof typeof languages;
export type Code = Exclude<Language, "en">;
export const languageKeys = Object.keys(languages) as Language[];
export const codes = languageKeys.filter((lang): lang is Code => lang !== "en");
export const languageTag = (lang: Language) => {
  if (lang === "zh") return "zh-Hans";
  if (lang === "zh-hant") return "zh-Hant";
  return lang;
};
export const pages = {
  crossword: "",
  anagram: "anagram-solver",
  finder: "word-finder",
  daily: "daily-crossword",
  saved: "saved-words",
} as const;
export type Tool = keyof typeof pages;
export const tools = Object.keys(pages) as Tool[];
export const routeFor = (code: Language, tool: Tool) =>
  (code === "en" ? "" : "/" + code) + (pages[tool] ? "/" + pages[tool] : "") ||
  "/";

export function localRoute(key: string) {
  const [code, section = "", ...tail] = key.split("/");
  if (tail.length || !codes.includes(code as Code)) return;
  const tool = tools.find((mode) => pages[mode] === section);
  if (tool) return { code: code as Code, tool };
}

export const localSlugs = codes.flatMap((code) =>
  tools.map((tool) => routeFor(code, tool).slice(1)),
);

export function languageAlternates(tool: Tool) {
  return Object.fromEntries([
    ...languageKeys.map((code) => [languageTag(code), routeFor(code, tool)]),
    ["x-default", routeFor("en", tool)],
  ]);
}

export const pageLanguage = (path: string) => {
  const route = localRoute(path.slice(1));
  if (route) return route;
  if (path === "/word-unscrambler")
    return { code: "en", tool: "anagram" } as const;
  const tool = tools.find((mode) => path === routeFor("en", mode));
  return { code: "en" as const, tool: tool ?? ("crossword" as const) };
};
