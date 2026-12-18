# Security of Quick Crossword Solver

## What the app protects

A normal search runs in a browser worker. The worker requests public dictionary files by length or collection. The app keeps the clue and letters out of the URL. The website has no accounts, public AI endpoint, form receiver or database server. The [clue builder](CLUES.md) uses SQLite locally. Keep `.clue-data/` out of the public directory and publish only the generated search files. Suggestions stay in the browser until a visitor copies them or opens an email draft.

| Risk | Protection |
| --- | --- |
| A page loads unexpected code or another site frames the solver | The [HTTP policy](lib/security.ts) blocks framing, plug-ins, base URL changes, native form submissions, inline event handlers and production string evaluation. The standard build restricts scripts and connections to the site. |
| An unexpected inline script appears after the build | The [production build step](scripts/secure-pages.mjs) adds a second policy before the first script in each static page. Only the expected inline code with matching SHA-256 hashes can run. |
| A broken or private download replaces the offline copy | The [offline worker](scripts/worker.js) only downloads listed public files, omits credentials, rejects redirects and checks response status, type, cache instructions and page security headers. It verifies the contents of dictionary files, bundles, fonts, stylesheets and static PNGs against build hashes. A failed installation keeps the working version. |
| Damaged browser data breaks puzzles or saved words | [Saved searches and bookmarks](lib/stored-searches.ts) and [daily progress](lib/daily.ts) are checked before use. Invalid entries are ignored. Valid words survive bad optional metadata. |
| Unusually large or malformed searches waste resources | Search code checks fields before parsing or loading data. The word wheel uses a fixed list of lengths. Dictionary requests stay on the same origin and reject redirects, partial responses and unexpected file types. |
| A configuration mistake exposes private information in public links | [Site settings](lib/brand.ts) reject credentials, paths, queries and fragments in the site origin. The contact link accepts a single plain email address. |

## Check a release

1. Use Node.js 24 with the committed lockfile. Run `npm ci`, `npm audit` and `npm run verify`. See [the browser setup](README.md#verify). Keep optional services disabled during these tests.
2. Build with **npm run build**. Running Next directly skips the page hashes and the offline manifest. A change in the HTML emitted by Next may require a review of the build script. The build fails if it sees an unrecognised inline script or layout.
3. Serve the production build over HTTPS. Redirect HTTP at the host. The production response requests one year of HTTPS enforcement for the current host. Use a dedicated origin for this app and keep user uploads and unrelated scripts on separate origins.
4. In the deployed site, check the HTTP headers and the early Content-Security-Policy meta tag. Try a crossword search and the offline download. Check that the console has no policy violations. Disable host or CDN features that rewrite inline JavaScript or inject scripts. A sign-in wall on a preview can block the anonymous offline download.
5. Check dependency alerts regularly and repeat verification after upgrades. Review changes to the lockfile, dictionary source checksums and built output. A clean audit only covers known package advisories.

## How the script policy works

Next.js [per-request nonces require dynamic rendering](https://nextjs.org/docs/app/guides/content-security-policy#static-vs-dynamic-rendering-with-csp). These pages stay static. The shared HTTP header allows the framework's inline bootstrap. The second policy in each production page narrows that permission to the hashes of that page's scripts. Browsers enforce [both policies together](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy#multiple_content_security_policies). A scanner that reads only HTTP headers can report `unsafe-inline`. Inline CSS remains permitted. The development server allows additional capabilities for hot reload and should stay private.

The [response tests](tests/e2e/headers.spec.ts) check the markup and headers served by the local production build, including the 404 page. The [browser tests](tests/e2e/security.spec.ts) check for policy violations during normal searches. If a new route needs dynamic rendering, give it its own script policy before publishing it. The static build step cannot cover runtime-generated HTML.

## What still depends on the operator

- Browser storage is readable by scripts running on the same origin and by anyone using the same browser profile. On shared devices, turn off search history and clear site data when finished. Saved statistics are local and editable.
- Every `NEXT_PUBLIC_` setting is public. Keep credentials out of these variables, source files, browser code and logs.
- Advertising, analytics and AI start disabled. Review [optional services](OPTIONAL.md) before enabling any of them. The ad configuration adds limited Google origins. Check the actual consent provider and vendor domains before launch. A permitted third-party script can access site storage.
- Protect hosting and repository accounts, restrict deployment permissions and review traffic and spending alerts. If a paid API is added, enforce server-side request limits, timeouts and a shared budget. The sample AI limit is per process.
