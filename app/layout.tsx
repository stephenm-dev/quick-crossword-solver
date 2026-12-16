import { brand } from "@/lib/brand";
import localFont from "next/font/local";
import Link from "next/link";
import type { Metadata } from "next";
import { Navigation } from "@/components/Navigation";
import { PrivacySettings } from "@/components/PrivacySettings";
import { AdSlot } from "@/components/AdSlot";
import { Brand } from "@/components/Art";
import { site, coreLinks, lists, resources } from "@/lib/seo";
import { WebVitals } from "@/components/WebVitals";
import { metricsEnabled } from "@/lib/analytics";
import "./globals.css";

const sans = localFont({
  src: "../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  variable: "--dm",
  weight: "100 1000",
  display: "swap",
});
const serif = localFont({
  src: "../node_modules/@fontsource-variable/source-serif-4/files/source-serif-4-latin-standard-normal.woff2",
  variable: "--source",
  weight: "200 900",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

export const metadata: Metadata = {
  metadataBase: site,
  icons: { apple: "/quick-crossword-solver-192.png" },
  title: {
    default: `${brand} | UK Word Tools`,
    template: `%s | ${brand}`,
  },
  description:
    "Find crossword answers, solve anagrams and play a daily puzzle with free British English word tools.",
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
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en-GB"
      className={sans.variable + " " + serif.variable}
      suppressHydrationWarning
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem('cluefold.largeText')==='true')document.documentElement.dataset.large='true';if(JSON.parse(localStorage.getItem('cluefold.theme'))==='dark')document.documentElement.dataset.theme='dark'}catch{}`,
          }}
        />
        <noscript>
          <p className="wrap">
            Enable JavaScript for interactive word searches and puzzles. Word
            lists and guides are available below.
          </p>
        </noscript>
        <a href="#main" className="skip">
          Skip to content
        </a>
        {metricsEnabled && <WebVitals />}
        <Navigation />
        <main id="main" className="wrap">
          {children}
        </main>
        <AdSlot placement="footer" />
        <footer className="footer">
          <div className="wrap">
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
            <div className="legal">
              <span>
                © {new Date().getFullYear()} {brand}
              </span>
              <Link href="/privacy">Privacy Policy</Link>
              <Link href="/cookies">Cookie Policy</Link>
              <Link href="/terms">Terms of Use</Link>
              <PrivacySettings />
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
