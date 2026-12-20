# Maintaining the clue database

The solver searches English clues on the visitor’s device. Use SQLite locally to inspect answers, check sources and generate the search files. The website runs from the checked-in files, so it needs no database server or daily data job.

## Add a clue

1. Choose a known answer in the [dictionary](DICTIONARY.md). Keep its uppercase spelling, spaces and hyphens. If you need to add a word or phrase to the dictionary, rebuild that first.
2. Edit [single-word clues](data/clues.json), [phrase clues](data/phrases.json) or a [clue pack](data/clue-packs). To add a pack, create a JSON file directly inside `data/clue-packs/`. The builder reads every `.json` file there. Each answer has one key per file and an array of clues.

   ```json
   {
     "WATCH": ["Timekeeper worn on the wrist", "Keep an eye on"],
     "ICE CREAM": ["Cold treat served in a cone"]
   }
   ```

3. Use original English wording, up to 140 characters. Leave out the answer, printed lengths and personal details. Check each clue against its intended meaning. The same clue may have more than one valid answer.
4. Rebuild and test using the steps below. Try the clue alone, then with a length and crossing letters. Review the wording and the first few results before publishing.

Search includes the original 373 daily clues. [Later daily editions](DAILY.md#generate-a-new-edition) draw from project clues already in SQLite. Run `npm run daily:candidates` to find eligible entries and `npm run daily:check` to check existing editions against the rebuilt database. Each new puzzle also needs a hint and clue translations.

## Rebuild and check

Use Node.js 24, the packages installed by `npm ci`, Python 3.9 or later with SQLite support and curl. Run these commands in the project root after changing the clues or dictionary.

```sh
npm run clues
npm run clues:check
npm run daily:check
npm run verify
```

[The builder](scripts/clues.py) reads the existing dictionary files and the project clues. It downloads WordNet 3.0 once into `.clue-data/cache/` and checks the [pinned SHA-256 digest](scripts/dictionary.py) on every run. For offline use, reuse a directory containing the verified `wordnet.zip` by passing the same `-- --cache PATH` option to both clue commands.

The builder rejects unknown answers, duplicate JSON keys, empty clues and clues containing the full answer as a separate word or phrase. It checks SQLite integrity and requires at least 25,000 distinct clue texts. The check command rebuilds in a temporary directory and compares the exported content, including decompressed files. A stale export means you need to run `npm run clues` again. For the browser test setup, see [Verify](README.md#verify).

Keep the following generated files in version control with the source changes.

- [editorial.json](data/generated/editorial.json) lists project clues by answer.
- [clue-stats.json](data/generated/clue-stats.json) holds the current counts.
- [public/dictionary/clues](public/dictionary/clues) contains compressed WordNet definitions grouped by answer length and a separate file for phrases. Keep the embedded [licence notices](DICTIONARY.md#data-and-attribution).

The ignored `.clue-data/` directory holds local working files. Each rebuild replaces `.clue-data/crossword.sqlite3`. Make corrections in the source files so they survive the next rebuild.

## Add a clue guide

Check the [clue directory](lib/directory.ts) for a similar guide first. When two clues lead to much the same list, add the new wording to the solver and expand the existing guide. For a distinct clue, add a row to `additionalGuides` with a URL slug, the exact clue text, a short solving tip and an example pattern such as `?R?T?` for “Angry”. Use capital letters and one question mark per unknown square. Omit spaces and hyphens from the pattern.

Include the title in a relevant group in `topics`. The index and sitemap pick up the guide automatically. [The guide tests](tests/enhancements.test.ts) check that each example fits one listed answer and that the solver ranks it first with its printed length. If a new answer creates a second match, add a crossing to the example. If the daily check finds another answer of the same length for a published puzzle, make the new clue more specific and rebuild. Keep the published puzzle unchanged.

## Check an answer and its source

With the SQLite command-line tool installed, run the following queries from the project root.

```sh
sqlite3 -readonly .clue-data/crossword.sqlite3 \
  "SELECT answer, enumeration, source, reference FROM lookup WHERE normalised = 'shade or hue' ORDER BY letters"

sqlite3 -readonly .clue-data/crossword.sqlite3 \
  "SELECT clue, source, reference FROM lookup WHERE answer = 'WATCH' ORDER BY priority DESC, clue"
```

The `lookup` view joins clues, matches and answers. Its `definition` column is the answer's primary dictionary meaning. An additional WordNet meaning appears in `clue`, with a part of speech and WordNet offset in `reference`. For example, *a small portable timepiece (5)* matches WATCH even though its primary meaning is *look attentively*. Project references point to a file and array position, or to a position in the daily collection. The `sources` table stores origins and notices.

The builder lowercases clues, drops apostrophes and treats other punctuation as spaces. It keeps one record for each distinct clue and answer combination, taking the first source if the pair repeats. Project entries are read before WordNet. In the stats, `uniqueClues` counts distinct normalised texts, `pairs` counts the links to answers and `answers` counts answers with a link. One text can occur in both `projectClues` and `wordnetClues` for different answers, so those counts can overlap.

## How extra meanings work

The builder selects short additional definitions from WordNet and filters them automatically. They have not all been checked by hand. Treat them as possible meanings. Exact project clues rank first. [The search index](lib/clue-index.ts) also checks for an exact definition or for all the significant words when there are at least two. The solver still enforces lengths, word breaks and known letters.

Only clue searches load the extra files during normal use. The browser decompresses them and reuses the indexes in the search worker. If a file fails to load or the browser lacks gzip support, project clues and the main dictionary still work. The optional offline download saves all six files.

## Missed clues

The [optional metrics](OPTIONAL.md#search-and-page-performance) can count searches with no clue matches. They do not include the clue or the answer. On English results pages, a visitor can copy a suggestion or open an email draft if a contact address is configured. Review any volunteered suggestions for accuracy, privacy and permission to reuse the wording before adding them to a pack. The site never imports email automatically.
