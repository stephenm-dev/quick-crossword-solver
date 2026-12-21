import { expect, test } from "@playwright/test";

test("the clue index loads only the requested length and shows the matching WordNet sense", async ({
  page,
}) => {
  const files: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/dictionary/clues/")) files.push(path);
  });
  await page.goto("/crossword-clues");
  await page
    .getByRole("searchbox", { name: "Find a clue guide" })
    .fill("A small portable timepiece (5)");
  await expect(
    page.getByText("No guide matches.", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Search all clues" }).click();
  await expect(page).toHaveURL(/\/crossword-solver$/);
  await expect(page.getByLabel("Crossword clue")).toHaveValue(
    "A small portable timepiece (5)",
  );
  const first = page.locator(".word-row").first();
  await expect(first.locator(".match-word")).toHaveText("WATCH");
  await expect(first.locator(".evidence")).toContainText(
    "WordNet · Exact definition",
  );
  await expect(first.locator(".definition")).toHaveText(
    "a small portable timepiece",
  );
  expect(files).toEqual(["/dictionary/clues/5.json.gz"]);
  await page.locator(".history summary").click();
  await expect(page.locator(".history")).toContainText(
    "A small portable timepiece",
  );
});

test("clue guides count crossing letters across word boundaries", async ({
  page,
}) => {
  await page.goto("/crossword-clue/frozen-dessert");
  const answers = page.locator(".clue-matches .match-word");
  await expect(answers).toHaveText(["SORBET", "ICE CREAM"]);
  await page.getByRole("button", { name: "8 letters", exact: true }).click();
  const tiles = page
    .getByRole("group", { name: "Known letters" })
    .getByRole("textbox");
  await expect(tiles).toHaveCount(8);
  await tiles.first().fill("i");
  await tiles.nth(3).fill("x");
  await expect(answers).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Try the full solver" }),
  ).toBeVisible();
  await tiles.nth(3).fill("c");
  await expect(answers).toHaveText(["ICE CREAM"]);
  await expect(page.locator(".word-row")).toContainText("(3,5)");
  await page.getByRole("button", { name: "6 letters", exact: true }).click();
  await expect(tiles).toHaveCount(6);
  await expect(answers).toHaveText(["SORBET"]);
});

test("alternative clue URLs redirect permanently to the existing guides", async ({
  request,
}) => {
  for (const slug of ["shade-or-hue", "very-happy"]) {
    const response = await request.get("/crossword-clue/" + slug, {
      maxRedirects: 0,
    });
    expect(response.status()).toBe(308);
    const target = new URL(response.headers().location, response.url());
    expect(target.pathname).toBe("/clue/" + slug);
  }
});

test("garden bird guide compares five-letter answers and tests the crossing letters", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator('a[href="/crossword-clue/garden-bird"]').first().click();
  await expect(page).toHaveTitle(/Garden Bird Crossword Clue.*5 Letters/i);
  const guide = page.locator(".clue-matches");
  await guide.getByRole("button", { name: "5 letters", exact: true }).click();
  const answers = guide.locator(".match-word");
  await expect(answers).toHaveCount(2);
  await expect(guide.getByText("FINCH", { exact: true })).toBeVisible();
  await expect(guide.getByText("ROBIN", { exact: true })).toBeVisible();
  await guide.getByRole("button", { name: /Try.*\?O\?I\?/ }).click();
  await expect(answers).toHaveText(["ROBIN"]);
});
