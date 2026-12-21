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
    "For a river with 5 letters, RHINE and RHONE share four squares. Check the middle letter for I or O. A city in the clue can settle it too. Try SEINE for Paris, CLYDE for Glasgow or TRENT for Nottingham.",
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
    "For 3 letters, a cathedral in the Fens suggests ELY. With 4 letters, try BATH for a Roman spa or YORK for a Minster. In a six-letter city with X second, a final R gives EXETER and a final D gives OXFORD.",
    "?X???D",
  ],
  [
    "fruit",
    "Fruit",
    "For a fruit with 7 letters, check the last square first. An A suggests SATSUMA. If the answer ends in T, a double R points to CURRANT and a Q in the middle gives KUMQUAT. With four squares, try PEAR or PLUM for a fruit beginning with P.",
    "???Q??T",
  ],
  [
    "citrus-fruit",
    "Citrus fruit",
    "Two citrus fruits fit 7 letters. Check the middle square for S in SATSUMA or Q in KUMQUAT. With ten squares, a breakfast fruit served in halves suggests GRAPEFRUIT.",
    "?A?S??A",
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
    "For a bird of prey with 6 letters, try FALCON. A kestrel or a peregrine is a type of falcon. If the clue asks for the kestrel itself, count 7 squares. With 4 letters, a K at the start gives KITE and a K at the end gives HAWK.",
    "?A?C?N",
  ],
  [
    "garden-bird",
    "Garden bird",
    "For a garden bird with 5 letters, try ROBIN for a red breast or FINCH for a seed eater. The pattern ?O?I? fits ROBIN. With 7 letters, double N suggests DUNNOCK and double R suggests SPARROW. For 9 letters ending in FINCH, check the fourth square for F in CHAFFINCH or D in GOLDFINCH.",
    "?O?I?",
  ],
  [
    "water-bird",
    "Water bird",
    "A water bird with 4 letters could be COOT, DUCK, SWAN or TEAL. Look for a second meaning. Zero in cricket gives DUCK and a blue-green colour gives TEAL. A white bill suggests COOT, while a red one tipped with yellow points to the seven-letter MOORHEN.",
    "?E?L",
  ],
  [
    "seabird",
    "Seabird",
    "For 6 letters, look for a double letter in the third and fourth squares. PUFFIN has FF and a colourful summer bill. GANNET has NN and dives for fish. With four squares, a change of direction heard aloud sounds like TERN.",
    "??FF??",
  ],
  [
    "english-county",
    "English county",
    "For an English county with 5 letters, try DEVON for Exeter or ESSEX for a double S. With 7 letters, NORFOLK and SUFFOLK share their final four squares. A reference to Norwich points to NORFOLK and Ipswich suggests SUFFOLK.",
    "?E?O?",
  ],
  [
    "scottish-city",
    "Scottish city",
    "Two Scottish cities on the Tay fit different grids. PERTH takes 5 letters and DUNDEE takes 6, ending in a double E. For a city on the Clyde try GLASGOW, and for the Granite City try ABERDEEN.",
    "D???EE",
  ],
  [
    "welsh-city",
    "Welsh city",
    "For a Welsh city with 7 letters, an X in the fourth square gives WREXHAM. A river can help too. CARDIFF stands on the Taff and NEWPORT on the Usk. The Welsh name Abertawe points to SWANSEA.",
    "???X??M",
  ],
  [
    "european-capital",
    "European capital",
    "If a European capital has 6 letters and ends in LIN, check the third letter. R gives BERLIN and B gives DUBLIN. For four squares, a reference to the Tiber suggests ROME and a Norwegian fjord suggests OSLO.",
    "??B?IN",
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
    "For a high singing voice with 7 letters, try SOPRANO. Check for O in both the second and last squares. For a male voice between TENOR and BASS, try the eight-letter BARITONE.",
    "?O?R??O",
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
    tip: "For a British river with 4 letters ending in E, a Yorkshire city can narrow it down. AIRE flows through Leeds and OUSE through York. With 3 letters, TAY and WYE both contain Y but in different squares.",
    example: "?I?E",
  },
];

// Highlight useful lengths on the existing guide, keeping one URL per clue.
const guideSnippets: Record<string, [title: string, description: string]> = {
  "Garden bird": [
    "Garden Bird Crossword Clue – 5 Letters & More",
    "ROBIN and FINCH both fit a garden bird clue with 5 letters. Check crossing letters, compare 7-letter birds and find answers from 4 to 10 letters.",
  ],
  "English city": [
    "English City Crossword Clue – 3, 4 & 6 Letters",
    "Try ELY for 3 letters, BATH or YORK for 4, and compare six-letter cities such as EXETER and OXFORD using the letters in your grid.",
  ],
  "English county": [
    "English County Crossword Clue – 4, 5 & 7 Letters",
    "KENT fits 4 letters. With 5 letters, check DEVON against ESSEX. Find English counties by length and match a county to a town in your clue.",
  ],
  "Scottish city": [
    "Scottish City Crossword Clue – 5 to 9 Letters",
    "PERTH and DUNDEE both stand on the Tay. Test your crossing letters and compare Scottish cities by length, river or nickname.",
  ],
  "British river": [
    "British River Crossword Clue – 3 to 7 Letters",
    "Find a British river by town and length. Try AIRE for Leeds or OUSE for York, then check the crossing letters against other UK rivers.",
  ],
  River: [
    "River Crossword Clue – 5 Letters & More",
    "Decide between RHINE and RHONE with one crossing. Compare 5-letter rivers such as CLYDE, SEINE and TRENT, or choose another length.",
  ],
  Fruit: [
    "Fruit Crossword Clue – 7 Letters & More",
    "Compare 7-letter fruits including APRICOT, CURRANT and KUMQUAT. Enter the letters you know or choose a different length for your fruit clue.",
  ],
  "Bird of prey": [
    "Bird of Prey Crossword Clue – 6 Letters & More",
    "FALCON fits 6 letters. Check the crossings for a bird of prey, from a three-letter OWL to an eleven-letter SPARROWHAWK.",
  ],
  "Singing voice": [
    "Singing Voice Crossword Clue – 7 Letters & More",
    "For a high singing voice with 7 letters, try SOPRANO. Use the length and the musical part to find other answers, from ALTO to CONTRALTO.",
  ],
};

export function clueGuideMeta(page: (typeof cluePages)[number]) {
  return (
    guideSnippets[page.title] ?? [
      page.title + " Crossword Clue – Answers by Length",
      `Find answers for “${page.title}” and test crossing letters. ${page.tip.split(". ")[0].replace(/\.$/, "")}.`,
    ]
  );
}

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
  ["Welsh city", "English city", "Scottish city", "British river"],
  ["European capital", "Capital of France", "London landmark", "Compass point"],
  ["Compass point", "Central point"],
  ["Fruit", "Stone fruit", "Citrus fruit", "Frozen dessert", "Root vegetable"],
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
  ["Garden bird", "Bird of prey", "Water bird", "Seabird"],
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
