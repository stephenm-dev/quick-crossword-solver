import { expect, test } from "@playwright/test";
if (process.env.PAGES_PREVIEW === "1") {
  test("prepare one worker without downloading other routes or dictionary data", async ({
    page,
  }) => {
    const requests: string[] = [];
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname;
      if (
        path.startsWith("/dictionary/") ||
        path.includes("/__next.") ||
        request.method() === "HEAD"
      )
        requests.push(path);
    });
    await page.goto("/");
    await expect.poll(() => page.workers().length).toBe(1);
    const worker = page.workers()[0];
    await page.getByLabel("Crossword clue").fill("Shade or hue (6)");
    expect(requests).toEqual([]);
    await page.getByRole("button", { name: "Find Answers" }).click();
    await expect(page.locator(".match-word").first()).toHaveText("COLOUR");
    expect(page.workers()).toEqual([worker]);
    expect(
      requests.filter((path) => path.startsWith("/dictionary/")).sort(),
    ).toEqual(["/dictionary/6.json", "/dictionary/clues/6.json.gz"]);
  });

  test("search recovers from a failed idle worker start", async ({ page }) => {
    await page.addInitScript(() => {
      const original = window.Worker;
      window.Worker = new Proxy(original, {
        construct() {
          window.Worker = original;
          performance.mark("worker-start-blocked");
          throw new Error("Worker unavailable during warm-up");
        },
      });
    });
    await page.goto("/");
    await page.waitForFunction(
      () => performance.getEntriesByName("worker-start-blocked").length,
    );
    await expect(
      page.getByRole("alert").filter({ hasText: /dictionary/i }),
    ).toHaveCount(0);
    await page.getByRole("button", { name: /Shade or hue/ }).click();
    await expect(page.locator(".match-word").first()).toHaveText("COLOUR");
  });

  test("data saver leaves worker startup until search", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "connection", {
        value: { saveData: true },
      });
    });
    await page.goto("/anagram-solver");
    await page.getByLabel("Scrambled letters").fill("LISTEN");
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestIdleCallback(() => resolve())),
    );
    expect(page.workers()).toHaveLength(0);
    await page.getByRole("button", { name: "Find Anagrams" }).click();
    await expect(page.locator(".match-word").first()).toHaveText("SILENT");
  });

  test("a search crosses static routes without a reload or external requests", async ({
    page,
    baseURL,
  }) => {
    const origin = new URL(baseURL!).origin;
    const blocked: string[] = [];
    await page.route("**/*", (route) => {
      const req = route.request();
      // Next checks static links for redirects with same-origin HEAD requests.
      if (
        new URL(req.url()).origin === origin &&
        ["GET", "HEAD"].includes(req.method())
      )
        return route.continue();
      blocked.push(req.url());
      return route.abort();
    });
    await page.goto("/crossword-clues");
    const documents: string[] = [];
    page.on("request", (req) => {
      if (req.isNavigationRequest()) documents.push(req.url());
    });
    await page.getByRole("searchbox").fill("A small portable timepiece (5)");
    await expect(page.getByText(/No guide matches/)).toBeVisible();
    await page.getByRole("button", { name: "Search all clues" }).click();
    await expect(page).toHaveURL(origin + "/crossword-solver");
    const first = page.locator(".word-row").first();
    await expect(first.locator(".match-word")).toHaveText("WATCH");
    await expect(first.locator(".evidence")).toContainText("WordNet");
    await page.getByRole("button", { name: "Privacy settings" }).click();
    await expect(page.getByRole("dialog")).toContainText("Advertising is off.");
    await expect(
      page.getByRole("checkbox", { name: "Google Analytics" }),
    ).toHaveCount(0);
    expect(documents).toEqual([]);
    expect(blocked).toEqual([]);
  });
}
