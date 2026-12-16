import { test, expect } from "@playwright/test";
test("cryptic hints mark possible wordplay without revealing answers, then reuse the same letters", async ({
  page,
}) => {
  await page.goto("/cryptic-crossword-helper");
  await page.getByRole("button", { name: /Quiet, listen out/ }).click();
  await expect(
    page.locator(".marked-clue mark", { hasText: "out" }),
  ).toBeVisible();
  await expect(page.locator(".extra-output .match-word").first()).toBeHidden();
  await page.getByText(/Show possible answers/).click();
  await expect(page.locator(".extra-output .match-word").first()).toHaveText(
    "SILENT",
  );
  await page.getByLabel("Known letters", { exact: true }).fill("SI????");
  await page.getByRole("button", { name: "Get hints" }).click();
  await expect(page.getByText("Show possible answers (1)")).toBeVisible();
  await page.getByRole("link", { name: /Try LISTEN in/ }).click();
  await expect(page).toHaveURL(/\/anagram-solver$/);
  await expect(page.getByLabel("Scrambled letters")).toHaveValue("LISTEN");
});
test("abbreviations can be read in either direction", async ({ page }) => {
  await page.goto("/crossword-abbreviations");
  await page.getByRole("button", { name: "Doctor" }).click();
  await expect(page.locator(".extra-abbreviations dt")).toHaveCount(3);
  await page.getByRole("searchbox").fill("R");
  await expect(page.locator(".extra-abbreviations")).toContainText("river");
  await page.getByRole("button", { name: "Show all" }).click();
  await expect(page.getByRole("searchbox")).toHaveValue("");
});
test("a codeword answer updates the key for other words and conflicts are explained", async ({
  page,
}) => {
  await page.goto("/codeword-solver");
  await page.getByRole("button", { name: "1 2 2 3 4" }).click();
  await page.getByRole("button", { name: "Use APPLE" }).click();
  await expect(page.getByLabel("Known numbers and letters")).toHaveValue(
    "1=A, 2=P, 3=L, 4=E",
  );
  await page.getByLabel("Number sequence").fill("2 3 1 6 4");
  await page.getByRole("button", { name: "Find words", exact: true }).click();
  await expect(page.getByRole("button", { name: "Use PLANE" })).toBeVisible();
  await page.getByLabel("Known numbers and letters").fill("1=A 2=A");
  await page.getByRole("button", { name: "Find words", exact: true }).click();
  await expect(page.getByText(/Two numbers use A/)).toBeVisible();
});
test("a wheel tile can become the required centre letter", async ({ page }) => {
  await page.goto("/word-wheel-solver");
  await page.getByRole("button", { name: "PAINTER", exact: true }).click();
  await expect(page.locator(".extra-output .match-word").first()).toHaveText(
    "PAINTER",
  );
  await page.getByRole("button", { name: "Move A to the centre" }).click();
  await expect(page.getByLabel("Wheel letters")).toHaveValue("APINTER");
  await page.getByRole("button", { name: "Find words", exact: true }).click();
  await expect(page.locator(".extra-match").first()).toBeVisible();
  expect(
    (await page.locator(".extra-output .match-word").allTextContents()).every(
      (w) => w.includes("A"),
    ),
  ).toBe(true);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByLabel("Wheel letters")).toHaveValue("");
});
test("WordNet matches and sound-based rhymes can be filtered and saved", async ({
  page,
}) => {
  await page.goto("/synonym-finder");
  await page.getByRole("button", { name: "Quick", exact: true }).click();
  await expect(
    page.locator(".extra-match", { hasText: "SPEEDY" }),
  ).toContainText("WordNet");
  await page.goto("/rhyming-dictionary");
  await page.getByRole("button", { name: "Love", exact: true }).click();
  await page.getByLabel("Filter by word length").selectOption("4");
  await expect(page.locator(".extra-output .match-word")).toHaveText("DOVE");
  await page.getByRole("button", { name: "Save DOVE", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Remove DOVE", exact: true }),
  ).toBeVisible();
});
