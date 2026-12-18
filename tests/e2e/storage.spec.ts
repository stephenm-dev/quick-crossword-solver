import { expect, test } from "@playwright/test";

test("damaged bookmark metadata does not block viewing or updating saved words", async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      "cluefold.saved",
      JSON.stringify([
        null,
        { word: "SILENT", match: "exact", blanks: {} },
        { word: "ICE CREAM", match: "clue" },
      ]),
    );
  });
  await page.goto("/saved-words");
  await expect(page.locator(".match-word")).toHaveText(["SILENT", "ICE CREAM"]);
  await page.getByRole("button", { name: "Remove ICE CREAM" }).click();
  await expect(page.locator(".match-word")).toHaveText(["SILENT"]);
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem("cluefold.saved")!),
    ),
  ).toEqual([{ word: "SILENT", match: "exact" }]);
});
