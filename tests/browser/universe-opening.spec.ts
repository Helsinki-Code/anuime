import { expect, test } from "@playwright/test";

/**
 * Homepage opening (AnUIme 2.5, section 5): first visits see the emblem and character select,
 * navigation stays reachable throughout, and returning visitors resume without the opening.
 */

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("first visit shows the opening with Skip and permanent navigation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const overlay = page.getByRole("dialog", { name: "Choose your character" });
  await expect(overlay).toBeVisible();
  for (const name of ["Components", "Studio", "Docs"])
    await expect(overlay.getByRole("link", { name, exact: true })).toBeVisible();
  await overlay.getByRole("button", { name: /Skip/ }).click();
  await expect(overlay).toBeHidden();
  await expect(page.getByRole("group", { name: "Choose a character world" })).toBeVisible();
});

test("choosing a character persists and re-themes the site", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const overlay = page.getByRole("dialog", { name: "Choose your character" });
  await expect(overlay).toBeVisible();
  // The emblem gives way to the roster on its own.
  const mochi = overlay.getByRole("radio", { name: /Mochi/ });
  await expect(mochi).toBeVisible({ timeout: 10_000 });
  await mochi.click();
  // Reduced motion shows the cinematic as a storyboard with an explicit way in.
  await page.getByRole("button", { name: /^Enter / }).click();
  await expect(overlay).toBeHidden();
  await expect(page.locator("[data-character=mochi]").first()).toBeAttached();
  expect(await page.evaluate(() => localStorage.getItem("anuime.character.v1"))).toBe("mochi");
});

test("returning visitors resume without the opening", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("anuime.character.v1", "atlas"));
  await page.goto("/");
  await expect(page.getByRole("group", { name: "Choose a character world" })).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Choose your character" })).toHaveCount(0);
  await expect(page.locator(".anuime-system-atlas").first()).toBeAttached();
});
