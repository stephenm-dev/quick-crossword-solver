export const extraTools = {
  "cryptic-crossword-helper": [
    "Cryptic Crossword Helper",
    "Look for possible wordplay, abbreviations and hidden answers in a clue.",
  ],
  "crossword-abbreviations": [
    "Crossword Abbreviations",
    "Look up a clue word or a short form to see how setters use it.",
  ],
  "synonym-finder": [
    "Synonym Finder",
    "Explore related meanings and find a word that fits your grid.",
  ],
  "codeword-solver": [
    "Codeword Solver",
    "Match repeated numbers to letters and narrow down possible words.",
  ],
  "word-wheel-solver": [
    "Word Wheel Solver",
    "Form words from the letters around a wheel using the centre letter each time.",
  ],
  "rhyming-dictionary": [
    "Rhyming Dictionary",
    "Find words that share an ending sound, even when the spellings differ.",
  ],
} as const;
export type ExtraKey = keyof typeof extraTools;

export const activities = {
  "mini-crossword": [
    "Daily Mini Crossword",
    "Solve a fresh 5×5 crossword every day. Fill six intersecting answers and check your grid.",
  ],
  "weekly-challenge": [
    "Weekly Challenge",
    "Try three levels of wordplay each week and track your achievements.",
  ],
} as const;

export const collections = {
  tools: [
    "All word tools",
    "Choose a solver, explore a guide or take on a new word puzzle.",
  ],
  "crossword-clues": [
    "Crossword Clue Index",
    "Look up familiar clues and narrow possible answers by length and crossing letters.",
  ],
  "common-crossword-answers": [
    "Common Crossword Answers",
    "Get to know short words, abbreviations and familiar answers that fit tricky corners.",
  ],
  "cryptic-crossword-indicators": [
    "Cryptic Crossword Indicators",
    "Explore twelve kinds of wordplay with signals to look for and ideas to try.",
  ],
} as const;

export const clueGuides = [
  [
    "very-happy",
    "Very happy",
    "The adjective can describe a passing mood or a reaction to news. With nine squares, check the first crossing to distinguish DELIGHTED from OVERJOYED.",
  ],
  [
    "shade-or-hue",
    "Shade or hue",
    "The U makes all the difference. British grids usually need six squares for COLOUR. A five-square entry may use the American spelling.",
  ],
  [
    "happy",
    "Happy",
    "Think about the mood. GLAD often suggests relief or pleasure, MERRY can suggest celebration and PLEASED often signals satisfaction.",
  ],
  [
    "cheerful",
    "Cheerful",
    "HAPPY, JOLLY and MERRY all fit five squares. A double letter in the middle helps identify each one. Check the second or third square.",
  ],
  [
    "quick",
    "Quick",
    "FAST has four letters. For five letters, RAPID is often used of change or movement, while SWIFT can also be the name of a bird.",
  ],
  [
    "huge",
    "Huge",
    "BIG fits a short space. GIANT can describe size or a figure in a fairy tale. With eight squares, try ENORMOUS.",
  ],
  [
    "peaceful",
    "Peaceful",
    "Check whether the clue suggests calm surroundings, a lack of noise or an aversion to conflict. PACIFIC can double as an ocean name.",
  ],
  [
    "compass-point",
    "Compass point",
    "For a four-letter answer, look at the first square to separate EAST and WEST. The five-letter pair NORTH and SOUTH share their last two letters.",
  ],
  [
    "flower",
    "Flower",
    "ROSE and IRIS both take four letters. A reference to an eye suggests IRIS. In a cryptic clue, a ‘flower’ could also be something that flows.",
  ],
  [
    "river",
    "River",
    "Nearby towns can be more useful than the number of squares. Look for a place name in the clue, then test whether the river runs through it.",
  ],
  [
    "large-body-of-water",
    "Large body of water",
    "A LAKE is surrounded by land, while a SEA may be part of an OCEAN. These alternatives each occupy a different number of squares.",
  ],
  [
    "central-point",
    "Central point",
    "CENTRE and CENTER differ only in the last two squares. If the clue points to a position between two ends, also consider MIDDLE.",
  ],
  [
    "primary-colour",
    "Primary colour",
    "In the traditional artist’s palette, RED, BLUE and YELLOW each need a different number of squares. A clue about light uses a different set.",
  ],
  [
    "capital-of-france",
    "Capital of France",
    "The straight geographical reading gives PARIS. In a cryptic clue, ‘capital of France’ can also indicate the first letter F as part of a longer answer.",
  ],
  [
    "shade",
    "Shade",
    "A colour clue can point to HUE or TINT. Consider whether the setter means a colour, a slight trace of something, or protection from sunlight.",
  ],
  [
    "fast",
    "Fast",
    "A clue about speed suggests SWIFT or QUICK. If neither works, consider another sense of fast, such as fixed in place or abstaining from food.",
  ],
] as const;
export const cluePages: { slug: string; title: string; tip: string }[] = [
  ...clueGuides.map(([slug, title, tip]) => ({
    slug: "clue/" + slug,
    title,
    tip,
  })),
  {
    slug: "crossword-clues/british-rivers",
    title: "British river",
    tip: "For three-letter answers, the first crossing can be decisive. TAY and WYE both contain Y but in different positions. For six letters, try checking the final two squares of THAMES, MERSEY and SEVERN.",
  },
];
