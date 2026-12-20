import { brand } from "@/lib/brand";
import { routePrefetch } from "@/lib/prefetch";
import localFont from "next/font/local";
import Link from "next/link";
import type { Metadata } from "next";
import { Navigation } from "@/components/Navigation";
import { PrivacySettings } from "@/components/PrivacySettings";
import { AnalyticsConsent } from "@/components/AnalyticsConsent";
import { GoogleAnalytics } from "@/components/GoogleAnalytics";
import { AdSlot } from "@/components/AdSlot";
import { Brand } from "@/components/Art";
import { site, coreLinks, lists, resources } from "@/lib/seo";
import { WebVitals } from "@/components/WebVitals";
import { metricsEnabled } from "@/lib/analytics";
import { gaEnabled } from "@/lib/google-analytics";
import { adsenseAccount } from "@/lib/advertising";
import { languageTag, pageLanguage, routeFor, tools } from "@/lib/i18n/locales";
import { dailyLabels } from "@/lib/i18n/daily-copy";
import { clueBank } from "@/lib/i18n/clue-bank";
import { getMessages } from "@/lib/i18n/messages";
import { TranslationProvider } from "@/components/i18n/Translation";
import { LanguageLinks } from "@/components/i18n/LanguagePicker";
import "../globals.css";
import "@/components/i18n/global.css";

const sans = localFont({
  src: "../../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  variable: "--dm",
  weight: "100 1000",
  display: "swap",
});
const serif = localFont({
  src: "../../node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-standard-normal.woff2",
  variable: "--source",
  weight: "200 900",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  metadataBase: site,
  other: adsenseAccount
    ? { "google-adsense-account": adsenseAccount }
    : undefined,
  icons: { apple: "/quick-crossword-solver-192.png" },
  title: `${brand} | Word Puzzle Tools`,
  description:
    "Find crossword answers, solve anagrams and play a daily puzzle with English word tools and instructions in ten languages.",
};

function FooterLinks({ title, links }: { title: string; links: string[][] }) {
  return (
    <div className="footer-links">
      <h2>{title}</h2>
      {links.map(([href, label]) => (
        <Link prefetch={false} key={href} href={href}>
          {label}
        </Link>
      ))}
    </div>
  );
}
export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug?: string[] }>;
}) {
  const { code, tool } = pageLanguage(
    "/" + ((await params).slug?.join("/") ?? ""),
  );
  const t = code === "en" ? undefined : getMessages(code);
  return (
    <html
      lang={code === "en" ? "en-GB" : languageTag(code)}
      dir={code === "ar" ? "rtl" : "ltr"}
      data-locale={code}
      className={sans.variable + " " + serif.variable}
      suppressHydrationWarning
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('cluefold.largeText')==='true')document.documentElement.dataset.large='true';if(localStorage.getItem('cluefold.theme')==='"dark"')document.documentElement.dataset.theme='dark'}catch{}`,
          }}
        />
        <TranslationProvider
          code={code}
          t={t}
          dayText={code === "en" ? undefined : dailyLabels[code]}
          clues={code === "en" || tool === "saved" ? undefined : clueBank(code)}
        >
          <noscript>
            <p className="wrap">
              {t?.noScript ??
                "Enable JavaScript for interactive word searches and puzzles. Word lists and guides are available below."}
            </p>
          </noscript>
          <a href="#main" className="skip">
            {t?.skip ?? "Skip to content"}
          </a>
          {metricsEnabled && <WebVitals />}
          {gaEnabled && <GoogleAnalytics />}
          <Navigation />
          <main id="main" className="wrap">
            {children}
          </main>
          {gaEnabled && <AnalyticsConsent />}
          <AdSlot placement="footer" />
          <footer className="footer">
            <div className="wrap">
              {t ? (
                <div className="local-footer">
                  <Brand href={routeFor(code, "crossword")} />
                  <div>
                    {tools.map((mode) => (
                      <Link
                        key={mode}
                        href={routeFor(code, mode)}
                        prefetch={false}
                      >
                        {t[mode]}
                      </Link>
                    ))}
                    <a href="/tools" hrefLang="en">
                      {t.englishTools}
                    </a>
                  </div>
                </div>
              ) : (
                <div className="footer-grid">
                  <div>
                    <Brand />
                    <p>
                      Crossword help and word puzzles
                      <br />
                      for every day.
                    </p>
                  </div>
                  <FooterLinks title="Puzzle tools" links={coreLinks} />
                  <FooterLinks title="Word lists" links={lists} />
                  <FooterLinks title="About the site" links={resources} />
                </div>
              )}
              <div className="language-links">
                <strong>{t?.otherLanguages ?? "Languages"}</strong>
                <LanguageLinks code={code} tool={tool} />
              </div>
              <div className="legal">
                <span>
                  © {new Date().getFullYear()} {brand}
                </span>
                <Link href="/privacy" hrefLang="en" prefetch={routePrefetch}>
                  {t?.privacy ?? "Privacy Policy"}
                </Link>
                <Link href="/cookies" hrefLang="en" prefetch={routePrefetch}>
                  {t?.cookies ?? "Cookie Policy"}
                </Link>
                <Link href="/terms" hrefLang="en" prefetch={routePrefetch}>
                  {t?.terms ?? "Terms of Use"}
                </Link>
                {t && (
                  <Link
                    href="/dictionary-sources"
                    hrefLang="en"
                    prefetch={routePrefetch}
                  >
                    {t.sources}
                  </Link>
                )}
                <PrivacySettings />
              </div>
            </div>
          </footer>
        </TranslationProvider>
      </body>
    </html>
  );
}
