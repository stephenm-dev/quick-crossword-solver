import { test, expect } from "@playwright/test";
import { addDays, puzzleFor } from "../../lib/daily";

const day = "2026-12-16";
const { answer, clue, hint } = puzzleFor(day);

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date(day + "T12:00:00Z"));
});

test("daily hint and progress persist, solved streak survives reload and result sharing is spoiler-free", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data: ShareData) => {
        sessionStorage.setItem("shared", data.text ?? "");
      },
    });
  });
  await page.goto("/");
  const card = page.locator(".daily-card");
  await expect(card.getByText(clue, { exact: false })).toBeVisible();
  await card.getByRole("button", { name: "Get hint" }).click();
  await expect(card.getByText(hint)).toBeVisible();
  await card.getByRole("button", { name: "Reveal letter" }).click();
  await expect(card.getByRole("textbox").first()).toHaveValue(answer[0]);
  await card.getByRole("link", { name: "Daily Puzzle", exact: true }).click();
  await expect(page).toHaveURL(/\/daily-crossword$/);
  await expect(card.getByText(hint)).toBeVisible();
  await expect(card.getByRole("textbox").first()).toHaveAttribute(
    "readonly",
    "",
  );
  await card.getByRole("button", { name: "Check answer" }).click();
  await expect(card.getByText("Fill in all the letters first.")).toBeVisible();
  await card.getByRole("textbox").nth(1).click();
  await page.keyboard.type("Z".repeat(answer.length - 1), { delay: 40 });
  await card.getByRole("button", { name: "Check answer" }).click();
  await expect(card.getByText(/Not quite/)).toBeVisible();
  await card.getByRole("textbox").nth(1).click();
  await page.keyboard.type(answer.slice(1), { delay: 40 });
  await card.getByRole("button", { name: "Check answer" }).click();
  await expect(card.getByText("Solved in 2 guesses!")).toBeVisible();
  await expect(card.getByText("1 day streak")).toBeVisible();
  await page.reload();
  await expect(card.getByText("1 day streak")).toBeVisible();
  await card.getByRole("button", { name: "Share result" }).click();
  const shared = await page.evaluate(() => sessionStorage.getItem("shared"));
  expect(shared).toContain("Quick Crossword Solver Daily Puzzle");
  expect(shared).toContain("2 guesses");
  expect(shared?.toUpperCase()).not.toContain(answer);
});

test("archive full answer requires confirmation and never awards a streak", async ({
  page,
}) => {
  await page.goto("/daily-crossword/archive");
  const yesterday = addDays(day, -1);
  const { clue: oldClue, answer: oldAnswer } = puzzleFor(yesterday);
  await page.locator(".daily-list").getByText(oldClue).click();
  await expect(page).toHaveURL(new RegExp("day=" + yesterday + "$"));
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await page.getByRole("button", { name: "Keep playing" }).click();
  await page.getByRole("button", { name: "Reveal answer" }).click();
  await page.getByRole("button", { name: "Show answer" }).click();
  await expect(
    page.locator(".daily-card").getByText("Answer revealed"),
  ).toBeVisible();
  await expect(
    page.locator(".daily-card").getByText("0 day streak"),
  ).toBeVisible();
  const letters = page.locator(".daily-card").getByRole("textbox");
  for (let i = 0; i < oldAnswer.length; i++) {
    await expect(letters.nth(i)).toHaveValue(oldAnswer[i]);
    await expect(letters.nth(i)).toBeDisabled();
  }
  await page.locator(".daily-nav").getByText("Puzzle archive").click();
  await expect(page.locator(".daily-list li").first()).toContainText(
    "Revealed",
  );
});
