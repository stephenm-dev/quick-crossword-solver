import { test, expect } from "@playwright/test";
import { brand } from "../../lib/brand";

test("UK word lists link to their parent lists and keep their filters when trying an example", async ({
  page,
}) => {
  for (const [length, path, label, letters, pattern, answer] of [
    [5, "ending-in/y", "Ends with", "Y", "DAI?Y", "DAISY"],
    [7, "starting-with/s", "Starts with", "S", "S???ION", "STATION"],
    [9, "ending-in/tion", "Ends with", "TION", "E????TION", "EDUCATION"],
  ] as const) {
    const parent = `/${length}-letter-words`;
    const url = parent + "/" + path;
    await page.goto(parent);
    const guide = page.locator(".reading");
    await guide.locator(`a[href="${url}"]`).click();
    await expect(page).toHaveURL(url);
    await expect(guide.locator(`a[href="${parent}"]`)).toBeVisible();
    const heading = await page.getByRole("heading", { level: 1 }).innerText();
    await expect(page).toHaveTitle(`${heading} | ${brand}`);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      new RegExp(pattern.replaceAll("?", "\\?")),
    );
    await page.getByRole("button", { name: pattern, exact: true }).click();
    await expect(page.getByLabel("Word length")).toHaveValue(String(length));
    await expect(page.getByLabel(label)).toHaveValue(letters);
    await expect(page.getByLabel("Pattern", { exact: true })).toHaveValue(
      pattern,
    );
    await expect(
      page.locator(".match-word").filter({ hasText: answer }),
    ).toBeVisible();
  }
});
