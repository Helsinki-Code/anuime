import { expect, test } from "@playwright/test";

/**
 * Home, Components and Character pages rebuilt to the approved mockups (2026-12-18):
 * team loop, trading-card index with feeling filters, Satchel and Ask palette, the three-world
 * triptych on component pages, and the outfit and expression pickers on character pages.
 */

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("anuime.character.v1", "kira"));
});

test("home shows the hero bubble and the team loop", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /a personality/u })).toBeVisible();
  await expect(page.getByText("One clean cut.", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cut. Remember. Rebuild." })).toBeVisible();
  for (const verb of ["Cut", "Remember", "Rebuild"])
    await expect(page.getByRole("heading", { level: 3, name: verb, exact: true })).toBeVisible();
});

test("components index filters by feeling, saves to the Satchel and answers questions", async ({
  page,
}) => {
  await page.goto("/components");
  const cards = page.locator(".trading-card");
  const total = await cards.count();
  expect(total).toBeGreaterThan(40);

  const urgentChip = page.getByRole("button", { name: "Urgent", exact: true });
  // Retry until the page has hydrated and the chip responds.
  await expect(async () => {
    if ((await urgentChip.getAttribute("aria-pressed")) !== "true") await urgentChip.click();
    await expect(urgentChip).toHaveAttribute("aria-pressed", "true", { timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  const urgent = await cards.count();
  expect(urgent).toBeGreaterThan(0);
  expect(urgent).toBeLessThan(total);
  await expect(cards.first()).toHaveAttribute("data-mood", "Urgent");
  await page.getByRole("button", { name: "Clear" }).click();

  await page.getByRole("button", { name: "Save AnUIme Alert to the Satchel" }).click();
  const satchel = page.getByRole("complementary", { name: "Satchel" });
  await expect(satchel.getByRole("link", { name: "AnUIme Alert" })).toBeVisible();
  await page.reload();
  await expect(satchel.getByRole("link", { name: "AnUIme Alert" })).toBeVisible();

  await page.getByRole("button", { name: /Ask Kira/u }).click();
  const palette = page.locator("dialog.ask-palette");
  await expect(palette).toHaveAccessibleName("Ask Kira");
  await palette.getByRole("button", { name: "Atlas" }).click();
  await page.getByLabel("Ask Atlas for a component").fill("a table with sorting");
  await expect(palette.getByText(/You want the .*Table/u)).toBeVisible();
});

test("component pages show the same component in three worlds", async ({ page }) => {
  await page.goto("/components/anuime-slider");
  const stage = page.locator(".triptych-stage");
  await expect(stage.locator("[data-world]")).toHaveCount(3);
  const divider = page.getByRole("slider", { name: "Kira and Mochi divider" });
  const before = Number(await divider.getAttribute("aria-valuenow"));
  // Retry until the page has hydrated and the handle listens for keys.
  await expect(async () => {
    await divider.focus();
    await page.keyboard.press("ArrowRight");
    expect(Number(await divider.getAttribute("aria-valuenow"))).toBeGreaterThan(before);
  }).toPass({ timeout: 10_000 });
  await page.getByRole("button", { name: "Summon", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Summoned:" })).toBeVisible();
});

test("character pages switch outfits and expressions", async ({ page }) => {
  await page.goto("/characters/kira");
  await expect(page.getByRole("heading", { level: 1, name: "Kira Tsukishiro" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Signal Guard" })).toBeChecked();
  await page.getByText("Off Duty", { exact: true }).click();
  await expect(page.getByRole("img", { name: "Kira in the Off Duty outfit" })).toBeVisible();
  await page.getByRole("radio", { name: "Determined" }).check();
  await expect(page.getByText("· Determined")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hikari" })).toBeVisible();
  for (const move of ["Signal Cut", "Still Water", "Zero Frame"])
    await expect(page.getByText(move, { exact: true }).first()).toBeVisible();

  await page.goto("/characters");
  await expect(page.getByRole("heading", { level: 1, name: "Meet the cast." })).toBeVisible();
  await expect(page.getByRole("link", { name: /Yume Mochizuki/u })).toBeVisible();
});
