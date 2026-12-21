import { brand } from "@/lib/brand";
import clueStats from "@/data/generated/clue-stats.json";
import Link from "next/link";
import { tools, wordLists, featuredWords, type ToolKey } from "@/lib/catalogue";
import { getWords, readPhrases } from "@/lib/dictionary";
import { puzzles } from "@/lib/puzzles";
import { routePrefetch } from "@/lib/prefetch";

function toolLink(slug: ToolKey) {
  return ["/" + slug, tools[slug].title];
}

export function LinkList({ links }: { links: string[][] }) {
  return (
    <div className="link-list">
      {links.map(([path, name]) => (
        <Link prefetch={false} href={path} key={path}>
          {name}
        </Link>
      ))}
    </div>
  );
}

export function Browse() {
  return (
    <section className="browse">
      <h2>Browse word lists</h2>
      <h3>By length</h3>
      <LinkList
        links={wordLists
          .filter(
            (i) => i.query.length && !i.query.startsWith && !i.query.endsWith,
          )
          .map((i) => ["/" + i.slug, i.query.length + " letters"])}
      />
      <h3>Endings and letter groups</h3>
      <LinkList
        links={wordLists
          .filter(
            (i) => (i.query.endsWith || i.query.contains) && !i.query.length,
          )
          .map((i) => ["/" + i.slug, i.title])}
      />
      <h3>More patterns</h3>
      <LinkList
        links={wordLists
          .filter(
            (i) =>
              i.query.double ||
              i.query.noVowels ||
              (i.query.length && (i.query.startsWith || i.query.endsWith)),
          )
          .map((i) => ["/" + i.slug, i.title])}
      />
      <h3>Crossword answers and definitions</h3>
      <LinkList
        links={featuredWords.map((w) => ["/word/" + w.toLowerCase(), w])}
      />
    </section>
  );
}

export function HowTo() {
  return (
    <>
      <p>
        Start by scanning the grid for a clue you can answer straight away. A
        single word can give you a letter in several other answers.
      </p>
      <h2>Read the number in brackets</h2>
      <p>
        The count after a clue tells you how long the answer is. “Shade or hue
        (6)” needs six letters. A count of (3,4) usually means two words, and
        (3-4) indicates a hyphen.
      </p>
      <h2>Look for a word of the right kind</h2>
      <p>
        “Very happy (6)” calls for an adjective. JOY describes the feeling, but
        it’s a noun. ELATED has six letters and fits the grammar. Pencil it in
        until a crossing letter confirms it.
      </p>
      <h2>Use a crossing to test a guess</h2>
      <p>
        Suppose “Shade or hue” now reads C?L?U?. You can see where the U in the
        British spelling of <Link href="/word/colour">COLOUR</Link> fits. If the
        grid gives you a different fifth letter, go back and check the crossing
        answer as well.
      </p>
      <h2>Let the clue decide between close matches</h2>
      <p>
        With DAI?Y on the grid, “Every day” suggests DAILY, while “Flower”
        suggests DAISY. A crossing R would give DAIRY instead. You can check
        other{" "}
        <Link href="/5-letter-words/ending-in/y" prefetch={routePrefetch}>
          five-letter words ending in Y
        </Link>{" "}
        if one of the first three letters is uncertain.
      </p>
      <h2>Keep moving</h2>
      <p>
        If a clue won’t come, work in another corner. When you return, try a
        different sense of the clue. “Bank” could be the edge of a river.
        “Train” might mean to teach someone.
      </p>
      <LinkList
        links={[
          toolLink("crossword-solver"),
          toolLink("crossword-solver/missing-letters"),
          ["/crossword-tips", "Tips for trickier clues"],
        ]}
      />
    </>
  );
}
export function Tips() {
  return (
    <>
      <p>
        In a quick crossword the clue usually points straight to a meaning.
        Cryptic clues often give you two ways to reach the same answer, a
        definition and some wordplay. Practise with these examples before trying
        the next grid.
      </p>
      <h2>Find an anagram indicator</h2>
      <p>
        <strong>Quiet, listen out (6)</strong>
      </p>
      <p>
        “Quiet” is the definition. “Out” suggests that the letters of LISTEN
        have moved. Rearrange them to get{" "}
        <Link href="/word/silent">SILENT</Link>. A word such as “broken”, “wild”
        or “mixed” can serve the same purpose.
      </p>
      <h2>Read across a word break</h2>
      <p>
        <strong>Bird found in car park item (4)</strong>
      </p>
      <p>
        “Found in” hints that the answer is hidden. Ignore the spaces in car par
        <strong>K ITE</strong>m and you’ll spot KITE, a bird of prey.
      </p>
      <h2>Try a second meaning</h2>
      <p>
        <strong>Not heavy illumination (5)</strong>
      </p>
      <p>
        Both halves lead to LIGHT. Double definitions often look unusually
        short. If a word fits one half, test it against the other before writing
        it in.
      </p>
      <h2>Watch for the direction</h2>
      <p>
        <strong>Rodents going up to find a celebrity (4)</strong>
      </p>
      <p>
        In a Down clue, “going up” can tell you to read backwards. RATS becomes
        STAR. In an Across clue, look out for phrases like “heading west”.
      </p>
      <LinkList
        links={[
          ["/how-to-solve-crosswords", "Crossword basics"],
          toolLink("anagram-solver"),
          ["/cryptic-crossword-helper", "Cryptic Crossword Helper"],
        ]}
      />
    </>
  );
}
export function Sources() {
  return (
    <>
      <p>
        {brand} searches {getWords().length.toLocaleString("en-GB")} single-word
        forms between 2 and 20 letters. Crossword searches also include selected
        proper names and {readPhrases().length.toLocaleString("en-GB")}{" "}
        multi-word and hyphenated answers.
      </p>
      <h2>Spellings</h2>
      <p>
        The word list comes from{" "}
        <a href="https://wordlist.aspell.net/">SCOWL</a> (Spell Checker Oriented
        Word Lists), release 2020.12.07. We select English, British and American
        entries and normalise them to capital letters.{" "}
        <a href="/dictionary/SCOWL.txt">
          Read the SCOWL copyright and licence notices
        </a>
        .
      </p>
      <h2>Definitions and related words</h2>
      <p>
        Definitions, synonyms and sense counts come from{" "}
        <a href="https://wordnet.princeton.edu/">WordNet 3.0</a>. We show one
        available meaning, sometimes shortened. Its original spelling can be
        American. A clue can refer to a different sense of the same word.
      </p>
      <p>
        WordNet 3.0 Copyright 2006 by Princeton University. All rights reserved.{" "}
        <a href="/dictionary/WordNet.txt">
          Read the WordNet licence and disclaimer
        </a>
        .
      </p>
      <h2>Multi-word answers and pronunciation</h2>
      <p>
        We use selected WordNet phrases and additional reviewed answers. Include
        a word count such as (3,5) or (6-2-3) to match those groups exactly.
      </p>
      <p>
        The <Link href="/rhyming-dictionary">rhyming dictionary</Link> uses
        Carnegie Mellon University’s CMUdict. It describes American
        pronunciations, so check rhymes against your accent.{" "}
        <a href="/extra/CMUdict.txt">Read the CMUdict notice</a>.
      </p>
      <h2>Clues and ranking</h2>
      <p>
        The <Link href="/crossword-solver">crossword solver</Link> searches{" "}
        {clueStats.projectClues.toLocaleString("en-GB")} distinct clues from
        this project, including our {puzzles.length.toLocaleString("en-GB")}{" "}
        daily puzzles. We also match{" "}
        {clueStats.wordnetClues.toLocaleString("en-GB")} short WordNet
        definitions for other meanings of words. Some wording occurs in both
        collections. Results marked WordNet show the matching meaning. Search
        suggestions must fit the letters you enter. SCOWL inclusion levels and
        WordNet usage counts help us favour familiar words. These are estimates
        of common usage.
      </p>
      <p>
        A missing definition means we don’t have a suitable entry. Some
        dictionary terms are dated or offensive, and inclusion doesn’t establish
        eligibility in a particular word game.{" "}
        <Link href="/contact">Suggest a correction</Link> if you find a problem.
      </p>
    </>
  );
}

export function ToolGuide({ slug }: { slug: ToolKey }) {
  if (slug === "word-unscrambler")
    return (
      <section className="reading">
        <h2>Where can a blank tile go?</h2>
        <p>
          Enter <strong>ST?NE</strong> and choose five letters. The blank can
          move to any position. It can supply the O in{" "}
          <Link href="/word/stone" prefetch={routePrefetch}>
            STONE
          </Link>{" "}
          or the P in SPENT.
        </p>
        <p>
          To fix letters in place, choose <strong>Add crossing letters</strong>.
          Put S in the first square, O in the third and E in the last. The
          pattern <strong>S?O?E</strong> leaves just STONE from those tiles.
        </p>
        <LinkList
          links={[
            toolLink("anagram-solver"),
            toolLink("word-finder"),
            ["/word-wheel-solver", "Word Wheel Solver"],
          ]}
        />
      </section>
    );
  if (slug === "word-finder")
    return (
      <section className="reading">
        <h2>Start with a word list</h2>
        <LinkList
          links={[
            ["/word", "Browse word lists"],
            ["/5-letter-words", "5-letter words"],
            ["/5-letter-words/ending-in/y", "5-letter words ending in Y"],
            [
              "/7-letter-words/starting-with/s",
              "7-letter words starting with S",
            ],
            ["/9-letter-words/ending-in/tion", "9-letter words ending in TION"],
            ["/words-ending-in/ing", "Words ending in ING"],
            ["/words-with-double-letters", "Words with double letters"],
          ]}
        />
      </section>
    );
  if (slug === "anagram-solver")
    return (
      <section className="reading">
        <h2>From LISTEN to SILENT</h2>
        <p>
          Try LISTEN above. All six letters appear once in{" "}
          <Link href="/word/silent" prefetch={routePrefetch}>
            SILENT
          </Link>
          . If your clue mentions festive decorations, the same letters also
          make TINSEL. Use the length filter to see shorter options such as LENT
          or TILE.
        </p>
        <p>
          For a cryptic crossword, check whether a word like “mixed” or “broken”
          is telling you to rearrange neighbouring letters.
        </p>
        <LinkList
          links={[
            toolLink("word-unscrambler"),
            toolLink("word-finder"),
            ["/cryptic-crossword-helper", "Cryptic Crossword Helper"],
          ]}
        />
      </section>
    );
  if (slug === "crossword-solver/missing-letters")
    return (
      <section className="reading">
        <h2>Which crossing should you check next?</h2>
        <p>
          Paste <strong>A??LE</strong> into a tile. ANGLE, APPLE and AMPLE all
          fit. Put P in the third square for <strong>A?PLE</strong>, leaving
          just APPLE and AMPLE.
        </p>
        <p>
          Check the second square next. P gives you{" "}
          <Link href="/word/apple" prefetch={routePrefetch}>
            APPLE
          </Link>{" "}
          and M gives you AMPLE. You can also add the clue “Orchard fruit” to
          bring APPLE to the top.
        </p>
        <LinkList
          links={[
            toolLink("crossword-solver"),
            toolLink("word-finder"),
            ["/5-letter-words", "5-letter words"],
          ]}
        />
      </section>
    );
  return (
    <section className="reading">
      <h2>How to use the crossword clue solver</h2>
      <p>
        Take “Very happy (6)”. Paste the clue and its number to set six tiles.
        If you have E from an answer crossing the first square, add it to the
        first tile. A second E in the fifth position gives E???E?. ELATED fits
        both the meaning and the grid.
      </p>
      <p>
        Paste “Frozen dessert (3,5)” to split the tiles into two groups. The
        space in ICE CREAM sits between the groups. Select Hints only to uncover
        just one letter at a time.
      </p>
      <p>
        For a UK crossword, check spelling before you change a crossing answer.{" "}
        <Link href="/word/theatre" prefetch={routePrefetch}>
          THEATRE
        </Link>{" "}
        and THEATER share five opening letters, but the last two are reversed.
      </p>
      <LinkList
        links={[
          toolLink("crossword-solver/missing-letters"),
          ["/crossword-clues", "Crossword Clue Index"],
          ["/how-to-solve-crosswords", "How to solve crosswords"],
        ]}
      />
    </section>
  );
}
