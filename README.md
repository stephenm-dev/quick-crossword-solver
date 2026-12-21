# Quick Crossword Solver

Quick Crossword Solver helps people solve English crosswords, find anagrams and play a daily puzzle. The main tools have instructions and controls in ten languages. The Next.js App Router builds the public pages as static HTML. Matching runs in a browser worker against the bundled dictionary. A local SQLite database builds the clue files. The public site needs no database server, account, daily rebuild or paid API.

[Desktop preview](docs/desktop.png) · [Mobile preview](docs/mobile.png) · [Dictionary](DICTIONARY.md) · [Clue database](CLUES.md) · [Puzzles](DAILY.md) · [Specialist tools](TOOLS.md) · [Optional services](OPTIONAL.md) · [Security](SECURITY.md)

## Run locally

Use Node.js 24 and npm. The project includes the lockfile, the compiled dictionary, both local fonts via npm and the original SVG illustrations. From this directory run

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). For a production preview, stop the dev server, run `npm run build`, then run `npm start`. No environment variables are needed for a local preview. For custom settings, copy `.env.example` to `.env.local`, edit it and restart.

- Try **Shade or hue** with **C?L?U?**. COLOUR is the first British English match. Each space, underscore or question mark stands for one unknown letter. Pasting a whole pattern sets its length.
- To search a clue at every length, leave the tiles and length untouched. Click the number between minus and plus to select a particular length. Clear removes the letters. Reset restores the page’s starting values.
- Paste **Frozen dessert (3,5)** or **Spouse’s mother (6-2-3)** for grouped tiles. Split words also accepts manual lengths. If the clue length conflicts with a crossing, choose which to keep. Hints only lets you uncover the leading suggestion one letter at a time.
- In the [clue index](http://localhost:3000/crossword-clues), type **A small portable timepiece (5)** and select **Search all clues**. WATCH is matched by an additional WordNet definition. For a multi-word example, try **An act of betrayal (6,5)**.
- Try **LISTEN** in Anagram Solver. Exact rearrangements come first. Shorter words respect the supply of each letter. Use up to two question marks as blanks. Add crossing letters to hold known positions. Tick **Include original word** to see the original spelling. [Word Unscrambler](http://localhost:3000/word-unscrambler) opens this same solver with that option selected.
- In Word Finder, try a length of five, prefix **A**, suffix **E** and required letters **PP**. Adding optional letters restricts the search to your combined supply. You can also search for adjacent repeated letters or words without A, E, I, O or U.
- Open Daily Puzzle to reveal the whole answer, see statistics or play an archived date. The homepage offers a compact version of the same puzzle. Try the 5×5 Mini Crossword or the three rounds of Weekly Challenge from All tools.
- Open **All tools** for cryptic and abbreviation help, a codeword key, synonym and rhyme searches and a word wheel. See [example inputs and data limits](TOOLS.md).
- Choose **Aa** for larger text or the optional offline download. Enable recent searches in Privacy settings to resume unfinished searches across visits.

## Interface languages

The globe button switches between English, Spanish, French, German, Portuguese, Italian, Dutch, Russian, Arabic and Chinese. Choose 简体中文 at `/zh` for Simplified Chinese or 繁體中文 at `/zh-hant` for Traditional Chinese. It translates the main crossword solver, anagram solver, word finder, daily puzzle, saved words and settings. Daily clues and crossword examples show a translation alongside the original English. Search queries, definitions and answers stay in English. The spelling selector separately prioritises British or American spellings. Specialist tools, puzzle archives, guides and policy pages are in English.

English uses the existing paths. Each translated interface has a short prefix, such as `/es` or `/fr/anagram-solver`. A direct visit to the homepage remembers the last explicit choice on this browser. The site uses one dictionary, search history, saved word list and daily puzzle across languages. The [clue translations](lib/i18n/clues) ship with each translated tool, including the offline download. The site needs no translation key or cloud billing account.

Typing a published daily clue or example in English shows its translation automatically, even with a length such as `(3,5)`. For other English clues and hints, the [Translate control](components/i18n/ClueTranslation.tsx) appears when the browser offers the selected language pair through its [on-device Translator API](https://developer.chrome.com/docs/ai/translator-api). Choosing Translate can start a browser language pack download. There is no server fallback. A failed or unsupported translation leaves the original English text available. Machine translations may miss wordplay.

To add an interface, register the language and its tag in [locales.ts](lib/i18n/locales.ts), add a typed catalogue to [messages](lib/i18n/messages), register it in [messages.ts](lib/i18n/messages.ts), add the matching daily clue file to [clue-bank.ts](lib/i18n/clue-bank.ts) and fill in the matching entries in [fields.ts](lib/i18n/fields.ts), [results.ts](lib/i18n/results.ts), [daily-copy.ts](lib/i18n/daily-copy.ts) and [LocalPage.tsx](components/i18n/LocalPage.tsx). The catalogue determines the static routes, alternate links, sitemap entries and offline download. Check translations with a fluent reader before release. Run `npm run verify` and test narrow layouts, keyboard access and switching languages mid-search.

## Offline and installation

The production build creates the app manifest, icons and `public/sw.js`. Serve over HTTPS or localhost. Use **Aa → Download for offline use** once online and wait for the confirmation. This saves roughly 18 MB of public files for the tools, puzzles, clue index and dictionaries. Individual guides and word pages still require a connection. The optional browser install prompt and Add to Home Screen depend on the device. Installing and downloading are separate actions.

The service worker is registered only on request. A failed update keeps the working copy. The download checks file types, security headers and [integrity hashes](SECURITY.md). [The post-build script](scripts/offline.mjs) enumerates public routes, local assets and hashed worker bundles. Add new offline pages there and use `npm run build` on every release. Retain the generated worker in the deployed output. [The worker](scripts/worker.js) activates a new cache only after a successful download, ignores third-party requests and leaves advertising and analytics outside the cache. Use **Remove offline files** in the same menu to unregister it without erasing saved words. Browsers can evict cached files when space is low.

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
| `npm run clues:check` | Rebuild and compare all exported clues using Python and a verified WordNet archive. Run this after data changes. |
| `npm run daily:check` | Verify each dated puzzle collection against the local SQLite database, translations and Mini rotation. See [DAILY.md](DAILY.md). |
| `npm audit` | Known advisories in the locked npm dependency tree |
| `npm run build` | Static HTML, per-page script policies and integrity hashes for offline files |
| `npm run test:e2e` | Production browser journeys, error recovery, privacy, keyboard controls, responsive layouts, axe and the sitemap |
| `npm run verify` | Type checks, unit tests, production build and browser tests. Run the online dependency audit separately. |
| `npm run format` | Format application and test code with Prettier |

For a development check against an existing server, run `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npm run test:e2e`. The SEO, HTTP header and offline tests run on desktop. Offline, HTTP header and production script policy checks require a production build and are skipped on an external test URL. The remaining tests cover desktop and phone layouts. Automated accessibility checks cover a subset of WCAG. Include real-device keyboard, zoom, VoiceOver and TalkBack checks when changing controls.

## Test Cloudflare Pages locally

Run the following commands in a separate checkout if you also have `next start` running. Both builds use the `.next` directory. The Pages build writes an independent static site to `out/`. It needs no Cloudflare login, API token, payment method or DNS change.

```sh
npm run build:pages
WRANGLER_SEND_METRICS=false npm run preview:pages
```

Visit [the local Pages preview](http://127.0.0.1:8788). The first run uses npm to fetch the pinned Wrangler CLI. It serves the files on your own computer. No Pages Functions, remote data stores or tunnels are needed. Stop it with Ctrl+C.

Run the desktop and mobile checks with `PAGES_PREVIEW=1 CHROME_CHANNEL=chrome npm run test:e2e`. Omit `CHROME_CHANNEL=chrome` to use Playwright's Chromium. The tests reuse the local preview or start it automatically. Leave `PLAYWRIGHT_BASE_URL` unset. The preview suite refuses external targets.

[The preview build](scripts/pages-preview.ts) disables ads, Analytics and search metrics, keeps canonical URLs and sitemap entries on the live domain, and sends `X-Robots-Tag: noindex`. The export includes redirect rules, security headers, per-page script hashes and an offline worker built from the exported assets. It checks the [Pages Free file limits](https://developers.cloudflare.com/pages/platform/limits/). Keep the complete export, including the Next.js navigation files. Use `npm run build` to restore a standard build before running `npm start`.

## Cloudflare Pages test site

Use the free Pages Git integration for `stephenm-dev/quick-crossword-solver`. Set the Pages production branch to `codex/cloudflare-pages-test`, disable builds for other branches, choose no framework preset, and run `npm run build:pages` from the repository root with output directory `out`. Use Node 24 as specified by `.nvmrc`. Keep development dependencies installed for the build.

Use only the automatically assigned `pages.dev` address for the test project. Leave custom domains, Functions, production credentials and paid services off that project.

The Pages build sets `NEXT_PUBLIC_PAGES_PREVIEW` internally. The homepage and main solver links wait until navigation to fetch other pages. After the page loads, supported browsers can prepare the search worker during idle time. Data Saver skips this step. The dictionary and clue files are fetched only when a search needs them. The standard Next.js build keeps its default link and worker behaviour.

## Cloudflare Pages production

Use a separate Git project for `codex/cloudflare-pages-production`. Choose no framework preset, Node 24, the repository root, `npm run build:pages:production` and output directory `out`. Disable preview branch builds. Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` and `NEXT_PUBLIC_ADSENSE_CLIENT` in the production build environment. For local production checks, export these two variables in the shell before running the build. The build validates the public IDs and fails if verification, indexing or script policies are missing.

The production site uses the existing domain and sitemap. The Pages hostnames are excluded from indexing and Analytics. GA4 waits for visitor consent. The publisher tag and `ads.txt` stay available during AdSense review. The build disables ad units until a separate release integrates consent and approved ad placements. The site uses static hosting only.

After a release run `node scripts/check-pages-production.mjs https://quickcrosswordsolver.com`. Check that `www` redirects to the apex with the original path and query. Keep email and Search Console DNS records intact.

For rollback, first check the previous healthy deployment in Pages. If the host itself is unavailable, verify the Vercel backup is ready, restore its original DNS-only web records and check HTTPS, redirects and verification files again. Vercel tracks `main` independently. It does not automatically follow the Pages production branch. Keep commercial ads off on Hobby.

## Vercel backup

1. Confirm the public domain and mailbox. **quickcrosswordsolver.com, hello@quickcrosswordsolver.com and the operator name Quick Crossword Solver are examples.** Set `NEXT_PUBLIC_SITE_URL` to the final HTTPS origin without a path, `NEXT_PUBLIC_CONTACT_EMAIL` to a working address and `NEXT_PUBLIC_SITE_OPERATOR` to the actual operator. Contact opens a mail application. Review the notices in [Information.tsx](components/Information.tsx) against the real hosting, email and data arrangements.
2. Put the source, lockfile, data, public dictionary and notices in a Git repository. Keep private environment files out of Git. Import the repository as a [Next.js project on Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) with this directory as its root. Choose a hosting plan appropriate for commercial use and check its transfer allowance.
3. Select Node.js 24, keep the Next.js output defaults and build with `npm run build`. Add the public settings in [Vercel environment variables](https://vercel.com/docs/environment-variables) before building. Redeploy after changes. Keep preview deployments private or excluded from indexing. Follow the [release security checks](SECURITY.md#check-a-release) to preserve browser protections and offline support.
4. Verify the preview. Test a complete crossword search, the puzzle, saved words, a small mobile viewport and failure recovery. Check that `/dictionary/6.json` loads, that `/dictionary/clues/5.json.gz` serves a gzip file and that canonical URLs, `/robots.txt` and `/sitemap.xml` use the intended public origin.
5. Attach the verified domain and redirect alternate hostnames to it. After launch, submit the canonical sitemap to Google Search Console. Check indexing, Core Web Vitals, transfer and field search timings over time. Search visibility and ad revenue are not guaranteed.

**Advertising, analytics and AI are off by default.** Follow [OPTIONAL.md](OPTIONAL.md) before enabling anything. It covers the five ad placements, consent management integration, existing data controls, optional anonymous timing reports and the future clue provider. Confirm the legal notices and consent implementation before serving ads. No ad IDs, consent provider, mail server or analytics backend are bundled.

## Architecture and maintenance

| Area | Where to work |
| --- | --- |
| Layout and controls | [app/globals.css](app/globals.css), [components/Solver.tsx](components/Solver.tsx), [components/LetterTiles.tsx](components/LetterTiles.tsx), [components/Results.tsx](components/Results.tsx) |
| Word matching | [lib/engine.ts](lib/engine.ts) and [lib/search.worker.ts](lib/search.worker.ts) load only possible word lengths, then cache positional and anagram indexes. A broad clue search may load all 19 files. A separate phrase index is loaded for grouped lengths or exact phrase clues. [The additional meaning index](lib/clue-index.ts) loads compressed files for the relevant lengths on clue searches only. |
| Dictionary updates | [DICTIONARY.md](DICTIONARY.md) describes the source checksums, permissions, word and definition extensions and the optional `npm run dictionary` rebuild. A normal application build uses the files already in the project. |
| New clues | Add original entries to [the clue packs](data/clue-packs). Run `npm run clues` to rebuild `.clue-data/crossword.sqlite3` and the static exports. [CLUES.md](CLUES.md) covers source references, validation, updates and user suggestions. |
| Daily puzzles | [DAILY.md](DAILY.md) explains the 1,119-day rotation from 19 December 2026, 373 Mini grids, 52 weekly challenges, Europe/London rotation, local achievements, 90-day archive and how to generate future editions from SQLite without changing previous dates. |
| SEO | [lib/catalogue.ts](lib/catalogue.ts) with [lib/directory.ts](lib/directory.ts) drives the allowed static routes. [app/sitemap.ts](app/sitemap.ts) uses the same set, excluding personal views. [components/WordPages.tsx](components/WordPages.tsx) derives examples and counts from dictionary data. |
| Preferences | [lib/preferences.ts](lib/preferences.ts) handles spelling, theme, text size, saved words, drafts and the last 20 searches. Disabling history clears drafts too. Existing browser storage keys are retained for compatibility. Settings and saved data are local to the current browser and site origin. Blocked storage makes saved changes temporary. |
| Performance | [lib/analytics.ts](lib/analytics.ts) can send opt-in same-origin timing reports. Search terms are omitted. Review distribution of cold and repeated searches separately when tuning the dictionary. |

A CI job can run the verification commands whenever code or content changes. For a dictionary update, generate the files in a branch, review the notices and data diff, run verification, then deploy the reviewed build. Keep scheduled generation separate from the public site. Never publish automatically generated definitions without a reliable source.

The sitemap has 212 URLs, including 40 translated tool pages, 53 word lists, 53 clue guides and 38 reviewed word pages. Each guide includes an editable crossing pattern. Adding a featured answer requires an existing definition, a clue and relevant related words. Searches and empty results are local UI states without indexable result URLs. The archive and saved words use noindex. Unknown routes return 404.

The dictionary has 115,417 word forms of 2–20 letters, 3,503 additional crossword names and 21,017 phrase entries. Enter the group lengths to search the full phrase index. Without a printed length, phrase suggestions use exact project clues or additional WordNet meanings. [The generated counts](data/generated/clue-stats.json) distinguish project wording from automatically filtered definitions and count each distinct clue only once. The separate cryptic helper recognises common wordplay and suggests candidates. Check the definition and crossings before accepting any suggestion. Definitions are incomplete and may describe a different sense.

## Private weekly SEO report

Run `npm run seo:report` with Node 24 and Python 3.9 or newer. Open `~/Quick Crossword Solver SEO/Reports/Latest.html`. The script also saves one dated copy per day. It only fetches public pages on the live site, with up to four requests at a time. It checks the sitemap, crawl rules, HTTP responses, indexing directives, canonical links, page titles, descriptions and internal destinations. It does not run JavaScript, send analytics, check external links or request indexing. Google Search Console has the actual index status.

To include search performance, open the [Search Console performance report](https://search.google.com/search-console/performance/search-analytics?resource_id=sc-domain%3Aquickcrosswordsolver.com), choose one date range and filter to the UK if desired. Choose **Export → Download CSV** in English or Traditional Chinese and save the unopened ZIP in `~/Quick Crossword Solver SEO/Imports/`. Each run reads the most recently modified ZIP, identifies the date range and warns when the data is over ten days old. You can also run `npm run seo:report -- --export "/path/to/export.zip"` for a single run. The report works without an export. Keep these files outside Git and the public website.

Review the top queries with at least ten impressions and a click-through rate below 2%, pages averaging positions 5–20, and clue queries with a missing answer length. These are editorial leads. Verify the meaning, spelling and length against reliable sources and check for existing synonyms before publishing anything. The script uses the live guides' structured data. It never writes to the website or changes its search settings.

On macOS, `npm run seo:schedule -- install` registers a user LaunchAgent for Mondays at 09:00 local time. A local copy of the scripts runs from `~/Library/Application Support/Quick Crossword Solver/SEO/` with the Python and Node paths in use at installation. Sign in to the Mac and keep those runtimes installed. Reinstall after changing these scripts or removing the installed Node or Python version. Use `npm run seo:schedule -- status` to check registration and `npm run seo:schedule -- remove` to stop scheduling. Logs stay with the local script copy. Reports and imports remain on disk until you delete them. No cloud scheduler, AI service, account credentials or paid APIs are required.

Run `npm test` for the crawler tests and `npm run seo:test` for export, safety, reporting and scheduling checks.

## Notices

Dictionary permissions and attribution are included in [SCOWL.txt](public/dictionary/SCOWL.txt), [WordNet.txt](public/dictionary/WordNet.txt) and [CMUdict.txt](public/extra/CMUdict.txt). Keep these files with any distributed build. Font and icon notices are in [public/licences](public/licences).
