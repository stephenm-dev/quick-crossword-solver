import { expect, test, type Page } from "@playwright/test";

const tiles = (page: Page) =>
  page.getByRole("group", { name: "Known letters" }).getByRole("textbox");
const answers = (page: Page) =>
  page.getByRole("button", { name: "Find Answers" });
const first = (page: Page) => page.locator(".match-word").first();

test("split answers, saved phrases and one-letter hints", async ({ page }) => {
  await page.goto("/crossword-solver");
  const clue = page.getByLabel("Crossword clue");
  await clue.fill("Frozen dessert (3,5)");
  await expect(tiles(page)).toHaveCount(8);
  await expect(page.locator(".tile-group")).toHaveCount(2);
  await page.getByLabel("Hints only").check();
  await answers(page).click();
  await expect(page.locator(".masked-word")).toHaveText("___ _____");
  await expect(page.locator(".results")).not.toContainText("ICE CREAM");
  await page.getByRole("button", { name: "Reveal one letter" }).click();
  await expect(page.locator(".masked-word")).toHaveText("I__ _____");
  await page.getByRole("button", { name: "Show answers" }).click();
  await expect(first(page)).toHaveText("ICE CREAM");
  await page
    .getByRole("button", { name: "Save ICE CREAM", exact: true })
    .click();
  await page.getByLabel("Hints only").uncheck();
  await clue.fill("Spouse’s mother (6-2-3)");
  await expect(tiles(page)).toHaveCount(11);
  await answers(page).click();
  await expect(first(page)).toHaveText("MOTHER-IN-LAW");
  await page.goto("/saved-words");
  await expect(first(page)).toHaveText("ICE CREAM");
});
test("crossing conflicts preserve letters, offer a real fix and transfer to anagrams", async ({
  page,
}) => {
  await page.goto("/");
  await tiles(page).first().click();
  await page.keyboard.type("C?L?UZ");
  await page.getByLabel("Crossword clue").fill("Shade or hue (5)");
  await page.getByText("Keep my letters").click();
  await expect(tiles(page).first()).toHaveValue("C");
  await answers(page).click();
  await page.getByRole("button", { name: /Clear letter 6/ }).click();
  await expect(first(page)).toHaveText("COLOUR");
  await page
    .getByRole("link", { name: "Use crossings in Anagram Solver" })
    .click();
  const crossing = page
    .getByRole("group", { name: "Anagram crossing letters" })
    .getByRole("textbox");
  await expect(crossing.first()).toHaveValue("C");
  await expect(crossing.nth(4)).toHaveValue("U");
  await page.getByLabel("Scrambled letters").fill("OULOC?");
  await page.getByRole("button", { name: "Find Anagrams" }).click();
  await expect(first(page)).toHaveText("COLOUR");
  await expect(first(page).locator("mark")).toHaveText("R");
});
test("suggestions transfer anagram letters without using URL parameters", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByLabel("Crossword clue").fill("Quiet, listen out (6)");
  await answers(page).click();
  await page.getByRole("link", { name: /Try LISTEN as an anagram/ }).click();
  await expect(page).toHaveURL(/\/anagram-solver$/);
  await expect(page.getByLabel("Scrambled letters")).toHaveValue("LISTEN");
  await expect(
    page.getByRole("button", { name: "Save SILENT", exact: true }),
  ).toBeVisible();
});
test("an unfinished search resumes locally and is removed on opt-out", async ({
  page,
}) => {
  await page.goto("/");
  const clue = page.getByLabel("Crossword clue");
  await clue.fill("Frozen dessert");
  await page.getByRole("button", { name: "Split words" }).click();
  await page.getByLabel("Word lengths").fill("3,5");
  await expect(tiles(page)).toHaveCount(8);
  await page.reload();
  await page.getByRole("button", { name: "Continue solving" }).click();
  await expect(clue).toHaveValue("Frozen dessert");
  await expect(tiles(page)).toHaveCount(8);
  await page.getByRole("button", { name: "Privacy settings" }).click();
  await page.getByLabel("Remember recent searches").uncheck();
  await page.getByRole("button", { name: "Save preferences" }).click();
  await clue.fill("Another clue");
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Continue solving" }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(() => localStorage.getItem("cluefold.drafts")),
  ).toBeNull();
});
test("clue index and new word lists can be narrowed", async ({ page }) => {
  await page.goto("/clue/very-happy");
  await page.getByRole("button", { name: "9 letters", exact: true }).click();
  await tiles(page).first().fill("d");
  await expect(page.locator(".match-word")).toHaveText(["DELIGHTED"]);
  for (const [url, pattern] of [
    ["/words-with-double-letters", /(.)\1/],
    ["/words-without-vowels", /^[^AEIOU]+$/],
    ["/5-letter-words/starting-with/s", /^S....$/],
    ["/6-letter-words/ending-in/er", /^....ER$/],
  ] as const) {
    await page.goto(url);
    await page.getByRole("button", { name: "Find Words" }).click();
    const words = page.locator(".results .match-word");
    await expect(words).toHaveCount(10);
    for (const word of await words.allTextContents())
      expect(word).toMatch(pattern);
  }
});
test("larger type persists and the tools directory fits small screens", async ({
  page,
}) => {
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open menu" });
  if (await menu.isVisible()) await menu.click();
  await page
    .getByRole("button", { name: "Display and offline settings" })
    .click();
  await page.getByLabel("Larger text").check();
  await page.getByRole("button", { name: "Close display settings" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-large", "true");
  await page.setViewportSize({ width: 320, height: 700 });
  for (const url of [
    "/",
    "/tools",
    "/mini-crossword",
    "/clue/very-happy",
    "/anagram-solver",
  ]) {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
      url,
    ).toBeLessThanOrEqual(320);
  }
});
