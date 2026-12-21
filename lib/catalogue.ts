import { localSlugs } from "./i18n/locales";
import { brand } from "./brand";
import { cluePages, extraTools, activities, collections } from "./directory";
import type { SearchQuery } from "./engine";
import { featuredWords } from "./featured";
export { featuredWords } from "./featured";
type ListExample = { pattern: string; tip: string };
const lengthExamples: Partial<Record<number, ListExample>> = {
  5: {
    pattern: "R?B?N",
    tip: "A red-breasted garden bird gives ROBIN. Check for an O in the second square and an I in the fourth.",
  },
  7: {
    pattern: "THEAT??",
    tip: "British THEATRE and American THEATER fit the same seven squares. Check the final two crossings to decide which spelling to use.",
  },
  9: {
    pattern: "????FINCH",
    tip: "Check the fourth crossing. L gives BULLFINCH, F gives CHAFFINCH and D gives GOLDFINCH.",
  },
};

export const wordLists: {
  slug: string;
  title: string;
  query: Extract<SearchQuery, { mode: "finder" }>;
  example?: ListExample;
}[] = [
  {
    slug: "5-letter-words/starting-with/s",
    title: "5-letter words starting with S",
    query: { mode: "finder", startsWith: "S", length: 5 },
    example: {
      pattern: "SP??E",
      tip: "A church tower might have a SPIRE. For “garden tool”, try SPADE. An A in the third square still leaves SPARE for “extra”.",
    },
  },
  {
    slug: "5-letter-words/ending-in/y",
    title: "5-letter words ending in Y",
    query: { mode: "finder", endsWith: "Y", length: 5 },
    example: {
      pattern: "DAI?Y",
      tip: "The fourth letter separates DAILY (“every day”), DAIRY (“milk shop”) and DAISY (“flower”).",
    },
  },
  {
    slug: "6-letter-words/ending-in/er",
    title: "6-letter words ending in ER",
    query: { mode: "finder", endsWith: "ER", length: 6 },
    example: {
      pattern: "RU??ER",
      tip: "Try RUNNER for “athlete”, RUDDER for “steering device” or RUBBER for “eraser” in a British puzzle. Each has a different double letter.",
    },
  },
  {
    slug: "7-letter-words/starting-with/s",
    title: "7-letter words starting with S",
    query: { mode: "finder", startsWith: "S", length: 7 },
    example: {
      pattern: "S???ION",
      tip: "For “railway stop” try STATION. If the second letter is E, check the third square for C in SECTION (“part”) or S in SESSION (“sitting”).",
    },
  },
  {
    slug: "9-letter-words/ending-in/tion",
    title: "9-letter words ending in TION",
    query: { mode: "finder", endsWith: "TION", length: 9 },
    example: {
      pattern: "E????TION",
      tip: "EDUCATION fits “schooling” and ELEVATION fits “height”. Both end in ATION, so a crossing near the start is more useful.",
    },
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
    example: lengthExamples[i + 3],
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
    seo: "UK Crossword Clue Solver",
    subtitle: "Search by clue or fill in the letters you know from your grid.",
    description:
      "Enter a crossword clue with its length, like “Garden bird (5)”. Compare answers, check crossing letters and see British spellings first.",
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
    seo: "Missing Letter Finder for Crosswords",
    subtitle:
      "Enter the letters you know. Leave a gap for each missing letter.",
    description:
      "Find crossword answers with missing letters. Paste a pattern like A??LE, check possible words and names, then add a crossing letter to narrow the list.",
    initial: { mode: "crossword" },
    faqs: [
      [
        "How do I paste a pattern with two gaps?",
        "Paste A??LE or A__LE into any tile. Both patterns set the answer length to five. Each question mark, underscore or space stands for one missing letter.",
      ],
      [
        "Can I find place names from crossing letters?",
        "Yes. Try P?R?S without a clue, then choose Proper names in the results to find PARIS. The dictionary includes a selection of names.",
      ],
      [
        "What if no words fit?",
        "Count the squares again, including any gaps at the ends. Clear the crossing letter you trust least and search again. If a word now fits, check the clue that gave you that letter.",
      ],
    ],
  },
  "anagram-solver": {
    title: "Anagram Solver",
    seo: "Anagram Solver – Unscramble Letters",
    subtitle:
      "Rearrange your letters to find exact anagrams and shorter words.",
    description:
      "Unscramble up to 20 letters with a UK anagram solver. See full anagrams, find shorter words and sort A to Z.",
    initial: { mode: "anagram", letters: "" },
    faqs: [
      [
        "What is an exact anagram?",
        "An exact anagram uses every letter as many times as it appears. LISTEN can become SILENT, ENLIST, INLETS or TINSEL. Tick “Include original word” to see LISTEN too.",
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
    seo: "Word Unscrambler with Blank Tiles",
    subtitle:
      "Make words from your letters. Use a question mark for a blank tile.",
    description:
      "Unscramble letters with up to two blank tiles. Find shorter words, see which letters the blanks supply and use crossing letters to fix them in place.",
    initial: { mode: "anagram", letters: "", includeOriginal: true },
    faqs: [
      [
        "How many blank tiles can I use?",
        "Use up to two. Type a question mark or choose Add blank for each one. The results underline the letters supplied by blanks.",
      ],
      [
        "Can I use the same letter twice?",
        "You need one tile for each letter. To make APPLE from APEL, add a second P or a blank tile.",
      ],
      [
        "Why does my original word appear?",
        "This page includes your original word by default. Enter LISTEN and you’ll see it alongside its anagrams. Untick “Include original word” to leave it out.",
      ],
    ],
  },
  "word-finder": {
    title: "Word Finder",
    seo: "Word Finder by Length and Letters",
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
