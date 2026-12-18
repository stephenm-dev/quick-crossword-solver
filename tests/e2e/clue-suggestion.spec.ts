import { expect, test } from "@playwright/test";

test("a missing clue offers an editable draft without submitting the search", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (req) => requests.push(req.url(), req.postData() ?? ""));
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) =>
          sessionStorage.setItem("copied", text),
      },
    });
  });
  await page.goto("/");
  const search = page.getByLabel("Crossword clue");
  await search.fill("zzxqyy (3,5)");
  await page.getByRole("button", { name: "Find Answers" }).click();
  await expect(page.getByText("No matches found")).toBeVisible();
  const email = page.getByRole("link", { name: "Open email draft" });
  await expect(email).toHaveCount(0);
  await page.getByText("Suggest a clue or answer").click();
  const clue = page.getByLabel("Clue to suggest");
  const answer = page.getByLabel("Suggested answer");
  const copy = page.getByRole("button", { name: "Copy draft" });
  await expect(clue).toHaveValue("zzxqyy (3,5)");
  await clue.fill("  ");
  await expect(copy).toBeDisabled();
  const edited = "DraftOnly &bcc=another@example.org? #1 (3,5)";
  await clue.fill(edited);
  await answer.fill("ice 99");
  await expect(copy).toBeDisabled();
  await expect(email).toHaveCount(0);
  await answer.fill("ice cream");
  await expect(search).toHaveValue("zzxqyy (3,5)");
  const draft = "Clue\r\n" + edited + "\r\n\r\nSuggested answer\r\nICE CREAM";
  if (await email.count()) {
    // Inspect the draft without launching a local mail client.
    const url = new URL((await email.getAttribute("href"))!);
    expect(url.protocol).toBe("mailto:");
    expect([...url.searchParams.keys()]).toEqual(["subject", "body"]);
    expect(url.searchParams.get("body")).toBe(draft);
    expect(url.hash).toBe("");
  } else {
    await expect(
      page.getByText(/Email suggestions are unavailable/),
    ).toBeVisible();
    await expect(page.locator('.results a[href^="mailto:"]')).toHaveCount(0);
  }
  const clipboard = () => page.evaluate(() => sessionStorage.getItem("copied"));
  expect(await clipboard()).toBeNull();
  await copy.click();
  await expect(
    page.getByText("Draft copied. Nothing has been sent."),
  ).toBeVisible();
  expect(await clipboard()).toBe(draft);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(
    "DraftOnly",
  );
  expect(requests.join(" ")).not.toMatch(/zzxqyy|DraftOnly/i);
});

test("letter-only matches still offer a draft when clipboard access fails", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined });
  });
  await page.goto("/");
  await page.getByLabel("Crossword clue").fill("zzxqyy");
  await page
    .getByRole("group", { name: "Known letters" })
    .getByRole("textbox")
    .first()
    .click();
  await page.keyboard.type("COLOUR");
  await page.getByRole("button", { name: "Find Answers" }).click();
  await expect(page.locator(".match-word").first()).toHaveText("COLOUR");
  await page.getByText("Suggest a clue or answer").click();
  await page.getByRole("button", { name: "Copy draft" }).click();
  await expect(page.getByLabel("Suggestion draft")).toHaveValue("Clue\nzzxqyy");
  await page.getByRole("button", { name: /Shade or hue/ }).click();
  await expect(page.getByText("Suggest a clue or answer")).toHaveCount(0);
});
