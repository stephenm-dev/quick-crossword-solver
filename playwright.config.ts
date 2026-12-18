import { defineConfig } from "@playwright/test";
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3100";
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
        command: "npm start -- --hostname 127.0.0.1 --port 3100",
        url: baseURL,
        reuseExistingServer: false,
      },
});
