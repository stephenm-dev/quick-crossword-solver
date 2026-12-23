"use client";

import Link from "next/link";
import { changeInterface } from "@/lib/i18n/switch";
import { gaAction } from "@/lib/google-analytics";
import { useEffect, useRef } from "react";
import { Check, Globe2, X } from "lucide-react";
import {
  languages,
  languageKeys,
  languageTag,
  routeFor,
  type Language,
  type Tool,
} from "@/lib/i18n/locales";

import { useTranslation } from "./Translation";
const languageKey = "cluefold.language";
function remember(code: Language) {
  try {
    localStorage.setItem(languageKey, code);
  } catch {}
}

export function LanguageLinks({
  code,
  tool,
  menu = false,
}: {
  code: Language;
  tool: Tool;
  menu?: boolean;
}) {
  return languageKeys.map((language) => (
    <Link
      prefetch={false}
      key={language}
      href={routeFor(language, tool)}
      hrefLang={languageTag(language)}
      lang={languageTag(language)}
      aria-current={language === code ? "true" : undefined}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
          return;
        const target = routeFor(language, tool);
        remember(language);
        event.currentTarget.closest("dialog")?.close();
        if (target === location.pathname) {
          event.preventDefault();
          return;
        }
        if (language !== code)
          gaAction("language_changed", { interface_language: language });
        changeInterface(target);
      }}
    >
      <bdi>{languages[language]}</bdi>
      {menu && language === code && <Check size={18} aria-hidden />}
    </Link>
  ));
}

export function LanguagePicker({
  code,
  tool,
  label,
  close,
}: {
  code: Language;
  tool: Tool;
  label: string;
  close: string;
}) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    // Direct return visits to the homepage honour a deliberate choice.
    // A shared URL, internal link or Back action always wins.
    if (
      location.pathname !== "/" ||
      location.search ||
      location.hash ||
      document.referrer
    )
      return;
    const [visit] = performance.getEntriesByType(
      "navigation",
    ) as PerformanceNavigationTiming[];
    if (visit?.type !== "navigate") return;
    try {
      const saved = localStorage.getItem(languageKey);
      if (saved && saved !== "en" && Object.hasOwn(languages, saved))
        location.replace(routeFor(saved as Language, "crossword"));
    } catch {}
  }, []);
  return (
    <>
      <button
        type="button"
        className="icon-button language-button"
        aria-haspopup="dialog"
        title={label + " · " + languages[code]}
        aria-label={label + " · " + languages[code]}
        onClick={() => dialog.current?.showModal()}
      >
        <Globe2 size={21} aria-hidden />
      </button>
      <dialog
        className="language-dialog panel"
        ref={dialog}
        aria-labelledby="language-title"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close();
        }}
      >
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 id="language-title">{label}</h2>
            <button
              className="icon-button"
              aria-label={close}
              onClick={() => dialog.current?.close()}
            >
              <X size={21} />
            </button>
          </div>
          <p className="small mb-4">
            {t?.languageInfo ??
              "Daily clues and examples include a translation. Search and answer in English."}
          </p>
          <div className="language-list">
            <LanguageLinks menu code={code} tool={tool} />
          </div>
        </div>
      </dialog>
    </>
  );
}
