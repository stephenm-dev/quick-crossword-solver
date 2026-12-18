# Optional services and launch checks

Search, saved words and daily puzzles work with every option on this page unset. No secrets should ever be put in a `NEXT_PUBLIC_` variable. Set public variables before building. Rebuild when they change.

## Owner and notices

Before publishing, set `NEXT_PUBLIC_SITE_URL` to the public HTTPS origin, `NEXT_PUBLIC_SITE_OPERATOR` to the operator’s legal name and `NEXT_PUBLIC_CONTACT_EMAIL` to a working mailbox. The fallback label “Quick Crossword Solver” and address “hello@quickcrosswordsolver.com” are placeholders. The contact page opens a visitor’s email app.

The English crossword solver offers a [suggestion draft](components/ClueSuggestion.tsx) when there are no results or only the letters match a clue search. A visitor can edit the clue, add an optional answer and copy the draft. A valid, explicitly configured `NEXT_PUBLIC_CONTACT_EMAIL` also enables **Open email draft**. Visitors decide whether to send it from their email app. Review [suggestions](CLUES.md#missed-clues) before using them.

Adapt `components/Information.tsx` to the actual operator, hosting and mail providers, retention periods, data transfers, complaints process and lawful bases. Check the notices and consent flows against the [ICO privacy notice guide](https://ico.org.uk/for-organisations/advice-for-small-organisations/privacy-notices-and-cookies/how-to-write-a-privacy-notice-and-what-goes-in-it) and [storage and access guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-we-comply-with-the-pecr-rules/). Assess which browser features qualify for an exception under the intended deployment. Recent search history, including the last unfinished search for each solver, starts enabled and can be switched off and cleared in Privacy settings. If explicit consent is required for this feature, change `rememberSearches` to require a saved “yes” and update its test and notice before launch. This implementation does not certify compliance.

## Advertising

Every placement is independent. An empty or malformed client or slot ID renders no ad markup. Configured slots reserve a fixed area with CSS before hydration, including while consent is pending or refused. The untouched build has no ad space or advertising requests.

| Public build variable              | Meaning                                       |
| ---------------------------------- | --------------------------------------------- |
| `NEXT_PUBLIC_ADSENSE_CLIENT`       | AdSense publisher ID, `ca-pub-` and 16 digits |
| `NEXT_PUBLIC_ADSENSE_BELOW_SOLVER` | Horizontal display slot ID, tablet and wider  |
| `NEXT_PUBLIC_ADSENSE_SIDEBAR`      | Desktop rectangle slot ID                     |
| `NEXT_PUBLIC_ADSENSE_IN_CONTENT`   | Slot ID for a break in long result lists      |
| `NEXT_PUBLIC_ADSENSE_MOBILE`       | Small-screen alternative to below-solver      |
| `NEXT_PUBLIC_ADSENSE_FOOTER`       | Footer display slot ID                        |

1. Set up the site and responsive display units in AdSense. Supply the 10-digit slot IDs you want. Publish the approved ads.txt record from the account. Keep Auto ads and overlays off. Check settings for ad size optimisation against the [responsive unit guidance](https://support.google.com/adsense/answer/9183363).
2. Install your [Google-certified consent management platform](https://support.google.com/adsense/answer/13554116?hl=en-GB) and configure its UK and other regional rules, Google vendor disclosures, TCF integration and withdrawal controls. Review the [ICO advertising guidance](https://ico.org.uk/for-organisations/direct-marketing-and-privacy-and-electronic-communications/guidance-on-the-use-of-storage-and-access-technologies/how-do-the-rules-apply-to-online-advertising). A Quick Crossword Solver setting alone cannot grant permission to load ads.
3. From a client component, subscribe to your platform’s final decision and each change, including changes across tabs. Pass the provider’s verified boolean for serving Google ads, and a function reopening the platform’s choices, to the following adapter. Treat missing or uncertain permission as denied. Keep the vendor’s actual consent signal available to Google.

   ```ts
   import { updateAdConsent } from "@/lib/advertising";

   function onAdvertisingDecision(allowed: boolean, reopenPanel: () => void) {
     updateAdConsent(allowed, reopenPanel);
   }
   ```

4. Make the callback available on every page. A grant lets visible slots load AdSense. Withdrawal after a grant reloads the document to stop an already loaded third-party script. Have your provider persist withdrawal before the callback. Detached ad units cannot delete cookies set by another domain, so use the provider’s documented revocation process.
5. Test with the provider’s test facilities and no live ad clicks. Check pending, denied and revoked consent, blocked scripts, navigation, rotation and narrow screens. Confirm no advertising request precedes consent, no ad covers controls and no layout shift occurs when ads load. Update notices for actual partners, storage durations and processing.

The [browser policy](lib/security.ts) allows a small set of advertising origins only when valid IDs are configured. Confirm the required script, frame, image and connection origins on a test deployment with your actual consent provider. Add only reviewed HTTPS origins to the relevant directives and rebuild. Check [the script policy](SECURITY.md#how-the-script-policy-works) when introducing new scripts.

## Search and page performance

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

Check the local controls with `node --import tsx --test tests/ai.test.ts tests/privacy.test.ts`. The tests use fake providers and never contact an advertising or AI service.
