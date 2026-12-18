"use client";
import { Bookmark, Menu, Moon, Sun, X, ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePreference, useSpelling } from "@/lib/preferences";
import { ReadingSettings } from "./ReadingSettings";
import { Brand } from "./Art";
import { LanguagePicker } from "./i18n/LanguagePicker";
import { pageLanguage, routeFor, tools } from "@/lib/i18n/locales";
import { useTranslation } from "./i18n/Translation";

const links = [
  ["/crossword-solver", "Crossword Solver"],
  ["/anagram-solver", "Anagram Solver"],
  ["/word-finder", "Word Finder"],
  ["/daily-crossword", "Daily Puzzle"],
  ["/tools", "All tools"],
  ["/saved-words", "Saved Words"],
];
export function Navigation() {
  const { t } = useTranslation();
  const path = usePathname();
  const { code, tool } = pageLanguage(path);
  const currentLinks = t
    ? tools.map((mode) => [routeFor(code, mode), t[mode]])
    : links;
  const [theme, setTheme] = usePreference("theme", "light");
  const [open, setOpen] = useState(false);
  const mast = useRef<HTMLElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const dark = theme === "dark";
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    function closeOutside(e: Event) {
      if (e.target instanceof Node && !mast.current?.contains(e.target))
        setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);
  return (
    <header
      ref={mast}
      className="mast"
      onKeyDown={(event) => {
        if (open && event.key === "Escape") {
          setOpen(false);
          menu.current?.focus();
        }
      }}
    >
      <div className="wrap topbar">
        <Brand href={routeFor(code, "crossword")} />
        <button
          aria-label={
            open ? (t?.close ?? "Close menu") : (t?.menu ?? "Open menu")
          }
          aria-controls="navlinks"
          aria-expanded={open}
          className="menu-icon icon-button"
          ref={menu}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav
          id="navlinks"
          className={open ? "expanded" : ""}
          aria-label={t?.menu ?? "Main"}
        >
          {currentLinks.map(([href, title], i) => (
            <Link
              key={href}
              href={href}
              aria-current={
                path === href ||
                (!t &&
                  (path.startsWith(href) ||
                    (!i && path === "/") ||
                    (href === "/anagram-solver" &&
                      path === "/word-unscrambler")))
                  ? "page"
                  : undefined
              }
              onClick={() => setOpen(false)}
            >
              {href.endsWith("/saved-words") && <Bookmark size={19} />} {title}
            </Link>
          ))}
          <div className="mobile-spelling">
            <Spelling />
          </div>
        </nav>
        <LanguagePicker
          code={code}
          tool={tool}
          label={t?.language ?? "Language"}
          close={t?.close ?? "Close"}
        />
        <ReadingSettings />
        <button
          type="button"
          className="theme-toggle icon-button"
          aria-label={
            dark
              ? (t?.light ?? "Switch to light mode")
              : (t?.dark ?? "Switch to dark mode")
          }
          onClick={() => setTheme(dark ? "light" : "dark")}
        >
          {dark ? <Sun size={21} /> : <Moon size={21} />}
        </button>
      </div>
    </header>
  );
}

export function Spelling() {
  const { t } = useTranslation();
  const [locale, setLocale] = useSpelling();
  return (
    <label className="spelling">
      <span aria-hidden="true">{locale === "en-US" ? "🇺🇸" : "🇬🇧"}</span>
      <select
        aria-label={t?.spelling ?? "English spelling"}
        value={locale}
        onChange={(event) =>
          setLocale(event.target.value === "en-US" ? "en-US" : "en-GB")
        }
      >
        <option value="en-GB">{t?.british ?? "British English"}</option>
        <option value="en-US">{t?.american ?? "American English"}</option>
      </select>
      <ChevronDown size={16} aria-hidden="true" />
    </label>
  );
}
