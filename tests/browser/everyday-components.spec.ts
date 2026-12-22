import { expect, test, type Page } from "@playwright/test";

/** How the rebuilt everyday components answer a mouse, a keyboard and a blocked browser. */
const characters = ["kira", "mochi", "atlas"] as const;
type Character = (typeof characters)[number];

async function open(page: Page, item: string, character: Character) {
  await page.goto(`/components/${item}`);
  const option = page.locator(`[data-preview-character-option="${character}"]`);
  await expect(async () => {
    await option.click();
    await expect(option).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  return page.locator("[data-character-preview-stage]");
}

for (const character of characters) {
  test.describe(character, () => {
    test("button works once, says so, and keeps focus", async ({ page }) => {
      const stage = await open(page, "anuime-button", character);
      const run = stage.locator("button").nth(6);
      await run.click();
      await expect(run).toHaveAttribute("aria-busy", "true");
      await expect(run).toBeFocused();
      await expect(run).not.toHaveAttribute("aria-busy", "true", { timeout: 4000 });
      await expect(stage.getByRole("button", { name: "Disabled" })).toBeDisabled();
    });

    test("icon buttons turn on and off, and are big enough to tap", async ({ page }) => {
      const stage = await open(page, "anuime-icon-button", character);
      const bell = stage.getByRole("button", { name: "Notify" });
      await expect(bell).toHaveAttribute("aria-pressed", "false");
      await bell.focus();
      await page.keyboard.press("Space");
      await expect(bell).toHaveAttribute("aria-pressed", "true");
      const box = await bell.boundingBox();
      expect(Math.min(box!.width, box!.height)).toBeGreaterThanOrEqual(44);
    });

    test("segmented control moves with the arrow keys", async ({ page }) => {
      const stage = await open(page, "anuime-button-group", character);
      const range = stage.getByRole("radiogroup", { name: "Range" });
      await range.getByRole("radio", { name: "Week" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(range.getByRole("radio", { name: "Month" })).toBeChecked();
      await page.keyboard.press("ArrowRight");
      await expect(range.getByRole("radio", { name: "Day" })).toBeChecked();
      await page.keyboard.press("End");
      await expect(range.getByRole("radio", { name: "Month" })).toBeChecked();
    });

    test("menu opens, moves, chooses and closes from the keyboard", async ({ page }) => {
      const stage = await open(page, "anuime-dropdown-menu", character);
      const trigger = stage.getByRole("button", { name: "Options" });
      await trigger.focus();
      await page.keyboard.press("ArrowDown");
      await expect(stage.getByRole("menuitem", { name: "Rename" })).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(stage.getByRole("menuitem", { name: "Duplicate" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(stage.getByRole("menu")).toHaveCount(0);
      await expect(trigger).toBeFocused();

      await page.keyboard.press("ArrowUp");
      await expect(stage.getByRole("menuitem", { name: "Delete" })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(stage.getByText("Deleted.")).toBeVisible();

      await trigger.click();
      await expect(stage.getByRole("menu")).toBeVisible();
      await page.mouse.click(5, 5);
      await expect(stage.getByRole("menu")).toHaveCount(0);
    });
  });
}

test("copy button says when the copy worked, and when the browser blocked it", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/components/anuime-copy-button");
  const copy = page.locator('[data-anuime-component="copy-button"]').first();
  await expect(async () => {
    await copy.click();
    await expect(copy).toHaveAttribute("data-result", "copied", { timeout: 500 });
  }).toPass();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe("npx anuime add card");

  await page.evaluate(() => {
    navigator.clipboard.writeText = () => Promise.reject(new Error("blocked"));
  });
  await copy.click();
  await expect(copy).toHaveAttribute("data-result", "blocked");
});
