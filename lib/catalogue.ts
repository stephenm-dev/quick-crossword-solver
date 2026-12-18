import { localSlugs } from "./i18n/locales";
import { brand } from "./brand";
import { cluePages, extraTools, activities, collections } from "./directory";
import type { SearchQuery } from "./engine";
import { featuredWords } from "./featured";
export { featuredWords } from "./featured";
export const wordLists: {
  slug: string;
  title: string;
  query: Extract<SearchQuery, { mode: "finder" }>;
}[] = [
  {
    slug: "5-letter-words/starting-with/s",
    title: "5-letter words starting with S",
    query: { mode: "finder", startsWith: "S", length: 5 },
  },
  {
    slug: "6-letter-words/ending-in/er",
    title: "6-letter words ending in ER",
    query: { mode: "finder", endsWith: "ER", length: 6 },
  },
  {
    slug: "words-with-double-letters",
    title: "Words with double letters",
    query: { mode: "finder", double: true },
  },
  {
    slug: "words-without-vowels",
    title: "Words without vowels",
    query: { mode: "finder", noVowels: true },
  },
  ...Array.from({ length: 10 }, (_, i) => ({
    slug: i + 3 + "-letter-words",
    title: i + 3 + "-letter words",
    query: { mode: "finder" as const, length: i + 3 },
  })),
  ...Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ", (letter) => ({
    slug: "words-starting-with/" + letter.toLowerCase(),
    title: "Words starting with " + letter,
    query: { mode: "finder" as const, startsWith: letter },
  })),
  ...["ED", "ER", "ING", "LY", "OUS", "TION"].map((end) => ({
    slug: "words-ending-in/" + end.toLowerCase(),
    title: "Words ending in " + end,
    query: { mode: "finder" as const, endsWith: end },
  })),
  ...["TION", "QU", "OU", "IGH"].map((part) => ({
    slug: "words-containing/" + part.toLowerCase(),
    title: "Words containing " + part,
    query: { mode: "finder" as const, contains: part },
  })),
];

export const info = {
  about: [
    "About Us",
    `Learn about ${brand}, a collection of free crossword and word tools for British English puzzles.`,
  ],
  contact: [
    "Contact",
    "Send a question, report an error in a puzzle or suggest a dictionary improvement.",
  ],
  cookies: [
    "Cookie Policy",
    `How ${brand} uses browser storage for puzzle progress, preferences and search history.`,
  ],
  privacy: [
    "Privacy Policy",
    `Learn how ${brand} handles local searches, personal settings and messages you send.`,
  ],
  terms: [
    "Terms of Use",
    `Terms for using ${brand}’s crossword solver, dictionaries, guides and daily puzzles.`,
  ],
  "dictionary-sources": [
    "Dictionary Sources",
    "Where our words, definitions, frequency information and original puzzle clues come from, with licence notices.",
  ],
  "how-to-solve-crosswords": [
    "How to Solve Crosswords",
    "A step-by-step introduction to British crossword clues, answer lengths and using crossing letters.",
  ],
  "crossword-tips": [
    "Crossword Tips and Guides",
    "Spot anagrams, hidden words, double definitions and other ways into a tricky crossword, with worked examples.",
  ],
  "saved-words": [
    "Saved Words",
    "Revisit your bookmarked crossword answers and definitions on this device.",
  ],
} as const;
export type InfoKey = keyof typeof info;

export const tools = {
  "crossword-solver": {
    title: "Crossword Solver",
    seo: "Crossword Clue Solver – UK Answers and Patterns",
    subtitle: "Search by clue or fill in the letters you know from your grid.",
    description:
      "Find crossword answers by clue, answer length and known letters. Compare possible meanings with a British English dictionary.",
    initial: { mode: "crossword" },
    faqs: [
      [
        "What counts as a clue match?",
        `${brand} compares your words with clue phrases, synonyms and definitions. A clue match is a suggestion, so check that the meaning and every crossing letter work.`,
      ],
      [
        "How do I look up a clue of any length?",
        "Type the clue and leave the tiles untouched. If you have already edited the length, press Reset first. You can filter by length once the answers appear.",
      ],
      [
        "Can I solve a multi-word clue?",
        "Yes. Paste the clue with its length, such as Frozen dessert (3,5), or choose Split words and enter 3,5. Use a hyphen for a hyphenated answer. We search a separate phrase list for these patterns.",
      ],
    ],
  },
  "crossword-solver/missing-letters": {
    title: "Missing Letter Finder",
    seo: "Crossword Solver with Missing Letters",
    subtitle:
      "Fill in the crossing letters and leave an empty tile for each gap.",
    description:
      "Find missing letters in a crossword answer. Type a pattern, paste question marks or use blank tiles for unknown letters.",
    initial: { mode: "crossword" },
    faqs: [
      [
        "How should I enter two consecutive gaps?",
        "Use one question mark for each missing letter. A??LE has five letters, so it can match APPLE. A?LE has four and will give different answers.",
      ],
      [
        "How do I paste a crossword pattern?",
        "Paste the entire pattern into any letter tile. Spaces, underscores and question marks each take one position. A pasted pattern sets the answer length automatically.",
      ],
      [
        "Why do the results have yellow letters?",
        "Yellow highlights show the letters that complete the gaps. If a crossing letter is wrong, clear that tile and search again.",
      ],
    ],
  },
  "anagram-solver": {
    title: "Anagram Solver",
    seo: "Anagram Solver – Unscramble Letters into Words",
    subtitle:
      "Rearrange your letters to find exact anagrams and shorter words.",
    description:
      "Unscramble up to 20 letters with a UK anagram solver. See full anagrams, find shorter words and sort A to Z.",
    initial: { mode: "anagram", letters: "" },
    faqs: [
      [
        "What is an exact anagram?",
        "An exact anagram uses every letter once for each time it appears. LISTEN can become SILENT, ENLIST, INLETS or TINSEL. The original spelling is left out.",
      ],
      [
        "Can I make a shorter word?",
        "Yes. Select a smaller word length or filter the results by “Shorter word”. LISTEN can also give LINE and TEN.",
      ],
      [
        "Does the order of letters matter?",
        "No. Spaces are ignored too. Repeated letters do matter, so you need both Es in RESCUE to make SECURE.",
      ],
    ],
  },
  "word-unscrambler": {
    title: "Word Unscrambler",
    seo: "Word Unscrambler – Make Words from Your Letters",
    subtitle:
      "Use any or all of your letters, including up to two blank tiles.",
    description:
      "Make English words from a rack of letters. Filter by length or crossing letters and check which letters fill your blank tiles.",
    initial: { mode: "anagram", letters: "", includeOriginal: true },
    faqs: [
      [
        "How is this different from the anagram solver?",
        "The unscrambler keeps the letters in their original order as a possible result too. Select a shorter length to find words made from a subset of your rack.",
      ],
      [
        "How can I use a blank?",
        "Add a question mark or choose Add blank. A blank can represent any one letter, highlighted in yellow in the results.",
      ],
    ],
  },
  "word-finder": {
    title: "Word Finder",
    seo: "Word Finder – Search by Starting, Ending or Missing Letters",
    subtitle:
      "Combine letters, patterns and word length to narrow down your list.",
    description:
      "Find English words by length, first or last letters, wildcards, required letters and exclusions. Browse British word lists.",
    initial: { mode: "finder" },
    faqs: [
      [
        "How do “Contains” and “Required letters” differ?",
        "Contains keeps the letters together in order. Entering OU matches COLOUR. Required letters may occur anywhere, so OU can also find UNION.",
      ],
      [
        "How do I use the optional letters?",
        "Add required letters first, then put the rest of your available letters in Optional letters. Results use only those letters and respect repeated letters.",
      ],
      [
        "Can I use wildcards?",
        "Enter a question mark, space or underscore for each gap in Pattern. Combine it with any of the other fields. A pattern always specifies the full word length.",
      ],
    ],
  },
} as const;
export type ToolKey = keyof typeof tools;
export const staticSlugs = [
  ...localSlugs,
  ...Object.keys(tools),
  ...Object.keys(extraTools),
  ...Object.keys(activities),
  ...Object.keys(collections),
  ...cluePages.map((item) => item.slug),
  ...Object.keys(info),
  "daily-crossword",
  "word",
  ...wordLists.map((item) => item.slug),
  ...featuredWords.map((w) => "word/" + w.toLowerCase()),
];
