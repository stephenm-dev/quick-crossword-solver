# Daily puzzles

The Daily Puzzle switches to a **1,119-day rotation on 19 December 2026** at midnight in London. Its [746 new puzzles](data/daily/2026-12-19.json) use English clues from the project's SQLite database, each with a separate hint. The [original 373 puzzles](lib/puzzles.ts) remain available on their historical dates and follow the new puzzles in the rotation. Answers stay in English. All ten translated interfaces include local translations for the clues.

The browser reads the published schedule. No database server, scheduled job, paid API or daily build is required. The 90-day archive, Mini and Weekly Challenge have separate limits.

## Scheduling

[lib/daily.ts](lib/daily.ts) converts the browser clock to a London calendar date using the browser’s time zone data. Selection uses the calendar day difference from the start of the current edition. The countdown checks both possible UK midnight offsets, including the 23-hour and 25-hour clock-change days. The page checks for a new puzzle again when a suspended tab becomes visible.

The original edition started on 1 January 2025 and remains authoritative through 18 December 2026. The new clues run through 2 January 2029. On 3 January 2029 the original sequence resumes where it left off. The entire cycle repeats from 11 January 2030 unless a newer edition takes over.

The archive covers the previous 90 dates. A date such as `/daily-crossword/archive?day=2026-12-15` works while it is in that window. Invalid dates, future puzzles and expired dates show a link back to the archive.

## Generate a new edition

The [generator](scripts/daily.py) reads the [local SQLite database](CLUES.md) in read-only mode. Use Node.js 24 with the project dependencies installed and Python 3.9 or later. A fresh checkout needs a local database before using these commands.

```sh
npm run clues
npm run daily:check
npm run daily:candidates
```

The candidate command writes `.clue-data/daily-candidates.json` and refuses to overwrite an existing draft. It suggests one short, project-written clue per unused answer. It filters out names flagged in the dictionary, US-only spellings, phrases, answers outside four to six letters, repeated wording, direct spoilers and clues with competing answers of the same length in the indexed data. WordNet alternatives count when checking ambiguity. Other valid solutions may still exist outside the index.

1. Review the draft. Each row contains an answer, a clue and a blank hint. Keep only suitable entries and fill in a useful hint. For instance, the answer to “Small vessel” can be hinted with “You can row one.” Check that a hint helps, makes sense and does not reveal the answer.
2. Select a whole number of 373-day Mini cycles, such as 373 or 746 additions. This keeps the two schedules aligned when they repeat. The current English packs have fewer than 373 unused candidates left. [Add new original clues](CLUES.md#add-a-clue) and rebuild the database before the next full edition. Keep published sources and schedules intact.
3. Add translations to each [clue catalogue](lib/i18n/clues) using the uppercase answer as the key. Check the translations alongside the English clue for meaning and spoilers. Use a new date after the current edition and allow time for testing and deployment. For example, with an approved draft, run

```sh
npm run daily:generate -- --draft .clue-data/daily-candidates.json --from 2030-01-11
```

The generator validates every row against SQLite and the translations. It shuffles entries deterministically, avoids same-day Mini answers and writes a new file under `data/daily/`. It refuses to overwrite an edition. Keep the resulting file in version control. Production builds read this snapshot directly.

4. In [lib/puzzles.ts](lib/puzzles.ts), import the new JSON, call `extend` with the latest edition, the same ISO date and the new rows, then append the resulting edition to `editions`. Keep older editions and their original order to preserve previous dates and saved progress.
5. Run `npm run daily:check`, `npm run clues:check` and `npm run verify`. The first command recreates each database edition in memory and checks its source and order. Publish before the new start date. If a later database change introduces a conflicting answer, review the source change and leave already played puzzles intact.

## Progress and scoring

The `cluefold.daily.v1` localStorage entry holds attempts, entered letters, hint use, revealed positions, result and whether the player solved it on the day. The app checks stored values against the puzzle before restoring them. No account is required. When browser storage is blocked, play is still possible on the current screen. Closing or reloading the page then discards progress.

A completed puzzle counts towards the solved total. A streak only counts consecutive puzzles solved on their scheduled London dates. Solving an archived clue cannot repair a missed day. Using a hint or a revealed letter is allowed. The first-try count requires a correct first submitted answer without help. Revealing the entire solution closes that puzzle without a solve. Sharing sends only the date, outcome, a row of coloured squares, a hint indicator and a link to the daily puzzle.

The schedule and answers are shipped to the browser and depend on the device clock. Treat statistics as personal practice records. They are unsuitable for competitions or rewards.

## Mini crossword

The [Mini](components/MiniCrossword.tsx) has a 5×5 grid with 21 open cells, six five-letter answers and nine crossings. A separate 373-day rotation starts on 1 January 2025 and repeats in London calendar time. Each row of [mini-grids.ts](lib/mini-grids.ts) stores three Across answers, then three Down answers. The Mini uses the original daily clues and its own additional entries. Later daily editions leave those clues intact. The two schedules avoid giving away the main daily answer on the same day.

Select a clue, click a square or use the arrow keys. At a crossing, press Space or tap again to toggle direction. Type or paste a word. Enter moves to the next clue. Checking highlights errors without filling gaps. A revealed cell has a gold corner and stays fixed. Checking a complete, correct grid earns the Grid finisher badge. The share summary contains only a coloured grid and statistics.

## Weekly Challenge

The [weekly bank](lib/weekly.ts) rotates on Mondays at midnight UK time, starting from 6 January 2025. Each of the 52 weeks has one easy clue, one six-letter anagram and one hard cryptic clue, each with a hint. The cryptic explanation appears after the solve. Complete the rounds in any order before the next Monday to earn the Hat-trick badge. Hints and revealed letters are allowed. Weekly rounds and the Mini leave the single-clue daily streak unchanged.

## Saving and verification

The browser stores the latest Mini and weekly entries in `cluefold.mini.v1` and `cluefold.weekly.v1`. Previous entries expire for play after rollover and are replaced on the next edit. The Mini and weekly badges stay in `cluefold.awards.v1`. The remaining four badges use saved daily results. They mark a first solve, an unaided first guess and best streaks of three and seven days.

Keep the order and size of live schedules stable. Introduce changes as new dated editions and leave historical puzzles unchanged. Run `npm test` after an edit. [The schedule tests](tests/retention.test.ts) validate all crossings, dictionary membership, same-day spoilers, every anagram, cryptic explanations, progress recovery and Monday rollover. Review new clues and cryptic wordplay by hand. [The browser journeys](tests/e2e/retention.spec.ts) cover grid entry, saved progress, hints, achievement tracking and sharing with a local test substitute.
