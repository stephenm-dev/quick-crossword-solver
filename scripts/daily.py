"""Make dated, static Daily Puzzle editions from the local crossword database."""
import argparse
import hashlib
import json
import re
import sqlite3
import subprocess
from collections import Counter
from datetime import date
from pathlib import Path

from clues import DATABASE, ROOT, WORK, normalise

FOLDER = ROOT / 'data' / 'daily'
EPOCH = date(2025, 1, 1)


def published():
    # Read the same schedule and Mini grid order as the browser.
    return json.loads(subprocess.check_output([
        "node", "--import", "tsx", "-e",
        """const { editions } = require('./lib/puzzles.ts');
        const { miniGrids } = require('./lib/mini-grids.ts');
        process.stdout.write(JSON.stringify({editions, miniGrids}));"""
    ], cwd=ROOT))


def candidates(previous):
    if not DATABASE.is_file():
        raise ValueError("Build the local SQLite database with npm run clues first.")
    with sqlite3.connect(DATABASE.as_uri() + "?mode=ro", uri=True) as db:
        rows = db.execute("""
            SELECT answer, clue, normalised, source, variant
            FROM lookup WHERE letters BETWEEN 4 AND 6
            ORDER BY answer, length(clue) DESC, normalised
        """).fetchall()

    # Other senses still count as competing solutions. Only original project
    # clues are eligible, and the printed length must distinguish the answer.
    alternatives = Counter((key, len(word)) for word, _, key, *_ in rows if word.isalpha())
    used = {word for word, _, _ in previous}
    old_clues = {normalise(clue) for _, clue, _ in previous}
    old_clues.update(("shade or hue", "very happy", "frozen dessert"))
    for word, clue, key, source, variant in rows:
        if (word in used or key in old_clues or source in ("daily", "wordnet")
                or variant in ("US", "name") or not re.fullmatch("[A-Z]{4,6}", word)
                or len(clue) > 52 or word in clue.upper() or alternatives[key, len(word)] != 1):
            continue
        yield word, clue


def suggestions(previous):
    seen, answers, rows = set(), set(), []
    for word, clue in candidates(previous):
        if word not in answers and normalise(clue) not in seen:
            rows.append([word, clue, ""])
            answers.add(word)
            seen.add(normalise(clue))
    path = WORK / "daily-candidates.json"
    if path.exists():
        raise ValueError(f"Move or rename the previous draft before creating {path}.")
    write_rows(path, rows)
    print(f"{len(rows)} candidates in {path}. Select clues and add an English hint to each.")


def write_rows(path, rows):
    path.parent.mkdir(exist_ok=True)
    content = ",\n".join("  " + json.dumps(row, ensure_ascii=False) for row in rows)
    with path.open("x", encoding="utf-8") as file:
        file.write("[\n" + content + "\n]\n")


def validate(selected, previous):
    pool = set(candidates(previous))
    catalogues = {p.stem: json.loads(p.read_bytes())
                  for p in (ROOT / "lib/i18n/clues").glob("*.json")}
    answers, clues, hints = set(), set(), set()
    for row in selected:
        if not isinstance(row, list) or len(row) != 3 or not all(isinstance(s, str) for s in row):
            raise ValueError(f"Expected [answer, clue, hint], received {row}")
        word, text, hint = row
        if (word, text) not in pool:
            raise ValueError(f"Unknown, ambiguous or previously used clue: {word} / {text}")
        if word in answers or normalise(text) in clues or normalise(hint) in hints:
            raise ValueError(f"Repeated answer, clue or hint: {word}")
        if (not hint.strip() or hint != hint.strip() or not hint.isprintable() or len(hint) > 110
                or word in hint.upper() or normalise(text) == normalise(hint)):
            raise ValueError(f"Missing, unsuitable or self-revealing hint: {word}")
        for code, catalogue in catalogues.items():
            translation = catalogue.get(word, "").strip()
            if (not translation or translation.lower() == text.lower()
                    or re.search(r"\b" + word + r"\b", translation, re.I | re.ASCII)):
                raise ValueError(f"Missing or self-revealing translation for {word} in {code}")
        answers.add(word)
        clues.add(normalise(text))
        hints.add(normalise(hint))
        yield word, text, hint


def schedule(rows, start, grids):
    # Whole Mini cycles keep both calendars in phase even after the bank loops.
    if not rows or len(rows) % len(grids):
        raise ValueError(f"Select a non-zero multiple of {len(grids)} puzzles to align with the Mini.")
    offset = (start - EPOCH).days
    def conflicts(index, row):
        return row[0] in grids[(offset + index) % len(grids)].split()

    # A reproducible shuffle makes the order independent of database row IDs.
    def order(row):
        return hashlib.sha256(f"{start}/{row[0]}".encode()).digest()

    ordered = sorted(rows, key=order)
    for i, row in enumerate(ordered):
        if conflicts(i, row):
            j = next(j for j, other in enumerate(ordered)
                     if not conflicts(i, other) and not conflicts(j, row))
            ordered[i], ordered[j] = ordered[j], ordered[i]
    return [list(row) for row in ordered]


def main(args):
    data = published()
    editions = data["editions"]
    if args.candidates:
        return suggestions(editions[-1]["entries"])
    if args.check:
        paths = [FOLDER / (item["from"] + ".json") for item in editions[1:]]
        if not paths:
            raise ValueError("No database editions are registered.")
        for index, path in enumerate(paths):
            entries = json.loads(path.read_bytes())
            ready = list(validate(entries, editions[index]["entries"]))
            rebuilt = schedule(ready, date.fromisoformat(path.stem), data["miniGrids"])
            if rebuilt != entries:
                raise ValueError(f"Schedule mismatch in {path}. Do not reorder published puzzles.")
            print(f"{path.stem}: verified {len(entries)} additions against SQLite and the Mini schedule.")
        return
    if not args.start or args.start.isoformat() <= editions[-1]["from"]:
        raise ValueError("Choose a --from date after the latest published edition.")
    path = FOLDER / (args.start.isoformat() + ".json")
    ready = list(validate(json.loads(args.draft.read_bytes()), editions[-1]["entries"]))
    write_rows(path, schedule(ready, args.start, data["miniGrids"]))
    print(f"Created {path}. Register the dated edition in lib/puzzles.ts.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    action = parser.add_mutually_exclusive_group(required=True)
    action.add_argument("--candidates", action="store_true")
    action.add_argument("--check", action="store_true")
    action.add_argument("--draft", type=Path)
    parser.add_argument("--from", dest="start", type=date.fromisoformat)
    try:
        main(parser.parse_args())
    except (ValueError, OSError, sqlite3.Error) as error:
        parser.error(str(error))
