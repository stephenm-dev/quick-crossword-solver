import { expect, test } from "@playwright/test";
test("offline download works on a fresh navigation, including search workers", async ({
  page,
  context,
}) => {
  test.skip(
    !!process.env.PLAYWRIGHT_BASE_URL,
    "Requires the post-build service worker",
  );
  await page.goto("/");
  const online = await page.request.get("/crossword-solver");
  expect(online.ok()).toBe(true);
  expect(
    await page.evaluate(() =>
      navigator.serviceWorker.getRegistrations().then((r) => r.length),
    ),
  ).toBe(0);
  const settings = page.getByRole("button", {
    name: "Display and offline settings",
  });
  await settings.click();
  await page.getByRole("button", { name: "Download for offline use" }).click();
  await expect(page.locator(".reading-dialog [role=status]")).toHaveText(
    "Ready to use offline.",
    { timeout: 18000 },
  );
  await context.setOffline(true);
  const saved = await page.goto("/crossword-solver", {
    waitUntil: "domcontentloaded",
  });
  expect(saved?.fromServiceWorker()).toBe(true);
  for (const header of [
    "content-security-policy",
    "x-content-type-options",
    "x-frame-options",
    "referrer-policy",
    "permissions-policy",
  ]) {
    expect(online.headers()[header]).toBeTruthy();
    expect(saved?.headers()[header]).toBe(online.headers()[header]);
  }
  await page
    .getByLabel("Crossword clue")
    .fill("A small portable timepiece (5)");
  await page.getByRole("button", { name: "Find Answers" }).click();
  await expect(page.locator(".match-word").first()).toHaveText("WATCH");
  await expect(page.locator(".evidence").first()).toContainText("WordNet");
  await page.getByRole("button", { name: /Frozen dessert/ }).click();
  await expect(page.locator(".match-word").first()).toHaveText("ICE CREAM");
  await page
    .getByRole("link", { name: "Use crossings in Anagram Solver" })
    .click();
  await expect(
    page
      .getByRole("group", { name: "Anagram crossing letters" })
      .getByRole("textbox")
      .first(),
  ).toHaveValue("I");
  expect(
    await page.evaluate(() =>
      sessionStorage.getItem("cluefold.anagram-transfer"),
    ),
  ).toBeNull();
  await page.getByRole("button", { name: "LISTEN", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Save SILENT", exact: true }),
  ).toBeVisible();
  await page.goto("/es");
  await page.getByRole("button", { name: /Shade or hue/ }).click();
  await expect(page.locator(".match-word").first()).toHaveText("COLOUR");
  const traditional = await page.goto("/zh-hant");
  expect(traditional?.fromServiceWorker()).toBe(true);
  await expect(page.locator("h1")).toHaveText("填字解題助手");
  await expect(page.locator(".daily-translation")).toBeVisible();
  await expect(page.locator(".examples")).toContainText("色彩或色調");
  await page.goto("/anagram-solver");
  await context.setOffline(false);
  await settings.click();
  await page.getByRole("button", { name: "Remove offline files" }).click();
  await expect(page.getByText("Offline files removed.")).toBeVisible();
  expect(await page.evaluate(() => caches.keys())).toEqual([]);
});
