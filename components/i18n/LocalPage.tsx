import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getMessages } from "@/lib/i18n/messages";
import { routePrefetch } from "@/lib/prefetch";
import {
  languageAlternates,
  languageTag,
  routeFor,
  type Code,
  type Tool,
} from "@/lib/i18n/locales";
import { absolute, meta } from "@/lib/seo";
import { Schema, Tool as SolverTool } from "../Content";
import { Rays, ToolArt } from "../Art";
import { DailyPuzzle } from "../DailyPuzzle";
import { SavedWords } from "../Results";

type Props = { code: Code; tool: Tool };
const ogLocales: Record<Code, string> = {
  es: "es_ES",
  fr: "fr_FR",
  de: "de_DE",
  pt: "pt_PT",
  it: "it_IT",
  nl: "nl_NL",
  ru: "ru_RU",
  ar: "ar_EG",
  zh: "zh_CN",
  "zh-hant": "zh_TW",
};
export function localMeta({ code, tool }: Props): Metadata {
  const t = getMessages(code),
    path = routeFor(code, tool);
  const base = meta(path, t[tool], t[`${tool}Intro`], tool === "saved");
  return {
    ...base,
    alternates: { canonical: path, languages: languageAlternates(tool) },
    openGraph: { ...base.openGraph, locale: ogLocales[code] },
  };
}

export function LocalPage({ code, tool }: Props) {
  const t = getMessages(code),
    path = routeFor(code, tool);

  const title = t[tool],
    description = t[`${tool}Intro`];
  return (
    <>
      {(tool === "daily" || tool === "saved") && (
        <Schema
          value={{
            "@type": "WebApplication",
            name: title,
            description,
            url: absolute(path),
            inLanguage: languageTag(code),
            operatingSystem: "Any",
            applicationCategory: "UtilitiesApplication",
            isAccessibleForFree: true,
          }}
        />
      )}
      {tool === "daily" ? (
        <div className="narrow">
          <DailyPuzzle />
          <p className="small mt-4">{description}</p>
        </div>
      ) : tool === "saved" ? (
        <div className="narrow">
          <section className="intro">
            <div>
              <h1>
                {title}
                <Rays />
              </h1>
              <p>{description}</p>
            </div>
          </section>
          <SavedWords />
        </div>
      ) : (
        <SolverTool
          title={title}
          subtitle={description}
          path={path}
          initial={
            tool === "anagram"
              ? { mode: "anagram", letters: "" }
              : { mode: tool }
          }
          language={languageTag(code)}
        />
      )}
      <section className="more" aria-label={t.more}>
        <div className="tool-links">
          {(["crossword", "anagram", "finder"] as const)
            .filter((other) => other !== tool)
            .map((other) => (
              <Link
                className="panel tool-link"
                key={other}
                href={routeFor(code, other)}
                prefetch={false}
              >
                <ToolArt type={other} />
                <div>
                  <h3>{t[other]}</h3>
                  <p>{t[`${other}Intro`]}</p>
                </div>
                <ArrowRight size={20} aria-hidden />
              </Link>
            ))}
        </div>
      </section>
      <section className="faq local-help">
        <h2>{t.help}</h2>
        <p>{t.coverage}</p>
        <p>{t.data}</p>
        <Link
          className="text-action"
          href="/tools"
          hrefLang="en"
          prefetch={routePrefetch}
        >
          {t.englishTools}
          <ArrowRight size={18} />
        </Link>
      </section>
    </>
  );
}
