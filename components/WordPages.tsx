import { brand } from "@/lib/brand";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getClues,
  getDefinition,
  getRelatedWords,
  getWords,
} from "@/lib/dictionary";
import { wordLists, featuredWords } from "@/lib/catalogue";
import { cluePages } from "@/lib/directory";
import { absolute, lists } from "@/lib/seo";
import { Breadcrumbs, Faq, Schema } from "./Content";
import { LinkList } from "./Guides";
import { WordActions } from "./Results";
import { Solver } from "./Solver";
import { Spelling } from "./Navigation";

type List = (typeof wordLists)[number];
const initialLists = wordLists.filter(
  ({ query }) => query.startsWith && !query.length,
);

function relatedLists(list: List) {
  const { length, startsWith, endsWith } = list.query;
  const matching = wordLists
    .filter(
      ({ slug, query }) =>
        slug !== list.slug &&
        ((length && length === query.length) ||
          (startsWith && startsWith === query.startsWith) ||
          (endsWith && endsWith === query.endsWith)),
    )
    .map(({ slug, title }) => ["/" + slug, title]);
  const index = initialLists.indexOf(list);
  if (index < 0)
    return matching.length
      ? matching
      : lists.filter(([url]) => url !== "/" + list.slug);
  return [
    ...matching,
    ...initialLists
      .filter((_, i) => Math.abs(i - index) === 1)
      .map(({ slug, title }) => ["/" + slug, title]),
    ...lists.filter(([url]) => !url.startsWith("/words-starting-with/")),
  ];
}

export function wordsFor({
  query: { length, startsWith, endsWith, contains, double, noVowels },
}: List) {
  return getWords().filter(
    (w) =>
      (!length || w.length === length) &&
      (!double || /([A-Z])\1/.test(w)) &&
      (!noVowels || !/[AEIOU]/.test(w)) &&
      (!startsWith || w.startsWith(startsWith)) &&
      (!endsWith || w.endsWith(endsWith)) &&
      (!contains || w.includes(contains)),
  );
}
function Chips({ words }: { words: string[] }) {
  return (
    <ul className="chips">
      {words.map((w) => (
        <li key={w}>
          {featuredWords.includes(w) ? (
            <Link href={"/word/" + w.toLowerCase()}>{w}</Link>
          ) : (
            w
          )}
        </li>
      ))}
    </ul>
  );
}

export function ListPage({ list }: { list: List }) {
  const { query, title, slug } = list;
  const words = wordsFor(list);
  if (words.length === 0) notFound();
  const { length, startsWith, endsWith, contains } = query;
  const count = words.length.toLocaleString("en-GB");
  const example =
    words.find((w) => w.length >= 5 && getClues(w).length > 0) ?? words[0];
  const pattern = example
    .split("")
    .map((l, i) => (i % 2 ? "?" : l))
    .join("");
  const examplePattern = list.example?.pattern ?? pattern;
  const groups: Record<string, number> = {};
  for (const word of words) {
    const key = length ? word[startsWith ? 1 : 0] : word.length + " letters";
    groups[key] = (groups[key] || 0) + 1;
  }
  const top = Object.entries(groups)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);
  const condition = query.double
    ? "two identical letters together"
    : query.noVowels
      ? "none of A, E, I, O or U"
      : length && startsWith
        ? length + " letters starting with " + startsWith
        : length && endsWith
          ? length + " letters ending in " + endsWith
          : length
            ? "exactly " + length + " letters"
            : startsWith
              ? "an initial " + startsWith
              : endsWith
                ? "the ending " + endsWith
                : contains + " in that order";
  const preview = words.slice(0, 42);
  const lengthName = [
    "",
    "",
    "",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
  ][length || 0];
  const wordTitle =
    length && !startsWith && !endsWith ? lengthName + " letter words" : title;
  return (
    <>
      <Breadcrumbs
        items={[
          ["/word-finder", "Word Finder"],
          ["/" + slug, title],
        ]}
      />
      <div className="intro">
        <div>
          <h1>{title}</h1>
          <p>
            Explore {count} dictionary words with {condition}. Add a filter to
            narrow the list.
          </p>
        </div>
        <Spelling />
      </div>
      <div className="list-page">
        <section className="panel preview">
          <h2>{wordTitle} to try</h2>
          <p className="small">
            A selection ordered by familiarity, with British spellings
            preferred.
          </p>
          <Chips words={preview} />
          <h3>
            {length && startsWith
              ? "Frequent second letters"
              : length
                ? "Frequent first letters"
                : "Most common lengths"}
          </h3>
          <dl>
            {top.map(([group, n]) => (
              <div key={group}>
                <dt>{group}</dt>
                <dd>{n.toLocaleString("en-GB")} words</dd>
              </div>
            ))}
          </dl>
        </section>
        <div className="min-w-0">
          <h2>Filter these words</h2>
          <Solver initial={query} key={slug} examplePattern={examplePattern} />
        </div>
      </div>
      <Schema
        value={{
          "@type": "ItemList",
          name: title,
          itemListElement: preview.map((name, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name,
          })),
        }}
      />
      <div className="reading">
        <h2>Try a crossword pattern</h2>
        <p>
          Enter <strong>{examplePattern}</strong> in the pattern field.{" "}
          {list.example?.tip ?? (
            <>
              One possible answer is <strong>{example}</strong>.
              {getClues(example)[0] && (
                <> A clue for this word is “{getClues(example)[0]}”.</>
              )}
            </>
          )}{" "}
          To search by clue as well, use the{" "}
          <Link href="/crossword-solver/missing-letters">
            missing letter finder
          </Link>
          .
        </p>
        <LinkList
          links={[["/word", "Browse all lists"], ...relatedLists(list)]}
        />
      </div>
      <Faq
        items={[
          [
            `How many words have ${condition}?`,
            `${brand} has ${count} word forms with ${condition}, including inflections. Select Find Words to browse the full list in pages.`,
          ],
          [
            "Can I exclude a letter?",
            "Yes. Type each letter you want to avoid into Exclude letters. Clear any conflicting filters before searching.",
          ],
        ]}
      />
    </>
  );
}

const solvingTips: Record<string, string> = {
  BEE: "In “Insect said to exist” (3), the word “said” signals a sound. Read BE aloud to get BEE.",
  BLUE: "A clue like “Sad colour” gives two ways to get BLUE. It describes both a low mood and the colour of a clear sky.",
  CHEDDAR:
    "Look for a cheese hidden in “watched darts”. Join the last four letters of WATCHED to the first three of DARTS to get CHEDDAR.",
  GREY: "Check the third letter. British crosswords usually use GREY, while the American spelling GRAY fits the same four squares.",
  IOTA: "Try “A tiny amount in radio talk” (4). Read across the space in radIO TAlk to find IOTA.",
  IRATE:
    "Read “I judge” as I RATE. Close the gap to get IRATE, a five-letter answer for “Angry”.",
  MELON:
    "Rearrange LEMON to make MELON. Both are fruits, so look for a word like “mixed” and check whether the first letter is M or L.",
  OXFORD:
    "The clue “University city” also fits CAMBRIDGE. OXFORD takes six squares and CAMBRIDGE takes nine. A crossing X confirms the shorter answer.",
  PEAR: "Try “Fruit from a couple, we hear” (4). A couple is a PAIR. The words “we hear” tell you to say it aloud to get PEAR.",
  THYME:
    "A change of first letter turns RHYME into a herb. Keep HYME and replace the R with T to get THYME.",
  TUBA: "Look across the gap in “bathtub advert”. Take TUB from the end of the first word and A from the start of the next to find TUBA.",
};

export function WordPage({ word }: { word: string }) {
  const definition = getDefinition(word);
  const clues = getClues(word);
  if (!definition || !clues.length) notFound();
  const path = "/word/" + word.toLowerCase();
  const pattern = word
    .split("")
    .map((letter, i) => (i % 2 ? "?" : letter))
    .join("");
  const related = getRelatedWords(word);
  return (
    <div className="narrow">
      <Breadcrumbs
        items={[
          ["/word", "Words"],
          [path, word],
        ]}
      />
      <Schema
        value={{
          "@type": "DefinedTerm",
          name: word,
          description: definition,
          url: absolute(path),
        }}
      />
      <section className="panel word-page">
        <div className="flex items-center justify-between flex-wrap">
          <h1>{word}</h1>
          <WordActions entry={{ word, definition, match: "clue" }} />
        </div>
        <p className="small">
          {word.length} letters ·{" "}
          <Link href="/dictionary-sources">WordNet 3.0</Link>
        </p>
        <p className="my-5 text-xl">{definition}</p>
        <h2>Crossword clues for {word}</h2>
        {solvingTips[word] && <p className="mb-4">{solvingTips[word]}</p>}
        <ul>
          {clues.slice(0, 6).map((clue) => {
            const guide = cluePages.find(
              (page) => page.title.toLowerCase() === clue.toLowerCase(),
            );
            return (
              <li key={clue}>
                {guide ? (
                  <Link
                    href={"/" + guide.slug}
                    className="underline text-[var(--purple)] underline-offset-2"
                  >
                    {clue}
                  </Link>
                ) : (
                  clue
                )}{" "}
                ({word.length})
              </li>
            );
          })}
        </ul>
        {!!related.length && (
          <>
            <h2>Related words and spellings</h2>
            <Chips words={related} />
          </>
        )}
      </section>
      <h2 className="mt-10 mb-5">Find similar answers</h2>
      <Solver key={word} initial={{ mode: "crossword", pattern }} />
      <LinkList
        links={[
          ["/" + word.length + "-letter-words", word.length + "-letter words"],
          [
            "/words-starting-with/" + word[0].toLowerCase(),
            "Words starting with " + word[0],
          ],
          ["/anagram-solver", "Anagram Solver"],
        ]}
      />
    </div>
  );
}
