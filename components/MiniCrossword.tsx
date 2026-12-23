"use client";

import { useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
} from "lucide-react";
import { gaAction } from "@/lib/google-analytics";
import {
  adjacentCell,
  checkMini,
  gridMistakes,
  miniFor,
  miniScore,
  resumeMini,
  revealCell,
  type Mini,
  type MiniProgress,
} from "@/lib/mini";
import { usePreference } from "@/lib/preferences";
import {
  dateLabel,
  PuzzleLinks,
  ShareScore,
  useAchievement,
  useLondonDay,
} from "./Achievements";
import "./Mini.css";

const arrows: Record<string, number> = {
  ArrowRight: 1,
  ArrowLeft: -1,
  ArrowUp: -5,
  ArrowDown: 5,
};

function Grid({ mini }: { mini: Mini }) {
  const [stored, save] = usePreference<MiniProgress | null>("mini.v1", null);
  const play = resumeMini(mini, stored);
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [wrong, setWrong] = useState<number[]>([]);
  const wasFocused = useRef(false);
  const fields = useRef<(HTMLInputElement | null)[]>([]);
  const { unlock } = useAchievement();
  const { entries } = mini;
  const current = entries[active];
  const { letters, shown, solved } = play;

  function choose(entry: number, cell?: number) {
    const { cells } = entries[entry];
    const next = cell ?? cells.find((i) => letters[i] === "?") ?? cells[0];
    setSelected(next);
    setActive(entry);
    const field = fields.current[next];
    field?.focus();
    field?.select();
  }
  function selectCell(
    index: number,
    rotate = false,
    prefer = current.direction,
  ) {
    const matches = entries.filter((slot) => slot.cells.includes(index));
    if (!matches.length) return;
    const slot =
      matches.find((item) =>
        rotate ? item.direction !== prefer : item.direction === prefer,
      ) ?? matches[0];
    choose(entries.indexOf(slot), index);
  }
  function write(cell: number, text: string) {
    if (text.length > 128) return;
    const value = text.toUpperCase().replace(/[^A-Z]/g, "");
    if (!value || solved) return;
    const chars = letters.split("");
    // Whole-word paste respects all intersections, including revealed letters.
    let cursor = value.length === 5 ? 0 : current.cells.indexOf(cell);
    if (cursor < 0) return;
    for (const c of value) {
      const i = current.cells[cursor++];
      if (i === undefined) break;
      if (!shown.includes(i)) chars[i] = c;
    }
    save({ ...play, letters: chars.join("") });
    setWrong([]);
    setFeedback("");
    const next = current.cells.slice(cursor).find((i) => !shown.includes(i));
    if (next !== undefined) choose(active, next);
    else if (chars.includes("?")) {
      for (let offset = 1; offset <= entries.length; offset++) {
        const index = (active + offset) % entries.length;
        const blank = entries[index].cells.find((i) => chars[i] === "?");
        if (blank !== undefined) {
          choose(index, blank);
          break;
        }
      }
    }
  }
  function erase(cell: number, back = false) {
    if (solved) return;
    const index =
      back && (letters[cell] === "?" || shown.includes(cell))
        ? current.cells
            .slice(0, current.cells.indexOf(cell))
            .reverse()
            .find((i) => !shown.includes(i))
        : cell;
    if (index === undefined || shown.includes(index)) return;
    const chars = letters.split("");
    chars[index] = "?";
    save({ ...play, letters: chars.join("") });
    setWrong([]);
    setFeedback("");
    choose(active, index);
  }
  function reveal() {
    const next = revealCell(mini, play, selected);
    if (next === play) return;
    save(next);
    gaAction("puzzle_letter_revealed", { game: "mini" });
    setWrong([]);
    setFeedback(
      "Revealed " +
        next.letters[selected] +
        ". Gold corners show revealed letters.",
    );
  }
  function check() {
    if (solved) return;
    const mistakes = gridMistakes(mini, play);
    const next = checkMini(mini, play);
    save(next);
    gaAction("puzzle_checked", { game: "mini" });
    setWrong(mistakes);
    if (next.solved) {
      gaAction("puzzle_completed", { game: "mini" });
      unlock("mini");
      setFeedback("");
    } else if (mistakes.length) {
      setFeedback(
        mistakes.length === 1
          ? "One letter needs another look."
          : "Check the " + mistakes.length + " underlined letters.",
      );
    } else {
      const blanks = letters.split("?").length - 1;
      setFeedback(
        "So far, so good. " +
          blanks +
          (blanks === 1 ? " square left." : " squares left."),
      );
    }
  }
  return (
    <div className="mini-layout">
      <div>
        <div className="mini-current">
          <button
            className="icon-button"
            aria-label="Previous clue"
            disabled={solved}
            onClick={() =>
              choose((active + entries.length - 1) % entries.length)
            }
          >
            <ChevronLeft aria-hidden />
          </button>
          <div aria-live="polite" id="current-mini-clue">
            {solved ? (
              <>
                <strong>All six clues solved</strong>Well played!
              </>
            ) : (
              <>
                <strong>
                  {current.number} {current.direction}
                </strong>
                {current.clue} (5)
              </>
            )}
          </div>
          <button
            className="icon-button"
            aria-label="Next clue"
            disabled={solved}
            onClick={() => choose((active + 1) % entries.length)}
          >
            <ChevronRight aria-hidden />
          </button>
        </div>
        <div
          className="mini-grid"
          role="group"
          aria-label="Mini crossword grid"
          aria-describedby="mini-help"
        >
          {Array.from(letters, (letter, index) => {
            if (letter === "#") return <span key={index} aria-hidden="true" />;
            const number = entries.find(
              (entry) => entry.cells[0] === index,
            )?.number;
            const locked = shown.includes(index);
            return (
              <label
                key={index}
                className="mini-square"
                data-active={current.cells.includes(index) && !solved}
                data-selected={selected === index && !solved}
                data-hint={locked}
              >
                {number && <span aria-hidden="true">{number}</span>}
                <input
                  value={letter === "?" ? "" : letter}
                  type="text"
                  autoCapitalize="characters"
                  autoComplete="off"
                  spellCheck={false}
                  tabIndex={selected === index ? 0 : -1}
                  aria-invalid={wrong.includes(index) || undefined}
                  aria-label={
                    "Row " +
                    (Math.floor(index / 5) + 1) +
                    ", column " +
                    ((index % 5) + 1) +
                    (locked ? ", revealed" : "")
                  }
                  aria-describedby="current-mini-clue"
                  ref={(el) => {
                    fields.current[index] = el;
                  }}
                  readOnly={locked || solved}
                  onClick={(e) => {
                    const again =
                      index === selected &&
                      e.currentTarget === document.activeElement &&
                      wasFocused.current;
                    selectCell(index, again);
                    wasFocused.current = false;
                  }}
                  onPointerDown={(e) => {
                    wasFocused.current =
                      e.currentTarget === document.activeElement;
                  }}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) =>
                    e.target.value ? write(index, e.target.value) : erase(index)
                  }
                  onPaste={(e) => {
                    e.preventDefault();
                    write(index, e.clipboardData.getData("text"));
                  }}
                  onKeyDown={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.altKey ||
                      e.nativeEvent.isComposing
                    )
                      return;
                    const delta = arrows[e.key];
                    if (delta) {
                      e.preventDefault();
                      selectCell(
                        adjacentCell(index, delta),
                        false,
                        Math.abs(delta) === 5 ? "Down" : "Across",
                      );
                    } else if (e.key === " ") {
                      e.preventDefault();
                      selectCell(index, true);
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      choose((active + 1) % entries.length);
                    } else if (e.key === "Backspace" || e.key === "Delete") {
                      e.preventDefault();
                      erase(index, e.key === "Backspace");
                    } else if (/^[A-Za-z]$/.test(e.key)) {
                      e.preventDefault();
                      if (!locked) write(index, e.key);
                    }
                  }}
                />
              </label>
            );
          })}
        </div>
        {solved ? (
          <div className="mini-finish">
            <p role="status">
              <CheckCircle2 aria-hidden size={18} />
              Solved in {play.checks} {play.checks === 1 ? "check" : "checks"}{" "}
              with {shown.length} revealed.
            </p>
            <ShareScore score={miniScore(play)} game="mini" />
          </div>
        ) : (
          <>
            <div className="mini-actions">
              <button
                className="secondary"
                disabled={shown.includes(selected) || shown.length >= 20}
                onClick={reveal}
              >
                <Lightbulb size={18} aria-hidden />
                Reveal letter
              </button>
              <button className="primary" onClick={check}>
                <Check size={18} aria-hidden />
                Check grid
              </button>
            </div>
            <div
              role="status"
              className={"mini-status" + (wrong.length ? " daily-error" : "")}
            >
              {feedback}
            </div>
          </>
        )}
      </div>
      <div className="mini-lists">
        {["Across", "Down"].map((dir, i) => (
          <section key={dir}>
            <h2>{dir}</h2>
            <ol>
              {entries.slice(i * 3, i * 3 + 3).map((entry, j) => {
                const index = i * 3 + j;
                const filled = entry.cells.every((n) => letters[n] !== "?");
                return (
                  <li key={index}>
                    <button
                      aria-pressed={active === index && !solved}
                      onClick={() => choose(index)}
                    >
                      <strong>{entry.number}</strong>
                      <span>
                        {entry.clue}{" "}
                        {solved ? (
                          <b className="block">{entry.answer}</b>
                        ) : (
                          "(5)"
                        )}
                      </span>
                      {filled && <span className="sr-only">Filled</span>}
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </div>
  );
}

export function MiniCrossword() {
  const today = useLondonDay();
  return (
    <>
      <h1>Mini Crossword</h1>
      <p className="mini-date">
        {today ? dateLabel(today, true) : "Today’s puzzle"} · A new grid at
        midnight UK time
      </p>
      <div className="panel mini-card">
        {today ? (
          <Grid mini={miniFor(today)} key={today} />
        ) : (
          <div className="mini-loading" role="status">
            Preparing the grid…
          </div>
        )}
        <p className="mini-help" id="mini-help">
          Tap a clue or square to start. Tap the selected crossing again or
          press Space to switch direction. Use the arrow keys to move and Enter
          for the next clue.
        </p>
      </div>
      <PuzzleLinks current="mini" />
    </>
  );
}
