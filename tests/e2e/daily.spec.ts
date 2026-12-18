import { test, expect } from "@playwright/test";
import { addDays, puzzleFor } from "../../lib/daily";
import { clueBank } from "../../lib/i18n/clue-bank";
import { getMessages } from "../../lib/i18n/messages";
import { editions } from "../../lib/puzzles";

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

  await page.goto("/");
  await expect(
    card.getByRole("button", { name: "Share result" }),
  ).toBeVisible();
  await expect(card.locator('a[href="/daily-crossword/archive"]')).toHaveCount(
    0,
  );
});

test("the new edition preserves yesterday’s solve and continues the streak in Traditional Chinese", async ({
  page,
}) => {
  const today = "2026-12-19";
  const yesterday = addDays(today, -1);
  const previous = puzzleFor(yesterday);
  const current = puzzleFor(today);
  const edition = editions.find(({ from }) => from === today);
  expect(edition?.entries[0][0]).toBe(current.answer);
  const labels = getMessages("zh-hant");
  const translation = clueBank("zh-hant")[current.clue.toLowerCase()];
  expect(translation).toMatch(/\p{Script=Han}/u);

  await page.clock.setFixedTime(new Date(yesterday + "T12:00:00Z"));
  await page.goto("/daily-crossword");
  const card = page.locator(".daily-card");
  const tiles = card.getByRole("textbox");
  const streak = card.locator(".daily-foot a");
  await expect(card.locator(".daily-clue")).toContainText(previous.clue);
  await tiles.first().fill(previous.answer);
  await card.getByRole("button", { name: "Check answer" }).click();
  await expect(streak).toHaveText("1 day streak");

  await page.clock.setFixedTime(new Date(today + "T12:00:00Z"));
  await page.goto("/zh-hant/daily-crossword");
  await expect(card.locator(".daily-clue")).toContainText(current.clue);
  await expect(card.locator(".daily-translation")).toHaveText(translation);
  await expect(streak).toHaveText("1 " + labels.streak);
  await tiles.first().fill(current.answer);
  await card.getByRole("button", { name: labels.check }).click();
  await expect(card.locator(".daily-finish")).toContainText(labels.solved);
  await expect(streak).toHaveText("2 " + labels.streak);

  await page.goto("/daily-crossword/archive");
  const latest = page.locator(".daily-list li").first();
  await expect(latest).toContainText(previous.clue);
  await expect(latest).toContainText("Solved");
  await latest.getByRole("link").click();
  await expect(page).toHaveURL("/daily-crossword/archive?day=" + yesterday);
  await expect(card.locator(".daily-clue")).toContainText(previous.clue);
  await expect(card.locator(".daily-finish")).toHaveText("Solved in 1 guess!");
  await expect(streak).toHaveText("2 day streak");
  await expect(tiles).toHaveCount(previous.answer.length);
  for (const [index, letter] of Array.from(previous.answer).entries()) {
    await expect(tiles.nth(index)).toHaveValue(letter);
    await expect(tiles.nth(index)).toBeDisabled();
  }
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
