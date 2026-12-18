import { expect, test } from "@playwright/test";

test("the directory offers eight illustrated solvers, separate games and references", async ({
  page,
}) => {
  await page.goto("/tools");
  const directory = page.locator(".tool-directory");
  const cards = directory.locator(".directory-card");
  await expect(cards).toHaveCount(11);
  const solvers = directory
    .getByRole("region", { name: /^(Main|Specialist) tools$/ })
    .getByRole("link");
  expect(
    await solvers.evaluateAll((links) =>
      links.map((link) => link.getAttribute("href")),
    ),
  ).toEqual([
    "/crossword-solver",
    "/anagram-solver",
    "/word-finder",
    "/cryptic-crossword-helper",
    "/synonym-finder",
    "/codeword-solver",
    "/word-wheel-solver",
    "/rhyming-dictionary",
  ]);
  const icons = cards.locator('svg[aria-hidden="true"]:first-child');
  await expect(icons).toHaveCount(11);
  expect(
    await icons.evaluateAll(
      (art) => new Set(art.map((svg) => svg.innerHTML)).size,
    ),
  ).toBe(11);
  const guides = directory.getByRole("region", {
    name: "Guides and reference",
  });
  await expect(
    guides.getByRole("link", { name: "Crossword Abbreviations" }),
  ).toHaveAttribute("href", "/crossword-abbreviations");
  await guides.getByRole("link", { name: "Crossword Clue Index" }).click();
  await expect(page.locator(".solver")).toHaveCount(0);
  const filter = page.getByRole("searchbox");
  await filter.fill("frozen");
  await expect(page.locator(".clue-directory a")).toHaveText([
    "Frozen dessert",
  ]);
  await page.locator(".clue-directory a").click();
  await expect(page.locator(".clue-matches")).toContainText("ICE CREAM");
});

test("a missing letter example uses the shared crossword search", async ({
  page,
}) => {
  await page.goto("/crossword-solver");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Missing Letter Finder" })
    .click();
  await expect(page.getByLabel("Crossword clue")).toHaveCount(0);
  await page.getByRole("button", { name: "A??LE", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Save APPLE", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Add a crossword clue" }).click();
  await expect(page.getByLabel("Crossword clue")).toBeFocused();
  await page.getByLabel("Crossword clue").fill("Orchard fruit");
  await page.getByRole("button", { name: "Find Answers" }).click();
  await expect(page.locator(".results .match-word").first()).toHaveText(
    "APPLE",
  );
});
