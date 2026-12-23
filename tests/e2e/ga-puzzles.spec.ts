import { expect, test, type Page } from "@playwright/test";
import { addDays, puzzleFor } from "../../lib/daily";
import { miniFor } from "../../lib/mini";
import { weeklyFor } from "../../lib/weekly";

const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const day = "2026-12-16";

test.beforeEach(async ({ page }) => {
  test.skip(!id, "Requires a build with a GA4 test ID");
  await page.route(
    /^https:\/\/[^/]*\b(?:googletagmanager|google-analytics)\.com\//,
    (route) =>
      route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.clock.setFixedTime(new Date(day + "T12:00:00Z"));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async () => {
        if (sessionStorage.getItem("cancel"))
          throw new DOMException("Cancelled", "AbortError");
      },
    });
  });
});

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

async function openGame(page: Page, path: string) {
  await page.goto(path);
  await button(page, "Accept").click();
  await expect
    .poll(() =>
      page.evaluate(() =>
        window.dataLayer?.some((args) => args[1] === "page_view"),
      ),
    )
    .toBe(true);
}

async function expectActions(page: Page, game: string, ...events: string[]) {
  const actions = () =>
    page.evaluate(() =>
      (window.dataLayer ?? [])
        .filter((args) => args[0] === "event" && args[1].startsWith("puzzle_"))
        .map((args) => [args[1], args[2]]),
    );
  await expect
    .poll(actions)
    .toEqual(events.map((name) => ["puzzle_" + name, { game, send_to: id }]));
}

test("daily events exclude letters, invalid guesses, restored solves and cancelled shares", async ({
  page,
}) => {
  await openGame(page, "/daily-crossword");
  await button(page, "Get hint").click();
  await button(page, "Reveal letter").click();
  await button(page, "Check answer").click();
  const { answer } = puzzleFor(day);
  const input = page.locator(".daily-card").getByRole("textbox").nth(1);
  await input.fill("Z".repeat(answer.length));
  await button(page, "Check answer").click();
  await input.fill(answer);
  await button(page, "Check answer").click();
  await expect(button(page, "Share result")).toBeVisible();
  await expectActions(
    page,
    "daily",
    "hint",
    "letter_revealed",
    "checked",
    "checked",
    "completed",
  );
  await page.reload();
  await page.evaluate(() => sessionStorage.setItem("cancel", "1"));
  await button(page, "Share result").click();
  await expectActions(page, "daily");
  await page.evaluate(() => sessionStorage.removeItem("cancel"));
  await button(page, "Share result").click();
  await expectActions(page, "daily", "shared");
});

test("only a confirmed reveal counts and past puzzles stay private", async ({
  page,
}) => {
  await openGame(page, "/daily-crossword");
  await button(page, "Reveal answer").click();
  await button(page, "Keep playing").click();
  await button(page, "Reveal answer").click();
  await button(page, "Show answer").click();
  await expectActions(page, "daily", "revealed");
  await page.goto("/daily-crossword/archive?day=" + addDays(day, -1));
  await button(page, "Get hint").click();
  await button(page, "Reveal letter").click();
  await expectActions(page, "daily");
});

test("one mini completion follows a correct grid check", async ({ page }) => {
  await openGame(page, "/mini-crossword");
  await button(page, "Reveal letter").click();
  await button(page, "Check grid").click();
  for (const { answer, clue } of miniFor(day).entries) {
    await page.locator(".mini-lists button").filter({ hasText: clue }).click();
    await page.keyboard.insertText(answer);
  }
  await button(page, "Check grid").click();
  await button(page, "Share result").click();
  await expectActions(
    page,
    "mini",
    "letter_revealed",
    "checked",
    "checked",
    "completed",
    "shared",
  );
});

test("weekly completion requires all three rounds", async ({ page }) => {
  await openGame(page, "/weekly-challenge");
  await button(page, "Get hint").click();
  for (const { title, answer } of weeklyFor(day)) {
    await page.getByRole("button", { name: new RegExp(title) }).click();
    await page
      .locator(".weekly-round")
      .getByRole("textbox")
      .first()
      .fill(answer);
    await button(page, "Check answer").click();
  }
  await button(page, "Share result").click();
  await expectActions(
    page,
    "weekly",
    "hint",
    "checked",
    "checked",
    "checked",
    "completed",
    "shared",
  );
});
