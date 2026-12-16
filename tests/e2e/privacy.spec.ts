import { expect, test } from "@playwright/test";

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
