"""Build a local SQLite reference database and the solver's static clue files."""
import argparse
import gzip
import json
import os
import re
import sqlite3
import subprocess
import tempfile
import zipfile
from collections import defaultdict
from pathlib import Path

from dictionary import ROOT, OUT, OMIT_SENSES, SOURCES, source

WORK = ROOT / ".clue-data"
DATA = ROOT / "data"
SHARDS = OUT / "clues"
DATABASE = WORK / "crossword.sqlite3"
SCHEMA = """
PRAGMA foreign_keys = ON;
PRAGMA user_version = 1;
CREATE TABLE sources (
    id TEXT PRIMARY KEY, origin TEXT NOT NULL, notice TEXT NOT NULL
) WITHOUT ROWID;
CREATE TABLE answers (
    answer TEXT PRIMARY KEY, letters INTEGER NOT NULL CHECK(letters BETWEEN 2 AND 20),
    enumeration TEXT NOT NULL, frequency INTEGER NOT NULL, variant TEXT NOT NULL,
    definition TEXT, synonyms TEXT
) WITHOUT ROWID;
CREATE TABLE clues (
    id INTEGER PRIMARY KEY, normalised TEXT NOT NULL UNIQUE, clue TEXT NOT NULL
);
CREATE TABLE matches (
    clue_id INTEGER NOT NULL REFERENCES clues(id), answer TEXT NOT NULL REFERENCES answers(answer),
    source TEXT NOT NULL REFERENCES sources(id), reference TEXT NOT NULL,
    priority INTEGER NOT NULL, sequence INTEGER NOT NULL, PRIMARY KEY(clue_id, answer)
) WITHOUT ROWID;
CREATE INDEX by_answer ON matches(answer, priority DESC);
CREATE INDEX by_length ON answers(letters, answer);
CREATE INDEX by_source ON matches(source);
CREATE VIEW lookup AS
 SELECT c.clue, c.normalised, a.answer, a.letters, a.enumeration, m.source, m.reference,
        m.priority, a.variant, a.frequency, a.definition
 FROM matches m JOIN clues c ON c.id=m.clue_id JOIN answers a ON a.answer=m.answer;
"""


def normalise(text):
    return re.sub("[^a-z0-9]+", " ", text.lower().replace("'", "").replace("’", "")).strip()


def distinct_keys(items):
    obj = {}
    for key, value in items:
        if key in obj:
            raise ValueError(f"Duplicate key {key}")
        obj[key] = value
    return obj


def vocabulary(db):
    words = {}
    for name in [*range(2, 21), "phrases"]:
        path = OUT / f"{name}.json"
        shard = json.loads(path.read_bytes())
        for i, notice in enumerate(shard["notices"]):
            db.execute("INSERT OR IGNORE INTO sources VALUES(?,?,?)",
                       ("dictionary-" + str(i), "public/dictionary", notice))
        for row in shard["rows"]:
            word, rank, variant, gloss, synonyms = (row + ["", "", ""])[:5]
            enum = re.sub("[A-Z]+", lambda m: str(len(m[0])), word).replace(" ", ",")
            length = len(re.sub("[ -]", "", word))
            if not re.fullmatch("[A-Z]+(?:[ -][A-Z]+)*", word) or (
                name != "phrases" and length != name
            ):
                raise ValueError(f"Invalid dictionary row {word}")
            words[word] = (rank, variant, gloss)
            db.execute("INSERT INTO answers VALUES (?,?,?,?,?,?,?)",
                       (word, length, enum, rank, variant, gloss or None, synonyms or None))
    return words


def authored(db):
    files = [DATA / "clues.json", DATA / "phrases.json", *sorted((DATA / "clue-packs").glob("*.json"))]
    for path in files:
        key = path.relative_to(ROOT).as_posix()
        db.execute("INSERT INTO sources VALUES (?,?,?)", (key, key, "Quick Crossword Solver"))
        entries = json.loads(path.read_bytes(), object_pairs_hook=distinct_keys)
        if not isinstance(entries, dict) or not entries:
            raise ValueError(f"Expected an object of answers in {path}")
        for word, clues in entries.items():
            if not isinstance(clues, list) or not clues:
                raise ValueError(f"Empty clue list for {word} in {path}")
            for index, text in enumerate(clues):
                yield word, text, key, f"{word}[{index}]", 100 if path.parent == DATA else 95

    # Later daily editions reuse project clues already stored above. Only
    # import the original edition so a snapshot cannot validate its own source.
    rows = json.loads(subprocess.check_output([
        "node", "--import", "tsx", "-e",
        "process.stdout.write(JSON.stringify(require('./lib/puzzles.ts').editions[0].entries))",
    ], cwd=ROOT))
    db.execute("INSERT INTO sources VALUES ('daily','lib/puzzles.ts','Quick Crossword Solver')")
    for index, (word, text, _) in enumerate(rows):
        yield word, text, "daily", str(index), 100


# Retain short independent WordNet definitions. Avoid fragments, examples,
# articles with no subject, sensitive labels and clues giving the answer away.
EXCLUDE = re.compile(
    r"\b(?:etc|especially|usually|sometimes|often|archaic|derogatory|disparaging|"
    r"offensive|vulgar|slur|slang|obscene|obscenity|euphemism|sexual|sexually|"
    r"genitals?|penis|vagina|intercourse|prostitut\w*|porn\w*|erotic\w*|sex|racial|ethnic|"
    r"abusive|profanity|homosexual|negro|insulting|pejorative)\b|"
    r"\b(?:and|or|of|from|to|by|the|for|an?|with|such as|as in|e\.g\.)$",
    re.I,
)
SKIP_ANSWERS = re.compile(
    r"\b(?:FUCK\w*|SHIT\w*|NIGG\w*|FAGG\w*|CUNT\w*|WHORE\w*|SLUT\w*|"
    r"RETARD\w*|CHINK|FAG|DYKE|SPIC|KRAUT|WOG|KIKE|SLAG|BITCH\w*)\b"
)


def usable(text):
    return (5 <= len(text) <= 80 and 2 <= len(text.split()) <= 13
            and re.fullmatch(r"[a-zA-Z][a-zA-Z ,'’-]*[a-zA-Z]", text)
            and not EXCLUDE.search(text) and not SKIP_ANSWERS.search(text.upper()))


def gives_away(word, key):
    tokens = set(key.split())
    for part in normalise(word).split():
        if len(part) < 2:
            continue
        if part in tokens or (len(part) >= 4 and part in key):
            return True
        # Three-letter answers can occur inside unrelated words. Look only
        # for common inflections, including a doubled final consonant.
        if len(part) == 3:
            forms = {part + ending for ending in ("s", "es", "ed", "ing")}
            forms.update(part + part[-1] + ending for ending in ("ed", "ing"))
            if part.endswith("e"):
                forms.update((part + "d", part[:-1] + "ing"))
            if forms & tokens:
                return True
    return False


def lexical(db, words, cache):
    with zipfile.ZipFile(source("wordnet.zip", cache)) as archive:
        notice = archive.read("wordnet/LICENSE").decode()
        db.execute("INSERT INTO sources VALUES ('wordnet',?,?)", (SOURCES["wordnet.zip"][0], notice))
        for pos in ("noun", "verb", "adj", "adv"):
            for line in archive.read("wordnet/data." + pos).decode().splitlines():
                if not line or not line[0].isdigit():
                    continue
                head, gloss = line.split("|", 1)
                # Semicolons separate alternatives or usage examples. Never truncate a phrase.
                text = gloss.split(";", 1)[0].strip()
                if not usable(text):
                    continue
                key = normalise(text)
                fields = head.split()
                for lemma in fields[4:4 + 2 * int(fields[3], 16):2]:
                    if not lemma[0].islower():
                        continue
                    headword = re.sub(r"\([a-z]+\)$", "", lemma).upper()
                    word = headword.replace("_", " ")
                    if word not in words or headword in OMIT_SENSES or SKIP_ANSWERS.search(word):
                        continue
                    rank, variant, primary = words[word]
                    if variant == "name" or rank < 200 or len(word) > 18:
                        continue
                    # Additional senses only. A previously searchable gloss is not a new clue.
                    if key in normalise(primary):
                        continue
                    if gives_away(word, key):
                        continue
                    yield word, text, "wordnet", f"{pos}:{fields[0]}", 60


def compile_db(db, cache):
    db.executescript(SCHEMA)
    words = vocabulary(db)
    ids = {}
    paired = set()
    for rows in (authored(db), lexical(db, words, cache)):
        for answer, text, origin, reference, priority in rows:
            if answer not in words:
                raise ValueError(f"{origin}: unknown answer {answer}")
            if (not isinstance(text, str) or text != text.strip() or not 1 <= len(text) <= 140
                    or not text.isprintable() or any(c in text for c in "<>")):
                raise ValueError(f"{origin}: invalid clue for {answer}: {text!r}")
            key = normalise(text)
            if not key or " " + normalise(answer) + " " in " " + key + " ":
                raise ValueError(f"{origin}: empty or self-revealing clue {answer} / {text}")
            if (answer, key) in paired:
                continue
            paired.add((answer, key))
            if key not in ids:
                ids[key] = db.execute("INSERT INTO clues(normalised, clue) VALUES (?,?)",
                                      (key, text)).lastrowid
            db.execute("INSERT INTO matches VALUES (?,?,?,?,?,?)",
                       (ids[key], answer, origin, reference, priority, len(paired)))
    if db.execute("PRAGMA integrity_check").fetchone()[0] != "ok" or db.execute("PRAGMA foreign_key_check").fetchall():
        raise ValueError("Database validation failed")
    db.commit()


def shard(word):
    if " " in word or "-" in word:
        return "phrases"
    return "short" if len(word) <= 4 else str(len(word)) if len(word) <= 7 else "long"


def encode(data):
    return json.dumps(data, ensure_ascii=False, separators=(",", ":")).encode()


def exports(db):
    project = defaultdict(list)
    extra = defaultdict(lambda: defaultdict(list))
    # Preserve the original project clue order for related clues on word pages.
    for word, text, origin in db.execute("""SELECT m.answer, c.clue, m.source
            FROM matches m JOIN clues c ON c.id=m.clue_id ORDER BY m.sequence"""):
        if origin == "wordnet":
            extra[shard(word)][text].append(word)
        else:
            project[word].append(text)
    notices = [r[0] for r in db.execute("SELECT DISTINCT notice FROM sources ORDER BY notice")]
    yield DATA / "generated" / "editorial.json", encode(dict(sorted(project.items())))
    for group, entries in sorted(extra.items()):
        rows = [[clue, *answers] for clue, answers in sorted(entries.items())]
        content = encode({"version": 1, "notices": notices, "rows": rows})
        yield SHARDS / (group + ".json.gz"), gzip.compress(content, compresslevel=9, mtime=0)
    counts = db.execute("""SELECT count(DISTINCT clue_id), count(*), count(DISTINCT answer),
          count(DISTINCT CASE WHEN source!='wordnet' THEN clue_id END),
          count(DISTINCT CASE WHEN source='wordnet' THEN clue_id END) FROM matches""").fetchone()
    stats = dict(zip(("uniqueClues", "pairs", "answers", "projectClues", "wordnetClues"), counts))
    if stats["uniqueClues"] < 25000:
        raise ValueError(f"Insufficient clue coverage: {stats}")
    yield DATA / "generated" / "clue-stats.json", encode(stats)
    print(stats)


def main(cache, check):
    cache.mkdir(parents=True, exist_ok=True)
    WORK.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=WORK) as tmp:
        temp = Path(tmp) / "build.sqlite3"
        db = sqlite3.connect(temp)
        try:
            compile_db(db, cache)
            files = list(exports(db))
        finally:
            db.close()
        if check:
            for path, content in files:
                current = path.read_bytes()
                if path.suffix == ".gz":
                    current, content = gzip.decompress(current), gzip.decompress(content)
                if current != content:
                    raise ValueError(f"Stale export {path}. Run npm run clues.")
            return
        for path, content in files:
            path.parent.mkdir(exist_ok=True)
            staging = Path(tmp) / path.name
            staging.write_bytes(content)
            os.replace(staging, path)
        os.replace(temp, DATABASE)
        print(f"Database: {DATABASE}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, default=WORK / "cache")
    parser.add_argument("--check", action="store_true", help="Rebuild in isolation and compare checked-in exports")
    args = parser.parse_args()
    main(args.cache, args.check)
