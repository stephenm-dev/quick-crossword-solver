"use client";
import {
  Bookmark,
  CalendarDays,
  ChevronDown,
  Grid3X3,
  LayoutGrid,
  Menu,
  Moon,
  Search,
  Shuffle,
  Sun,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePreference, useSpelling } from "@/lib/preferences";
import { ReadingSettings } from "./ReadingSettings";
import { Brand } from "./Art";
import { LanguagePicker } from "./i18n/LanguagePicker";
import {
  pageLanguage,
  routeFor,
  type Language,
  type Tool,
} from "@/lib/i18n/locales";
import { useTranslation } from "./i18n/Translation";
import "./navigation.css";

type Destination = Tool | "tools";

function navigationHref(code: Language, mode: Destination) {
  if (mode === "tools") return "/tools";
  if (mode === "crossword" && code === "en") return "/crossword-solver";
  return routeFor(code, mode);
}

function isCurrent(path: string, href: string, mode: Destination) {
  if (path === href) return true;
  if (mode === "crossword")
    return path === "/" || path.startsWith("/crossword-solver/");
  return (
    (mode === "anagram" && path === "/word-unscrambler") ||
    path.startsWith(href + "/")
  );
}

export function Navigation() {
  const { t } = useTranslation();
  const path = usePathname();
  const { code, tool } = pageLanguage(path);
  const links = [
    ["crossword", t?.navCrossword ?? "Crossword Solver", Grid3X3],
    ["anagram", t?.navAnagram ?? "Anagram Solver", Shuffle],
    ["finder", t?.finder ?? "Word Finder", Search],
    ["daily", t?.daily ?? "Daily Puzzle", CalendarDays],
    ["tools", "All tools", LayoutGrid],
    ["saved", t?.saved ?? "Saved Words", Bookmark],
  ] as const;
  const [theme, setTheme] = usePreference("theme", "light");
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const dark = theme === "dark";
  const themeLabel = dark
    ? (t?.light ?? "Switch to light mode")
    : (t?.dark ?? "Switch to dark mode");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    function closeOutside(e: Event) {
      if (
        e.target instanceof Node &&
        !panel.current?.contains(e.target) &&
        !menu.current?.contains(e.target)
      )
        setOpen(false);
    }
    const observer = new ResizeObserver(() => {
      if (!menu.current?.offsetWidth) setOpen(false);
    });
    if (menu.current) observer.observe(menu.current);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      observer.disconnect();
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [open]);
  return (
    <header
      className="mast"
      onKeyDown={(event) => {
        if (
          open &&
          event.key === "Escape" &&
          !(event.target instanceof Element && event.target.closest("dialog"))
        ) {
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
        <div
          id="navlinks"
          ref={panel}
          className={open ? "nav-panel expanded" : "nav-panel"}
        >
          <nav aria-label={t?.menu ?? "Main"}>
            {links.map(([mode, title, Icon]) => {
              if (t && mode === "tools") return null;
              const href = navigationHref(code, mode);
              const saved = mode === "saved";
              return (
                <Link
                  key={mode}
                  href={href}
                  className={saved ? "nav-saved" : "nav-link"}
                  title={saved ? title : undefined}
                  aria-label={saved ? title : undefined}
                  aria-current={
                    isCurrent(path, href, mode) ? "page" : undefined
                  }
                  onClick={() => setOpen(false)}
                >
                  <Icon size={21} aria-hidden />
                  <span>{title}</span>
                </Link>
              );
            })}
          </nav>
          <div className="nav-options">
            <ReadingSettings />
            <button
              type="button"
              className="theme-toggle icon-button"
              aria-label={themeLabel}
              title={themeLabel}
              onClick={() => setTheme(dark ? "light" : "dark")}
            >
              {dark ? <Sun size={21} /> : <Moon size={21} />}
              <span>{themeLabel}</span>
            </button>
            <div className="mobile-spelling">
              <Spelling />
            </div>
          </div>
        </div>
        <LanguagePicker
          code={code}
          tool={tool}
          label={t?.language ?? "Language"}
          close={t?.close ?? "Close"}
        />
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
