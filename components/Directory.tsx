import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  BookOpen,
  Grid2X2,
  Shuffle,
  Search,
  SpellCheck,
  Lightbulb,
  Trophy,
  BookA,
  Puzzle,
  AudioLines,
  FerrisWheel,
} from "lucide-react";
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
import stats from "@/data/generated/clue-stats.json";
import { countLetters } from "@/lib/solve-help";
import { Solver } from "./Solver";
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

function AllTools() {
  const solverLinks = Object.entries(tools).map(
    ([key, tool]) => [key, [tool.title, tool.subtitle]] as const,
  );
  const sets = [
    {
      heading: "Crosswords and letters",
      cards: [
        ...solverLinks,
        ["crossword-clues", collections["crossword-clues"]] as const,
      ],
      icons: [Grid2X2, Search, Shuffle, SpellCheck, BookA, BookOpen],
    },
    {
      heading: "More solving tools",
      cards: Object.entries(extraTools),
      icons: [Lightbulb, BookOpen, BookA, Puzzle, FerrisWheel, AudioLines],
    },
    {
      heading: "Play and practise",
      cards: [
        [
          "daily-crossword",
          [
            "Daily Puzzle",
            "Try a new clue each day and keep your streak going.",
          ],
        ] as const,
        ...Object.entries(activities),
      ],
      icons: [CalendarDays, Grid2X2, Trophy],
    },
  ];
  return (
    <>
      {sets.map(({ heading, cards, icons }) => (
        <section className="more" key={heading}>
          <h2>{heading}</h2>
          <div className="tool-links">
            {cards.map(([slug, [title, desc]], i) => {
              const Icon = icons[i];
              return (
                <Link
                  prefetch={false}
                  className="panel tool-link compact-tool"
                  key={slug}
                  href={"/" + slug}
                >
                  <span>
                    <Icon size={23} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{desc}</p>
                  </div>
                  <ArrowRight size={18} />
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      <section className="more">
        <h2>Guides and reference</h2>
        <LinkList
          links={[
            ["/word", "Word lists"],
            ["/cryptic-crossword-indicators", "Cryptic indicators"],
            ["/common-crossword-answers", "Common answers"],
            ["/crossword-tips", "Crossword tips"],
            ["/how-to-solve-crosswords", "How to solve crosswords"],
          ]}
        />
      </section>
    </>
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
        <div className="intro">
          <div>
            <h1>{title}</h1>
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
          <Solver initial={{ mode: "crossword" }} />
          <h2 className="mt-10">Browse clue guides</h2>
          <p className="my-4">
            Search {stats.uniqueClues.toLocaleString("en-GB")} distinct clues
            and dictionary meanings above, or choose a guide to compare answers
            by length.
          </p>
          <LinkList links={clueLinks} />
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
