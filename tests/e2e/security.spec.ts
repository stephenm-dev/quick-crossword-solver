import { expect, test } from "@playwright/test";

test.skip(
  !!process.env.PLAYWRIGHT_BASE_URL,
  "Checks the production build with integrations disabled",
);

test("production search stays on this site and runs without browser policy violations", async ({
  page,
  baseURL,
}) => {
  const errors: string[] = [];
  const origin = new URL(baseURL!).origin;
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("request", (req) => {
    const url = new URL(req.url());
    if (url.origin !== origin) errors.push(url.origin);
    if (url.pathname.startsWith("/dictionary/") && req.headers().referer)
      errors.push("Unexpected dictionary referrer");
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) =>
      console.error(event.effectiveDirective),
    );
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Shade or hue/i }).click();
  await expect(page.locator(".match-word").first()).toHaveText("COLOUR");
  await page.goto("/codeword-solver");
  await page.getByRole("button", { name: "1 2 2 3 4" }).click();
  await expect(page.getByRole("button", { name: "Use APPLE" })).toBeVisible();
  expect(errors).toEqual([]);
});
