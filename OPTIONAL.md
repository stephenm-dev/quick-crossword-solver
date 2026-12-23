# Optional services and launch checks

Search, saved words and daily puzzles work with every option on this page unset. No secrets should ever be put in a `NEXT_PUBLIC_` variable. Set public variables before building. Rebuild when they change.

## Owner and notices

Before publishing, set `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin, `NEXT_PUBLIC_SITE_OPERATOR` to the operator’s legal name and `NEXT_PUBLIC_CONTACT_EMAIL` to a working mailbox. The fallback label “Quick Crossword Solver” and address “hello@quickcrosswordsolver.com” are placeholders. The contact page opens a visitor’s email app.

The English crossword solver offers a [suggestion draft](components/ClueSuggestion.tsx) when there are no results or only the letters match a clue search. A visitor can edit the clue, add an optional answer and copy the draft. A valid, explicitly configured `NEXT_PUBLIC_CONTACT_EMAIL` also enables **Open email draft**. Visitors decide whether to send it from their email app. Review [suggestions](CLUES.md#missed-clues) before using them.

Adapt `components/Information.tsx` to the actual operator, hosting and mail providers, retention periods, data transfers, complaints process and lawful bases. Check the notices and consent flows against the [ICO privacy notice guide](https://ico.org.uk/for-organisations/advice-for-small-organisations/privacy-notices-and-cookies/how-to-write-a-privacy-notice-and-what-goes-in-it) and [storage and access guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-we-comply-with-the-pecr-rules/). Assess which browser features qualify for an exception under the intended deployment. Recent search history, including the last unfinished search for each solver, starts enabled and can be switched off and cleared in Privacy settings. If explicit consent is required for this feature, change `rememberSearches` to require a saved “yes” and update its test and notice before launch. This implementation does not certify compliance.

## Google Analytics 4

1. Create a GA4 web stream for the public HTTPS site. Under **Admin → Data streams**, open that stream and turn off [Enhanced measurement](https://support.google.com/analytics/answer/9216061?hl=en). The app sends its own page views. Automatic history, search or form tracking could duplicate visits or collect extra data.
2. Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` to the stream’s measurement ID in production and redeploy. Leave it empty to disable the tag and consent prompt. Keep Google signals and ad personalisation off.
3. In a fresh browser profile, check the Network and Cookies panels before making a choice and after **Decline**. Expect no Google Analytics requests or cookies. Then opt in through **Privacy settings**, visit two tools and check [Realtime](https://support.google.com/analytics/answer/9271392?hl=en) for page views. Withdraw consent and confirm collection stops in open tabs.

After **Accept**, the [tag](lib/google-analytics.ts) reports public page views and selected actions. Google receives the page path, device and browser data, and network information. A path may identify a published word or clue guide. Search attribution can identify Google, Bing or DuckDuckGo from a recognised origin. The app excludes raw referrer URLs, URL queries, fragments, search terms, letters, returned words, copied text and puzzle answers. Saved Words and archive pages are excluded from both page and action reports.

The browser stores the decision under `cluefold.ga.v2`. A refusal under the earlier page-only notice (`cluefold.ga.v1`) still applies. A previous acceptance prompts a fresh choice before any collection. The site sets a 90-day lifetime for the first-party `_ga` and `_ga_*` cookies. Withdrawal disables the tag, clears these cookies where possible and reloads tabs running the tag. Analytics, local search history, first-party performance reports and ad consent have separate controls.

### Reading action reports

Use **Reports → Events** to compare actions and **Explore → Path exploration** to see how visits progress. The first page in a report is the first recorded after consent. People who decline or block the tag are missing from the counts. Events use the existing free GA4 web tag. No paid services, server collector or extra script are needed.

| Event | What it means | Event parameters |
| --- | --- | --- |
| `search_submitted` | A valid request reached a solver | `solver_tool`, `search_source` |
| `search_completed` | A response arrived, including searches with zero matches | `solver_tool`, `search_source`, `result_range` |
| `search_failed` | The worker or dictionary failed to return results | `solver_tool`, `search_source` |
| `results_filtered`, `results_sorted`, `results_paged` | Someone used a result list control | None |
| `word_saved`, `word_removed`, `word_copied` | A bookmark changed or copying succeeded | None |
| `puzzle_hint`, `puzzle_checked`, `puzzle_letter_revealed`, `puzzle_revealed` | Someone requested help, checked an entry or confirmed a reveal | `game` |
| `puzzle_completed`, `puzzle_shared` | A correct solve, or a successful share or result copy | `game` |
| `menu_selected` | A public tool, game or guide link was selected in the header | `menu_destination` |
| `language_changed`, `theme_changed` | Someone chose a new language or theme | `interface_language` or `colour_theme` |

To use the seven parameters as report breakdowns, check **Admin → Custom definitions** for existing entries. Register any missing parameters once as [event-scoped custom dimensions](https://support.google.com/analytics/answer/14239696?hl=en), spelling each parameter exactly as above. Events come from the site directly. Do not create duplicate events in Admin.

For the share of searches with no matches, divide completions with `result_range` set to `none` by all completions for that tool. The other ranges are `1-10` and `11+`. Counts are taken before filtering. Separate manual searches (`form`) from `example`, `history`, `suggestion` and `handoff` requests. Changing language can restore the current search without counting it again. Cancelled or superseded requests can leave a submission without an outcome. Revealing the entire daily answer never counts as solving it. A weekly completion requires all three rounds.

### Testing Analytics

Run `npm run test:e2e -- tests/e2e/analytics.spec.ts tests/e2e/ga-puzzles.spec.ts` with the same public IDs used for the build. These tests intercept Google requests. To test a local Pages production export, set `PAGES_PREVIEW=1` for this test command. Use test IDs for local builds and leave `VERIFY_LIVE_GA` unset. For a release check that sends one real homepage visit, explicitly set `VERIFY_LIVE_GA=1`, `PLAYWRIGHT_BASE_URL` to the live HTTPS origin and `NEXT_PUBLIC_GA_MEASUREMENT_ID` to the live ID, then run `npm run test:e2e -- --project=desktop -g "live GA4 collection"`.

## Prepare for AdSense review

1. Check the live contact address, operator details and notices. Test the navigation and solvers on mobile, check for broken links and review the guides for [useful original content](https://support.google.com/adsense/answer/7299563?hl=en). Confirm the hosting plan allows commercial use.
2. Add the public domain to **Sites** in AdSense. Set only `NEXT_PUBLIC_ADSENSE_CLIENT` for AdSense in production. Keep all five slot IDs empty and Auto ads off. Rebuild and deploy.
3. Check the homepage source for the `google-adsense-account` meta tag. Open [ads.txt](https://quickcrosswordsolver.com/ads.txt) and match its single seller line to the account. The tag uses the `ca-pub-` prefix and the file uses `pub-`. A missing or malformed client ID omits the tag and returns HTTP 404 for the file.
4. In AdSense, choose the [meta tag verification method](https://support.google.com/adsense/answer/12169212?hl=en) and select **Verify**. When the site is ready, select **Request review**. Leave ads off during the review.

## Enable adverts after approval

Every placement is independent. An empty or malformed client or slot ID renders no ad markup. Configured slots reserve a fixed area with CSS before hydration, including while consent is pending or refused. The untouched build has no ad space or advertising requests.

| Public build variable              | Meaning                                       |
| ---------------------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_ADSENSE_CLIENT`       | AdSense publisher ID, `ca-pub-` and 16 digits |
| `NEXT_PUBLIC_ADSENSE_BELOW_SOLVER` | Horizontal display slot ID, tablet and wider  |
| `NEXT_PUBLIC_ADSENSE_SIDEBAR`      | Desktop rectangle slot ID                     |
| `NEXT_PUBLIC_ADSENSE_IN_CONTENT`   | Slot ID for a break in long result lists      |
| `NEXT_PUBLIC_ADSENSE_MOBILE`       | Small-screen alternative to below-solver      |
| `NEXT_PUBLIC_ADSENSE_FOOTER`       | Footer display slot ID                        |

1. Create responsive display units in AdSense. Keep Auto ads and overlays off. Check settings for ad size optimisation against the [responsive unit guidance](https://support.google.com/adsense/answer/9183363).
2. Install your [Google-certified consent management platform](https://support.google.com/adsense/answer/13554116?hl=en-GB) and configure its UK and other regional rules, Google vendor disclosures, TCF integration and withdrawal controls. Review the [ICO advertising guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-the-rules-apply-to-online-advertising). A Quick Crossword Solver setting alone cannot grant permission to load ads.
3. From a client component, subscribe to your platform’s final decision and each change, including changes across tabs. Pass the provider’s verified boolean for serving Google ads, and a function reopening the platform’s choices, to the following adapter. Treat missing or uncertain permission as denied. Keep the vendor’s actual consent signal available to Google.

   ```ts
   import { updateAdConsent } from "@/lib/advertising";

   function onAdvertisingDecision(allowed: boolean, reopenPanel: () => void) {
     updateAdConsent(allowed, reopenPanel);
   }
   ```

4. Make the callback available on every page. A grant lets visible slots load AdSense. Withdrawal after a grant reloads the document to stop an already loaded third-party script. Have your provider persist withdrawal before the callback. Detached ad units cannot delete cookies set by another domain, so use the provider’s documented revocation process.
5. Configure the 10-digit IDs for the placements you want. Use the provider’s test facilities and never click live ads. Check pending, denied and revoked consent, blocked scripts, navigation, rotation and narrow screens. Confirm no advertising request precedes consent, no ad covers controls and no layout shift occurs when ads load. Update notices for actual partners, storage durations and processing.

The [browser policy](lib/security.ts) allows a small set of advertising origins only when valid IDs are configured. Confirm the required script, frame, image and connection origins on a test deployment with your actual consent provider. Add only reviewed HTTPS origins to the relevant directives and rebuild. Check [the script policy](SECURITY.md#how-the-script-policy-works) when introducing new scripts.

## First-party search and page performance

Set `NEXT_PUBLIC_SEARCH_METRICS_PATH` only after providing a same-origin collector such as `/metrics/search`. Empty or external paths disable reporting. Users opt in through Privacy settings and can withdraw at any time. Bump the consent key in `lib/analytics.ts` if purposes change.

The browser posts JSON like `{"mode":"crossword","ms":70,"results":"11+","clueMatches":"none"}` with no cookies, referrer or search text. The modes are `crossword`, `anagram` and `finder`. Durations are rounded to 10 ms and counts use `none`, `1-10` or `11+`. Only crossword searches with a clue include `clueMatches`. In this example, at least eleven answers fit the letters but none matched the clue. To measure how often a clue goes unmatched, divide events where `clueMatches` is `none` by all events that include this field.

The receiving host still sees normal connection data such as IP addresses. Validate each event against its schema, rate-limit requests and aggregate counts and latency percentiles without persisting raw requests. A monitoring job could flag changes in p95 time and empty result rates by tool. There is no hosted collector or ongoing reporting cost in the initial configuration.

The same opt-in covers Core Web Vitals. The allowed reports are `{"vital":"LCP","value":1820}`, `{"vital":"INP","value":130}` and `{"vital":"CLS","value":0.03}`. LCP and INP are rounded to 10 ms. CLS is unitless and rounded to two decimal places. The client discards raw entries, page URLs and identifiers. The opt-in storage key changed to `cluefold.analytics.v2` to request a fresh decision for these additional measurements.

If both advertising and performance sharing are enabled, a slot can also send `{"placement":"footer","state":"filled","ms":600}` once its ad status is known. Allowed values are the five placement names in [advertising.ts](lib/advertising.ts) and `filled` or `unfilled`. Timings use 100 ms increments from the slot request. There are no click or impression tracking handlers. Compare aggregate placement timings and fill rates with layout stability before enabling more slots. A slot that never reports a status produces no event.

## Future AI suggestions

`lib/ai.ts` provides a dependency-injected service. It has no endpoint and receives no normal searches. To experiment on the server, create **one** instance at module scope using a provider adapter returning an array of strings.

```ts
import { createClueService, type ClueProvider } from "@/lib/ai";

export function configureProvider(provider: ClueProvider) {
  return createClueService(provider, {
    dailyLimit: Number(process.env.CLUE_AI_DAILY_LIMIT ?? 0),
    cacheSize: 250,
    ttlMs: 3_600_000,
  });
}
```

A zero limit disables suggestions. Each instance coalesces simultaneous identical queries and caches results by normalised clue, pattern and locale. Cache entries live in memory and expire for reuse after the TTL. Expiry is checked on access and the oldest entry is evicted when full. Failed provider requests also consume quota. Limits reset at UTC midnight or cold start. The cache and counter are process-local, so they cannot enforce a global spending ceiling across serverless instances.

Before connecting a paid provider, add a shared atomic quota, provider-side cost limits, timeouts, abuse protection and a clear opt-in explaining what leaves the device. Keep keys on the server. Verify output against the dictionary, label suggestions separately and keep provider text out of dictionary definitions. Revisit privacy notices and cache retention before accepting real clues.

Check the local controls with `node --import tsx --test tests/ai.test.ts tests/privacy.test.ts tests/google-analytics.test.ts tests/ads-txt.test.ts`. These tests run without contacting the providers.
