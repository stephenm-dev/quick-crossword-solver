import { brand, domain, contactAddress } from "@/lib/brand";
import Link from "next/link";
import { adsEnabled } from "@/lib/advertising";
import { metricsEnabled } from "@/lib/analytics";
import { gaEnabled } from "@/lib/google-analytics";
import { ContactLink } from "./ContactLink";
import { PrivacySettings } from "./PrivacySettings";

const [local, host] = contactAddress(
  process.env.NEXT_PUBLIC_CONTACT_EMAIL || `hello@${domain}`,
).split("@");
const operator = process.env.NEXT_PUBLIC_SITE_OPERATOR || brand;
const hostingProvider =
  process.env.CF_PAGES_PREVIEW === "1" ? "Cloudflare Pages" : "Vercel";
const contact = <ContactLink local={local} host={host} />;

function OptionalServices() {
  return (
    <>
      {gaEnabled && (
        <>
          <p>
            Google Analytics 4 loads only if you agree. We use its reports to
            improve the site. Google receives the public page path, browser and
            device details, and your IP address to estimate your location. The
            path can name a published word or clue guide you visit. We leave out
            URL queries and skip the Saved Words and puzzle archive pages. If
            you arrive from Google, Bing or DuckDuckGo, we may record which
            search engine sent you.
          </p>
          <p>
            These reports show how people move between pages, use menus and
            change language or theme. We count searches by tool and group them
            by the approximate number of results, including zero. We also count
            actions such as copying or saving a word, using a hint or finishing
            a puzzle. We never send Google Analytics your search text, clues,
            letters, answers or the words you copy or save.
          </p>
          <p>
            Google Analytics sets first-party cookies on this site. The{" "}
            <code>_ga</code> cookie distinguishes visitors and{" "}
            <code>_ga_*</code> cookies keep track of visits. We set their
            lifetime to 90 days and disable advertising features. You can
            withdraw consent at any time in Privacy settings below. This stops
            further measurement. Read{" "}
            <a href="https://policies.google.com/technologies/partner-sites">
              how Google uses information from partner sites
            </a>
            .
          </p>
        </>
      )}
      {metricsEnabled ? (
        <p>
          If you agree, we measure loading speed, responsiveness and layout
          stability. We also receive the tool name, approximate search time and
          approximate counts of results and clue matches. When you allow
          advertising, your browser also reports which ad spaces filled and the
          time taken. Reports exclude search text. You can withdraw consent in
          Privacy settings.
        </p>
      ) : (
        <p>We do not collect separate reports on page or search speed.</p>
      )}
      {adsEnabled ? (
        <p>
          With permission, Google AdSense and the partners shown in the
          advertising consent panel may use your device information, cookies and
          page visits to serve and measure adverts. You can change your choices
          in that panel. Read{" "}
          <a href="https://policies.google.com/technologies/partner-sites">
            how Google uses data from partner sites
          </a>
          .
        </p>
      ) : (
        <p>
          Advertising is switched off. {brand} does not set advertising cookies.
        </p>
      )}
      <PrivacySettings />
    </>
  );
}

export function Information({
  slug,
}: {
  slug: "about" | "contact" | "privacy" | "cookies" | "terms";
}) {
  switch (slug) {
    case "about":
      return (
        <>
          <p>
            {brand} is a collection of word tools for anyone who gets stuck
            halfway through a crossword. It starts with British English, so a
            six-letter shade or hue might be COLOUR.
          </p>
          <h2>A little help with the last few squares</h2>
          <p>
            Start with just the letters you trust in the{" "}
            <Link href="/crossword-solver">crossword solver</Link>. If the clue
            suggests a jumble, try the{" "}
            <Link href="/anagram-solver">anagram solver</Link>. The{" "}
            <Link href="/word-finder">word finder</Link> lets you combine rules,
            such as a particular ending and letters to avoid.
          </p>
          <h2>How we suggest answers</h2>
          <p>
            Your browser looks for words that fit the pattern, then uses
            available clues and definitions to rank suggestions. A letter match
            alone can still be a useful lead. Our{" "}
            <Link href="/dictionary-sources">dictionary sources</Link> explain
            what the word list covers.
          </p>
          <h2>One clue a day</h2>
          <p>
            The <Link href="/daily-crossword">daily puzzle</Link> changes at
            midnight in London. Save a word or build a streak in your browser
            without creating an account.
          </p>
        </>
      );
    case "contact":
      return (
        <>
          <p>
            Email {contact} with a correction, a question or a suggestion for
            {brand}.
          </p>
          <h2>Suggest a word or report a clue</h2>
          <p>
            Include the word, its spelling and a reliable reference if you have
            one. For a daily puzzle, send the date and the part that seems
            wrong. Please leave out scans of published puzzles.
          </p>
          <h2>Report a problem with the site</h2>
          <p>
            Tell us which tool you used, what you tried and what happened. Your
            device and browser can help us reproduce a display or keyboard
            issue. Remove personal details from any screenshot.
          </p>
          <h2>Privacy enquiries</h2>
          <p>
            Use the same email address for a data request or complaint. Our{" "}
            <Link href="/privacy">privacy policy</Link> explains which
            information stays on your device.
          </p>
        </>
      );
    case "privacy":
      return (
        <>
          <p>
            {operator} is responsible for how this site handles personal
            information. Contact us at {contact} with questions, requests or
            complaints.
          </p>
          <h2>What stays on your device</h2>
          <p>
            The solvers compare your letters and clues with dictionary data in
            your browser. You do not need an account. This browser stores your
            recent and unfinished searches, saved words, preferences and puzzle
            records. Other people using the same browser profile may see them.
          </p>
          <p>
            Daily clues and examples come with built-in translations. For other
            clues and hints, some browsers offer on-device translation. If you
            choose Translate, your browser may download a language pack. The
            site does not send your clue to a translation service.
          </p>
          <p>
            See the <Link href="/cookies">cookie policy</Link> for details of
            local storage and how to clear it.
          </p>
          <h2>When you visit or contact us</h2>
          <p>
            {hostingProvider}, our hosting provider, receives technical details
            such as your IP address, browser, the page or file requested and the
            time. This includes word pages you open. We rely on our legitimate
            interest in running a reliable, secure site and investigating
            errors. Logs are needed only as long as necessary to diagnose
            problems and handle security incidents.
          </p>
          <p>
            If you email us, our email provider processes your address and
            message. We use them to respond and keep the correspondence while we
            handle your enquiry and any follow-up. We rely on our legitimate
            interest in helping visitors and on legal obligations for requests
            we must handle by law.
          </p>
          <h2>Optional services</h2>
          <OptionalServices />
          <h2>Your rights</h2>
          <p>
            Depending on the circumstances, you can ask us for a copy of your
            information, to correct or erase it, to restrict its use or to
            transfer it.{" "}
            <strong>
              You can object to use based on legitimate interests.
            </strong>{" "}
            You can withdraw consent at any time for future processing.
          </p>
          <p>
            To exercise your rights or make a complaint, email {contact}. If you
            remain concerned after contacting us, you can{" "}
            <a href="https://ico.org.uk/make-a-complaint/">
              complain to the Information Commissioner’s Office
            </a>
            .
          </p>
        </>
      );
    case "cookies":
      return (
        <>
          <p>
            {brand} uses local storage to remember your choices and puzzle
            progress. Local storage belongs to the browser on this device.
            Unlike a cookie, it is not automatically sent with each request for
            a page.
          </p>
          <h2>What the tools remember</h2>
          <ul>
            <li>
              Up to 20 recent searches, including the clue, pattern or filters
              you used, plus an unfinished search per tool when history is on.
            </li>
            <li>
              Words you save, your interface language, spelling preference, text
              size and colour theme.
            </li>
            <li>
              Progress on the daily clue, Mini Crossword and Weekly Challenge,
              including hints, attempts, streaks, achievements and statistics.
            </li>
            <li>The privacy choices you save here.</li>
          </ul>
          <h2>Optional offline download</h2>
          <p>
            Choose Aa and select Download for offline use to save a copy of the
            tools, puzzles, fonts and dictionaries in your browser’s cache. A
            service worker keeps these files up to date. When you send letters
            to the Anagram Solver offline, this tab uses session storage to
            carry the letters across and clears them on arrival. Choose Remove
            offline files in the same menu to delete the download and stop
            updates.
          </p>
          <h2>Advertising and analytics</h2>
          <OptionalServices />
          <h2>How to clear your data</h2>
          <p>
            Turn off recent searches in Privacy settings to clear your history
            and drafts. Local entries stay until replaced, removed or cleared by
            your browser. To remove everything, open your browser’s site data
            settings, find {brand} and delete its data. This also removes saved
            words and streaks. We cannot recover them.
          </p>
          <p>
            You can still search if you block local storage, though your choices
            may be lost when you leave. Read our{" "}
            <Link href="/privacy">privacy policy</Link> for information about
            site visits and email.
          </p>
        </>
      );
    case "terms":
      return (
        <>
          <p>
            {operator} provides this site for solving word puzzles, learning
            about words and practising crossword skills.
          </p>
          <h2>Using the tools</h2>
          <p>
            Use {brand} lawfully and avoid activity that disrupts other visitors
            or overwhelms the site. If you enter a competition, check the
            organiser’s rules about outside help before using a solver.
          </p>
          <h2>Checking answers</h2>
          <p>
            Word lists and clues can have gaps or errors. Check suggestions
            against the crossing letters and the setter’s meaning. We cannot
            guarantee that an answer will be accepted by a puzzle publisher or
            game.
          </p>
          <h2>Content and licences</h2>
          <p>
            The dictionary data comes with its own licence terms. See{" "}
            <Link href="/dictionary-sources">dictionary sources</Link> for
            credits and conditions before reusing it. Please{" "}
            <Link href="/contact">contact us</Link> before republishing original
            {brand} material beyond what the law permits.
          </p>
          <h2>Availability and saved data</h2>
          <p>
            Features and word lists may change. Keep a separate copy of
            important words, as browser data can be lost. Nothing in these terms
            limits your statutory rights or any liability that cannot legally be
            excluded.
          </p>
        </>
      );
  }
}
