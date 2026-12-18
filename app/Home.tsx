import { brand } from "@/lib/brand";
import { Faq, Tool, MoreTools, Schema } from "@/components/Content";
import { absolute, meta } from "@/lib/seo";

export const metadata = meta(
  "/",
  `${brand} – Crossword Clues & Missing Letters`,
  "Solve a crossword clue with known letters or a pattern, unscramble anagrams and try a daily puzzle. Use the English solver with instructions in ten languages.",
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
