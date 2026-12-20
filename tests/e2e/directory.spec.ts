import { expect, test } from "@playwright/test";

test("the directory offers eight illustrated solvers and references without games", async ({
  page,
}) => {
  await page.goto("/tools");
  const directory = page.locator(".tool-directory");
  const cards = directory.locator(".directory-card");
  await expect(cards).toHaveCount(8);
  await expect(directory.getByText("Play and practise")).toHaveCount(0);
  for (const game of [
    "daily-crossword",
    "mini-crossword",
    "weekly-challenge",
  ]) {
    await expect(directory.locator(`a[href="/${game}"]`)).toHaveCount(0);
  }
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
  await expect(icons).toHaveCount(8);
  expect(
    await icons.evaluateAll(
      (art) => new Set(art.map((svg) => svg.innerHTML)).size,
    ),
  ).toBe(8);
  const guides = directory.getByRole("region", {
    name: "Guides and reference",
  });
  await expect(guides.getByRole("link")).toHaveCount(7);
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

test("clue guides filter crossings and link to the relevant word and back", async ({
  page,
}) => {
  await page.goto("/crossword-clue/english-city");
  const matches = page.locator(".clue-matches");
  await matches.getByRole("button", { name: "6 letters" }).click();
  const tiles = matches.getByRole("textbox");
  await tiles.nth(1).fill("X");
  await expect(matches.locator(".match-word")).toHaveText(["EXETER", "OXFORD"]);
  await tiles.last().fill("D");
  await expect(matches.locator(".match-word")).toHaveText(["OXFORD"]);
  await matches.getByRole("link", { name: "OXFORD" }).click();
  await expect(page).toHaveURL(/\/word\/oxford$/);
  const word = page.locator(".word-page");
  await expect(word).toContainText("CAMBRIDGE");
  await word.getByRole("link", { name: "English city" }).click();
  await expect(page).toHaveURL(/\/crossword-clue\/english-city$/);
  await expect(page.locator(".more")).toContainText("Scottish city");
});

test("clue examples fill editable tiles, reset and link to the answer", async ({
  page,
}) => {
  await page.goto("/crossword-clue/type-of-cheese");
  const guide = page.locator(".clue-matches");
  const words = guide.locator(".match-word");
  const tiles = guide.getByRole("textbox");
  const all = await words.allTextContents();
  expect(all).toContain("RICOTTA");
  const example = guide.getByRole("button", { name: "Try C??DD??" });
  await example.click();
  await expect(tiles).toHaveCount(7);
  await expect(tiles.first()).toHaveValue("C");
  await expect(tiles.nth(1)).toHaveValue("");
  await expect(words).toHaveText(["CHEDDAR"]);
  await tiles.first().fill("X");
  await expect(words).toHaveCount(0);
  await guide.getByRole("button", { name: "All lengths" }).click();
  await expect(tiles).toHaveCount(0);
  await expect(words).toHaveText(all);
  await expect(page).toHaveURL(/\/crossword-clue\/type-of-cheese$/);
  await example.click();
  await guide.getByRole("link", { name: "CHEDDAR" }).click();
  await expect(page).toHaveURL(/\/word\/cheddar$/);
  await expect(
    page.locator(".word-page").getByRole("link", { name: "Type of cheese" }),
  ).toHaveAttribute("href", "/crossword-clue/type-of-cheese");
});

test("standalone games have their own breadcrumbs outside Word tools", async ({
  page,
}) => {
  for (const path of ["/mini-crossword", "/weekly-challenge"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const schema = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const list = schema
      .map((json) => JSON.parse(json))
      .find((item) => item["@type"] === "BreadcrumbList");
    expect(
      list.itemListElement.map(
        ({ item }: { item: string }) => new URL(item).pathname,
      ),
    ).toEqual(["/", path]);
  }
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
