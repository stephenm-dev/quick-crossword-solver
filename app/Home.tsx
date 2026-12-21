import { brand } from "@/lib/brand";
import { Faq, Tool, MoreTools, Schema } from "@/components/Content";
import { absolute, meta } from "@/lib/seo";
import { routePrefetch } from "@/lib/prefetch";
import Link from "next/link";

export const metadata = meta(
  "/",
  `${brand} UK – Clues & Missing Letters`,
  "Solve UK crossword clues for free. Enter a clue, known letters or both to find British English answers. Try the anagram solver or today’s puzzle.",
);

export default function Home() {
  return (
    <>
      <Schema
        value={{
          "@type": "WebSite",
          name: brand,
          url: absolute("/"),
          inLanguage: "en-GB",
        }}
      />
      <Tool
        title="Crossword Solver"
        subtitle="Enter a clue, known letters or both to find possible answers."
        initial={{ mode: "crossword" }}
        path="/"
      />
      <MoreTools />
      <section className="reading">
        <h2>Which word fits the grid?</h2>
        <p>
          For the clue “
          <Link href="/crossword-clue/garden-bird" prefetch={routePrefetch}>
            garden bird
          </Link>
          ”, four squares could give WREN and five could give ROBIN. For nine
          squares ending in FINCH, try the{" "}
          <Link
            href="/crossword-solver/missing-letters"
            prefetch={routePrefetch}
          >
            missing letter finder
          </Link>{" "}
          with <strong>????FINCH</strong> and fill in a crossing letter to
          narrow it down.
        </p>
      </section>
      <Faq
        items={[
          [
            "How do I find a crossword answer with missing letters?",
            "Choose the answer length and fill in the letters you already know. Leave the other tiles empty. You can also paste a pattern like C?L?U? into a tile to look for six-letter words such as COLOUR.",
          ],
          [
            "Can I search with just a clue?",
            "Yes. Leave the tiles and answer length untouched to search all lengths. Clue matches come from a collection of clues, synonyms and definitions. Words labelled “Letters only” fit the pattern but have no matching clue in our collection.",
          ],
          [
            "How do I enter an answer with more than one word?",
            "Paste the clue with its word lengths, such as Frozen dessert (3,5). You can also choose Split words and enter 3,5 yourself. Use hyphens for a hyphenated answer, such as 6-2-3.",
          ],
          [
            "How do I change the spelling preference?",
            "Choose British or American English to prioritise those spellings. Use the globe to translate the controls and instructions. All clues and answers stay in English.",
          ],
          [
            "Where are my words saved?",
            "The bookmark beside a result saves that word in this browser. Your saved words, history and daily puzzle progress stay on this device. Clearing site data removes them.",
          ],
        ]}
      />
    </>
  );
}
