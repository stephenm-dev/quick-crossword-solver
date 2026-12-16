# Cluefold

Cluefold is a UK English crossword solver, anagram solver, word finder and daily puzzle. The Next.js App Router builds the public pages as static HTML. Matching runs in a browser worker against the bundled dictionary. The standard setup needs no database, account, daily rebuild or paid API.

[Desktop preview](docs/desktop.png) · [Mobile preview](docs/mobile.png) · [Dictionary and clues](DICTIONARY.md) · [Daily editions](DAILY.md) · [Optional services](OPTIONAL.md)

## Run locally

Use Node.js 24 and npm. The project includes the lockfile, the compiled dictionary, both local fonts via npm and the original SVG illustrations. From this directory run

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). For a production preview, stop the dev server, run `npm run build`, then run `npm start`. No environment variables are needed for a local preview. For custom settings, copy `.env.example` to `.env.local`, edit it and restart.

- Try **Shade or hue** with **C?L?U?**. COLOUR is the first British English match. Each space, underscore or question mark stands for one unknown letter. Pasting a whole pattern sets its length.
- To search a clue at every length, leave the tiles and length untouched. Click the number between minus and plus to select a particular length. Clear removes the letters. Reset restores the page’s starting values.
- Try **LISTEN** in Anagram Solver. Exact rearrangements come first. Shorter words respect the supply of each letter.
- In Word Finder, try a length of five, prefix **A**, suffix **E** and required letters **PP**. Adding optional letters restricts the search to your combined supply.
- Open Daily Puzzle to reveal the whole answer, see statistics or play an archived date. The homepage offers a compact version of the same puzzle.

## Verify

Install the test browser once. On a Linux CI runner, use `npx playwright install --with-deps chromium` instead of the first command.

```sh
npx playwright install chromium
npm run verify
```

If Google Chrome is already installed, `CHROME_CHANNEL=chrome npm run verify` uses it instead. The browser tests start the production build on 127.0.0.1 port 3100 and stop it afterwards. Keep optional integrations disabled in this suite. A test that mocks the Share API checks the shared message without sending anything.

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | Next route types and strict TypeScript |
| `npm test` | Search constraints, ranking, dictionary integrity, pages, London dates, streaks, consent and optional service limits |
| `npm run build` | Optimised Next.js build and static HTML generation |
| `npm run test:e2e` | Production browser journeys, error recovery, privacy, keyboard controls, responsive layouts, axe and the sitemap |
| `npm run verify` | All four steps, in order |
| `npm run format` | Format application and test code with Prettier |

For a development check against an existing server, run `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npm run test:e2e`. The SEO test checks server HTML and runs once irrespective of viewport. The other tests cover desktop and phone layouts. Automated accessibility checks cover a subset of WCAG. Include real-device keyboard, zoom, VoiceOver and TalkBack checks when changing controls.

## Publish to Vercel

1. Confirm the public domain and mailbox. **cluefold.co.uk, hello@cluefold.co.uk and the operator name Cluefold are examples.** Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin without a path, `NEXT_PUBLIC_CONTACT_EMAIL` to a working address and `NEXT_PUBLIC_SITE_OPERATOR` to the actual operator. Contact opens a mail application. Review the notices in [Information.tsx](components/Information.tsx) against the real hosting, email and data arrangements.
2. Put the source, lockfile, data, public dictionary and notices in a Git repository. Keep private environment files out of Git. Import the repository as a [Next.js project on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) with this directory as its root. Choose a hosting plan appropriate for commercial use and check its transfer allowance.
3. Select Node.js 24, keep the Next.js output defaults and build with `npm run build`. Add the public settings in [Vercel environment variables](https://vercel.com/docs/environment-variables) before building. Redeploy after changes. Keep preview deployments private or excluded from indexing.
4. Verify the preview. Test a complete crossword search, the puzzle, saved words, a small mobile viewport and failure recovery. Check that `/dictionary/6.json` loads and that canonical URLs, `/robots.txt` and `/sitemap.xml` use the intended public origin.
5. Attach the verified domain and redirect alternate hostnames to it. After launch, submit the canonical sitemap to Google Search Console. Check indexing, Core Web Vitals, transfer and field search timings over time. Search visibility and ad revenue are not guaranteed.

**Advertising, analytics and AI are off by default.** Follow [OPTIONAL.md](OPTIONAL.md) before enabling anything. It covers the five ad placements, consent management integration, existing data controls, optional anonymous timing reports and the future clue provider. Confirm the legal notices and consent implementation before serving ads. No ad IDs, consent provider, mail server or analytics backend are bundled.

## Architecture and maintenance

| Area | Where to work |
| --- | --- |
| Layout and controls | [app/globals.css](app/globals.css), [components/Solver.tsx](components/Solver.tsx), [components/LetterTiles.tsx](components/LetterTiles.tsx), [components/Results.tsx](components/Results.tsx) |
| Word matching | [lib/engine.ts](lib/engine.ts) and [lib/search.worker.ts](lib/search.worker.ts) load only possible word lengths, then cache positional and anagram indexes. A broad clue search may load all 19 files. |
| Dictionary updates | [DICTIONARY.md](DICTIONARY.md) describes the source checksums, permissions, word and definition extensions and the optional `npm run dictionary` rebuild. A normal application build uses the files already in the project. |
| New clues | Add original or appropriately licensed entries to [data/clues.json](data/clues.json). Validate answers against the dictionary. Check examples manually for ambiguous wording before release. |
| Daily puzzles | [DAILY.md](DAILY.md) explains the 373-puzzle rotation, midnight in Europe/London, 90-day archive and how a generator can append future editions without changing previous dates. |
| SEO | [lib/catalogue.ts](lib/catalogue.ts) drives the allowed static routes. [app/sitemap.ts](app/sitemap.ts) uses the same set, excluding personal views. [components/WordPages.tsx](components/WordPages.tsx) derives examples and counts from dictionary data. |
| Preferences | [lib/preferences.ts](lib/preferences.ts) handles spelling, theme, saved words and the last 20 searches. Settings apply to the current browser. Blocked storage makes saved changes temporary. |
| Performance | [lib/analytics.ts](lib/analytics.ts) can send opt-in same-origin timing reports. Search terms are omitted. Review distribution of cold and repeated searches separately when tuning the dictionary. |

A CI job can run the verification commands whenever code or content changes. For a dictionary update, generate the files in a branch, review the notices and data diff, run verification, then deploy the reviewed build. Keep scheduled generation separate from the public site. Never publish automatically generated definitions without a reliable source.

The initial sitemap has 88 URLs. It includes 46 word lists and 27 reviewed answer pages. Adding a featured answer requires an existing definition, a clue and relevant related words. Searches and empty results are local UI states without indexable result URLs. The archive and saved words use noindex. Unknown routes return 404.

The dictionary covers single words of 2–20 letters and selected proper names in crossword mode. Clue matches are suggestions from original clues, definitions and synonyms. The tool does not parse cryptic wordplay or solve multi-word answers as a single entry. Definitions are incomplete and may describe a different sense.

## Notices

Dictionary permissions and attribution are included in [SCOWL.txt](public/dictionary/SCOWL.txt) and [WordNet.txt](public/dictionary/WordNet.txt). Keep these files with any distributed build. Font and icon notices are in [public/licences](public/licences).
