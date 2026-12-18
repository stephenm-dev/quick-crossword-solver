"use client";
import { useRef } from "react";
import { useTranslation } from "./i18n/Translation";

type Props = {
  value: string;
  onChange: (value: string) => void;
  groups?: number[];
  separators?: string;
  fixedLength?: boolean;
  compact?: boolean;
  locked?: number[];
  disabled?: boolean;
  invalid?: boolean;
  label?: string;
};
export function LetterTiles({
  value,
  onChange,
  compact = false,
  fixedLength = false,
  groups,
  separators,
  locked = [],
  disabled,
  invalid,
  label = "Known letters",
}: Props) {
  const { t } = useTranslation();
  const group = useRef<HTMLDivElement>(null);
  function move(index: number, step = 1) {
    while (locked.includes(index)) index += step;
    const el = group.current?.querySelectorAll("input")[index];
    el?.focus();
    el?.select();
  }
  function input(at: number, text: string, paste = false) {
    // Even 20 letters with printed separators fit comfortably in this bound.
    if (text.length > 128) return;
    if (paste && groups && groups.length > 1) {
      const parts = text.trim().split(/[ -]+/);
      if (
        parts.length === groups.length &&
        parts.every((part, i) => part.length === groups[i])
      )
        text = parts.join("");
    }
    const letters = text
      .replace(/[^a-zA-Z?_. ]/g, "")
      .toUpperCase()
      .replace(/[_. ]/g, "?");
    if (!letters.length) return;
    let chars = value.split("");
    if (paste && !fixedLength && !compact && letters.length >= 2) {
      chars = letters.slice(0, 20).split("");
      at = chars.length - 1;
    } else {
      const whole = letters.length === value.length;
      if (whole) at = 0;
      for (const letter of letters) {
        if (!whole) while (locked.includes(at)) at++;
        if (at >= chars.length) break;
        if (!locked.includes(at)) chars[at] = letter;
        at++;
      }
      at = Math.min(at, chars.length - 1);
    }
    onChange(chars.join(""));
    if (chars.length === value.length) move(at);
    else requestAnimationFrame(() => move(at));
  }
  function erase(index: number) {
    const chars = value.split("");
    chars[index] = "?";
    onChange(chars.join(""));
    move(index);
  }
  const tiles = Array.from(value, (letter, i) => (
    <input
      key={i}
      type="text"
      autoCorrect="off"
      aria-label={
        (t && label === "Known letters" ? t.known : label) +
        " " +
        (i + 1) +
        (t ? " / " : " of ") +
        value.length
      }
      value={letter === "?" ? "" : letter}
      disabled={disabled}
      readOnly={locked.includes(i)}
      aria-invalid={invalid || undefined}
      autoComplete="off"
      spellCheck="false"
      autoCapitalize="characters"
      placeholder={compact ? "" : "?"}
      onFocus={(e) => e.target.select()}
      onClick={(e) => e.currentTarget.select()}
      onPaste={(e) => {
        e.preventDefault();
        input(i, e.clipboardData.getData("text"), true);
      }}
      onChange={(e) => {
        if (locked.includes(i)) return;
        if (!e.target.value) erase(i);
        else input(i, e.target.value, e.target.value.length > 2);
      }}
      onKeyDown={(e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || e.nativeEvent.isComposing)
          return;
        if (
          e.key === "ArrowLeft" ||
          e.key === "ArrowRight" ||
          e.key === "Home" ||
          e.key === "End"
        ) {
          e.preventDefault();
          if (e.key === "Home") move(0);
          if (e.key === "End") move(value.length - 1, -1);
          if (e.key === "ArrowLeft") move(i - 1, -1);
          if (e.key === "ArrowRight") move(i + 1);
        } else if (
          !locked.includes(i) &&
          (e.key === "Backspace" || e.key === "Delete")
        ) {
          e.preventDefault();
          let index = i;
          if (letter === "?" && e.key === "Backspace") {
            index--;
            while (locked.includes(index)) index--;
          }
          if (index >= 0) erase(index);
        } else if (e.key.length === 1 && !locked.includes(i)) {
          e.preventDefault();
          input(i, e.key);
        }
      }}
    />
  ));
  const breaks = separators?.match(/[,-]/g);
  return (
    <div
      ref={group}
      role="group"
      dir="ltr"
      aria-label={t && label === "Known letters" ? t.known : label}
      className={`letter-tiles ${compact ? "compact-tiles" : ""}`}
      data-count={value.length}
    >
      {groups && groups.length > 1
        ? groups.map((n, index) => {
            const start = groups.slice(0, index).reduce((a, b) => a + b, 0);
            return (
              <div
                className="tile-group"
                key={index}
                role="group"
                aria-label={
                  t
                    ? index + 1 + " (" + n + ")"
                    : "Word " + (index + 1) + ", " + n + " letters"
                }
              >
                {index > 0 && breaks?.[index - 1] === "-" && (
                  <span aria-hidden="true">-</span>
                )}
                {tiles.slice(start, start + n)}
              </div>
            );
          })
        : tiles}
    </div>
  );
}
