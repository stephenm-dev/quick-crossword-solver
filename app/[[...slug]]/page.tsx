import { brand } from "@/lib/brand";
import { specialMeta, DirectoryPage } from "@/components/Directory";
import { notFound } from "next/navigation";
import { absolute, meta } from "@/lib/seo";
import {
  info,
  staticSlugs,
  tools,
  wordLists,
  type InfoKey,
  type ToolKey,
} from "@/lib/catalogue";
import { getClues, getDefinition } from "@/lib/dictionary";
import { Breadcrumbs, Faq, Tool, Schema } from "@/components/Content";
import { DailyPuzzle } from "@/components/DailyPuzzle";
import { Information } from "@/components/Information";
import { SavedWords } from "@/components/Results";
import { Browse, Tips, HowTo, Sources, ToolGuide } from "@/components/Guides";
import { ListPage, WordPage, wordsFor } from "@/components/WordPages";

import Home, { metadata as homeMeta } from "../Home";
import ArchivePage, { metadata as archiveMeta } from "../ArchivePage";
import { localRoute } from "@/lib/i18n/locales";
import { LocalPage, localMeta } from "@/components/i18n/LocalPage";

type Props = { params: Promise<{ slug?: string[] }> };
export const dynamicParams = false;
export function generateStaticParams() {
  return [
    { slug: [] },
    ...[...staticSlugs, "daily-crossword/archive"].map((key) => ({
      slug: key.split("/"),
    })),
  ];
}

async function route({ params }: Props) {
  const key = (await params).slug?.join("/") ?? "";
  if (key && key !== "daily-crossword/archive" && !staticSlugs.includes(key))
    notFound();
  return { key, path: "/" + key };
}

export async function generateMetadata(props: Props) {
  const { key, path } = await route(props);
  if (!key) return homeMeta;
  if (key === "daily-crossword/archive") return archiveMeta;
  const local = localRoute(key);
  if (local) return localMeta(local);
  const metadata = specialMeta(key);
  if (metadata) return meta(path, metadata[0], metadata[1]);
  if (key === "daily-crossword")
    return meta(
      path,
      "Daily Crossword Puzzle – One Clue a Day",
      "Solve a daily crossword clue with hints, reveal a letter and track your streak. A fresh puzzle every midnight in London.",
    );
  if (key === "word")
    return meta(
      path,
      "English Word Lists and Crossword Answers",
      "Browse words by length, endings and letter groups, or look up common crossword answers and their definitions.",
    );
  if (key.startsWith("word/")) {
    const word = key.slice(5).toUpperCase();
    return meta(
      path,
      word + " – Definition and Crossword Clues",
      `Find clues for ${word} (${word.length} letters), including “${getClues(word)[0]}”. ${getDefinition(word)}`.slice(
        0,
        155,
      ),
    );
  }
  if (Object.hasOwn(tools, key)) {
    const { seo, description } = tools[key as ToolKey];
    return meta(path, seo, description);
  }
  if (Object.hasOwn(info, key)) {
    const [title, description] = info[key as InfoKey];
    return meta(path, title, description, key === "saved-words");
  }
  const list = wordLists.find((i) => i.slug === key);
  if (!list) notFound();
  const words = wordsFor(list);
  const samples = new Intl.ListFormat("en-GB").format(words.slice(0, 3));
  const count = words.length.toLocaleString("en-GB");
  return meta(
    path,
    list.title,
    `${list.title} include ${samples}. Filter ${count} words by crossing letters` +
      (list.example ? ` or try ${list.example.pattern} in Word Finder.` : "."),
    !words.length,
  );
}

function ArticleBody({ slug }: { slug: InfoKey }) {
  if (slug === "how-to-solve-crosswords") return <HowTo />;
  if (slug === "crossword-tips") return <Tips />;
  if (slug === "dictionary-sources") return <Sources />;
  if (slug === "saved-words") return <SavedWords />;
  return <Information slug={slug} />;
}
export default async function Page(props: Props) {
  const { key, path } = await route(props);
  if (!key) return <Home />;
  if (key === "daily-crossword/archive") return <ArchivePage />;
  const local = localRoute(key);
  if (local) return <LocalPage {...local} />;
  if (specialMeta(key)) return <DirectoryPage slug={key} />;
  if (key === "daily-crossword")
    return (
      <div className="narrow">
        <Breadcrumbs items={[[path, "Daily Puzzle"]]} />
        <DailyPuzzle />
        <Faq
          items={[
            [
              "When does the daily crossword clue change?",
              "The next puzzle appears at midnight in London, including when the clocks change. The timer uses your device clock.",
            ],
            [
              "Can I reveal one letter without losing my streak?",
              "Yes. You can use a hint or reveal individual letters. Revealing the whole answer ends that puzzle without a solve.",
            ],
            [
              "Do archive puzzles count?",
              "Solving a past puzzle adds to your total. Only puzzles solved on the day they appeared count towards your streak.",
            ],
          ]}
        />
      </div>
    );
  if (key === "word")
    return (
      <div className="narrow">
        <Breadcrumbs items={[[path, "Words"]]} />
        <h1>English words for crosswords</h1>
        <Browse />
      </div>
    );
  if (key.startsWith("word/"))
    return <WordPage word={key.slice(5).toUpperCase()} />;
  if (Object.hasOwn(tools, key)) {
    const slug = key as ToolKey;
    const tool = tools[slug];
    const parent =
      slug === "word-unscrambler"
        ? "anagram-solver"
        : slug === "crossword-solver/missing-letters"
          ? "crossword-solver"
          : undefined;
    return (
      <>
        <Breadcrumbs
          items={
            parent
              ? [
                  ["/" + parent, tools[parent].title],
                  [path, tool.title],
                ]
              : [[path, tool.title]]
          }
        />
        <Tool {...tool} path={path} />
        <ToolGuide slug={slug} />
        <Faq items={tool.faqs} />
      </>
    );
  }
  if (Object.hasOwn(info, key)) {
    const slug = key as InfoKey;
    const [title, description] = info[slug];
    return (
      <div className="narrow">
        <Breadcrumbs items={[[path, title]]} />
        <h1>{title}</h1>
        {key === "saved-words" ? (
          <SavedWords />
        ) : (
          <article className="reading article">
            <ArticleBody slug={slug} />
          </article>
        )}
        {["how-to-solve-crosswords", "crossword-tips"].includes(key) && (
          <Schema
            value={{
              "@type": "Article",
              headline: title,
              description,
              author: { "@type": "Organization", name: brand },
              url: absolute(path),
            }}
          />
        )}
      </div>
    );
  }
  const list = wordLists.find((item) => item.slug === key);
  if (!list) notFound();
  return <ListPage list={list} />;
}
