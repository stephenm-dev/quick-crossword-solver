import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  // Wait until the header has mounted before sending keyboard input.
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
});

test("the header keeps links apart and switches to full-width menu rows", async ({
  page,
}) => {
  await page.evaluate(() => document.fonts.ready);
  const header = page.getByRole("banner");
  const menu = header.locator(".menu-icon");
  const main = header.getByRole("navigation", { name: "Main" });
  const saved = main.getByRole("link", { name: "Saved Words" });
  for (const width of [1366, 1280, 1279, 1151, 1150, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(header.locator(".brand svg")).toBeVisible();
    await expect(header.locator(".language-button")).toBeVisible();
    if (width > 1150) {
      await expect(menu).toBeHidden();
      await expect(saved).toHaveAttribute("title", "Saved Words");
      await expect(
        main.locator(
          ":is(a,button) > svg[aria-hidden=true]:first-child:visible",
        ),
      ).toHaveCount(3);
      const positions = await main
        .locator("a:visible, button:visible")
        .evaluateAll((links) =>
          links.map((link) => link.getBoundingClientRect().toJSON()),
        );
      expect(positions).toHaveLength(3);
      for (const [i, box] of positions.entries()) {
        expect(box.height).toBe(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
        if (i) {
          const gap = box.left - positions[i - 1].right;
          expect(gap).toBeGreaterThanOrEqual(20);
          expect(gap).toBeLessThanOrEqual(36);
        }
      }
      const navRight = await main.evaluate(
        (el) => el.getBoundingClientRect().right,
      );
      expect(positions[2].right).toBeCloseTo(navRight, 0);
    } else {
      await expect(main).toBeHidden();
      await expect(header.getByRole("button")).toHaveCount(2);
      await menu.click();
      await expect(menu).toHaveAttribute("aria-expanded", "true");
      await expect(
        main.getByRole("button", { name: "Word tools" }),
      ).toHaveAttribute("aria-expanded", "false");
      await expect(saved.locator("span")).toBeVisible();
      const rows = await main
        .locator("a:visible, button:visible")
        .evaluateAll((links) =>
          links.map((link) => [link.clientWidth, link.clientHeight]),
        );
      expect(rows).toHaveLength(3);
      for (const [rowWidth, rowHeight] of rows) {
        expect(rowWidth).toBeGreaterThanOrEqual(280);
        expect(rowHeight).toBe(48);
      }
      await menu.click();
    }
  }
});

test("the Word tools groups cover every directory entry exactly once", async ({
  page,
}) => {
  await page.goto("/tools");
  const expected = await page
    .locator(".tool-directory a")
    .evaluateAll((items) =>
      items.map((item) => item.getAttribute("href")).sort(),
    );
  expect(expected).toHaveLength(15);
  const menu = page.locator(".menu-icon");
  if (await menu.isVisible()) await menu.click();
  const tools = page.locator("#word-tools");
  await page.getByRole("button", { name: "Word tools" }).click();
  await expect(tools.getByRole("group")).toHaveCount(3);
  for (const category of ["Find words", "Crossword help", "Guides and lists"]) {
    const group = tools.getByRole("group", { name: category, exact: true });
    await expect(group.getByRole("link")).toHaveCount(5);
  }
  const actual = await tools
    .locator('[role="group"] a')
    .evaluateAll((items) =>
      items.map((item) => item.getAttribute("href")).sort(),
    );
  expect(actual).toEqual(expected);
  expect(new Set(actual).size).toBe(expected.length);
  const scan = await new AxeBuilder({ page })
    .include("header.mast")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(scan.violations.map((issue) => issue.id)).toEqual([]);
  await expect(tools.getByRole("link", { name: "All tools" })).toHaveAttribute(
    "href",
    "/tools",
  );
  await tools.getByRole("link", { name: "Cryptic Indicators" }).click();
  await expect(page).toHaveURL(/\/cryptic-crossword-indicators$/);
  await expect(tools).toBeHidden();
});

test("Word tools works with keyboard and pointer and closes after navigation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const main = page.getByRole("navigation", { name: "Main" });
  const toggle = main.getByRole("button", { name: "Word tools" });
  const tools = main.locator("#word-tools");
  const anagram = main.getByRole("link", { name: "Anagram Solver" });
  const finder = main.getByRole("link", { name: "Word Finder" });
  const crossword = main.getByRole("link", {
    name: "Crossword Solver",
    exact: true,
  });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(tools).toBeHidden();
  await expect(crossword).toHaveCount(0);
  await toggle.press("ArrowDown");
  await expect(anagram).toBeFocused();
  await expect(crossword).toHaveAttribute("href", "/crossword-solver");
  await expect(crossword).toHaveAttribute("aria-current", "page");
  await expect(
    tools
      .getByRole("group", { name: "Find words", exact: true })
      .getByRole("link"),
  ).toHaveText([
    "Anagram Solver",
    "Word Finder",
    "Word Wheel Solver",
    "Synonym Finder",
    "Rhyming Dictionary",
  ]);
  await expect(tools.locator("a > svg:visible")).toHaveCount(16);
  await page.keyboard.press("ArrowUp");
  await expect(main.getByRole("link", { name: "All tools" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(tools).toBeHidden();
  await toggle.press("Enter");
  await page.keyboard.press("Tab");
  await expect(anagram).toBeFocused();
  await page.getByRole("main").click({ position: { x: 5, y: 25 } });
  await expect(tools).toBeHidden();
  await toggle.click();
  await finder.click();
  await expect(page).toHaveURL(/\/word-finder$/);
  await expect(tools).toBeHidden();
  await toggle.click();
  await expect(finder).toHaveAttribute("aria-current", "page");
  await page.setViewportSize({ width: 390, height: 780 });
  await expect(page.locator('[aria-controls="word-tools"]')).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await page.getByRole("button", { name: "Open menu" }).click();
  await toggle.click();
  await expect(finder).toBeVisible();
  await expect(anagram).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(tools).toBeHidden();
  await page.keyboard.press("Escape");
  await expect(main).toBeHidden();
});

test("hover opens each dropdown and crossing to its items keeps it open", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 760 });
  const nav = page.getByRole("navigation", { name: "Main" });
  const tools = nav.getByRole("button", { name: "Word tools" });
  const games = nav.getByRole("button", { name: "Games" });
  await tools.hover();
  await expect(tools).toHaveAttribute("aria-expanded", "true");
  await nav.getByRole("link", { name: "Word Finder" }).hover();
  await expect(page.locator("#word-tools")).toBeVisible();
  await games.hover();
  await expect(games).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#word-tools")).toBeHidden();
  await nav.getByRole("link", { name: "Mini Crossword" }).hover();
  await expect(page.locator("#games")).toBeVisible();
  await page.getByRole("main").hover({ position: { x: 10, y: 40 } });
  await expect(page.locator("#games")).toBeHidden();
  await games.hover();
  await expect(page.locator("#games")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#games")).toBeHidden();
});

test("Games contains all three illustrated games and works by click, touch and keyboard", async ({
  page,
}) => {
  const menu = page.locator(".menu-icon");
  if (await menu.isVisible()) await menu.click();
  const nav = page.getByRole("navigation", { name: "Main" });
  const toggle = nav.getByRole("button", { name: "Games" });
  const panel = nav.locator("#games");
  await toggle.click();
  const links = panel.getByRole("link");
  await expect(links).toHaveCount(3);
  await expect(links.nth(0)).toHaveAccessibleName("Daily Puzzle");
  await expect(links.nth(1)).toHaveAccessibleName("Mini Crossword");
  await expect(links.nth(2)).toHaveAccessibleName("Weekly Challenge");
  await expect(panel.locator("a > svg:visible")).toHaveCount(3);
  expect(
    await links.evaluateAll((items) =>
      items.map((item) => item.getAttribute("href")),
    ),
  ).toEqual(["/daily-crossword", "/mini-crossword", "/weekly-challenge"]);
  await toggle.press("ArrowDown");
  await expect(links.first()).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await expect(panel).toBeHidden();
  await toggle.click();
  await links.nth(1).click();
  await expect(page).toHaveURL(/\/mini-crossword$/);
  await expect(page.locator("#games")).toBeHidden();
  await expect(page.locator("nav.crumbs")).toHaveCount(0);
});

test("the compact menu supports keyboard, dialog, outside tap and resize", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 650 });
  const menu = page.locator(".menu-icon");
  const panel = page.locator("#navlinks");
  await menu.press("Enter");
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Tab");
  await expect(panel.getByRole("button", { name: "Word tools" })).toBeFocused();
  const settings = panel.getByRole("button", {
    name: "Display and offline settings",
  });
  await settings.click();
  const dialog = page.getByRole("dialog", { name: "Display & offline" });
  await expect(dialog).toBeVisible();
  await page.getByLabel("Larger text").check();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(settings).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.click();
  await page.locator(".language-button").click();
  await expect(panel).toBeHidden();
  await page.keyboard.press("Escape");
  await menu.click();
  await page.setViewportSize({ width: 1366, height: 780 });
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await settings.click();
  await page.setViewportSize({ width: 740, height: 330 });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await menu.click();
  await panel.getByRole("link", { name: "Saved Words" }).click();
  await expect(page).toHaveURL(/\/saved-words$/);
  await expect(panel).toBeHidden();
});
