import { expect, test } from "@playwright/test";
import { domain } from "../../lib/brand";

test("privacy settings clear history, persist the opt-out and leave searches usable", async ({
  page,
}) => {
  const adRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("googlesyndication.com"))
      adRequests.push(request.url());
  });
  await page.goto("/");
  const settings = page
    .getByRole("contentinfo")
    .getByRole("button", { name: "Privacy settings" });
  const dialog = page.getByRole("dialog", { name: "Privacy settings" });
  const remember = dialog.getByRole("checkbox", {
    name: "Remember recent searches",
  });
  const example = page.getByRole("button", { name: /Shade or hue/i });
  const history = page.getByText("Recent searches", { exact: true });
  const result = page.getByRole("button", { name: "Save COLOUR", exact: true });

  await example.click();
  await expect(result).toBeVisible();
  await expect(history).toBeVisible();
  await settings.click();
  await expect(remember).toBeChecked();
  await remember.uncheck();
  await dialog.getByRole("button", { name: "Save preferences" }).click();
  await expect(dialog).toBeHidden();
  await expect(history).toHaveCount(0);

  await page.reload();
  await settings.click();
  await expect(remember).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(settings).toBeFocused();
  await example.click();
  await expect(result).toBeVisible();
  await expect(history).toHaveCount(0);
  expect(adRequests).toEqual([]);
});

test("public email links work without duplicating the address in page data", async ({
  page,
}) => {
  const email = process.env.NEXT_PUBLIC_CONTACT_EMAIL || `hello@${domain}`;
  for (const [path, count] of [
    ["/contact", 1],
    ["/privacy", 2],
  ] as const) {
    const response = await page.goto(path);
    if (!response) throw new Error(`No response for ${path}`);
    const html = await response.text();
    for (const script of html.matchAll(/<script\b[^>]*>(.*?)<\/script>/gs))
      expect(script[1], path).not.toContain(email);
    if (
      response.headers()["cf-ray"] &&
      new URL(response.url()).hostname === domain
    ) {
      expect(html, path).not.toContain(email);
      expect(html.match(/href="\/cdn-cgi\/l\/email-protection#/g)).toHaveLength(
        count,
      );
    }
    const links = page.getByRole("link", { name: email, exact: true });
    await expect(links).toHaveCount(count);
    for (const link of await links.all()) {
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute("href", "mailto:" + email);
    }
  }
});
