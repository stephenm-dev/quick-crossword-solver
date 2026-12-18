import { expect, test } from "@playwright/test";

test("anagram examples and history respect the original word option", async ({
  page,
}) => {
  await page.goto("/anagram-solver");
  const option = page.getByRole("checkbox", { name: "Include original word" });
  const listen = page
    .locator(".examples")
    .getByRole("button", { name: "LISTEN" });
  const words = page.locator(".results .match-word");
  const original = words.filter({ hasText: /^LISTEN$/ });
  const filter = page.getByLabel("Filter by match type");
  await expect(option).not.toBeChecked();
  await listen.click();
  await expect(words.first()).toHaveText("SILENT");
  await expect(original).toHaveCount(0);
  await option.check();
  await listen.click();
  await expect(original).toBeVisible();
  await expect(
    page.locator(".word-row", { hasText: "LISTEN" }).locator(".tag"),
  ).toHaveText("Original word");
  await filter.selectOption("exact");
  await expect(words.filter({ hasText: "SILENT" })).toBeVisible();
  await expect(original).toHaveCount(0);
  await filter.selectOption("original");
  await expect(words).toHaveText(["LISTEN"]);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(option).not.toBeChecked();
  const history = page.locator(".history");
  await history.locator("summary").click();
  await history
    .getByRole("button", { name: "LISTEN · Include original word" })
    .click();
  await expect(option).toBeChecked();
  await expect(original).toBeVisible();
  await history.getByRole("button", { name: "LISTEN", exact: true }).click();
  await expect(option).not.toBeChecked();
  await expect(words.first()).toHaveText("SILENT");
});

test("the unscrambler preset can be changed and carries to translations and drafts", async ({
  page,
}) => {
  await page.goto("/word-unscrambler");
  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toHaveCount(0);
  const schemas = await page
    .locator('script[type="application/ld+json"]')
    .allTextContents();
  const trail = schemas
    .map((json) => JSON.parse(json))
    .find((schema) => schema["@type"] === "BreadcrumbList");
  expect(trail?.itemListElement).toMatchObject([
    { position: 1, name: "Home" },
    {
      position: 2,
      name: "Anagram Solver",
      item: expect.stringMatching(/\/anagram-solver$/),
    },
    {
      position: 3,
      name: "Word Unscrambler",
      item: expect.stringMatching(/\/word-unscrambler$/),
    },
  ]);
  const option = page.getByRole("checkbox", { name: "Include original word" });
  await expect(option).toBeChecked();
  await option.uncheck();
  await page.getByLabel("Scrambled letters").fill("listen");
  await page.getByRole("button", { name: "Find Anagrams" }).click();
  await expect(page.locator(".results .match-word").first()).toHaveText(
    "SILENT",
  );
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(option).toBeChecked();
  await page.locator(".language-button").click();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "繁體中文" })
    .click();
  await expect(page).toHaveURL(/\/zh-hant\/anagram-solver$/);
  await expect(
    page.getByRole("checkbox", { name: "包含原單字" }),
  ).toBeChecked();
  await page.locator("#rack").fill("listen");
  await page.goto("/anagram-solver");
  await page.getByRole("button", { name: "Continue solving" }).click();
  await expect(option).toBeChecked();
  await expect(page.getByLabel("Scrambled letters")).toHaveValue("LISTEN");
  await page.getByRole("button", { name: "Find Anagrams" }).click();
  await expect(
    page.locator(".results .match-word").filter({ hasText: /^LISTEN$/ }),
  ).toBeVisible();
});
