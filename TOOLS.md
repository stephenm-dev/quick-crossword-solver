# Word tools

The [directory](components/Directory.tsx) lists three main solvers, five specialist tools, three games and a reference section. [Solver.tsx](components/Solver.tsx) handles the main tools and their search pages. Keep the following entry points when updating navigation.

- `/crossword-solver/missing-letters` puts crossing letters first, with the clue field available on demand.
- `/word-unscrambler` starts the anagram solver with **Include original word** selected. Each anagram search saves this option with its recent search when history is enabled.
- `/crossword-clues` filters the guide titles. **Search all clues** passes the input directly to the crossword solver in this tab, keeping the clue out of the URL.
- `/word` lists word collections. Each collection opens a prefilled Word Finder alongside a selection of results.

## Specialist tools and abbreviation lookup

The five solvers and abbreviation lookup in [ExtraTools.tsx](components/ExtraTools.tsx) use the checked-in [Quick Crossword Solver dictionary](DICTIONARY.md). No API key, additional package or data download is needed to build the site. The abbreviation list is local. The other searches run in a [browser worker](lib/extra.worker.ts) with [shared matching functions](lib/extraSearch.ts). It requests static dictionary files by length and caches them for the life of the worker. A failed request can be retried. Search text stays in the browser.

## Using and extending the tools

| Page | Example | Behaviour and limits |
| --- | --- | --- |
| `/cryptic-crossword-helper` | `Quiet, listen out (6)` with `SI????` | Highlights potential indicators and abbreviations. Open the suggestions to see how LISTEN rearranges to SILENT. Adjacent anagrams, reversals, first and last letters, and hidden words can produce single-word candidates. Other devices and multi-word answers receive hints. The definition still needs checking. |
| `/crossword-abbreviations` | `doctor` or `DR` | Searches clues and their possible abbreviations. A one-letter query looks up that exact abbreviation. |
| `/synonym-finder` | `quick` | Looks up single-word alternatives in the WordNet fields of the existing dictionary. A small set of editorial near-synonyms supplements common puzzle senses. Each match shows its source. Senses can vary, especially where the dictionary displays one short gloss. |
| `/codeword-solver` | `1 2 2 3 4` with `1=A, 3=L` | Matches one word of 2–20 numbers. Each number from 1 to 26 maps to a distinct letter. Choosing APPLE fills the key, which you can reuse for the next number sequence until you reset or leave the page. |
| `/word-wheel-solver` | `PAINTER` | The first of 4–9 letters is compulsory. Select an outer tile to swap the centre. Each tile is spent once unless reuse is enabled. With reuse, the dictionary limit is 20 letters. |
| `/rhyming-dictionary` | `light` | Finds sound matches such as WHITE, including homophones and alternative pronunciations. Carnegie Mellon’s CMUdict covers US pronunciation. Accents and individual word senses can change which matches work in the UK. |

To add a cryptic cue, edit the `indicators` or `abbreviations` entries in [extraClues.ts](lib/extraClues.ts). The helper matches whole words and checks longer phrases first. The indicator guide uses the same data. Add a small example to [the matching tests](tests/extra.test.ts) before extending the wordplay rules. Keep editorial synonym groups in `similar` separate from WordNet entries.

## Rebuilding the rhyme index

After regenerating the dictionary shards, run the following from the project root with Python 3 and curl.

```sh
python3 scripts/extra-rhymes.py
node --import tsx --test tests/extra.test.ts
```

The [generator](scripts/extra-rhymes.py) checks SHA-256 hashes for both the dictionary and licence from [the pinned CMUdict revision](https://github.com/cmusphinx/cmudict/tree/74790861f652b15e4ac49015a90074ad62a27690). For an offline rebuild, pass `--sources /path/to/cmudict` with that revision’s unmodified `cmudict.dict` and `LICENSE` files. To upgrade, review the upstream licence and update the revision and both hashes together.

The script intersects CMUdict spellings with the 2–20 letter dictionary, excluding entries marked as names. It groups each pronunciation by the sounds from its last primary or secondary stressed vowel to the end, dropping stress digits. A spelling may be present in multiple groups. The worker fetches [rhymes.json](public/extra/rhymes.json) only on the first rhyme search and builds a reverse lookup. Keep the embedded copyright notices, [CMUdict licence](public/extra/CMUdict.txt) and [SCOWL licence](public/dictionary/SCOWL.txt) with the distributed files.

## Browser checks

Follow the [project setup](README.md) and run `npm run test:e2e -- tests/e2e/extra.spec.ts`. The suite exercises all six tools on desktop and mobile, including the hand-off to the anagram solver, key reuse, filters and saving a word.
