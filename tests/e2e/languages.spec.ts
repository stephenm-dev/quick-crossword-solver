import { expect, test, type Page } from "@playwright/test";
import { getMessages } from "../../lib/i18n/messages";
import {
  codes,
  languages,
  languageTag,
  type Language,
} from "../../lib/i18n/locales";

async function switchTo(page: Page, code: Language) {
  await page.locator(".language-button").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog
    .getByRole("link", { name: languages[code], exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("data-locale", code);
}

test("all language buttons keep the same size, including the current choice", async ({
  page,
}) => {
  await page.goto("/nl");
  await page.locator(".language-button").click();
  const options = page.getByRole("dialog").getByRole("link");
  await expect(options).toHaveCount(Object.keys(languages).length);
  await page.evaluate(() => document.fonts.ready);
  for (const width of [1280, 390, 368, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const sizes = await options.evaluateAll((links) =>
      links.map((link) => [
        link.clientWidth,
        link.clientHeight,
        link.scrollWidth,
      ]),
    );
    const [w, h] = sizes[0];
    expect(h).toBeGreaterThanOrEqual(44);
    for (const [buttonWidth, buttonHeight, contentWidth] of sizes) {
      expect(Math.abs(buttonWidth - w)).toBeLessThanOrEqual(1);
      expect(buttonHeight).toBe(h);
      expect(contentWidth).toBeLessThanOrEqual(buttonWidth);
    }
  }
});

test("changing language translates the controls and shares English searches, bookmarks and today's clue", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes(".json")) requests.push(new URL(req.url()).pathname);
  });
  await page.goto("/");
  const today = page.locator(".daily-clue");
  await expect(today).toBeVisible();
  const clue = await today.textContent();
  await page.getByRole("button", { name: "Get hint" }).click();
  await switchTo(page, "es");
  await expect(page).toHaveURL(/\/es$/);
  await expect(page.locator("h1")).toHaveText(getMessages("es").crossword);
  await expect(today).toHaveText(clue!);
  await expect(page.locator(".daily-hint")).toBeVisible();
  await page.getByRole("button", { name: /Shade or hue/ }).click();
  await expect(page.locator(".match-word").first()).toHaveText("COLOUR");
  await page
    .getByRole("button", { name: "Guardar COLOUR", exact: true })
    .click();
  await switchTo(page, "fr");
  await expect(page.locator(".match-word").first()).toHaveText("COLOUR");
  await expect(page.locator(".history")).toContainText("Shade or hue");
  await expect(today).toHaveText(clue!);
  await page.goto("/fr/saved-words");
  await expect(page.locator(".match-word")).toHaveText("COLOUR");
  await switchTo(page, "en");
  await expect(page).toHaveURL(/\/saved-words$/);
  await expect(page.locator(".match-word")).toHaveText("COLOUR");
  expect(requests).toContain("/dictionary/6.json");
  expect(requests.some((url) => url.startsWith("/lexicons/"))).toBe(false);
});

test("Traditional and Simplified Chinese share English results and the daily clue", async ({
  page,
}) => {
  await page.goto("/zh");
  await expect(page.locator(".daily-translation")).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hans");
  const today = page.locator(".daily-clue");
  await expect(today).toBeVisible();
  const clue = await today.innerText();
  await page.getByRole("button", { name: /Shade or hue/ }).click();
  await expect(page.locator(".match-word").first()).toHaveText("COLOUR");
  await switchTo(page, "zh-hant");
  await expect(page).toHaveURL(/\/zh-hant$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "zh-Hant");
  await expect(page.locator("h1")).toHaveText("填字解題助手");
  await expect(page.locator(".daily-translation")).toBeVisible();
  await expect(page.locator(".examples")).toContainText("色彩或色調");
  await expect(page.locator(".solver .clue-translation")).toHaveText(
    "色彩或色調",
  );
  await expect(page.locator("form.solver button[type=submit]")).toHaveText(
    "搜尋答案",
  );
  await expect(today).toHaveText(clue);
  await expect(page.locator(".match-word").first()).toHaveText("COLOUR");
  await page.getByRole("button", { name: "儲存 COLOUR", exact: true }).click();
  await page.goto("/");
  await expect(page).toHaveURL(/\/zh-hant$/);
  await page.goto("/zh-hant/saved-words");
  await expect(page.locator("h1")).toHaveText("已儲存的單字");
  await switchTo(page, "zh");
  await expect(page.locator("h1")).toHaveText("收藏的单词");
  await expect(page.locator(".match-word")).toHaveText("COLOUR");
});

test("bundled translations work without a browser translator and keep English lengths and answers", async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, "Translator", { value: undefined }),
  );
  await page.clock.setFixedTime(new Date("2025-01-01T12:00:00Z"));
  await page.goto("/zh");
  await expect(page.locator(".daily-translation")).toHaveText("牡蛎里的宝石");
  await switchTo(page, "zh-hant");
  await expect(page.locator(".daily-translation")).toHaveText("牡蠣裡的寶石");
  const input = page.locator(".solver .cross-fields input");
  await input.fill("Gem from an oyster (5)");
  await expect(page.locator(".solver .clue-translation")).toHaveText(
    "牡蠣裡的寶石",
  );
  await input.fill("toString");
  await expect(page.locator(".solver .clue-translation")).toHaveCount(0);
  await page.getByRole("button", { name: /冰凍甜點/ }).click();
  await expect(input).toHaveValue("Frozen dessert (3,5)");
  await expect(page.locator(".solver .clue-translation")).toHaveText(
    "冰凍甜點",
  );
  await expect(page.locator(".match-word").first()).toHaveText("ICE CREAM");
  await page.goto("/zh-hant/daily-crossword");
  await expect(page.locator(".daily-translation")).toHaveText("牡蠣裡的寶石");
  await expect(page.locator(".daily-clue")).toContainText("Gem from an oyster");
  await page.locator(".daily-body input").first().click();
  await page.keyboard.type("PEARL");
  await page.getByRole("button", { name: "檢查答案" }).click();
  await expect(page.locator(".daily-finish")).toContainText("答對了");
});

test("a browser translation requires a click and never replaces the English query", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, "Translator", {
      value: {
        availability: async () => "downloadable",
        create: async ({
          sourceLanguage,
          targetLanguage,
        }: {
          sourceLanguage: string;
          targetLanguage: string;
        }) => {
          sessionStorage.setItem("pair", sourceLanguage + "/" + targetLanguage);
          return {
            translate: async (text: string) => {
              if (text !== "Deep blue") throw new Error("No local pack");
              return "深藍色";
            },
            destroy: () => sessionStorage.setItem("released", "true"),
          };
        },
      },
    });
  });
  await page.goto("/zh-hant");
  const input = page.locator(".solver .cross-fields input");
  await input.fill("Deep blue (4)");
  const translate = page
    .locator(".solver")
    .getByRole("button", { name: "翻譯" });
  await expect(translate).toBeVisible();
  await expect(page.locator(".solver")).toContainText("語言套件");
  expect(await page.evaluate(() => sessionStorage.getItem("pair"))).toBeNull();
  await translate.click();
  await expect(page.locator(".solver .clue-translation")).toContainText(
    "深藍色",
  );
  await expect(input).toHaveValue("Deep blue (4)");
  expect(await page.evaluate(() => sessionStorage.getItem("pair"))).toBe(
    "en/zh-Hant",
  );
  expect(await page.evaluate(() => sessionStorage.getItem("released"))).toBe(
    "true",
  );
  await input.fill("A different clue");
  await expect(page.locator(".solver")).not.toContainText("深藍色");
  await translate.click();
  await expect(page.locator(".solver .clue-translation")).toContainText(
    getMessages("zh-hant").translationFailed,
  );
  await input.fill("SHADE  OR HUE (6)");
  await expect(page.locator(".solver .clue-translation")).toHaveText(
    "色彩或色調",
  );
  await expect(translate).toHaveCount(0);
});

test("the selected UI language keeps the current tool, spelling choice and English answer order", async ({
  page,
}) => {
  await page.goto("/anagram-solver");
  await switchTo(page, "zh");
  await expect(page).toHaveURL(/\/zh\/anagram-solver$/);
  await page.getByRole("button", { name: "LISTEN", exact: true }).click();
  await expect(
    page.locator(".match-word").filter({ hasText: "SILENT" }).first(),
  ).toBeVisible();
  await page.goto("/ar/word-finder");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const ar = getMessages("ar");
  await page.getByLabel(ar.starts, { exact: true }).fill("APP");
  await page.getByLabel(ar.ends, { exact: true }).fill("LE");
  await page.locator("form.solver button[type=submit]").click();
  await expect(
    page
      .locator(".match-word")
      .filter({ hasText: /^APPLE$/ })
      .first(),
  ).toBeVisible();
  await page.goto("/ar");
  await expect(page.locator(".solver .letter-tiles")).toHaveCSS(
    "direction",
    "ltr",
  );
  const menu = page.locator(".menu-icon");
  if (await menu.isVisible()) await menu.click();
  await page.locator(".spelling select:visible").first().selectOption("en-US");
  if (await menu.isVisible()) await menu.click();
  await switchTo(page, "de");
  await page.locator(".solver .cross-fields input").fill("Shade or hue");
  await page.locator("form.solver button[type=submit]").click();
  await expect(page.locator(".match-word").first()).toHaveText("COLOR");
  await page.goto("/");
  await expect(page).toHaveURL(/\/de$/);
});

test("all translated solvers render on small screens with English examples", async ({
  page,
}) => {
  test.setTimeout(65000);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const code of codes) {
    const t = getMessages(code);
    await page.goto("/" + code);
    await expect(page.locator("html")).toHaveAttribute(
      "lang",
      languageTag(code),
    );
    await expect(page.locator("h1")).toHaveText(t.crossword);
    await expect(page.locator(".solver .cross-fields input")).toHaveAttribute(
      "lang",
      "en",
    );
    await expect(page.locator(".examples")).toContainText("Shade or hue");
    await expect(page.locator(".examples")).toContainText(t.exampleShade);
    await expect(page.locator(".daily-translation")).toBeVisible();
    await expect(page.locator(".daily-clue")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [1440, 1151, 1024, 801, 390, 320]) {
      await page.setViewportSize({ width, height: 820 });
      const overflow = await page.evaluate(() => {
        const b = (s: string) =>
          document.querySelector(s)!.getBoundingClientRect();
        const nav = b(".topbar nav"),
          picker = b(".language-button"),
          brand = b(".topbar .brand");
        const end = nav.width ? b(".topbar .nav-saved") : brand;
        return Math.max(
          document.documentElement.scrollWidth - innerWidth,
          document.dir === "rtl"
            ? picker.right - end.left
            : end.right - picker.left,
          Math.max(
            ...Array.from(
              document.querySelectorAll(".topbar .icon-button, .topbar nav a"),
              (el) =>
                Math.max(
                  el.getBoundingClientRect().right - innerWidth,
                  -el.getBoundingClientRect().left,
                ),
            ),
          ),
        );
      });
      expect(overflow, code + " width " + width).toBeLessThanOrEqual(1);
      if (width === 1151) {
        const tools = page.getByRole("button", {
          name: t.navTools,
          exact: true,
        });
        await tools.click();
        const groups = page.locator("#word-tools");
        await expect(groups.locator("a")).toHaveCount(16);
        await expect(
          groups.getByRole("group", { name: t.navWordSolvers }),
        ).toBeVisible();
        await expect(
          groups.getByRole("link", { name: t.navAnagram, exact: true }),
        ).toHaveAttribute("href", "/" + code + "/anagram-solver");
        await expect(
          groups.getByRole("link", { name: t.finder, exact: true }),
        ).toHaveAttribute("href", "/" + code + "/word-finder");
        await expect(groups.locator("a[hreflang=en]")).toHaveCount(13);
        await expect(groups.locator(".nav-language")).toHaveCount(12);
        await expect(
          groups.locator('a[href="/word-wheel-solver"]'),
        ).toHaveAccessibleName(t.navWheel + " (" + t.english + ")");
        const wrappedLabels = () =>
          page
            .locator(".nav-link span:visible")
            .evaluateAll((labels) =>
              labels
                .filter(
                  (label) =>
                    label.clientHeight >
                    parseFloat(getComputedStyle(label).lineHeight) + 1,
                )
                .map((label) => label.textContent),
            );
        expect(await wrappedLabels(), code + " tool labels").toEqual([]);
        await tools.click();
        const games = page.getByRole("button", {
          name: t.navGames,
          exact: true,
        });
        await games.click();
        await expect(page.locator("#games a")).toHaveCount(3);
        await expect(
          page
            .locator("#games")
            .getByRole("link", { name: t.daily, exact: true }),
        ).toHaveAttribute("href", "/" + code + "/daily-crossword");
        await expect(page.locator("#games .nav-language")).toHaveCount(2);
        expect(await wrappedLabels(), code + " game labels").toEqual([]);
        await games.click();
      }
    }
    await page.locator(".menu-icon").click();
    const panel = page.locator("#navlinks");
    await expect(panel).toBeVisible();
    await expect(panel.getByRole("link", { name: t.saved })).toBeVisible();
    await panel.getByRole("button", { name: t.navTools, exact: true }).click();
    await expect(panel.locator("#word-tools a:visible")).toHaveCount(16);
    expect(
      await panel.evaluate((el) => el.scrollWidth - el.clientWidth),
      code,
    ).toBe(0);
    await panel.getByRole("button", { name: t.navGames, exact: true }).click();
    await expect(panel.locator("#word-tools")).toBeHidden();
    await expect(panel.locator("#games a:visible")).toHaveCount(3);
    expect(
      await panel.evaluate((el) => el.scrollWidth - el.clientWidth),
      code,
    ).toBe(0);
  }
  expect(errors).toEqual([]);
});

test("switching the interface keeps an unfinished English pattern private", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".solver .cross-fields input").fill("Shade or hue");
  await page.locator(".solver .letter-tiles input").first().click();
  await page.keyboard.type("C?L");
  await switchTo(page, "it");
  await expect(page.locator(".solver .cross-fields input")).toHaveValue(
    "Shade or hue",
  );
  await expect(page.locator(".solver .letter-tiles input").nth(2)).toHaveValue(
    "L",
  );
  await expect(page).toHaveURL(/\/it$/);
});
