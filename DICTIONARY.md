# Cluefold dictionary and clue search

The checked-in dictionary is ready to serve. A normal build, local run or Vercel deployment needs neither Python nor external data downloads. Search queries stay in a browser worker. Its only dictionary requests are for static files, such as `/dictionary/6.json`.

## Data and attribution

| Source | Selection and processing | Notice |
| --- | --- | --- |
| [SCOWL 2020.12.07](https://wordlist.aspell.net/other/) by Kevin Atkinson and contributors | English, British and American word lists through level 70. Selected capitalised entries through level 50 with WordNet coverage are available to crosswords. Cluefold uppercases, merges duplicates and limits entries to 2–20 letters from A to Z. | [Full SCOWL copyright and permissions](public/dictionary/SCOWL.txt) |
| [WordNet 3.0](https://wordnet.princeton.edu/license-and-commercial-use) | Dictionary glosses, synonyms and tagged sense counts. Cluefold selects one sense per covered spelling, removes usage examples and truncates long glosses with an ellipsis. | [WordNet 3.0 licence and disclaimer](public/dictionary/WordNet.txt) |
| Cluefold | Original clue-to-answer associations in [data/clues.json](data/clues.json) and the daily collection in [lib/puzzles.ts](lib/puzzles.ts). | Maintained with the application |

Each distributed shard contains the upstream notices. Keep those notices, the public licence files and the Dictionary Sources page together when redistributing the modified data. The exact release inputs are the [SCOWL release archive](https://deb.debian.org/debian/pool/main/s/scowl/scowl_2020.12.07.orig.tar.gz) and [WordNet archive via NLTK](https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/wordnet.zip). Their SHA-256 hashes are pinned in [scripts/dictionary.py](scripts/dictionary.py).

The initial release has 115,416 word forms, 3,481 additional crossword entries and 54,560 short definitions. A spelling dictionary may include abbreviations, inflections, uncommon or sensitive terms. Individual puzzle publishers have their own rules on acceptable answers. WordNet may use US spelling and its selected sense can differ from the one intended by a setter. Missing definitions remain blank.

## How matching works

- [lib/engine.ts](lib/engine.ts) loads only eligible lengths. A six-letter pattern uses one file. An all-length clue can load all 19 files. In the initial release these amount to roughly 286 kB and 2.57 MB respectively with gzip compression. The worker shares in-flight requests and discards a failed request so a retry can reload the file.
- A shard stores compact rows of word, commonness score, optional dialect or name flag, optional gloss and optional pipe-delimited synonyms. Trailing empty fields are omitted. Each length builds positional letter indexes and sorted anagram signatures on demand.
- Every fixed letter is a hard constraint. Each question mark, underscore or space consumes one position. Matching ignores case. Editorial clue hits, synonyms and whole-word matches in definitions contribute to ranking. With a fixed letter, unrelated pattern matches are labelled separately. A clue without fixed letters returns only candidates with textual evidence. Clues are suggestions and the matcher does not parse cryptic wordplay.
- SCOWL commonness bands and WordNet tagged counts provide frequency estimates. A preference for British or American spelling adjusts order while retaining alternatives.
- Anagrams exclude the original arrangement. Exact rearrangements rank first, then shorter matches by descending length. A letter can be spent only as many times as supplied.
- In Word Finder, a contained sequence must be contiguous. Required letters may appear in any order, with repetitions counted. Adding optional letters makes the combined required and optional pool a hard upper bound. Prefix, suffix, pattern, length and exclusions are intersected.
- [lib/dictionary.ts](lib/dictionary.ts) reads the same shards during static generation. Featured pages use reviewed connections in [data/related.json](data/related.json). Other related words share editorial clues, WordNet synonyms or a common initial word.

## Add or revise clues

Edit the existing uppercase answer key in `data/clues.json` or add a new key. Use original, short clue phrases. The same clue may appear for multiple answers.

```json
{
  "COLOUR": ["Shade or hue", "Tint"],
  "COLOR": ["Shade or hue", "Tint"]
}
```

Run `npm test` and `npm run build`. Clue-only changes require no dictionary download. Daily clue pairs from `lib/puzzles.ts` join this index automatically. The unit tests check that every answer exists. A future clue generator can propose edits to the JSON file for review before release.

## Add words or sourced definitions

Use [data/entries.json](data/entries.json) for local additions and overrides. This file starts as an empty JSON object. For each uppercase answer key, supply the following fields.

| Field | Meaning |
| --- | --- |
| `source` | Required attribution and a stable source reference |
| `notice` | Required full permission notice for commercial use and redistribution |
| `variant` | Optional `GB`, `US`, `name` for crossword-only entries, or an empty string for both dialects. Omission preserves the existing flag. |
| `definition` | Optional verified gloss of 1–180 characters. Omitting it allows WordNet coverage when available. |

Only add material with documented rights. Each new notice is embedded in every shard. Add attribution and any required links on the Dictionary Sources page, then regenerate and test. New words start in the least common supported band. To select a different existing WordNet sense, edit the `PREFERRED` mapping of uppercase answer to eight-digit synset offset in the generator.

## Rebuild or update the data

A data refresh requires Python 3.9 or later and curl. Run these commands from the repository root.

```sh
npm run dictionary
npm test
npm run build
```

For repeatable offline rebuilds after one download, supply a cache directory outside the repository.

```sh
npm run dictionary -- --cache "$HOME/.cache/cluefold-dictionary"
```

The script checks both archives against the pinned digests on every run. It reads the archives directly, validates word lengths, minimum coverage and clue keys, then writes the licence files and 19 JSON shards. No upstream code runs. Review the generated diff and include the refreshed files in the same deployment as any source changes.

For an upstream update, confirm the release and terms, change source URLs and verified checksums, review any changes to file layout and synset offsets, then rebuild with a fresh cache. Review the word count, dialect examples, glossary coverage and attribution before release. A scheduled CI job can run the same commands and open a change for review. Existing static data continues working independently of that job.
