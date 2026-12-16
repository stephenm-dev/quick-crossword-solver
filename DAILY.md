# Daily puzzles

The site ships with 373 original short clues and hints in [lib/puzzles.ts](lib/puzzles.ts). The first edition runs in a fixed order, then loops. A new clue appears every midnight in Europe/London without a scheduled job, database, paid API or daily build.

## Scheduling

[lib/daily.ts](lib/daily.ts) converts the browser clock to a London calendar date using the browser’s time zone data. Selection uses the calendar day difference from the start of the current edition. The countdown checks both possible UK midnight offsets, including the 23-hour and 25-hour clock-change days. The page checks for a new puzzle again when a suspended tab becomes visible.

The archive covers the previous 90 dates. A date such as `/daily-crossword/archive?day=2026-12-15` works while it is in that window. Invalid dates, future puzzles and expired dates show a link back to the archive.

## Adding editions

1. Keep published editions in their original order so archived answers and saved progress remain stable. Create a new array of `Puzzle` tuples in [lib/puzzles.ts](lib/puzzles.ts). Each tuple holds an uppercase answer, an original clue without enumeration and a separate hint. Use 4 to 6 letters so the tiles fit a small screen. The interface adds the length.
2. Add a row to `editions` with `from` set to a future ISO date and `entries` set to the new array. Keep the starts in ascending order. The newest applicable edition loops until another one takes over. The crossword engine automatically adds these clues to its index.
3. Run `npm test` and `npm run test:e2e`. Tests check the words against the local dictionary, validate the contents of each edition and cover London time, storage recovery, scoring, sharing and the main play journeys. Review ambiguous clues and hints manually before publishing. A generator can emit the same tuple format and open a change for review.
4. Deploy before the new edition begins. Changing an already published answer may invalidate local progress for that date.

## Progress and scoring

The `cluefold.daily.v1` localStorage entry holds attempts, entered letters, hint use, revealed positions, result and whether the player solved it on the day. The app checks stored values against the puzzle before restoring them. No account is required. When browser storage is blocked, play is still possible on the current screen. Closing or reloading the page then discards progress.

A completed puzzle counts towards the solved total. A streak only counts consecutive puzzles solved on their scheduled London dates. Solving an archived clue cannot repair a missed day. Using a hint or a revealed letter is allowed. The first-try count requires a correct first submitted answer without help. Revealing the entire solution closes that puzzle without a solve. Sharing sends only the date, outcome, a row of coloured squares, a hint indicator and a link to the daily puzzle.

The schedule and answers are shipped to the browser and depend on the device clock. Treat statistics as personal practice records. They are unsuitable for competitions or rewards.

## Mini crossword

The [Mini](components/MiniCrossword.tsx) has a 5×5 grid with 21 open cells, six five-letter answers and nine crossings. A separate 373-day rotation starts on 1 January 2025 and repeats in London calendar time. Each row of [mini-grids.ts](lib/mini-grids.ts) stores three Across answers, then three Down answers. The clue bank combines the daily clues with additional original entries. The two schedules avoid giving away the main daily answer on the same day.

Select a clue, click a square or use the arrow keys. At a crossing, press Space or tap again to toggle direction. Type or paste a word. Enter moves to the next clue. Checking highlights errors without filling gaps. A revealed cell has a gold corner and stays fixed. Checking a complete, correct grid earns the Grid finisher badge. The share summary contains only a coloured grid and statistics.

## Weekly Challenge

The [weekly bank](lib/weekly.ts) rotates on Mondays at midnight UK time, starting from 6 January 2025. Each of the 52 weeks has one easy clue, one six-letter anagram and one hard cryptic clue, each with a hint. The cryptic explanation appears after the solve. Complete the rounds in any order before the next Monday to earn the Hat-trick badge. Hints and revealed letters are allowed. Weekly rounds and the Mini leave the single-clue daily streak unchanged.

## Saving and verification

The browser stores the latest Mini and weekly entries in `cluefold.mini.v1` and `cluefold.weekly.v1`. Previous entries expire for play after rollover and are replaced on the next edit. The Mini and weekly badges stay in `cluefold.awards.v1`. The remaining four badges use saved daily results. They mark a first solve, an unaided first guess and best streaks of three and seven days.

Keep the order and size of live schedules stable. Introduce changes as new dated editions and leave historical puzzles unchanged. Run `npm test` after an edit. [The schedule tests](tests/retention.test.ts) validate all crossings, dictionary membership, same-day spoilers, every anagram, cryptic explanations, progress recovery and Monday rollover. Review new clues and cryptic wordplay by hand. [The browser journeys](tests/e2e/retention.spec.ts) cover grid entry, saved progress, hints, achievement tracking and sharing with a local test substitute.
