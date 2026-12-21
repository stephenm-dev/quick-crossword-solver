# Quick Crossword Solver dictionary and clue search

The checked-in dictionary is ready to serve. A normal build, local run or Vercel deployment needs neither Python nor external data downloads. Search queries stay in a browser worker. Its only dictionary requests are for static files, such as `/dictionary/6.json`.

## Data and attribution

| Source | Selection and processing | Notice |
| --- | --- | --- |
| [SCOWL 2020.12.07](https://wordlist.aspell.net/other/) by Kevin Atkinson and contributors | English, British and American word lists through level 70. Selected capitalised entries through level 50 with WordNet coverage are available to crosswords. Quick Crossword Solver uppercases, merges duplicates and limits entries to 2–20 letters from A to Z. | [Full SCOWL copyright and permissions](public/dictionary/SCOWL.txt) |
| [WordNet 3.0](https://wordnet.princeton.edu/license-and-commercial-use) | Dictionary glosses, synonyms, phrases and tagged sense counts. The main dictionary selects one sense per covered spelling, removes usage examples and truncates long glosses with an ellipsis. [The clue database](CLUES.md) adds short definitions for other meanings. | [WordNet 3.0 licence and disclaimer](public/dictionary/WordNet.txt) |
| Quick Crossword Solver | Original clue-to-answer associations in [data/clues.json](data/clues.json), [data/phrases.json](data/phrases.json), [clue packs](data/clue-packs) and the daily collection in [lib/puzzles.ts](lib/puzzles.ts). UK names and spelling additions in [data/entries.json](data/entries.json). | Maintained with the application |

Each distributed shard contains the upstream notices. Keep those notices, the public licence files and the Dictionary Sources page together when redistributing the modified data. The exact release inputs are the [SCOWL release archive](https://deb.debian.org/debian/pool/main/s/scowl/scowl_2020.12.07.orig.tar.gz) and [WordNet archive via NLTK](https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/wordnet.zip). Their SHA-256 hashes are pinned in [scripts/dictionary.py](scripts/dictionary.py).

The single-word files contain 115,417 word forms, 3,503 additional crossword entries and 54,563 short definitions. The separate phrase file contains 21,017 spaced or hyphenated answers with 20,972 definitions. WordNet phrases qualify if they have tagged uses or consist of common component words. Manually reviewed answers also qualify. A spelling dictionary may include abbreviations, inflections, uncommon or sensitive terms. Individual puzzle publishers have their own rules on acceptable answers. WordNet may use US spelling and its selected sense can differ from the one intended by a setter. Missing definitions remain blank.

## How matching works

- [lib/engine.ts](lib/engine.ts) loads only eligible lengths. A six-letter pattern uses one file. An all-length clue can load all 19 single-word files. These amount to roughly 285 kB and 2.57 MB respectively with gzip compression. The worker shares in-flight requests and discards a failed request so a retry can reload the file.
- A shard stores compact rows of word, commonness score, optional dialect or name flag, optional gloss and optional pipe-delimited synonyms. Trailing empty fields are omitted. Each length builds positional letter indexes and sorted anagram signatures on demand.
- [lib/enumeration.ts](lib/enumeration.ts) reads the printed lengths at the end of a crossword clue. `Fruit (5)` selects only five-letter words. `Frozen dessert (3,5)` requires two words and `(6-2-3)` requires two hyphens. A supplied length, pattern and enumeration must agree. Group lengths count letters only and must add up to 2–20.
- Multipart searches use [phrases.json](public/dictionary/phrases.json) (about 629 kB gzipped), grouped by the exact enumeration. A clue without a length can suggest phrases when it matches a project phrase clue or an additional WordNet meaning exactly after normalisation. Single-word patterns, anagrams and finder searches skip this file.
- Searches with a clue also load [extra WordNet meanings](public/dictionary/clues) for the requested lengths or phrases. An unrestricted clue search can request all six files. [The clue database guide](CLUES.md) explains coverage, ranking and fallback behaviour.
- Every fixed letter is a hard constraint. In patterns, each question mark, underscore or space consumes one position. Matching ignores case. Clue matches carry a reason based on an editorial clue, a synonym or words in a definition. With a fixed letter, unrelated pattern matches are labelled separately. A clue without fixed letters returns only candidates with textual evidence. Clues are suggestions and the matcher does not parse cryptic wordplay.
- SCOWL commonness bands and WordNet tagged counts provide frequency estimates. A preference for British or American spelling adjusts order while retaining alternatives. The less common label covers bands 60 and 70. Crossword-only names have their own flag. Reviewed phrases rank above other phrases within the same match score.
- Anagrams exclude the original arrangement unless `includeOriginal` is enabled for Word Unscrambler. Exact rearrangements rank first, then shorter matches by descending length. Each supplied letter can be used once. Up to two `?` or `_` tiles may supply missing letters. The result records their zero-based positions in `blanks`. Crossing letters filter answers and consume tiles from the same rack.
- In Word Finder, a contained sequence must be contiguous. Required letters may appear in any order, with repetitions counted. Adding optional letters makes the combined required and optional pool a hard upper bound. Prefix, suffix, pattern, length and exclusions are intersected. `double` requires a repeated letter in adjacent positions. `noVowels` excludes A, E, I, O and U.
- [lib/dictionary.ts](lib/dictionary.ts) reads the same shards during static generation. Featured pages use reviewed connections in [data/related.json](data/related.json). Other related words share editorial clues, WordNet synonyms or a common initial word.

## Add or revise clues

Edit the existing uppercase answer key in `data/clues.json` or add a new key. Use original, short clue phrases. The same clue may appear for multiple answers.

```json
{
  "COLOUR": ["Shade or hue", "Tint"],
  "COLOR": ["Shade or hue", "Tint"]
}
```

For spaced or hyphenated answers, use `data/phrases.json`. Write the answer exactly as it should appear in results. The engine derives the lengths from the key, so leave them out of the clues.

```json
{
  "ICE CREAM": ["Frozen dessert"],
  "MOTHER-IN-LAW": ["Spouse’s mother"]
}
```

For existing answers, follow the [clue rebuild steps](CLUES.md#rebuild-and-check). Adding or removing a key in `data/phrases.json` requires a full dictionary rebuild first to update the phrase list and ranking. Use `PHRASE_NAMES` in the generator for additional proper names. The clue builder imports the original daily clue pairs from `lib/puzzles.ts` and all JSON files in `data/clue-packs/`. [Later daily editions](DAILY.md#generate-a-new-edition) select existing pairs from the database.

## Add words or sourced definitions

Use [data/entries.json](data/entries.json) for local single-word additions and overrides. For each uppercase answer key, supply the following fields.

| Field | Meaning |
| --- | --- |
| `source` | Required attribution and a stable source reference |
| `notice` | Required full permission notice for commercial use and redistribution |
| `variant` | Optional `GB`, `US`, `name` for crossword-only entries, or an empty string for both dialects. Omission preserves the existing flag. |
| `definition` | Optional verified gloss of 1–180 characters. Omitting it allows WordNet coverage when available. |

Only add material with documented rights. Each new notice is embedded in every shard. Add attribution and any required links on the Dictionary Sources page, then regenerate and test. New words start in the least common supported band. To select a different existing WordNet sense, edit the `PREFERRED` mapping of uppercase answer to eight-digit synset offset in the generator. Use underscores in place of spaces for WordNet keys. To suppress a misleading sense without a suitable alternative, add the key to `OMIT_SENSES`.

## Rebuild or update the data

A full data refresh requires Python 3.9 or later with SQLite support, curl and the [project dependencies](README.md#run-locally). Run these commands from the repository root. The shared cache lets both builders reuse the verified WordNet archive.

```sh
npm run dictionary -- --cache .clue-data/cache
npm run clues
npm run clues:check
npm run verify
```

To keep the cache outside the repository, use the same path with each data command.

```sh
npm run dictionary -- --cache "$HOME/.cache/quick-crossword-solver-dictionary"
npm run clues -- --cache "$HOME/.cache/quick-crossword-solver-dictionary"
npm run clues:check -- --cache "$HOME/.cache/quick-crossword-solver-dictionary"
```

The script checks both archives against the pinned digests on every run. It reads the archives directly, validates word lengths, minimum coverage and clue keys, then writes the licence files, 19 single-word shards and the phrase shard. No upstream code runs. Review the generated diff and include the refreshed files in the same deployment as any source changes.

For an upstream update, confirm the release and terms, change source URLs and verified checksums, review any changes to file layout and synset offsets, then rebuild with a fresh cache. Review the word count, dialect examples, glossary coverage and attribution before release. A scheduled CI job can run the same commands and open a change for review. Existing static data continues working independently of that job.
