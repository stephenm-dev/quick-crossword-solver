import { test, expect } from "@playwright/test";
import { miniFor } from "../../lib/mini";
import { weeklyFor } from "../../lib/weekly";

const day = "2026-12-16";

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(day + "T12:00:00Z"));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) =>
        sessionStorage.setItem("score", data.text ?? ""),
    });
  });
});

test("mini crossword switches direction, checks crossings, persists and awards a badge", async ({
  page,
}) => {
  const { entries } = miniFor(day);
  await page.goto("/mini-crossword");
  const board = page.getByRole("group", { name: "Mini crossword grid" });
  const cells = board.getByRole("textbox");
  await expect(cells).toHaveCount(21);
  await cells.first().click();
  await page.keyboard.press("Space");
  await expect(page.locator("#current-mini-clue")).toContainText("1 Down");
  await page.keyboard.press("ArrowDown");
  await expect(cells.nth(5)).toBeFocused();
  await page.getByRole("button", { name: "Reveal letter" }).click();
  await expect(cells.nth(5)).toHaveValue(entries[3].answer[1]);
  await page.reload();
  await expect(cells.nth(5)).toHaveAttribute("readonly", "");
  await cells.first().click();
  await page.keyboard.type("Z");
  await page.getByRole("button", { name: "Check grid" }).click();
  await expect(cells.first()).toHaveAttribute("aria-invalid", "true");
  for (const { answer, clue } of entries) {
    await page
      .locator(".mini-lists")
      .getByRole("button", { name: new RegExp(clue.slice(0, 8)) })
      .click();
    await page.keyboard.insertText(answer);
  }
  await page.getByRole("button", { name: "Check grid" }).click();
  await expect(page.getByText("All six clues solved")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Share result" }).click();
  const score = await page.evaluate(() => sessionStorage.getItem("score"));
  expect(score).toContain("2 checks");
  for (const q of entries) expect(score?.toUpperCase()).not.toContain(q.answer);
  await page
    .getByRole("link", { name: "Achievements", exact: true })
    .first()
    .click();
  await expect(
    page.locator(".achievements li").filter({ hasText: "Grid finisher" }),
  ).toHaveAttribute("data-earned", "true");
});

test("weekly rounds save hints, explain wordplay and award a Hat-trick", async ({
  page,
}) => {
  await page.goto("/weekly-challenge");
  const rounds = weeklyFor(day);
  await page.getByRole("button", { name: "Get hint" }).click();
  await expect(page.getByText(rounds[0].hint)).toBeVisible();
  await page.reload();
  await expect(page.getByText(rounds[0].hint)).toBeVisible();
  for (const { title, answer } of rounds) {
    await page.getByRole("button", { name: new RegExp(title) }).click();
    await page.getByRole("textbox").first().click();
    await page.keyboard.type(answer);
    await page.getByRole("button", { name: "Check answer" }).click();
    await expect(page.getByText("Solved in 1 guess!")).toBeVisible();
  }
  await expect(page.getByText(rounds[2].explanation!)).toBeVisible();
  await expect(page.getByText("Weekly challenge complete!")).toBeVisible();
  await page.getByRole("button", { name: "Share result" }).click();
  const score = await page.evaluate(() => sessionStorage.getItem("score"));
  expect(score).toContain("🟪");
  for (const q of rounds) expect(score?.toUpperCase()).not.toContain(q.answer);
  await page.goto("/daily-crossword");
  await expect(
    page.locator(".achievements li").filter({ hasText: "Hat-trick" }),
  ).toHaveAttribute("data-earned", "true");
});
