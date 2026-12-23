import { expect, test, type Page } from "@playwright/test";

const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const publisher = process.env.NEXT_PUBLIC_ADSENSE_CLIENT;
const google =
  /^https:\/\/[^/]*\b(?:googletagmanager|google-analytics|googlesyndication|doubleclick)\.(?:com|net)\//;

async function interceptGoogle(page: Page) {
  const requests: string[] = [];
  await page.route(google, async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ contentType: "application/javascript", body: "" });
  });
  return requests;
}

test("publisher verification alone does not load ads", async ({
  page,
  request,
}) => {
  const requests = await interceptGoogle(page);
  await page.goto("/");
  const meta = page.locator('meta[name="google-adsense-account"]');
  const ads = await request.get("/ads.txt");
  if (publisher) {
    await expect(meta).toHaveAttribute("content", publisher);
    expect(ads.status()).toBe(200);
    expect(ads.headers()["content-type"]).toContain("text/plain");
    expect((await ads.text()).trim()).toBe(
      `google.com, ${publisher.slice(3)}, DIRECT, f08c47fec0942fa0`,
    );
  } else {
    await expect(meta).toHaveCount(0);
    expect(ads.status()).toBe(404);
  }
  await page
    .getByRole("contentinfo")
    .getByRole("button", { name: "Privacy settings" })
    .click();
  await expect(
    page.getByRole("dialog").getByText("Advertising is off."),
  ).toBeVisible();
  await expect(
    page.getByRole("checkbox", { name: "Google Analytics" }),
  ).toHaveCount(id ? 1 : 0);
  expect(requests).toEqual([]);
});

test("Analytics waits for consent and respects a change of mind", async ({
  page,
  context,
  baseURL,
}) => {
  test.skip(!id, "Requires a build with a GA4 test ID");
  const requests = await interceptGoogle(page);
  const banner = page.getByRole("region", { name: "Analytics cookies" });
  const footer = page.getByRole("contentinfo");
  const settings = footer.getByRole("button", { name: "Privacy settings" });
  const dialog = page.getByRole("dialog");
  const ga = dialog.getByRole("checkbox", { name: "Google Analytics" });
  const save = dialog.getByRole("button", { name: "Save preferences" });
  const views = () =>
    page.evaluate(() =>
      (window.dataLayer ?? [])
        .filter((args) => args[1] === "page_view")
        .map((args) => args[2]),
    );
  await page.goto("/");
  await banner.getByRole("button", { name: "Decline" }).click();
  await expect(banner).toBeHidden();
  await page.goto("/?clue=secret#private", {
    referer: "https://www.google.co.uk/search?q=secret",
  });
  await settings.click();
  await expect(banner).toBeHidden();
  await expect(ga).not.toBeChecked();
  expect(requests).toEqual([]);
  await ga.check();
  await save.click();
  await expect
    .poll(() => requests)
    .toEqual([`https://www.googletagmanager.com/gtag/js?id=${id}`]);
  const origin = new URL(baseURL!).origin;
  await expect.poll(views).toEqual([
    {
      page_location: origin + "/",
      page_title: "Quick Crossword Solver",
      page_referrer: "https://www.google.co.uk/",
      send_to: id,
    },
  ]);
  await page.getByRole("button", { name: /Shade or hue/i }).click();
  await expect(
    page.getByRole("button", { name: "Save COLOUR", exact: true }),
  ).toBeVisible();
  expect(await views()).toHaveLength(1);
  await footer.locator('a[href="/anagram-solver"]').click();
  await expect
    .poll(async () => (await views()).map((view) => view.page_location))
    .toEqual([origin + "/", origin + "/anagram-solver"]);
  await context.addCookies(
    ["_ga", "_ga_" + id!.slice(2)].map((name) => ({
      name,
      value: "test",
      url: origin,
    })),
  );
  await settings.click();
  await expect(ga).toBeChecked();
  await ga.uncheck();
  await Promise.all([page.waitForEvent("load"), save.click()]);
  await settings.click();
  await expect(ga).not.toBeChecked();
  expect(
    (await context.cookies()).filter((cookie) => cookie.name.startsWith("_ga")),
  ).toEqual([]);
  expect(requests).toHaveLength(1);
  expect(await views()).toEqual([]);
});

test("the initial choice can be saved from the consent notice", async ({
  page,
}) => {
  test.skip(!id, "Requires a build with a GA4 test ID");
  const requests = await interceptGoogle(page);
  await page.goto("/saved-words");
  const banner = page.getByRole("region", { name: "Analytics cookies" });
  await banner.getByRole("button", { name: "Accept" }).click();
  await expect(banner).toBeHidden();
  await page
    .getByRole("contentinfo")
    .getByRole("button", { name: "Privacy settings" })
    .click();
  await expect(
    page.getByRole("checkbox", { name: "Google Analytics" }),
  ).toBeChecked();
  expect(requests).toEqual([]);
  await page.goto("/");
  await expect.poll(() => requests).toHaveLength(1);
  await expect(banner).toBeHidden();
});

async function actions(page: Page) {
  return page.evaluate(() =>
    (window.dataLayer ?? [])
      .filter((args) => args[0] === "event" && args[1] !== "page_view")
      .map((args) => [args[1], args[2]]),
  );
}

async function accept(page: Page, path: string) {
  const requests = await interceptGoogle(page);
  await page.goto(path);
  await page.getByRole("button", { name: "Accept", exact: true }).click();
  await expect.poll(() => requests).toHaveLength(1);
}

test.describe("GA4 action tracking", () => {
  test.skip(!id, "Requires a build with a GA4 test ID");

  test("old page-only consent does not authorise new events or replay past activity", async ({
    page,
  }) => {
    const requests = await interceptGoogle(page);
    await page.addInitScript(() =>
      localStorage.setItem("cluefold.ga.v1", "yes"),
    );
    await page.goto("/");
    const banner = page.getByRole("region", { name: "Analytics cookies" });
    await expect(banner).toBeVisible();
    await page.getByRole("button", { name: /Shade or hue/ }).click();
    await page
      .getByRole("button", { name: "Save COLOUR", exact: true })
      .click();
    expect(requests).toEqual([]);
    expect(await actions(page)).toEqual([]);
    await banner.getByRole("button", { name: "Decline" }).click();
    await page
      .getByRole("button", { name: "Remove COLOUR", exact: true })
      .click();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(banner).toBeHidden();
    expect(requests).toEqual([]);
    expect(await actions(page)).toEqual([]);
  });

  test("a zero-result search, example and word actions send only fixed categories", async ({
    page,
  }) => {
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: async () => {} },
      }),
    );
    await accept(page, "/?clue=secret#private");
    const submit = page.getByRole("button", { name: "Find Answers" });
    await submit.click();
    await page.getByLabel("Crossword clue").fill("zzxqzyyy");
    expect(await actions(page)).toEqual([]);
    await submit.click();
    await expect(page.getByText("No matches found")).toBeVisible();
    await page.getByRole("button", { name: /Shade or hue/ }).click();
    await page
      .getByRole("button", { name: "Save COLOUR", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Remove COLOUR", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Copy COLOUR", exact: true })
      .click();
    const form = {
      solver_tool: "crossword",
      search_source: "form",
      send_to: id,
    };
    const example = { ...form, search_source: "example" };
    await expect
      .poll(() => actions(page))
      .toEqual([
        ["search_submitted", form],
        ["search_completed", { ...form, result_range: "none" }],
        ["search_submitted", example],
        [
          "search_completed",
          { ...example, result_range: expect.stringMatching(/^(1-10|11\+)$/) },
        ],
        ["word_saved", { send_to: id }],
        ["word_removed", { send_to: id }],
        ["word_copied", { send_to: id }],
      ]);
    expect(
      await page.evaluate(() => JSON.stringify(window.dataLayer)),
    ).not.toMatch(/secret|private|zzxqzyyy|shade or hue|colour|c\?l\?u\?/i);
    const menu = page.getByRole("button", { name: "Open menu" });
    if (await menu.isVisible()) await menu.click();
    const before = await actions(page);
    await page.getByRole("link", { name: "Saved Words", exact: true }).click();
    await expect(page).toHaveURL(/\/saved-words$/);
    await page.locator('.language-links a[lang="es"]').click();
    await expect(page).toHaveURL(/\/es\/saved-words$/);
    expect(await actions(page)).toEqual(before);
  });

  test("navigation, results and settings count once without counting restored searches", async ({
    page,
  }) => {
    await accept(page, "/");
    const menu = page.getByRole("button", { name: "Open menu" });
    if (await menu.isVisible()) await menu.click();
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    await page.getByRole("button", { name: "Word tools" }).click();
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "Anagram Solver" })
      .click();
    await page.getByLabel("Scrambled letters").fill("LISTEN");
    await page.getByRole("button", { name: "Find Anagrams" }).click();
    await page.getByLabel("Filter by match type").selectOption("shorter");
    await page.getByRole("button", { name: "Next results" }).click();
    await page.getByLabel("Sort results").selectOption("az");
    await page.locator(".language-button").click();
    await page
      .getByRole("dialog")
      .getByRole("link", { name: "繁體中文" })
      .click();
    await expect(page).toHaveURL(/\/zh-hant\/anagram-solver$/);
    await expect(page.locator(".match-word").first()).toHaveText("SILENT");
    const search = {
      solver_tool: "anagram",
      search_source: "form",
      send_to: id,
    };
    expect(await actions(page)).toEqual([
      ["theme_changed", { colour_theme: "dark", send_to: id }],
      ["menu_selected", { menu_destination: "anagram-solver", send_to: id }],
      ["search_submitted", search],
      ["search_completed", { ...search, result_range: "11+" }],
      ["results_filtered", { send_to: id }],
      ["results_paged", { send_to: id }],
      ["results_sorted", { send_to: id }],
      ["language_changed", { interface_language: "zh-hant", send_to: id }],
    ]);
  });

  test("a dictionary error is distinct from zero results", async ({ page }) => {
    await page.route("**/dictionary/6.json", (route) => route.abort());
    await accept(page, "/");
    await page.getByRole("button", { name: /Shade or hue/ }).click();
    await expect(page.getByText(/dictionary could not load/)).toBeVisible();
    const fields = {
      solver_tool: "crossword",
      search_source: "example",
      send_to: id,
    };
    expect(await actions(page)).toEqual([
      ["search_submitted", fields],
      ["search_failed", fields],
    ]);
  });

  test("moving from the cryptic helper into anagrams counts both tools once", async ({
    page,
  }) => {
    await accept(page, "/cryptic-crossword-helper");
    await page.getByRole("button", { name: /Quiet, listen out/ }).click();
    await page.getByRole("link", { name: /Try LISTEN in/ }).click();
    await expect(page).toHaveURL(/\/anagram-solver$/);
    await expect(page.locator(".results .match-word").first()).toHaveText(
      "SILENT",
    );
    const cryptic = {
      solver_tool: "cryptic",
      search_source: "example",
      send_to: id,
    };
    const anagram = {
      solver_tool: "anagram",
      search_source: "handoff",
      send_to: id,
    };
    expect(await actions(page)).toEqual([
      ["search_submitted", cryptic],
      ["search_completed", { ...cryptic, result_range: expect.any(String) }],
      ["search_submitted", anagram],
      ["search_completed", { ...anagram, result_range: "11+" }],
    ]);
  });
});

// Explicit post-deployment check only. This sends one real homepage visit.
if (process.env.VERIFY_LIVE_GA === "1") {
  test("live GA4 collection accepts a consented homepage view", async ({
    page,
    baseURL,
    context,
  }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop");
    expect(baseURL).toMatch(/^https:\/\//);
    expect(id).toMatch(/^G-[A-Z0-9]{10}$/);
    const traffic: string[] = [];
    page.on("request", (req) => {
      if (google.test(req.url())) traffic.push(new URL(req.url()).hostname);
    });
    await page.goto("/");
    const accept = page.getByRole("button", { name: "Accept", exact: true });
    await expect(accept).toBeVisible();
    expect(traffic).toEqual([]);
    const collection = page.waitForResponse(
      (response) => {
        const url = new URL(response.url());
        return (
          url.hostname.endsWith(".google-analytics.com") &&
          url.pathname === "/g/collect"
        );
      },
      { timeout: 18000 },
    );
    await accept.click();
    const hit = await collection;
    const params = new URL(hit.url()).searchParams;
    expect(hit.ok()).toBe(true);
    expect(params.get("tid")).toBe(id);
    expect(params.get("en")).toBe("page_view");
    expect(params.get("dl")).toBe(new URL("/", baseURL).href);
    expect(
      traffic.some((host) => /doubleclick|googlesyndication/.test(host)),
    ).toBe(false);
    expect((await context.cookies()).map((cookie) => cookie.name)).toContain(
      "_ga",
    );
  });
}
