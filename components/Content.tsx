import Link from "next/link";
import { ArrowRight, ChevronRight, Plus } from "lucide-react";
import type { SearchQuery } from "@/lib/engine";
import { absolute } from "@/lib/seo";
import { DailyPuzzle } from "./DailyPuzzle";
import { Solver } from "./Solver";
import { Spelling } from "./Navigation";
import { Rays, ToolArt } from "./Art";
import { AdSlot } from "./AdSlot";

export function Schema({ value }: { value: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...value,
        }).replaceAll("<", "\\u003c"),
      }}
    />
  );
}
export function Breadcrumbs({
  items,
}: {
  items: readonly (readonly string[])[];
}) {
  const all = [["/", "Home"], ...items];
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        {all.map(([path, title], index) => (
          <span key={path}>
            {index > 0 && <ChevronRight size={14} />}
            {index === all.length - 1 ? (
              <span aria-current="page">{title}</span>
            ) : (
              <Link href={path}>{title}</Link>
            )}
          </span>
        ))}
      </nav>
      <Schema
        value={{
          "@type": "BreadcrumbList",
          itemListElement: all.map(([path, name], i) => ({
            "@type": "ListItem",
            position: i + 1,
            name,
            item: absolute(path),
          })),
        }}
      />
    </>
  );
}

const tools = [
  [
    "anagram",
    "/anagram-solver",
    "Anagram Solver",
    "Unscramble letters into words.",
  ],
  ["finder", "/word-finder", "Word Finder", "Find words that fit your rules."],
  [
    "cryptic",
    "/cryptic-crossword-helper",
    "Cryptic Helper",
    "Spot wordplay in a clue.",
  ],
] as const;
export function MoreTools() {
  return (
    <section className="more">
      <div className="section-heading">
        <h2>More word tools</h2>
        <Link href="/tools" className="text-action">
          All tools <ArrowRight size={17} />
        </Link>
      </div>
      <div className="tool-links">
        {tools.map(([type, href, name, desc]) => (
          <Link className="panel tool-link" href={href} key={type}>
            <ToolArt type={type} />
            <div>
              <h3>{name}</h3>
              <p>{desc}</p>
            </div>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}

export function Tool({
  title,
  subtitle,
  initial,
  path,
  language = "en-GB",
}: {
  title: string;
  subtitle: string;
  initial: SearchQuery;
  path: string;
  language?: string;
}) {
  const illustrated = path !== "/" && language === "en-GB";
  return (
    <>
      <section className={illustrated ? "intro illustrated-heading" : "intro"}>
        {illustrated && <ToolArt type={initial.mode} />}
        <div>
          <h1>
            {title}
            {!illustrated && <Rays />}
          </h1>
          <p>{subtitle}</p>
        </div>
        <Spelling />
      </section>
      <div className="workbench">
        <Solver
          initial={initial}
          key={path}
          rememberDraft
          patternFirst={path === "/crossword-solver/missing-letters"}
        />
        <aside>
          <DailyPuzzle compact />
          <AdSlot placement="sidebar" />
        </aside>
      </div>
      <Schema
        value={{
          "@type": "WebApplication",
          name: title,
          description: subtitle,
          url: absolute(path),
          operatingSystem: "Any",
          applicationCategory: "UtilitiesApplication",
          inLanguage: language,
          isAccessibleForFree: true,
        }}
      />
    </>
  );
}

export function Faq({ items }: { items: readonly (readonly string[])[] }) {
  return (
    <section className="faq">
      <h2>Frequently asked questions</h2>
      {items.map(([question, answer]) => (
        <details key={question}>
          <summary>
            {question}
            <Plus size={20} />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
      <Schema
        value={{
          "@type": "FAQPage",
          mainEntity: items.map(([name, text]) => ({
            "@type": "Question",
            name,
            acceptedAnswer: { "@type": "Answer", text },
          })),
        }}
      />
    </section>
  );
}
