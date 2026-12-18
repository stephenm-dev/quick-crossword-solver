import { brand, domain, siteOrigin } from "./brand";
import { languageAlternates, pageLanguage, routeFor } from "./i18n/locales";
import type { Metadata } from "next";
export const site = siteOrigin(
  process.env.NEXT_PUBLIC_SITE_URL || `https://${domain}`,
);
export const absolute = (path: string) => new URL(path, site).href;

export function meta(
  path: string,
  title: string,
  description: string,
  noindex = false,
): Metadata {
  const { tool } = pageLanguage(path);
  return {
    title: title.includes(brand) ? title : title + " | " + brand,
    description,
    alternates: {
      canonical: path,
      languages:
        routeFor("en", tool) === path ? languageAlternates(tool) : undefined,
    },
    openGraph: {
      type: "website",
      siteName: brand,
      locale: "en_GB",
      title,
      description,
      url: path,
    },
    robots: noindex ? { index: false, follow: true } : undefined,
  };
}
export const coreLinks = [
  ["/crossword-solver", "Crossword Solver"],
  ["/crossword-solver/missing-letters", "Missing Letter Finder"],
  ["/anagram-solver", "Anagram Solver"],
  ["/word-finder", "Word Finder"],
  ["/daily-crossword", "Daily Puzzle"],
  ["/daily-crossword/archive", "Puzzle Archive"],
  ["/tools", "All word tools"],
];
export const resources = [
  ["/how-to-solve-crosswords", "How to Solve Crosswords"],
  ["/crossword-tips", "Crossword Tips and Guides"],
  ["/dictionary-sources", "Dictionary Sources"],
  ["/about", "About Us"],
  ["/contact", "Contact"],
];
export const lists = [
  ["/5-letter-words", "5-letter words"],
  ["/6-letter-words", "6-letter words"],
  ["/7-letter-words", "7-letter words"],
  ["/words-starting-with/a", "Words starting with A"],
  ["/words-ending-in/ing", "Words ending in ING"],
  ["/words-containing/tion", "Words containing TION"],
  ["/crossword-clues", "Crossword clues"],
];
