import { brand } from "./brand";
import { addDays, start, type Play } from "./daily";

// The numbered order is stable. Each weekly edition offers three independent rounds.
const quick = [
  ["KITE", "Toy flown on a string", "A windy day at the seaside helps."],
  ["COIN", "Small change", "One side may show the monarch."],
  ["GATE", "Entrance in a fence", "It often has a latch."],
  ["LAMP", "Bedside light", "Its shade can be made of fabric."],
  ["TIDE", "Rise and fall of the sea", "It can be high or low."],
  ["PLUM", "Stone fruit used in a crumble", "Its name is also a deep purple."],
  ["BELL", "What a cyclist rings", "Big Ben is a very large one."],
  ["MINT", "Herb served with lamb", "It can also be a place that makes money."],
  [
    "WREN",
    "Tiny garden bird with an upright tail",
    "Also the surname of the architect of St Paul’s.",
  ],
  [
    "LIFT",
    "What Americans call an elevator",
    "You can also give a friend one in your car.",
  ],
  ["OVEN", "Where a cake bakes", "Preheat it before mixing the batter."],
  ["CAVE", "Natural underground chamber", "A bat might roost here."],
  ["WEEK", "Period of seven days", "Four of these are exactly 28 days."],
  [
    "DRUM",
    "Percussion instrument hit with sticks",
    "A washing machine has one too.",
  ],
  ["YARD", "Three feet in length", "This measure is just under a metre."],
  ["HEEL", "Back part of a foot", "Also the end slice of a loaf."],
  ["MOTH", "Night visitor drawn to light", "Its wings may look dusty."],
  ["DIAL", "Face of a clock", "It can also mean to call a phone number."],
  ["KNEE", "Joint below the thigh", "It has a cap."],
  ["POOL", "Place for a swim", "You might play a cue game of this name."],
  ["VEST", "Sleeveless undershirt", "A string one is full of holes."],
  ["FORK", "Pronged piece of cutlery", "A road can split at one."],
  ["TWIN", "One of a pair born together", "It may be identical or fraternal."],
  ["DOVE", "Bird symbolising peace", "It may carry an olive branch."],
  ["BARK", "Outer covering of a tree", "You might hear it from a dog."],
  [
    "ZONE",
    "Area set aside for a purpose",
    "Time and parking both come before it.",
  ],
  ["SEED", "What a gardener sows", "A top tennis player can be one."],
  ["COAT", "Outer garment for winter", "Paint is applied in these."],
  ["SILK", "Fine fibre from a cocoon", "It can be used for a smooth scarf."],
  ["WOOD", "Material from a tree", "Also a small forest."],
  ["WAVE", "Greeting with a hand", "A surfer rides one."],
  ["SALT", "Partner of pepper", "We put it on chips with vinegar."],
  ["FOAM", "Mass of small bubbles", "It sits on top of a cappuccino."],
  ["RAFT", "Simple vessel made of tied logs", "It floats down a river."],
  [
    "HARP",
    "Stringed instrument with a triangular frame",
    "It is associated with Ireland.",
  ],
  ["POND", "Small body of still water", "A frog may lay its eggs here."],
  ["BOLT", "A flash of lightning", "It can also secure a door."],
  ["LIME", "Green citrus fruit", "A wedge goes well in soda water."],
  [
    "DESK",
    "Piece of furniture to work at",
    "It may hold a laptop and a pen pot.",
  ],
  ["TENT", "Canvas shelter at a campsite", "Pegs keep it in place."],
  ["GOLD", "Metal with the symbol Au", "The winner’s medal is this colour."],
  ["HAIR", "What a barber trims", "A comb keeps it tidy."],
  [
    "SNOW",
    "White flakes in winter",
    "Build a figure with a carrot nose from it.",
  ],
  [
    "LOAF",
    "Bread sold sliced or unsliced",
    "It can also mean to spend time idly.",
  ],
  [
    "CLAY",
    "Material on a potter’s wheel",
    "Some tennis courts are made of it.",
  ],
  ["BATH", "Somerset city with Roman hot springs", "Its name is also a tub."],
  ["VINE", "Climbing plant bearing grapes", "It grows in rows in a vineyard."],
  [
    "BEAD",
    "Small ornament with a hole for thread",
    "Many can be strung together for a necklace.",
  ],
  ["WING", "What a bird flaps", "An aircraft has one on each side."],
  ["RING", "Band worn on a finger", "A phone can do this."],
  [
    "JAZZ",
    "Music associated with improvisation and swing",
    "Its spelling ends in a double Z.",
  ],
  ["FISH", "Animal with fins and gills", "A cod or a haddock, for example."],
] as const;

const anagrams = [
  ["PENCIL", "Writing tool", "It can leave a mark you can rub out."],
  ["BUTTER", "Spread for toast", "It is made from cream."],
  ["TUNNEL", "Underground route", "One links England and France."],
  ["SPRING", "Season of blossom", "Also a coil that bounces."],
  ["JACKET", "Short coat", "A book might have a dust one."],
  ["TRAVEL", "Go from place to place", "You might need a passport."],
  ["BOTTLE", "Narrow-necked container", "It might have a cork."],
  ["CHEESE", "Dairy food", "Stilton is one variety."],
  ["BANANA", "Yellow fruit", "It comes in a bunch."],
  ["WINTER", "Coldest season", "In Britain it includes January."],
  ["SCHOOL", "Place of learning", "It can also be a group of fish."],
  ["THREAD", "Fine strand", "You pass it through the eye of a needle."],
  ["ANCHOR", "It holds a boat in place", "It is lowered on a chain."],
  ["LADDER", "Climbing aid", "Its steps are called rungs."],
  ["BUTTON", "Fastening on a shirt", "You might press one to ring a doorbell."],
  ["MARKET", "Place with stalls", "You might buy fresh produce here."],
  ["POCKET", "Small sewn-in pouch", "You may carry loose change here."],
  ["LETTER", "Written message", "It may arrive through the door."],
  ["PILLOW", "Soft head support", "It sits at one end of a bed."],
  ["TOMATO", "Salad fruit", "It is the base of red ketchup."],
  ["BRIDGE", "Way across", "You can also play it with a pack of cards."],
  ["GUITAR", "Stringed instrument", "A standard one has six strings."],
  ["PEPPER", "Seasoning", "Grind it over soup."],
  ["FOREST", "Large wooded area", "Sherwood is a famous example."],
  ["STREAM", "Small flow of water", "You can also do this with a film online."],
  ["CAMERA", "Picture taker", "It has a lens and a shutter."],
  ["CANDLE", "Light with a wick", "Blow one out on a birthday cake."],
  ["KETTLE", "Kitchen appliance", "Put it on for a cuppa."],
  ["CARPET", "Floor covering", "It may stretch from wall to wall."],
  ["BASKET", "Woven container", "Little Red Riding Hood carried one."],
  ["SOCKET", "Place for a plug", "In Britain it accepts three pins."],
  ["WINDOW", "Glazed opening", "A bay one projects outwards."],
  ["CARROT", "Root vegetable", "Its orange colour is familiar."],
  ["PALACE", "Royal residence", "Buckingham is one."],
  ["BANNER", "Long sign", "It can be carried in a parade."],
  ["FINGER", "Part of a hand", "The index is one."],
  [
    "ORANGE",
    "Fruit and colour",
    "It shares a name with a shade between red and yellow.",
  ],
  ["NEEDLE", "Pointed sewing tool", "You may look for one in a haystack."],
  ["MIRROR", "Reflective surface", "You may check one before overtaking."],
  [
    "SQUARE",
    "Four-sided shape",
    "All sides are equal and all angles are right.",
  ],
  ["DONKEY", "Animal that brays", "It has long ears."],
  ["HELMET", "Protective headwear", "A cyclist may wear one."],
  ["BAKING", "Making cakes", "An oven is usually involved."],
  [
    "CIRCLE",
    "Round shape",
    "Every point on its edge is equally far from the centre.",
  ],
  ["COFFEE", "Hot drink", "An espresso is a short one."],
  ["GARLIC", "Kitchen bulb", "It separates into cloves."],
  ["ROCKET", "Space vehicle", "Also a peppery salad leaf."],
  ["FROZEN", "Turned to ice", "Peas are often sold this way."],
  ["VELVET", "Soft fabric", "It has a short, dense pile."],
  ["COTTON", "Natural fibre", "It grows in fluffy bolls."],
  ["MUSEUM", "Place with exhibits", "A curator looks after its collection."],
  ["GARDEN", "Plot for plants", "A shed might stand in it."],
] as const;

// Answer, original clue, solving tip, explanation after the answer is checked.
const cryptics = [
  [
    "STAR",
    "Celebrity sees rodents going back",
    "Reverse the word for rodents.",
    "RATS backwards gives STAR.",
  ],
  [
    "PEAR",
    "Fruit found in a ripe artichoke",
    "Look for four consecutive letters.",
    "riPE ARtichoke hides PEAR.",
  ],
  [
    "SUNSET",
    "End of daylight from our star and a collection",
    "Put two three-letter words together.",
    "SUN plus SET (a collection) makes SUNSET.",
  ],
  [
    "TRAIN",
    "Teach a way to travel",
    "Find two meanings for one word.",
    "To TRAIN someone is to teach them. A TRAIN takes passengers.",
  ],
  [
    "LIVE",
    "In person when wickedness returns",
    "Read a synonym for wickedness backwards.",
    "EVIL reversed gives LIVE.",
  ],
  [
    "BEAR",
    "Animal spotted in the pub early",
    "Ignore the gap between two words.",
    "puB EARly hides BEAR.",
  ],
  [
    "CART",
    "Wagon from vehicle with time",
    "Put the abbreviation for time after a vehicle.",
    "CAR plus T for time gives CART.",
  ],
  [
    "SPRING",
    "Season for a leap",
    "The clue contains two definitions.",
    "SPRING is a season and a sudden leap.",
  ],
  [
    "WARD",
    "Hospital room gets a tie turned around",
    "A tie in a match has four letters.",
    "DRAW reversed gives WARD.",
  ],
  [
    "RAIN",
    "Weather hidden in an extra inning",
    "Read across the two final words.",
    "extRA INning hides RAIN.",
  ],
  [
    "CARPET",
    "Floor covering from a vehicle and a favourite animal",
    "Join a road vehicle to a companion animal.",
    "CAR and PET make CARPET.",
  ],
  [
    "LIGHT",
    "Not heavy, yet bright",
    "Both descriptions point to one word.",
    "LIGHT can mean low in weight or bright.",
  ],
  [
    "DEER",
    "Animal from a marsh plant growing back",
    "Reverse a four-letter marsh plant.",
    "REED backwards gives DEER.",
  ],
  [
    "OAK",
    "Tree in a cloakroom",
    "Find three consecutive letters.",
    "clOAKroom hides OAK.",
  ],
  [
    "ARTIST",
    "Painter seen in creative work, one, then street",
    "Use the Roman numeral for one and a street abbreviation.",
    "ART plus I plus ST gives ARTIST.",
  ],
  [
    "WATCH",
    "Look at a timepiece",
    "Try a verb and a noun.",
    "WATCH means look at and is also a timepiece.",
  ],
  [
    "POTS",
    "Containers when halt is reversed",
    "Read a four-letter command backwards.",
    "STOP reversed gives POTS.",
  ],
  [
    "SEAL",
    "Animal in the house alarm",
    "Look across a word break.",
    "houSE ALarm hides SEAL.",
  ],
  [
    "CATTLE",
    "Livestock from pet, time and French article",
    "Join a common pet, T and the French masculine word for ‘the’.",
    "CAT plus T plus LE gives CATTLE.",
  ],
  [
    "RIGHT",
    "Correct direction",
    "Try a judgement and a direction.",
    "RIGHT means correct and is the opposite of left.",
  ],
  [
    "WOLF",
    "Predator sees current reversed",
    "Turn a word for the movement of water around.",
    "FLOW backwards gives WOLF.",
  ],
  [
    "TEA",
    "Drink concealed in white aprons",
    "Ignore the space and look for a hot drink.",
    "whiTE Aprons hides TEA.",
  ],
  [
    "BAND",
    "Group from second letter and a conjunction",
    "Start with the second letter of the alphabet.",
    "B plus AND makes BAND.",
  ],
  [
    "BANK",
    "Place for savings by the river",
    "A financial institution shares its name with a river feature.",
    "A BANK holds money and can border a river.",
  ],
  [
    "LOOP",
    "Circle round swimming place backwards",
    "Turn a place to swim around.",
    "POOL backwards gives LOOP.",
  ],
  [
    "HARE",
    "Runner hiding in a harsh area",
    "Look across the last two words.",
    "harsH AREa hides HARE.",
  ],
  [
    "TEAPOT",
    "Brewing vessel from drink and container",
    "Join two three-letter words.",
    "TEA plus POT gives TEAPOT.",
  ],
  [
    "MATCH",
    "Game for an equal",
    "Look for two meanings.",
    "A MATCH can be a contest or an equal.",
  ],
  [
    "PETS",
    "Animals from a pace taken backwards",
    "Turn a word for a single pace around.",
    "STEP backwards gives PETS.",
  ],
  [
    "MOON",
    "Satellite hidden in a honeymoon",
    "Look at the end of the last word.",
    "honeyMOON hides MOON.",
  ],
  [
    "CROW",
    "Bird from a hundred and a line",
    "Use a Roman numeral, then a line of seats.",
    "C for 100 followed by ROW gives CROW.",
  ],
  [
    "BOARD",
    "Get on a plank",
    "Find a travel verb with a timber meaning.",
    "To BOARD is to get on a vehicle. A BOARD is a plank.",
  ],
  [
    "PART",
    "Role from a snare turned around",
    "Reverse something that catches an animal.",
    "TRAP backwards gives PART.",
  ],
  [
    "RING",
    "Jewellery tucked inside a string",
    "Look towards the end of the clue.",
    "stRING hides RING.",
  ],
  [
    "BEARD",
    "Facial hair from an animal and the fourth letter",
    "Think of a large mammal, then the alphabet.",
    "BEAR plus D gives BEARD.",
  ],
  [
    "PITCH",
    "Throw on a playing field",
    "One word works as a verb and a noun.",
    "To PITCH is to throw. A PITCH is a sports field.",
  ],
  [
    "TIME",
    "Hours and minutes come from send out reversed",
    "Reverse a verb meaning give off.",
    "EMIT backwards gives TIME.",
  ],
  [
    "SAND",
    "Beach material concealed by hills and valleys",
    "Look across a word break.",
    "hillS AND valleys hides SAND.",
  ],
  [
    "MICE",
    "Small animals from a thousand and frozen water",
    "A Roman numeral leads into something cold.",
    "M represents 1,000. Add ICE to get MICE.",
  ],
  [
    "SCALE",
    "Climb a series of notes",
    "Try a verb followed by a musical definition.",
    "To SCALE is to climb. A SCALE is a sequence of notes.",
  ],
  [
    "LOOT",
    "Spoils from an implement sent back",
    "Reverse an item from a workshop.",
    "TOOL backwards gives LOOT.",
  ],
  [
    "LION",
    "Big cat hiding in a pavilion",
    "Find four consecutive letters.",
    "paviLION hides LION.",
  ],
  [
    "PRICE",
    "Cost of quiet grain",
    "In music, one letter stands for playing softly.",
    "P for piano followed by RICE gives PRICE.",
  ],
  [
    "BARK",
    "Tree covering makes a dog’s sound",
    "Try two meanings of one word.",
    "BARK protects a tree and is a sound made by a dog.",
  ],
  [
    "TIPS",
    "Advice from a spit turned round",
    "Reverse the four-letter word after ‘a’.",
    "SPIT backwards gives TIPS.",
  ],
  [
    "WREN",
    "Bird found in new rental",
    "Look across the final two words.",
    "neW RENtal hides WREN.",
  ],
  [
    "SNOW",
    "Cold weather from south at present",
    "Join a compass point to a word meaning at present.",
    "S for south plus NOW gives SNOW.",
  ],
  [
    "PLANE",
    "Flying machine for a carpenter’s tool",
    "Both halves are nouns.",
    "A PLANE can be an aircraft or a tool for smoothing wood.",
  ],
  [
    "MEAT",
    "Food from a side coming back",
    "Reverse a word for a sporting side.",
    "TEAM backwards gives MEAT.",
  ],
  [
    "OTTER",
    "Swimmer spotted in hotter weather",
    "Look inside the word before ‘weather’.",
    "hOTTER hides OTTER.",
  ],
  [
    "PLANT",
    "Seedling from quiet lake and a tiny insect",
    "Start with the musical abbreviation for quiet, then L for lake.",
    "P plus L plus ANT gives PLANT.",
  ],
  [
    "COURT",
    "Seek favour in a place of justice",
    "Try a verb, then a noun.",
    "To COURT is to try to win over. A COURT is a place of justice.",
  ],
] as const;

export const weeklyCount = quick.length;
export const roundNames = ["Quick clue", "Anagram", "Cryptic clue"] as const;
export function monday(day: string) {
  return addDays(day, -((new Date(day).getUTCDay() + 6) % 7));
}
export function weeklyFor(day: string) {
  const week = monday(day);
  const index = (Date.parse(week) - Date.UTC(2025, 0, 6)) / (7 * 86400000);
  const slot = ((index % weeklyCount) + weeklyCount) % weeklyCount;
  return [quick[slot], anagrams[slot], cryptics[slot]].map(
    ([answer, clue, hint, explanation], i) => ({
      answer,
      clue,
      hint,
      explanation,
      rack: i === 1 ? answer.split("").sort().join("") : undefined,
      title: roundNames[i],
      difficulty: ["Easy", "Medium", "Hard"][i],
    }),
  );
}
export type WeeklyProgress = { week: string; rounds: Play[]; selected: number };
export function resumeWeekly(
  day: string,
  stored: WeeklyProgress | null,
): WeeklyProgress {
  const week = monday(day);
  const saved =
    stored?.week === week && Array.isArray(stored.rounds) ? stored : null;
  return {
    week,
    selected: saved && [0, 1, 2].includes(saved.selected) ? saved.selected : 0,
    rounds: weeklyFor(day).map(({ answer }, index) => {
      const round = saved?.rounds[index];
      if (
        !round ||
        typeof round.letters !== "string" ||
        round.letters.length !== answer.length ||
        !/^[A-Z?]+$/.test(round.letters) ||
        typeof round.hint !== "boolean" ||
        !Number.isSafeInteger(round.guesses) ||
        round.guesses < 0 ||
        !Array.isArray(round.locked) ||
        round.locked.length >= answer.length ||
        !round.locked.every(
          (i) =>
            Number.isInteger(i) &&
            i >= 0 &&
            i < answer.length &&
            round.letters[i] === answer[i],
        ) ||
        (round.result !== "playing" &&
          !(round.result === "solved" && round.letters === answer))
      )
        return start(answer);
      return round;
    }),
  };
}
export function weeklyScore({ week, rounds }: WeeklyProgress) {
  return [
    `${brand} Weekly Challenge · ${week}`,
    ...rounds.map(
      (round, i) =>
        roundNames[i] +
        " " +
        (round.result === "solved" ? "🟪" : "⬜") +
        (round.hint ? " 💡" : "") +
        (round.locked.length ? " 🟨" : ""),
    ),
  ].join("\n");
}
