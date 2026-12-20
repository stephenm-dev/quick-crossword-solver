import { defineConfig } from "@playwright/test";
const pages = process.env.PAGES_PREVIEW === "1";
if (pages && process.env.PLAYWRIGHT_BASE_URL)
  throw Error("Pages tests run on loopback only. Unset PLAYWRIGHT_BASE_URL.");
const baseURL = pages
  ? "http://127.0.0.1:8788"
  : process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3100";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 35_000,
  expect: { timeout: 9000 },
  workers: 3,
  use: {
    baseURL,
    trace: "retain-on-failure",
    channel: process.env.CHROME_CHANNEL || undefined,
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1366, height: 900 } } },
    {
      name: "phone",
      testIgnore: [
        "**/seo.spec.ts",
        "**/offline.spec.ts",
        "**/headers.spec.ts",
      ],
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: pages
          ? "npm run preview:pages"
          : "npm start -- --hostname 127.0.0.1 --port 3100",
        env: pages ? { WRANGLER_SEND_METRICS: "false" } : undefined,
        url: baseURL,
        reuseExistingServer: pages,
      },
});
