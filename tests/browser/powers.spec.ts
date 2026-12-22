import { expect, test, type Page } from "@playwright/test";

/** A small fingerprint of what the stage shows. */
const drawn = (page: Page) =>
  page
    .locator(".powers-stage canvas")
    .first()
    .evaluate((canvas: HTMLCanvasElement) => canvas.toDataURL("image/png").length);

const stage = (page: Page) => page.locator(".powers-stage");

test("every power is on the rail and opens on the stage", async ({ page }) => {
  await page.goto("/powers");
  const rail = page.getByRole("navigation", { name: "All powers" });
  await expect(rail.getByRole("listitem")).toHaveCount(21);
  await expect(stage(page).getByRole("heading", { name: "Signal Cut" })).toBeVisible();

  await rail.getByRole("button", { name: "Lullaby" }).click();
  await expect(page).toHaveURL(/move=lullaby/u);
  await expect(stage(page).getByRole("heading", { name: "Lullaby" })).toBeVisible();
  await expect(rail.getByRole("button", { name: "Lullaby" })).toHaveAttribute(
    "aria-current",
    "true",
  );
});

test("a link opens on its power", async ({ page }) => {
  await page.goto("/powers?move=overheat");
  await expect(stage(page).getByRole("heading", { name: "Overheat" })).toBeVisible();
  await page.goto("/powers?move=nothing");
  await expect(stage(page).getByRole("heading", { name: "Signal Cut" })).toBeVisible();
});

test("dragging moves the picture by hand", async ({ page }) => {
  await page.goto("/powers?move=signal-cut");
  const bar = stage(page).getByRole("slider", { name: /Drag through Signal Cut/u });
  await expect(bar).toHaveValue(/\d/u);
  await bar.focus();
  await bar.press("Home");
  await page.waitForTimeout(200);
  const start = await drawn(page);
  await bar.press("End");
  await expect.poll(() => drawn(page)).not.toBe(start);
});

test("sound is off until it is asked for", async ({ page }) => {
  await page.goto("/powers");
  const sound = stage(page).getByRole("button", { name: "Sound off" });
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await sound.click();
  await expect(stage(page).getByRole("button", { name: "Sound on" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("reduced motion shows the finished frame and does not play", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/powers?move=zero-frame");
  await page.waitForTimeout(600);
  const first = await drawn(page);
  await page.waitForTimeout(500);
  expect(await drawn(page)).toBe(first);
});

test("weapon select changes the character with the arrow keys", async ({ page }) => {
  await page.goto("/powers?move=weapon-select");
  const weapons = stage(page).getByRole("radio");
  await expect(weapons).toHaveCount(3);
  await expect(weapons.nth(0)).toBeChecked();
  await weapons.nth(0).focus();
  await page.keyboard.press("ArrowRight");
  await expect(weapons.nth(1)).toBeChecked();
  await expect(page.locator("[data-theme-canvas]").first()).toHaveAttribute(
    "data-character",
    "mochi",
  );
});

test("the powers page fits a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const move of ["signal-cut", "wishbloom", "lattice-reforge", "weapon-select"]) {
    await page.goto(`/powers?move=${move}`);
    await expect(page.locator("h1")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
    ).toBeLessThanOrEqual(0);
  }
});
