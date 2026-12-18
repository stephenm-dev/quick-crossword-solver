import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const results = (page: Page) => page.locator(".match-word");
async function openMenu(page: Page) {
  const menu = page.getByRole("button", { name: "Open menu" });
  if (await menu.isVisible()) await menu.click();
}
async function nav(page: Page, name: string) {
  await openMenu(page);
  const main = page.getByRole("navigation", { name: "Main" });
  const link = main.getByRole("link", { name, exact: true });
  if (!(await link.isVisible()))
    await main.getByRole("button", { name: "Word tools" }).click();
  await link.click();
}

async function changeTheme(page: Page, mode: "dark" | "light") {
  await openMenu(page);
  await page.getByRole("button", { name: `Switch to ${mode} mode` }).click();
  const close = page.getByRole("button", { name: "Close menu" });
  if (await close.isVisible()) await close.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", mode);
}

test("only the focused letter tile hides its question mark", async ({
  page,
}) => {
  await page.goto("/crossword-solver");
  const tiles = page
    .getByRole("group", { name: "Known letters" })
    .getByRole("textbox");
  const opacity = (index: number) =>
    tiles
      .nth(index)
      .evaluate((tile) => getComputedStyle(tile, "::placeholder").opacity);
  await expect(tiles.first()).toHaveAttribute("placeholder", "?");
  await tiles.first().click();
  expect(await opacity(0)).toBe("0");
  expect(await opacity(1)).toBe("1");
  await page.keyboard.press("ArrowRight");
  expect(await opacity(0)).toBe("1");
  expect(await opacity(1)).toBe("0");
});

test("pattern keyboard, clue, saving, clipboard and returning from history", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const tiles = page
    .getByRole("group", { name: "Known letters" })
    .getByRole("textbox");
  await tiles.first().click();
  await page.keyboard.type("c_l u?");
  await expect(tiles.nth(4)).toHaveValue("U");
  await page.keyboard.press("Backspace");
  await expect(tiles.nth(4)).toBeFocused();
  await expect(tiles.nth(4)).toHaveValue("");
  await page.keyboard.type("u");
  await page.keyboard.press("ArrowLeft");
  await expect(tiles.nth(4)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(tiles.last()).toBeFocused();
  await page.getByLabel("Crossword clue").fill("Shade or hue");
  await page.getByRole("button", { name: "Find Answers" }).click();
  await expect(results(page).first()).toHaveText("COLOUR");
  await expect(results(page).first().locator("mark")).toHaveCount(3);
  await expect(page.locator(".word-row").first()).toContainText("Clue match");
  await expect(page.locator(".word-row").last()).toContainText("Letters only");
  await page.getByRole("button", { name: "Edit search" }).click();
  await expect(page.getByLabel("Crossword clue")).toBeFocused();
  await page.getByRole("button", { name: "Copy COLOUR", exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toEqual("COLOUR");
  await page.getByRole("button", { name: "Save COLOUR", exact: true }).click();
  await nav(page, "Saved Words");
  await expect(
    page.getByRole("heading", { name: "Saved Words" }),
  ).toBeVisible();
  await expect(results(page)).toHaveText("COLOUR");
  await page.reload();
  await page.getByRole("button", { name: "Remove COLOUR" }).click();
  await expect(page.getByText(/Tap the bookmark/)).toBeVisible();
  await nav(page, "Crossword Solver");
  await page.getByText("Recent searches", { exact: true }).click();
  await page.locator(".history div button").first().click();
  await expect(results(page).first()).toHaveText("COLOUR");
});

test("paste resizes a pattern, reset, clue-only search, error and recovery", async ({
  page,
}) => {
  await page.goto("/crossword-solver/missing-letters");
  const tiles = page
    .getByRole("group", { name: "Known letters" })
    .getByRole("textbox");
  const submit = page.getByRole("button", { name: "Find Answers" });
  await tiles.first().evaluate((element) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", "A".repeat(1024));
    element.dispatchEvent(
      new ClipboardEvent("paste", { bubbles: true, clipboardData }),
    );
  });
  await expect(tiles).toHaveCount(6);
  await expect(tiles.first()).toHaveValue("");
  await tiles.first().evaluate((element) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData("text/plain", "a_?le");
    element.dispatchEvent(
      new ClipboardEvent("paste", { bubbles: true, clipboardData }),
    );
  });
  await expect(tiles).toHaveCount(5);
  await submit.click();
  await expect(
    page.getByRole("button", { name: "Save APPLE", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(tiles.first()).toHaveValue("");
  await page.getByRole("button", { name: "Increase answer length" }).click();
  await expect(tiles).toHaveCount(6);
  await page.getByLabel("Answer length", { exact: true }).selectOption("20");
  await expect(tiles).toHaveCount(20);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(tiles).toHaveCount(6);
  await submit.click();
  await expect(page.getByText(/Enter a clue, add/)).toBeVisible();
  await page.getByRole("button", { name: "Add a crossword clue" }).click();
  await page.getByLabel("Crossword clue").fill("Capital of France");
  await submit.click();
  await expect(results(page).first()).toHaveText("PARIS");
  await page.getByLabel("Crossword clue").fill("zzxqzyyy");
  await submit.click();
  await expect(page.getByText("No matches found")).toBeVisible();
  await expect(page).not.toHaveURL(/zzxqzyyy/);
});

test("anagrams separate exact and shorter results with sorting and pagination", async ({
  page,
}) => {
  await page.goto("/");
  await nav(page, "Anagram Solver");
  await page.getByLabel("Scrambled letters").fill("listen");
  await page.getByRole("button", { name: "Find Anagrams" }).click();
  await expect(results(page).first()).toHaveText("SILENT");
  for (const w of ["ENLIST", "TINSEL", "INLETS"])
    await expect(
      page.getByRole("button", { name: "Save " + w, exact: true }),
    ).toBeVisible();
  await page.getByLabel("Filter by match type").selectOption("shorter");
  await page.getByRole("button", { name: "Next results" }).click();
  await expect(page.getByText("Page 2 of", { exact: false })).toBeVisible();
  await page.getByLabel("Filter by word length").selectOption("3");
  await page.getByLabel("Sort results").selectOption("az");
  const words = await results(page).allTextContents();
  expect(words.length).toBeGreaterThan(2);
  expect(words.every((w) => w.length === 3)).toBeTruthy();
  expect(words).toEqual([...words].sort());
});

test("word finder combines required and optional letters with a wildcard and exclusions", async ({
  page,
}) => {
  await page.goto("/5-letter-words");
  await expect(
    page.getByRole("combobox", { name: "Word length", exact: true }),
  ).toHaveValue("5");
  await page.getByLabel("Starts with").fill("A");
  await page.getByLabel("Ends with").fill("E");
  await page.getByLabel("Contains in order").fill("PP");
  await page.getByLabel("Pattern", { exact: true }).fill("A???E");
  await page.getByLabel("Required letters").fill("AP");
  await page.getByLabel("Optional letters").fill("PEL");
  await page.getByLabel("Exclude letters").fill("T");
  await page.getByRole("button", { name: "Find Words", exact: true }).click();
  await expect(results(page)).toHaveText("APPLE");
  await page.getByLabel("Exclude letters").fill("L");
  await page.getByRole("button", { name: "Find Words", exact: true }).click();
  await expect(page.getByText("No matches found")).toBeVisible();
});

test("failed search can be retried and the dictionary only fetches the selected length", async ({
  page,
}) => {
  const paths: string[] = [];
  await page.route("**/dictionary/*.json", (route) => {
    paths.push(new URL(route.request().url()).pathname);
    if (paths.length === 1) return route.abort();
    return route.continue();
  });
  await page.goto("/");
  await page.getByRole("button", { name: /Shade or hue/ }).click();
  await expect(page.getByText(/dictionary could not load/)).toBeVisible();
  await page.getByRole("button", { name: "Find Answers" }).click();
  await expect(results(page).first()).toHaveText("COLOUR");
  expect(paths).toEqual(["/dictionary/6.json", "/dictionary/6.json"]);
});

test("preferences persist and apply to clue ranking", async ({ page }) => {
  await page.goto("/");
  await openMenu(page);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await page
    .locator('select[aria-label="English spelling"]:visible')
    .first()
    .selectOption("en-US");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.getByLabel("Crossword clue").fill("Shade or hue");
  await page.getByRole("button", { name: "Find Answers" }).click();
  await expect(results(page).first()).toHaveText("COLOR");
});

test("key pages fit the viewport and pass automated accessibility checks", async ({
  page,
}) => {
  test.setTimeout(90000);
  for (const url of [
    "/",
    "/daily-crossword",
    "/anagram-solver",
    "/word-finder",
    "/word/colour",
    "/words-containing/tion",
    "/tools",
    "/crossword-clues",
    "/crossword-solver/missing-letters",
    "/word-unscrambler",
    "/clue/very-happy",
    "/weekly-challenge",
    "/mini-crossword",
    "/privacy",
  ]) {
    const response = await page.goto(url);
    expect(response?.status(), url).toBe(200);
    await expect(page.locator("h1")).toHaveCount(1);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
      url,
    ).toBeLessThanOrEqual(0);
    if (url === "/") {
      const initialScan = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect.soft(initialScan.violations.map((v) => v.id)).toEqual([]);
      await changeTheme(page, "dark");
      await page.getByRole("button", { name: /Shade or hue/ }).click();
      await expect(results(page).first()).toHaveText("COLOUR");
    } else if (url === "/daily-crossword") {
      await changeTheme(page, "light");
    }
    const report = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect
      .soft(
        report.violations.map((v) => [
          v.id,
          v.nodes.slice(0, 3).map((n) => [n.target, n.failureSummary]),
        ]),
        url,
      )
      .toEqual([]);
  }
});

test("the solver survives disabled browser storage and the mobile menu closes with Escape", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", {
      get() {
        throw new DOMException("Access denied", "SecurityError");
      },
    });
  });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open menu" });
  if (await menu.isVisible()) {
    await menu.click();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
  }
  await page.getByRole("button", { name: /Shade or hue/ }).click();
  await expect(results(page).first()).toHaveText("COLOUR");
  await expect(
    page.getByText("Recent searches", { exact: true }),
  ).not.toBeVisible();
  await page.getByRole("button", { name: "Save COLOUR", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Remove COLOUR", exact: true }),
  ).toBeVisible();
});
