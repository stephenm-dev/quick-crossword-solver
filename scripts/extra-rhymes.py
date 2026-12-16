"""Build a browser-only rhyme index. Re-run after updating dictionary shards."""
from collections import defaultdict
from pathlib import Path
import argparse
import hashlib
import json
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "extra"
VERSION = "74790861f652b15e4ac49015a90074ad62a27690"
PREFIX = "https://raw.githubusercontent.com/cmusphinx/cmudict/" + VERSION + "/"
FILES = {
    "cmudict.dict": "81917843c7f44ce2b094ac63873c2c7a4cf802040792c455ba3ca406891c3d22",
    "LICENSE": "bd4ce8e44170a5f9f481310ca85c51de3c4f851a65e679b40e603b143bd3542a",
}

def resource(name, folder):
    content = (folder / name).read_bytes() if folder else subprocess.check_output([
        "curl", "--fail", "--silent", "--show-error", "--location", "--proto", "=https",
        "--max-time", "90", "--retry", "2", PREFIX + name
    ])
    if hashlib.sha256(content).hexdigest() != FILES[name]:
        raise ValueError("Source checksum mismatch for " + name)
    return content.decode("utf-8")

def main(folder):
    vocabulary = set()
    for length in range(2, 21):
        shard = (ROOT / "public" / "dictionary" / f"{length}.json").read_text()
        for word, rank, *row in json.loads(shard)["rows"]:
            if not row or row[0] != "name":
                vocabulary.add(word)
    licence = resource("LICENSE", folder)
    groups = defaultdict(set)
    words = set()
    for line in resource("cmudict.dict", folder).splitlines():
        spelling, *sounds = line.split("#", 1)[0].split()
        word = re.sub(r"\(\d+\)$", "", spelling.upper())
        if word not in vocabulary:
            continue
        stressed = [i for i, phone in enumerate(sounds) if phone[-1] in "12"]
        if not stressed:
            continue
        # Preserve vowel identity and every following sound, ignoring stress grades.
        tail = tuple(phoneme.rstrip("012") for phoneme in sounds[stressed[-1]:])
        groups[tail].add(word)
        words.add(word)
    if len(words) < 40_000:
        raise ValueError(f"Incomplete rhyme dictionary ({len(words)} words)")
    OUT.mkdir(exist_ok=True)
    (OUT / "CMUdict.txt").write_text(licence)
    # Space-separated lists avoid storing a separate group index per spelling.
    payload = {
        "notices": [licence, (ROOT / "public" / "dictionary" / "SCOWL.txt").read_text()],
        "groups": [" ".join(sorted(group)) for _, group in sorted(groups.items())],
    }
    (OUT / "rhymes.json").write_text(json.dumps(payload, separators=(",", ":")) + "\n")
    print(f"{len(words):,} unique spellings, {len(groups):,} sound groups")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sources", type=Path, help="Folder containing cmudict.dict and LICENSE")
    main(parser.parse_args().sources)
