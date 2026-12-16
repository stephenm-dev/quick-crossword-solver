"use client";
import { Bookmark, Menu, Moon, Sun, X, ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePreference, useSpelling } from "@/lib/preferences";
import { ReadingSettings } from "./ReadingSettings";
import { Brand } from "./Art";

const links = [
  ["/crossword-solver", "Crossword Solver"],
  ["/anagram-solver", "Anagram Solver"],
  ["/word-finder", "Word Finder"],
  ["/daily-crossword", "Daily Puzzle"],
  ["/tools", "All tools"],
  ["/saved-words", "Saved Words"],
];
export function Navigation() {
  const path = usePathname();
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
        <Brand />
        <button
          aria-label={open ? "Close menu" : "Open menu"}
          aria-controls="navlinks"
          aria-expanded={open}
          className="menu-icon icon-button"
          ref={menu}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="navlinks" className={open ? "expanded" : ""} aria-label="Main">
          {links.map(([href, title], i) => (
            <Link
              key={href}
              href={href}
              aria-current={
                path.startsWith(href) || (!i && path === "/")
                  ? "page"
                  : undefined
              }
              onClick={() => setOpen(false)}
            >
              {href === "/saved-words" && <Bookmark size={19} />} {title}
            </Link>
          ))}
          <div className="mobile-spelling">
            <Spelling />
          </div>
        </nav>
        <ReadingSettings />
        <button
          type="button"
          className="theme-toggle icon-button"
          aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          onClick={() => setTheme(dark ? "light" : "dark")}
        >
          {dark ? <Sun size={21} /> : <Moon size={21} />}
        </button>
      </div>
    </header>
  );
}

export function Spelling() {
  const [locale, setLocale] = useSpelling();
  return (
    <label className="spelling">
      <span aria-hidden="true">{locale === "en-US" ? "🇺🇸" : "🇬🇧"}</span>
      <select
        aria-label="English spelling"
        value={locale}
        onChange={(event) =>
          setLocale(event.target.value === "en-US" ? "en-US" : "en-GB")
        }
      >
        <option value="en-GB">British English</option>
        <option value="en-US">American English</option>
      </select>
      <ChevronDown size={16} aria-hidden="true" />
    </label>
  );
}
