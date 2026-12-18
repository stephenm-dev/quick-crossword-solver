import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ListFilter,
  Lightbulb,
  BookA,
  CaseUpper,
  Compass,
  Library,
} from "lucide-react";
import { ToolArt, Rays, type Illustration } from "./Art";
import { ClueIndex } from "./ClueIndex";
import "./directory.css";
import {
  activities,
  cluePages,
  collections,
  extraTools,
  type ExtraKey,
} from "@/lib/directory";
import { tools } from "@/lib/catalogue";
import { getClues, getDefinition } from "@/lib/dictionary";
import clues from "@/data/generated/editorial.json";
import { countLetters } from "@/lib/solve-help";
import { indicators } from "@/lib/extraClues";
import { absolute } from "@/lib/seo";
import { LinkList } from "./Guides";
import { Breadcrumbs, Schema } from "./Content";
import { ClueMatches } from "./ClueMatches";
import { MiniCrossword } from "./MiniCrossword";
import { WeeklyChallenge } from "./WeeklyChallenge";
import { ExtraTool } from "./ExtraTools";

const directory = { ...collections, ...extraTools, ...activities };
const clueLinks = cluePages.map((c) => ["/" + c.slug, c.title]);
const further = [
  ["/crossword-clues", "Clue index"],
  ["/crossword-solver", "Crossword Solver"],
  ["/tools", "All tools"],
];

export function specialMeta(key: string) {
  const page = cluePages.find((c) => key === c.slug);
  if (page)
    return [
      page.title + " Crossword Clue – Answers by Length",
      "Find answers for “" +
        page.title +
        "” and test crossing letters. " +
        page.tip.split(". ")[0].replace(/\.$/, "") +
        ".",
    ];
  if (Object.hasOwn(directory, key))
    return directory[key as keyof typeof directory];
}

const drawings = {
  "cryptic-crossword-helper": "cryptic",
  "synonym-finder": "synonyms",
  "codeword-solver": "codeword",
  "word-wheel-solver": "wheel",
  "rhyming-dictionary": "rhymes",
  "crossword-abbreviations": "abbreviations",
  "crossword-clues": "index",
} as const satisfies Record<ExtraKey | "crossword-clues", Illustration>;

type Entry = readonly [
  slug:
    keyof typeof tools | ExtraKey | keyof typeof activities | "daily-crossword",
  art: Illustration,
  description: string,
];

const mainTools: Entry[] = [
  [
    "crossword-solver",
    "crossword",
    "Enter a clue, fill in missing letters or use both.",
  ],
  [
    "anagram-solver",
    "anagram",
    "Unscramble letters into full anagrams and shorter words.",
  ],
  [
    "word-finder",
    "finder",
    "Filter words by length, pattern or letters to include.",
  ],
];

const specialistTools = [
  ["cryptic-crossword-helper", "Spot hidden words and decode the wordplay."],
  ["synonym-finder", "Find another word with a similar meaning."],
  ["codeword-solver", "Match numbers to letters across your grid."],
  ["word-wheel-solver", "Build words around a centre letter."],
  ["rhyming-dictionary", "Find words with the same ending sound."],
] as const;

const play: Entry[] = [
  [
    "daily-crossword",
    "daily",
    "Solve one new clue each day and build a streak.",
  ],
  ["mini-crossword", "mini", "Fit six answers into a fresh 5×5 grid each day."],
  [
    "weekly-challenge",
    "weekly",
    "Try a quick clue, an anagram and a cryptic clue.",
  ],
];

const references = [
  ["/crossword-clues", "Crossword Clue Index", Library],
  ["/crossword-abbreviations", "Crossword Abbreviations", CaseUpper],
  ["/word", "Word Lists", ListFilter],
  ["/common-crossword-answers", "Common Crossword Answers", BookA],
  ["/cryptic-crossword-indicators", "Cryptic Indicators", Compass],
  ["/crossword-tips", "Cryptic Crossword Tips", Lightbulb],
  ["/how-to-solve-crosswords", "How to Solve Crosswords", BookOpen],
] as const;

function nameFor(slug: Entry[0]) {
  if (slug === "daily-crossword") return "Daily Puzzle";
  if (slug === "mini-crossword") return "Mini Crossword";
  if (slug === "cryptic-crossword-helper") return "Cryptic Helper";
  if (Object.hasOwn(tools, slug))
    return tools[slug as keyof typeof tools].title;
  return directory[slug as ExtraKey | keyof typeof activities][0];
}

function AllTools() {
  const sections = [
    ["Main tools", mainTools],
    [
      "Specialist tools",
      specialistTools.map(([slug, description]): Entry => [
        slug,
        drawings[slug],
        description,
      ]),
    ],
    ["Play and practise", play],
  ] as const;
  return (
    <div className="tool-directory">
      {sections.map(([heading, items]) => (
        <section key={heading} aria-label={heading}>
          <h2>{heading}</h2>
          <div
            className={
              heading === "Specialist tools"
                ? "directory-grid specialist"
                : "directory-grid"
            }
          >
            {items.map(([slug, art, description]) => (
              <Link
                prefetch={false}
                key={slug}
                href={"/" + slug}
                className="panel directory-card"
              >
                <ToolArt type={art} />
                <div>
                  <h3>{nameFor(slug)}</h3>
                  <p>{description}</p>
                </div>
                <ArrowRight size={18} aria-hidden />
              </Link>
            ))}
          </div>
        </section>
      ))}
      <section aria-label="Guides and reference">
        <h2>Guides and reference</h2>
        <div className="directory-reference">
          {references.map(([href, title, Icon]) => (
            <Link prefetch={false} href={href} key={href}>
              <Icon size={20} aria-hidden />
              {title}
            </Link>
          ))}
        </div>
      </section>
      <Schema
        value={{
          "@type": "ItemList",
          name: collections.tools[0],
          itemListElement: sections
            .flatMap(([, entries]) => entries)
            .map(([slug], index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: nameFor(slug),
              url: absolute("/" + slug),
            })),
        }}
      />
    </div>
  );
}

export function DirectoryPage({ slug }: { slug: string }) {
  const guide = cluePages.find((c) => slug === c.slug);
  const path = "/" + slug;
  if (guide) {
    const title = guide.title;
    const answers = Object.entries(clues)
      .filter(([, values]) =>
        values.some((v) => v.toLowerCase() === title.toLowerCase()),
      )
      .map(([word]) => ({
        word,
        definition: getDefinition(word),
        related: getClues(word)
          .filter((c) => c.toLowerCase() !== title.toLowerCase())
          .slice(0, 2),
      }))
      .sort((a, b) => countLetters(a.word) - countLetters(b.word));
    if (!answers.length) throw new Error("Missing clue data for " + title);
    return (
      <div className="narrow">
        <Breadcrumbs
          items={[
            ["/crossword-clues", "Clue index"],
            [path, title],
          ]}
        />
        <div className="intro">
          <div>
            <h1>{title} crossword clue</h1>
            <p>{guide.tip}</p>
          </div>
        </div>
        <p className="mb-4">Choose a length to check your crossing letters.</p>
        <ClueMatches answers={answers} />
        <Schema
          value={{
            "@type": "ItemList",
            name: title + " crossword answers",
            itemListElement: answers.map(({ word }, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: word,
            })),
          }}
        />
        <section className="more">
          <h2>Try another clue</h2>
          <LinkList
            links={[
              ...further,
              ...clueLinks.filter(([url]) => url !== path).slice(0, 4),
            ]}
          />
        </section>
      </div>
    );
  }
  const [title, description] = directory[slug as keyof typeof directory];
  const drawing =
    slug === "common-crossword-answers"
      ? "guide"
      : Object.hasOwn(drawings, slug)
        ? drawings[slug as keyof typeof drawings]
        : undefined;
  const activity = Object.hasOwn(activities, slug);
  const extra = Object.hasOwn(extraTools, slug);
  return (
    <div className={slug === "tools" ? "" : "narrow"}>
      <Breadcrumbs
        items={
          slug === "tools"
            ? [[path, title]]
            : [
                ["/tools", "All tools"],
                [path, title],
              ]
        }
      />
      {!activity && (
        <div className={drawing ? "intro illustrated-heading" : "intro"}>
          {drawing && <ToolArt type={drawing} />}
          <div>
            <h1>
              {title}
              {slug === "tools" && <Rays />}
            </h1>
            <p>{description}</p>
          </div>
        </div>
      )}
      {extra && <ExtraTool slug={slug as ExtraKey} />}
      {slug === "mini-crossword" && <MiniCrossword />}
      {slug === "weekly-challenge" && <WeeklyChallenge />}
      {(activity || extra) && (
        <Schema
          value={{
            "@type": "WebApplication",
            name: title,
            description,
            url: absolute(path),
            operatingSystem: "Any",
            applicationCategory: activity
              ? "GameApplication"
              : "UtilitiesApplication",
            inLanguage: "en-GB",
            isAccessibleForFree: true,
          }}
        />
      )}
      {slug === "tools" && <AllTools />}
      {slug === "crossword-clues" && (
        <>
          <ClueIndex
            guides={cluePages
              .map(({ title, slug }) => ({ title, slug }))
              .sort((a, b) => a.title.localeCompare(b.title, "en-GB"))}
          />
          <h2 className="mt-10">More ways to solve</h2>
          <LinkList
            links={[
              ["/common-crossword-answers", "Common answers"],
              ["/cryptic-crossword-indicators", "Cryptic indicators"],
              ["/crossword-abbreviations", "Abbreviations"],
              ["/word", "Answer definitions"],
            ]}
          />
        </>
      )}
      {slug === "common-crossword-answers" && (
        <article className="reading">
          <h2>Short answers that can open up a corner</h2>
          <p>
            Start with the shortest entries. A clue such as “playing card” gives
            ACE in three squares. The same letters can be clued by a tennis
            serve or an expert.
          </p>
          {["Two letters", "Three letters", "Four letters"].map((name, i) => (
            <section key={name}>
              <h3 className="mt-6">{name}</h3>
              <ul>
                {[
                  [
                    "IN — fashionable",
                    "IT — the thing sought in a game of tag",
                    "ON — switched to a working state",
                    "OR — a choice between alternatives",
                  ],
                  [
                    "ACE — playing card",
                    "AIR — a tune",
                    "ANT — worker insect",
                    "ARM — an upper limb",
                    "SEA — body of water",
                  ],
                  [
                    "AREA — a region",
                    "BANK — a river’s edge",
                    "EAST — compass point",
                    "IRIS — flower or part of the eye",
                    "TINT — a shade",
                  ],
                ][i].map((row) => (
                  <li key={row}>{row}</li>
                ))}
              </ul>
            </section>
          ))}
          <h2>Check the other meaning</h2>
          <p>
            If you have B?N?, a reference to money and a reference to a
            riverside can both point to BANK. A crossing letter can settle it
            before you finish the rest of the clue.
          </p>
          <LinkList
            links={[
              ["/crossword-clues/british-rivers", "British rivers"],
              ["/crossword-abbreviations", "Abbreviations"],
              ["/3-letter-words", "Three-letter words"],
            ]}
          />
        </article>
      )}
      {slug === "cryptic-crossword-indicators" && (
        <>
          <LinkList
            links={[
              ["/cryptic-crossword-helper", "Check a clue"],
              ["/crossword-abbreviations", "Look up an abbreviation"],
            ]}
          />
          <div className="reading">
            <p>
              Read the clue in both directions. “Rising” may suggest a reversal
              in a Down clue. “Mixed” might tell you to rearrange letters. A
              signal only helps if the resulting word also fits the definition.
            </p>
            {indicators.map(({ kind, words, explanation }) => (
              <section key={kind}>
                <h2>{kind}</h2>
                <p>{explanation}</p>
                <p className="indicator-set">{words.join(" · ")}</p>
              </section>
            ))}
          </div>
        </>
      )}
      {slug !== "tools" && (
        <LinkList links={further.filter(([url]) => url !== path)} />
      )}
    </div>
  );
}
