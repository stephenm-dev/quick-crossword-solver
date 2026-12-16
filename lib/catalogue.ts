import type { SearchQuery } from "./engine";
// Restrict discovery to reviewed words with a definition and example clues.
export const featuredWords = [
  "ALERT",
  "APPLE",
  "BREAD",
  "CENTRE",
  "COAST",
  "COLOUR",
  "CROSSWORD",
  "DREAM",
  "FAVOURITE",
  "GREEN",
  "LEMON",
  "LIGHT",
  "LISTEN",
  "ORANGE",
  "ORGANISE",
  "PENCIL",
  "PLANE",
  "PUZZLE",
  "RAIN",
  "RAINBOW",
  "RIVER",
  "ROBIN",
  "SILENT",
  "STONE",
  "THEATRE",
  "TRAIN",
  "WATER",
];

export const wordLists: {
  slug: string;
  title: string;
  query: Extract<SearchQuery, { mode: "finder" }>;
}[] = [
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
    "Learn about Cluefold, a collection of free crossword and word tools for British English puzzles.",
  ],
  contact: [
    "Contact",
    "Send a question, report an error in a puzzle or suggest a dictionary improvement.",
  ],
  cookies: [
    "Cookie Policy",
    "How Cluefold uses browser storage for puzzle progress, preferences and search history.",
  ],
  privacy: [
    "Privacy Policy",
    "Learn how Cluefold handles local searches, personal settings and messages you send.",
  ],
  terms: [
    "Terms of Use",
    "Terms for using Cluefold’s crossword solver, dictionaries, guides and daily puzzles.",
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
        "Cluefold compares your words with clue phrases, synonyms and definitions. A clue match is a suggestion, so check that the meaning and every crossing letter work.",
      ],
      [
        "How do I look up a clue of any length?",
        "Type the clue and leave the tiles untouched. If you have already edited the length, press Reset first. You can filter by length once the answers appear.",
      ],
      [
        "Can I solve a multi-word clue?",
        "You can type a phrase as your clue. The dictionary currently returns single words and some proper names. For a two-part answer, try the pattern for each word separately.",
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
  ...Object.keys(tools),
  ...Object.keys(info),
  "daily-crossword",
  "word",
  ...wordLists.map((item) => item.slug),
  ...featuredWords.map((w) => "word/" + w.toLowerCase()),
];
