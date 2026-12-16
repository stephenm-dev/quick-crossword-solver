"""Rebuild Quick Crossword Solver's local search shards with Python 3 and no third-party packages."""

import argparse
import hashlib
import io
import json
import math
from pathlib import Path
import re
import tarfile
import subprocess
import tempfile
import zipfile
from collections import defaultdict

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "dictionary"
SOURCES = {
    "scowl.tar.gz": (
        "https://deb.debian.org/debian/pool/main/s/scowl/scowl_2020.12.07.orig.tar.gz",
        "5587667caa20c4891390c2d42dbb4d5c4c3f41bee77af1457ece3ba23fb859cc",
    ),
    "wordnet.zip": (
        "https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/wordnet.zip",
        "cbda5ea6eef7f36a97a43d4a75f85e07fccbb4f23657d27b4ccbc93e2646ab59",
    ),
}
# Resolve a few polysemous headwords to familiar senses in WordNet 3.0.
PREFERRED = {
    "COLOUR": "04956594", "COLOR": "04956594", "SHADE": "04959230",
    "CENTRE": "08521816", "CENTER": "08521816", "THEATRE": "04417809",
    "THEATER": "04417809", "FAVOURITE": "05790758", "FAVORITE": "05790758",
    "ORGANISE": "01651444", "ORGANIZE": "01651444", "ANAGRAM": "06287620",
    "SILENT": "01919428", "PUZZLE": "04028315", "HINT": "07163988",
    "LETTER": "06828818", "RIDDLE": "06785223", "CAPITAL": "08518505",
    "WATER": "07935504", "WHALE": "02062744", "QUEEN": "10499355",
    "ORANGE": "07747607", "AVON": "09211944", "RHINE": "09408540",
    "SEINE": "09429752", "SEVERN": "09430771", "BERLIN": "08769645",
    "ACE": "02673291", "TABLE": "04379243", "OAK": "12268246",
    "MANCHESTER": "08876975", "BIRMINGHAM": "08877613", "OXFORD": "08877807",
    "CAMBRIDGE": "08878016", "KENT": "08882934", "SURREY": "08884961",
    "ABERDEEN": "08892186", "LOCH": "09341874", "TRENT": "09461515",
    "WIGHT": "09479238", "ICE_CREAM": "07614500",
    "GREAT_BRITAIN": "08858942", "HOT_DOG": "07697537", "PINT": "13621850",
    "AT_HOME": "00098166", "MERRY-GO-ROUND": "02966193",
    "BREAK_DOWN": "00434374", "MAKE_UP": "01634424",
    "JUMPER": "04370048", "BOOT": "02873244", "BONNET": "03530910",
    "FOOTBALL": "00468480", "CRICKET": "00476389", "BISCUIT": "07635155",
    "LIFT": "03281145", "BANK": "08420278", "BOBBY": "09862621",
    "KITE": "01608432",
}

# Leave out ambiguous or irrelevant WordNet senses for these specific clues.
OMIT_SENSES = {
    "TAY", "DOVER", "NORFOLK", "DURHAM", "WYE", "WEMBLEY",
    "BIG_BEN", "ON_AIR", "BOXING_DAY", "HALF-TIME",
}
PHRASE_NAMES = {
    "BAKER STREET", "BIG BEN", "BOXING DAY", "CHARING CROSS", "EAST END",
    "HYDE PARK", "KING CHARLES", "LONDON EYE", "ROYAL MAIL", "SOUTH BANK",
    "TOWER BRIDGE", "WEST END",
}


def eligible_phrase(lemma, forms, tagged):
    """Limit untagged specialist terms by favouring familiar component words."""
    if not re.fullmatch(r"[A-Z]+(?:[-_][A-Z]+)+", lemma):
        return False
    if len(re.sub("[-_]", "", lemma)) > 20:
        return False
    return tagged or all(
        part in {"I", "A"} or forms.get(part, (100,))[0] <= 30
        for part in re.split("[-_]", lemma)
    )


def source(name, cache):
    url, checksum = SOURCES[name]
    path = cache / name
    if not path.exists():
        content = subprocess.check_output([
            "curl", "--fail", "--silent", "--show-error", "--location", "--proto", "=https",
            "--max-time", "90", "--retry", "2", url,
        ])
    else:
        content = path.read_bytes()
    if hashlib.sha256(content).hexdigest() != checksum:
        raise ValueError(f"Unexpected checksum for {path}. Confirm provenance before updating.")
    if not path.exists():
        path.write_bytes(content)
    return io.BytesIO(content)


def word_forms(cache):
    forms = {}
    with tarfile.open(fileobj=source("scowl.tar.gz", cache)) as archive:
        license_text = archive.extractfile("scowl-2020.12.07/Copyright").read().decode("latin1")
        for member in archive:
            match = re.search(r"/final/(english|british|american)-(words|upper)\.(\d+)$", member.name)
            if not match:
                continue
            dialect, kind, level = match.groups()
            band = int(level)
            if band > (70 if kind == "words" else 50):
                continue
            flag = {"english": "", "british": "GB", "american": "US"}[dialect]
            if kind == "upper":
                flag = "name"
            for spelling in archive.extractfile(member).read().decode("latin1").splitlines():
                if not re.fullmatch("[A-Za-z]{2,20}", spelling):
                    continue
                key = spelling.upper()
                if key not in forms or forms[key][1] == "name":
                    forms[key] = (band, flag)
                elif flag != "name":
                    old_level, old_flag = forms[key]
                    forms[key] = (min(band, old_level), old_flag if flag == old_flag else "")
    return forms, license_text


def read_wordnet(cache, forms, phrases):
    glosses, aliases, counts = {}, defaultdict(set), defaultdict(int)
    reviewed = set(phrases)
    with zipfile.ZipFile(source("wordnet.zip", cache)) as db:
        license_text = db.read("wordnet/LICENSE").decode()
        senses = {}
        tags = {"n": "1", "v": "2", "a": "3", "r": "4", "s": "5"}
        for row in db.read("wordnet/index.sense").decode().splitlines():
            sense, offset, order, count = row.split()
            word, sense_id = sense.split("%", 1)
            word = word.upper()
            if word in OMIT_SENSES:
                continue
            if word in forms or word in reviewed or eligible_phrase(word, forms, int(count) > 0):
                senses[word, sense_id[0], offset] = (int(order), int(count))
                counts[word] += int(count)
        for pos in ["noun", "verb", "adj", "adv"]:
            for row in db.read("wordnet/data." + pos).decode().splitlines():
                if not row or not row[0].isdigit():
                    continue
                head, gloss = row.split("|", 1)
                fields = head.split()
                offset, _, tag, size = fields[:4]
                words = [re.sub(r"\([a-z]+\)$", "", w)
                         for w in fields[4:4 + 2 * int(size, 16):2]]
                # Omit illustrations of usage. Leave the dictionary's wording intact.
                gloss = re.split(r';\s*"', gloss.strip(), maxsplit=1)[0].strip()
                # A few source examples omit the opening quotation mark.
                if gloss.endswith('"') and gloss.count('"') == 1:
                    gloss = gloss.removesuffix('"').rsplit('; ', 1)[0]
                if len(gloss) > 180:
                    gloss = gloss[:177].rsplit(" ", 1)[0] + "…"
                for lemma in words:
                    key = lemma.upper()
                    if key in OMIT_SENSES:
                        continue
                    if key not in forms:
                        if (key, tags[tag], offset) not in senses or ("_" not in key and "-" not in key):
                            continue
                        order, count = senses[key, tags[tag], offset]
                        quality = (PREFERRED.get(key) == offset, count, -order, tag == "n")
                        if key not in glosses or quality > glosses[key][0]:
                            glosses[key] = (quality, gloss)
                            flag = "name" if lemma[0].isupper() else ""
                            phrases[key] = (20 if key in reviewed else 50, flag)
                        continue
                    proper = forms[key][1] == "name"
                    if not proper and lemma[0].isupper() and PREFERRED.get(key) != offset:
                        continue
                    order, count = senses.get((key, tags[tag], offset), (99, 0))
                    quality = (PREFERRED.get(key) == offset, count, -order, tag == "n")
                    if key not in glosses or quality > glosses[key][0]:
                        glosses[key] = (quality, gloss)
                    if order <= 2 or quality[0]:
                        for other in words:
                            other_sense = senses.get((other.upper(), tags[tag], offset))
                            if other_sense and other_sense[0] > 2:
                                continue
                            if other != lemma and re.fullmatch("[A-Za-z_]+", other):
                                aliases[key].add(other.replace("_", " ").lower())
    return glosses, aliases, counts, license_text


def extra_entries(forms):
    entries = json.loads((ROOT / "data" / "entries.json").read_text())
    if not isinstance(entries, dict):
        raise ValueError("Expected an object keyed by uppercase answers in entries.json")
    notices = set()
    for word, item in entries.items():
        if not re.fullmatch("[A-Z]{2,20}", word) or not isinstance(item, dict):
            raise ValueError(f"Invalid entry: {word}")
        for field in ("source", "notice"):
            if not isinstance(item.get(field), str) or not item[field].strip():
                raise ValueError(f"Missing {field} for {word}")
        if "definition" in item and (not isinstance(item["definition"], str)
                                     or not 1 <= len(item["definition"].strip()) <= 180):
            raise ValueError(f"Check the definition for {word}")
        variant = item.get("variant", "")
        if variant not in ("", "GB", "US", "name"):
            raise ValueError(f"Unexpected variant for {word}")
        if word not in forms:
            forms[word] = (70, variant)
        elif "variant" in item:
            forms[word] = (forms[word][0], variant)
        notices.add(item["source"] + "\n" + item["notice"])
    return entries, sorted(notices)


def main(cache):
    forms, scowl = word_forms(cache)
    extras, notices = extra_entries(forms)
    phrases = {}
    for phrase, hints in json.loads((ROOT / "data" / "phrases.json").read_text()).items():
        if (not re.fullmatch(r"[A-Z]+(?:[- ][A-Z]+)+", phrase)
                or len(re.sub("[- ]", "", phrase)) > 20
                or not isinstance(hints, list) or not hints
                or not all(isinstance(hint, str) and hint.strip() for hint in hints)):
            raise ValueError(f"Invalid phrase entry: {phrase}")
        phrases[phrase.replace(" ", "_")] = (20, "name" if phrase in PHRASE_NAMES else "")
    glosses, aliases, counts, wordnet = read_wordnet(cache, forms, phrases)
    shards = defaultdict(list)

    def make_row(word, band, flag):
        # Tagged sense frequency breaks ties within SCOWL's commonness bands.
        frequency = (80 - band) * 10 + min(49, round(math.log2(1 + counts[word]) * 4))
        definition = extras.get(word, {}).get("definition", glosses.get(word, (None, ""))[1])
        row = [word.replace("_", " "), frequency, flag, definition, "|".join(sorted(aliases.get(word, set())))]
        while row[-1] == "":
            row.pop()
        return row

    for word, (band, flag) in sorted(forms.items()):
        if flag == "name" and word not in glosses and word not in extras:
            continue
        shards[len(word)].append(make_row(word, band, flag))
    phrase_rows = [make_row(key, *value) for key, value in sorted(phrases.items())]

    vocabulary = {row[0] for rows in shards.values() for row in rows}
    clues = json.loads((ROOT / "data" / "clues.json").read_text())
    if len(vocabulary) < 100_000 or set(shards) != set(range(2, 21)):
        raise ValueError("Incomplete dictionary")
    if missing := sorted(set(clues) - vocabulary):
        raise ValueError(f"Unknown clue answers: {missing}")
    if not all(isinstance(v, list) and v and all(isinstance(s, str) and s.strip() for s in v)
               for v in clues.values()):
        raise ValueError("Provide at least one nonempty clue per answer")

    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "SCOWL.txt").write_text(scowl)
    (OUT / "WordNet.txt").write_text(wordnet)
    for length, rows in [*sorted(shards.items()), ("phrases", phrase_rows)]:
        # Preserve both upstream notices even if a shard is copied on its own.
        path = OUT / f"{length}.json"
        path.write_text(json.dumps({"notices": [scowl, wordnet, *notices], "rows": rows},
                                   ensure_ascii=False, separators=(",", ":")))
    definitions = sum(1 for rows in shards.values() for row in rows if len(row) > 3 and row[3])
    print(f"{len(vocabulary):,} forms, {definitions:,} definitions, {len(phrase_rows):,} phrases, "
          f"{sum(map(len, clues.values())):,} editorial clues")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--cache", type=Path, help="Reuse verified source archives here")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as temporary:
        directory = args.cache or Path(temporary)
        directory.mkdir(parents=True, exist_ok=True)
        main(directory)
