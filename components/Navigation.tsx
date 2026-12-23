"use client";
import {
  BookA,
  Bookmark,
  ChevronDown,
  Gamepad2,
  LayoutGrid,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { usePreference, useSpelling } from "@/lib/preferences";
import { gaAction } from "@/lib/google-analytics";
import { routePrefetch } from "@/lib/prefetch";
import { ReadingSettings } from "./ReadingSettings";
import { Brand, ToolArt } from "./Art";
import { LanguagePicker } from "./i18n/LanguagePicker";
import {
  pageLanguage,
  routeFor,
  type Language,
  type Tool,
} from "@/lib/i18n/locales";
import { useTranslation } from "./i18n/Translation";
import {
  directoryLinks,
  gameLinks,
  toolGroups,
  type DirectorySlug,
} from "@/lib/tool-links";
import "./navigation.css";

const translatedTools: Partial<Record<DirectorySlug, Tool>> = {
  "crossword-solver": "crossword",
  "anagram-solver": "anagram",
  "word-finder": "finder",
  "daily-crossword": "daily",
};

function navigationHref(code: Language, mode: Tool) {
  if (mode === "crossword" && code === "en") return "/crossword-solver";
  return routeFor(code, mode);
}

function isCurrent(path: string, href: string, mode?: Tool) {
  if (path === href) return true;
  if (mode === "crossword")
    return path === "/" || path.startsWith("/crossword-solver/");
  return (
    (mode === "anagram" && path === "/word-unscrambler") ||
    path.startsWith(href + "/")
  );
}

type Dropdown = "tools" | "games";

export function Navigation() {
  const { t } = useTranslation();
  const path = usePathname();
  const { code, tool } = pageLanguage(path);
  const [theme, setTheme] = usePreference("theme", "light");
  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdown, setDropdown] = useState<Dropdown | null>(null);
  const menu = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const games = useRef<HTMLDivElement>(null);
  const hoverTimer = useRef<number | undefined>(undefined);
  const hovered = useRef<Dropdown | null>(null);
  const cancelHover = useCallback(
    () => window.clearTimeout(hoverTimer.current),
    [],
  );
  const closeAll = useCallback(() => {
    cancelHover();
    hovered.current = null;
    setDropdown(null);
    setMenuOpen(false);
  }, [cancelHover]);
  const dark = theme === "dark";
  const themeLabel = dark
    ? (t?.light ?? "Switch to light mode")
    : (t?.dark ?? "Switch to dark mode");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    closeAll();
    return cancelHover;
  }, [path, closeAll, cancelHover]);

  useEffect(() => {
    if (!menuOpen && !dropdown) return;
    const active = dropdown === "tools" ? tools.current : games.current;
    const button = active?.querySelector("button");
    const trigger = menuOpen ? menu.current : button;
    const content = menuOpen ? panel.current : active;
    if (!trigger || !content) return;
    function closeOutside(event: Event) {
      if (
        event.target instanceof Node &&
        !content?.contains(event.target) &&
        !trigger?.contains(event.target)
      ) {
        closeAll();
      }
    }
    function escape(event: globalThis.KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        (event.target instanceof Element && event.target.closest("dialog"))
      )
        return;
      cancelHover();
      hovered.current = null;
      if (dropdown) {
        setDropdown(null);
        if (active?.contains(document.activeElement)) button?.focus();
      } else {
        setMenuOpen(false);
        menu.current?.focus();
      }
    }
    const observer = new ResizeObserver(() => {
      if (!trigger.offsetWidth) closeAll();
    });
    observer.observe(trigger);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      observer.disconnect();
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [menuOpen, dropdown, closeAll, cancelHover]);

  function navLink(slug: DirectorySlug | "saved") {
    const saved = slug === "saved";
    const mode = saved ? "saved" : translatedTools[slug];
    const [english, Icon, label] = saved
      ? (["Saved Words", Bookmark, "saved"] as const)
      : directoryLinks[slug];
    const title = t?.[label] ?? english;
    const englishOnly = t && !mode;
    const href = mode ? navigationHref(code, mode) : "/" + slug;
    const current = isCurrent(path, href, mode);
    return (
      <Link
        key={slug}
        href={href}
        prefetch={saved ? routePrefetch : false}
        hrefLang={englishOnly ? "en" : undefined}
        className={saved ? "nav-saved" : "nav-link"}
        title={saved ? title : undefined}
        aria-label={
          saved
            ? title
            : englishOnly
              ? title + " (" + t.english + ")"
              : undefined
        }
        aria-current={current ? "page" : undefined}
        onClick={() => {
          if (!saved) gaAction("menu_selected", { menu_destination: slug });
          closeAll();
        }}
      >
        {typeof Icon === "string" ? (
          <ToolArt type={Icon} />
        ) : (
          <Icon size={21} aria-hidden />
        )}
        <span>{title}</span>
        {englishOnly && (
          <span className="nav-language" aria-hidden="true" lang="en">
            EN
          </span>
        )}
      </Link>
    );
  }

  function navigateDropdown(
    event: KeyboardEvent<HTMLDivElement>,
    id: Dropdown,
  ) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    cancelHover();
    hovered.current = null;
    event.preventDefault();
    const items = Array.from(event.currentTarget.querySelectorAll("a"));
    const index = items.findIndex((item) => item === event.target);
    const down = event.key === "ArrowDown";
    const next =
      index < 0 ? (down ? 0 : items.length - 1) : index + (down ? 1 : -1);
    setDropdown(id);
    requestAnimationFrame(() =>
      items[(next + items.length) % items.length]?.focus(),
    );
  }

  function renderDropdown(id: Dropdown, title: string, children: ReactNode) {
    const expanded = dropdown === id;
    const Icon = id === "tools" ? BookA : Gamepad2;
    const panelId = id === "tools" ? "word-tools" : "games";
    return (
      <div
        className={"nav-dropdown nav-" + id}
        ref={id === "tools" ? tools : games}
        onKeyDown={(event) => navigateDropdown(event, id)}
        onPointerEnter={(event) => {
          if (event.pointerType !== "mouse" || menuOpen) return;
          cancelHover();
          if (expanded) return;
          // Ignore a pointer crossing the header on its way to the solver.
          hoverTimer.current = window.setTimeout(() => {
            hovered.current = id;
            setDropdown(id);
          }, 100);
        }}
        onPointerLeave={(event) => {
          if (event.pointerType !== "mouse" || menuOpen) return;
          cancelHover();
          hoverTimer.current = window.setTimeout(() => {
            if (panel.current?.querySelector(".nav-popover a:focus")) return;
            hovered.current = null;
            setDropdown(null);
          }, 180);
        }}
      >
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={panelId}
          className="nav-link dropdown-trigger"
          onClick={(event) => {
            cancelHover();
            // A click that follows pointer entry should keep the menu open.
            const justHovered = event.detail > 0 && hovered.current === id;
            hovered.current = null;
            setDropdown(expanded && !justHovered ? null : id);
          }}
        >
          <Icon size={18} aria-hidden />
          <span>{title}</span>
          <ChevronDown size={16} aria-hidden />
        </button>
        <div className={"nav-popover " + id + "-popover"} id={panelId}>
          {children}
        </div>
      </div>
    );
  }

  return (
    <header className="mast">
      <div className="wrap topbar">
        <Brand href={routeFor(code, "crossword")} />
        <button
          aria-label={
            menuOpen ? (t?.close ?? "Close menu") : (t?.menu ?? "Open menu")
          }
          aria-controls="navlinks"
          aria-expanded={menuOpen}
          className="menu-icon icon-button"
          ref={menu}
          onClick={() => (menuOpen ? closeAll() : setMenuOpen(true))}
        >
          {menuOpen ? <X /> : <Menu />}
        </button>
        <div
          id="navlinks"
          ref={panel}
          className={menuOpen ? "nav-panel expanded" : "nav-panel"}
        >
          <nav aria-label={t?.menu ?? "Main"}>
            {renderDropdown(
              "tools",
              t?.navTools ?? "Word tools",
              <>
                <div className="tools-sections">
                  {toolGroups.map(([key, heading, slugs]) => (
                    <div
                      key={key}
                      role="group"
                      aria-labelledby={key}
                      className="tools-section"
                    >
                      <p id={key}>{t?.[key] ?? heading}</p>
                      {slugs.map(navLink)}
                    </div>
                  ))}
                </div>
                <Link
                  href="/tools"
                  hrefLang="en"
                  prefetch={false}
                  className="nav-link tools-directory"
                  aria-current={path === "/tools" ? "page" : undefined}
                  onClick={() => {
                    gaAction("menu_selected", { menu_destination: "tools" });
                    closeAll();
                  }}
                >
                  <LayoutGrid size={18} aria-hidden />
                  <span>{t?.englishTools ?? "All tools"}</span>
                </Link>
              </>,
            )}
            {renderDropdown(
              "games",
              t?.navGames ?? "Games",
              gameLinks.map(navLink),
            )}
            {navLink("saved")}
          </nav>
          <div className="nav-options">
            <ReadingSettings />
            <button
              type="button"
              className="theme-toggle icon-button"
              aria-label={themeLabel}
              title={themeLabel}
              onClick={() => {
                const next = dark ? "light" : "dark";
                setTheme(next);
                gaAction("theme_changed", { colour_theme: next });
              }}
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
