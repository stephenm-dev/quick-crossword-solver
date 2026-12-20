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
    "Solve crossword clues, rearrange letters or look up words and rhymes.",
  ],
  "crossword-clues": [
    "Crossword Clue Index",
    "Browse crossword clues from A to Z. Choose a guide to compare answers by length and check your crossing letters.",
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
    "D?L?G?T?D",
  ],
  [
    "shade-or-hue",
    "Shade or hue",
    "The U makes all the difference. British grids usually need six squares for COLOUR. A five-square entry may use the American spelling.",
    "C?L?U?",
  ],
  [
    "happy",
    "Happy",
    "Think about the mood. GLAD often suggests relief or pleasure, MERRY can suggest celebration and PLEASED often signals satisfaction.",
    "?L?D",
  ],
  [
    "cheerful",
    "Cheerful",
    "HAPPY, JOLLY and MERRY all fit five squares. A double letter in the middle helps identify each one. Check the second or third square.",
    "??LL?",
  ],
  [
    "quick",
    "Quick",
    "FAST has four letters. For five letters, RAPID is often used of change or movement, while SWIFT can also be the name of a bird.",
    "?W?F?",
  ],
  [
    "huge",
    "Huge",
    "BIG fits a short space. GIANT can describe size or a figure in a fairy tale. With eight squares, try ENORMOUS.",
    "G?A??",
  ],
  [
    "peaceful",
    "Peaceful",
    "Check whether the clue suggests calm surroundings, a lack of noise or an aversion to conflict. PACIFIC can double as an ocean name.",
    "P?C?F??",
  ],
  [
    "compass-point",
    "Compass point",
    "For a four-letter answer, look at the first square to separate EAST and WEST. The five-letter pair NORTH and SOUTH share their last two letters.",
    "N??TH",
  ],
  [
    "flower",
    "Flower",
    "ROSE and IRIS both take four letters. A reference to an eye suggests IRIS. In a cryptic clue, a ‘flower’ could also be something that flows.",
    "?R?S",
  ],
  [
    "river",
    "River",
    "Nearby towns can be more useful than the number of squares. Look for a place name in the clue, then test whether the river runs through it.",
    "?HI??",
  ],
  [
    "large-body-of-water",
    "Large body of water",
    "A LAKE is surrounded by land, while a SEA may be part of an OCEAN. These alternatives each occupy a different number of squares.",
    "?A?E",
  ],
  [
    "central-point",
    "Central point",
    "CENTRE and CENTER differ only in the last two squares. If the clue points to a position between two ends, also consider MIDDLE.",
    "C?N??E",
  ],
  [
    "primary-colour",
    "Primary colour",
    "On a traditional colour wheel, try RED, BLUE or YELLOW. Each needs a different number of squares. A clue about light uses a different set.",
    "Y??L?W",
  ],
  [
    "capital-of-france",
    "Capital of France",
    "The straight geographical reading gives PARIS. In a cryptic clue, ‘capital of France’ can also indicate the first letter F as part of a longer answer.",
    "P?R?S",
  ],
  [
    "shade",
    "Shade",
    "A colour clue can point to HUE or TINT. Consider whether the setter means a colour, a slight trace of something, or protection from sunlight.",
    "?I?T",
  ],
  [
    "fast",
    "Fast",
    "A clue about speed suggests SWIFT or QUICK. If neither works, consider another sense of fast, such as fixed in place or abstaining from food.",
    "R?P?D",
  ],
] as const;

const additionalGuides = [
  [
    "english-city",
    "English city",
    "DURHAM, EXETER, LONDON and OXFORD all fit six squares. An X in the second square leaves EXETER or OXFORD. Check the last letter for R or D. A mention of the river Wear points to DURHAM.",
    "?X???D",
  ],
  [
    "fruit",
    "Fruit",
    "A four-letter fruit beginning with P could be PEAR or PLUM. Check the second square for E or L. If the clue has two meanings, try DATE for a calendar entry or KIWI for a flightless bird.",
    "P?A?",
  ],
  [
    "colour",
    "Colour",
    "With three squares, HUE means any colour and RED names a particular one. For six squares, look for a second clue. A flower suggests VIOLET, a lemon suggests YELLOW and a royal shade suggests PURPLE.",
    "?I?L?T",
  ],
  [
    "frozen-dessert",
    "Frozen dessert",
    "A split of (3,5) points to ICE CREAM. With six squares, try SORBET, which is usually made with fruit and sugar.",
    "I?E?R?A?",
  ],
  [
    "london-landmark",
    "London landmark",
    "Look at the two word lengths first. The clock tower clue often leads to BIG BEN (3,3), while a crossing over the Thames suggests TOWER BRIDGE (5,6).",
    "B?G?E?",
  ],
  [
    "stone-fruit",
    "Stone fruit",
    "Count the letters before looking for the stone. PLUM and PEACH start alike, but only PEACH has a fifth letter. A doubled R is a strong sign of CHERRY.",
    "???RR?",
  ],
  [
    "bird-of-prey",
    "Bird of prey",
    "For four squares, HAWK and KITE both contain K. Check whether the K comes first or last. A bird hovering over a verge suggests KESTREL, while a night hunter might be an OWL.",
    "???K",
  ],
  [
    "garden-bird",
    "Garden bird",
    "A red breast suggests ROBIN. For nine squares ending in FINCH, check the fourth letter. An F gives CHAFFINCH with a double F, while a D gives GOLDFINCH.",
    "?O?I?",
  ],
  [
    "english-county",
    "English county",
    "County names often end in SHIRE, which can give you five crossings. A reference to the White Cliffs of Dover points to the shorter answer KENT.",
    "?E?T",
  ],
  [
    "scottish-city",
    "Scottish city",
    "Think of the Granite City for ABERDEEN and the capital for EDINBURGH. PERTH is also the name of a city in Australia.",
    "?B?R?E?N",
  ],
  [
    "stringed-instrument",
    "Stringed instrument",
    "With six squares, GUITAR and VIOLIN are both possible. Look for a reference to frets for the first or a chin rest for the second.",
    "?I?L?N",
  ],
  [
    "singing-voice",
    "Singing voice",
    "The length helps separate ALTO, TENOR and SOPRANO. Try a high female part for SOPRANO and a lower one for ALTO.",
    "?E?O?",
  ],
  [
    "season",
    "Season",
    "SUMMER and WINTER both have six letters and end in ER. A crossing in the first four squares can tell them apart. British puzzles often use AUTUMN for the season Americans also call fall.",
    "?I??ER",
  ],
  [
    "tree",
    "Tree",
    "For three squares, start with ASH, ELM, OAK or YEW. Acorns suggest OAK, while a clue about a traditional longbow may point to YEW.",
    "?A?",
  ],
  [
    "piece-of-furniture",
    "Piece of furniture",
    "With four letters, a place to write suggests DESK and a place to sit suggests SOFA. Five-letter answers include CHAIR and TABLE.",
    "D??K",
  ],
  [
    "period-of-time",
    "Period of time",
    "Look for the scale of the clue. DAY and ERA both take three squares, but only one describes a historical age. A ten-year span is a DECADE.",
    "?R?",
  ],
  [
    "angry",
    "Angry",
    "CROSS, IRATE and LIVID all fit five squares. A T in the fourth square points to IRATE. For a double meaning, CROSS can also be a mark on a ballot paper.",
    "?R?T?",
  ],
  [
    "mistake",
    "Mistake",
    "A four-letter mistake could be a SLIP or a TYPO. Look for a keyboard or a misprint to pick TYPO. In five squares, a social blunder suggests GAFFE with a double F.",
    "??FF?",
  ],
  [
    "short-sleep",
    "Short sleep",
    "For three squares, NAP and KIP share the last letter. A reference to fabric favours NAP. If the clue mentions a button on an alarm clock, try SNOOZE.",
    "S?O?Z?",
  ],
  [
    "small-amount",
    "Small amount",
    "In four squares, MITE and IOTA both have T in third place. Check the second letter for I or O. A Greek letter suggests IOTA, while a tiny creature suggests MITE.",
    "?OT?",
  ],
  [
    "small-stream",
    "Small stream",
    "A Scottish stream may be a BURN, while a Yorkshire one may be a BECK. Both start with B and take four squares. If the last two letters match each other, try RILL.",
    "??LL",
  ],
  [
    "garden-tool",
    "Garden tool",
    "A four-letter tool with a K could be a FORK or a RAKE. The K comes last in FORK and third in RAKE. For six squares, a tool used by both gardeners and bricklayers suggests TROWEL.",
    "??K?",
  ],
  [
    "insect",
    "Insect",
    "A three-letter worker could be an ANT or a BEE. A double letter settles it. In seven squares, look for a second meaning such as the sport CRICKET.",
    "?EE",
  ],
  [
    "woodwind-instrument",
    "Woodwind instrument",
    "BASSOON and PICCOLO both fit seven squares and have a double letter. In BASSOON there are two pairs in a row. In PICCOLO the double C is followed by a single O.",
    "??SS?O?",
  ],
  [
    "brass-instrument",
    "Brass instrument",
    "TRUMPET and TROMBONE both start with TR. Count seven letters for the first and eight for the second. With ten squares, check for a word break between FRENCH and HORN (6,4).",
    "T?U?P??",
  ],
  [
    "percussion-instrument",
    "Percussion instrument",
    "DRUM and GONG both fit four squares. A clue about a skin suggests DRUM, while a metal disc suggests GONG. If the clue doubles as a shape, try TRIANGLE.",
    "?O?G",
  ],
  [
    "kitchen-utensil",
    "Kitchen utensil",
    "LADLE and SIEVE both end in E and take five squares. Check the middle letter for D or E. For a two-word answer with a (7,3) split, think of a baker flattening pastry with a ROLLING PIN.",
    "L?D?E",
  ],
  [
    "root-vegetable",
    "Root vegetable",
    "CARROT, RADISH and TURNIP all fit six squares. A double R points to CARROT. If the answer ends in NIP, look at the length again. TURNIP takes six squares and PARSNIP takes seven.",
    "P?R?N?P",
  ],
  [
    "cooking-herb",
    "Cooking herb",
    "A five-letter herb could be BASIL or THYME. A hint about a clock or the words “we hear” may be a play on TIME. For four letters, a wise person suggests SAGE and a place that makes coins suggests MINT.",
    "T?Y?E",
  ],
  [
    "spice",
    "Spice",
    "PAPRIKA and SAFFRON both have A in the second of seven squares. Check the third letter for P or F. A mention of threads suggests SAFFRON, while ground red peppers point to PAPRIKA.",
    "?A?R?K?",
  ],
  [
    "type-of-cheese",
    "Type of cheese",
    "A seven-letter cheese with a double letter could be CHEDDAR or RICOTTA. Look for DD in the middle or TT near the end. A hint of blue points to STILTON.",
    "C??DD??",
  ],
] as const;

export const cluePages = [
  ...additionalGuides.map(([slug, title, tip, example]) => ({
    slug: "crossword-clue/" + slug,
    title,
    tip,
    example,
  })),
  ...clueGuides.map(([slug, title, tip, example]) => ({
    slug: "clue/" + slug,
    title,
    tip,
    example,
  })),
  {
    slug: "crossword-clues/british-rivers",
    title: "British river",
    tip: "For three-letter answers, the first crossing can be decisive. TAY and WYE both contain Y but in different positions. For six letters, try checking the final two squares of THAMES, MERSEY and SEVERN.",
    example: "????ES",
  },
];

// A guide can belong to more than one topic, such as flowers and colours.
const topics = [
  ["River", "British river", "Small stream", "Large body of water"],
  [
    "English city",
    "Scottish city",
    "English county",
    "London landmark",
    "British river",
  ],
  ["Capital of France", "London landmark", "English city", "Compass point"],
  ["Compass point", "Central point"],
  ["Fruit", "Stone fruit", "Frozen dessert", "Root vegetable"],
  [
    "Cooking herb",
    "Spice",
    "Kitchen utensil",
    "Type of cheese",
    "Root vegetable",
  ],
  ["Colour", "Primary colour", "Shade or hue", "Shade", "Flower"],
  ["Garden tool", "Flower", "Tree", "Insect", "Garden bird"],
  ["Piece of furniture", "Kitchen utensil", "Garden tool"],
  ["Garden bird", "Bird of prey", "Insect"],
  ["Very happy", "Happy", "Cheerful", "Peaceful", "Angry"],
  ["Quick", "Fast"],
  [
    "Stringed instrument",
    "Woodwind instrument",
    "Brass instrument",
    "Percussion instrument",
    "Singing voice",
  ],
  ["Season", "Period of time", "Short sleep"],
  ["Small amount", "Huge"],
  ["Mistake", "Small amount", "Short sleep"],
];

export function relatedClueGuides(title: string) {
  const related = new Set<string>();
  const groups = topics.filter((group) => group.includes(title));
  // Leave room for each topic when a clue spans two groups.
  for (const group of groups) {
    const neighbours = group.filter((name) => name !== title);
    for (const name of neighbours.slice(0, groups.length > 1 ? 2 : 4))
      related.add(name);
  }
  return cluePages.filter((page) => related.has(page.title));
}
