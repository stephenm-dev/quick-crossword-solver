import {
  ArrowLeftRight,
  AudioLines,
  Binary,
  BookA,
  BookOpen,
  CaseUpper,
  Compass,
  Grid3X3,
  Library,
  Lightbulb,
  ListFilter,
  Puzzle,
  Search,
  Shuffle,
  ShipWheel,
} from "lucide-react";

// Shared by the illustrated directory and the header. Only distinct tools
// belong here. Search presets use their parent solver's entry.
export const directoryLinks = {
  "anagram-solver": ["Anagram Solver", Shuffle, "navAnagram"],
  "word-finder": ["Word Finder", Search, "finder"],
  "word-wheel-solver": ["Word Wheel Solver", ShipWheel, "navWheel"],
  "crossword-solver": ["Crossword Solver", Grid3X3, "navCrossword"],
  "cryptic-crossword-helper": ["Cryptic Helper", Puzzle, "navCryptic"],
  "codeword-solver": ["Codeword Solver", Binary, "navCodeword"],
  "daily-crossword": ["Daily Puzzle", "daily", "daily"],
  "mini-crossword": ["Mini Crossword", "mini", "navMini"],
  "weekly-challenge": ["Weekly Challenge", "weekly", "navWeekly"],
  "synonym-finder": ["Synonym Finder", ArrowLeftRight, "navSynonyms"],
  "rhyming-dictionary": ["Rhyming Dictionary", AudioLines, "navRhymes"],
  word: ["Word Lists", ListFilter, "navLists"],
  "crossword-clues": ["Crossword Clue Index", Library, "navClues"],
  "crossword-abbreviations": [
    "Crossword Abbreviations",
    CaseUpper,
    "navAbbreviations",
  ],
  "common-crossword-answers": ["Common Crossword Answers", BookA, "navCommon"],
  "how-to-solve-crosswords": ["How to Solve Crosswords", BookOpen, "navHowTo"],
  "crossword-tips": ["Cryptic Crossword Tips", Lightbulb, "navTips"],
  "cryptic-crossword-indicators": [
    "Cryptic Indicators",
    Compass,
    "navIndicators",
  ],
} as const;

export type DirectorySlug = keyof typeof directoryLinks;

export const gameLinks = [
  "daily-crossword",
  "mini-crossword",
  "weekly-challenge",
] as const satisfies readonly DirectorySlug[];

export const toolGroups = [
  [
    "navWordSolvers",
    "Find words",
    [
      "anagram-solver",
      "word-finder",
      "word-wheel-solver",
      "synonym-finder",
      "rhyming-dictionary",
    ],
  ],
  [
    "navCrosswordSolvers",
    "Crossword help",
    [
      "crossword-solver",
      "cryptic-crossword-helper",
      "codeword-solver",
      "crossword-clues",
      "crossword-abbreviations",
    ],
  ],
  [
    "navGuides",
    "Guides and lists",
    [
      "word",
      "common-crossword-answers",
      "how-to-solve-crosswords",
      "crossword-tips",
      "cryptic-crossword-indicators",
    ],
  ],
] as const satisfies ReadonlyArray<
  readonly [string, string, readonly DirectorySlug[]]
>;
