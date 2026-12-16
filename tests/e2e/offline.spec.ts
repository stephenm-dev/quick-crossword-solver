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
  await page.goto("/crossword-solver", { waitUntil: "domcontentloaded" });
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
  await context.setOffline(false);
  await settings.click();
  await page.getByRole("button", { name: "Remove offline files" }).click();
  await expect(page.getByText("Offline files removed.")).toBeVisible();
  expect(await page.evaluate(() => caches.keys())).toEqual([]);
});
