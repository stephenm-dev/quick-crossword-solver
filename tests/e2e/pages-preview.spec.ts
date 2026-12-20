import { expect, test } from "@playwright/test";
if (process.env.PAGES_PREVIEW === "1") {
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
