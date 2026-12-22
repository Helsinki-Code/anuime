import { expect, test } from "@playwright/test";

const widths = Array.from({ length: 81 }, (_, step) => 320 + step * 20);

// Each character brings its own font, so the labels have a different width for each.
for (const character of ["kira", "mochi", "atlas"]) {
  test(`header labels stay on one line from 320 to 1920px in the ${character} theme`, async ({
    page,
  }) => {
    await page.addInitScript(
      (value) => localStorage.setItem("anuime.character.v1", value),
      character,
    );
    await page.goto("/characters");
    await expect(page.locator("[data-theme-canvas]")).toHaveAttribute("data-character", character);
    await page.evaluate(() => document.fonts.ready);

    const faults: string[] = [];
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      const found = await page.evaluate(() => {
        const header = document.querySelector("header")!;
        const row = header.firstElementChild!;
        const wrapped: string[] = [];
        const walker = document.createTreeWalker(header, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode;
          const parent = text.parentElement!;
          if (!text.textContent?.trim() || parent.closest(".sr-only")) continue;
          if (!parent.checkVisibility()) continue;
          const range = document.createRange();
          range.selectNodeContents(text);
          const lines = new Set([...range.getClientRects()].map((line) => Math.round(line.top)));
          if (lines.size > 1) wrapped.push(`"${text.textContent}" wraps`);
        }
        if (row.scrollWidth > row.clientWidth) wrapped.push("the header row overflows");
        if (document.documentElement.scrollWidth > innerWidth) wrapped.push("the page scrolls");
        return wrapped;
      });
      faults.push(...found.map((fault) => `${width}px: ${fault}`));
    }
    expect(faults).toEqual([]);
  });
}

test("every header link is in the menu when the full header does not fit", async ({ page }) => {
  await page.setViewportSize({ width: 1360, height: 800 });
  await page.goto("/characters");
  const menuButton = page.getByRole("button", { name: "Toggle menu" });
  await expect(menuButton).toBeHidden();
  const links = await page
    .locator("header a[href]")
    .evaluateAll((all) => all.map((link) => link.getAttribute("href")!));
  // The logo and the GitHub button stay in the header at every width.
  const expected = [...new Set(links)].filter((href) => href !== "/" && href.startsWith("/"));
  expect(expected).toContain("/creators");

  for (const width of [1190, 820, 390]) {
    await page.setViewportSize({ width, height: 800 });
    const menu = page.getByRole("dialog", { name: "Navigation" });
    await expect(async () => {
      await menuButton.click({ timeout: 1000 });
      await expect(menu).toBeVisible({ timeout: 1000 });
    }).toPass();
    for (const href of expected) {
      await expect(menu.locator(`a[href="${href}"]`).first()).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  }
});
