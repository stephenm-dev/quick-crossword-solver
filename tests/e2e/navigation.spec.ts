import { expect, test } from "@playwright/test";

test("the header keeps links apart and switches to full-width menu rows", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  const header = page.getByRole("banner");
  const menu = header.locator(".menu-icon");
  const main = header.getByRole("navigation", { name: "Main" });
  const saved = main.getByRole("link", { name: "Saved Words" });
  for (const width of [1366, 1151, 1150, 1024, 390, 320]) {
    await page.setViewportSize({ width, height: 740 });
    await expect(header.locator(".brand svg")).toBeVisible();
    await expect(header.locator(".language-button")).toBeVisible();
    if (width > 1150) {
      await expect(menu).toBeHidden();
      await expect(saved).toHaveAttribute("title", "Saved Words");
      const positions = await main
        .getByRole("link")
        .evaluateAll((links) =>
          links.map((link) => link.getBoundingClientRect().toJSON()),
        );
      expect(positions).toHaveLength(6);
      for (const [i, box] of positions.entries()) {
        expect(box.height).toBe(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
        if (i)
          expect(box.left - positions[i - 1].right).toBeGreaterThanOrEqual(20);
      }
    } else {
      await expect(main).toBeHidden();
      await expect(header.getByRole("button")).toHaveCount(2);
      await menu.click();
      await expect(menu).toHaveAttribute("aria-expanded", "true");
      await expect(saved.locator("span")).toBeVisible();
      const rows = await main
        .getByRole("link")
        .evaluateAll((links) =>
          links.map((link) => [link.clientWidth, link.clientHeight]),
        );
      expect(rows).toHaveLength(6);
      for (const [rowWidth, rowHeight] of rows) {
        expect(rowWidth).toBeGreaterThanOrEqual(280);
        expect(rowHeight).toBe(48);
      }
      await menu.click();
    }
  }
});

test("the compact menu supports keyboard, dialog, outside tap and resize", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 650 });
  await page.goto("/");
  const menu = page.locator(".menu-icon");
  const panel = page.locator("#navlinks");
  await menu.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    panel.getByRole("link", { name: "Crossword Solver" }),
  ).toBeFocused();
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
