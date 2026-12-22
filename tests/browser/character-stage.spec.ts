import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

/**
 * The home stage shows each character as one whole drawing. This checks, at the six release
 * widths, that the drawing fills its slot without being cropped or covered by a control, and that
 * a Studio link saved with clip and camera settings still opens.
 */

const widths = [320, 390, 768, 1024, 1440, 1920];
const characters = ["Kira", "Mochi", "Atlas"] as const;

for (const width of widths) {
  test(`the stage drawings are whole and uncovered at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
    await page.addInitScript(() => localStorage.setItem("anuime.character.v1", "kira"));
    await page.goto("/");
    const drawing = page.locator(".home-stage .world-stage-character[data-slotted]");
    for (const character of characters) {
      await page
        .getByRole("group", { name: "Choose a character world" })
        .getByRole("button", { name: new RegExp(character) })
        .click();
      await expect(drawing).toHaveAttribute(
        "src",
        `/characters/cast/${character.toLowerCase()}2.webp`,
      );
      await expect
        .poll(() => drawing.evaluate((image: HTMLImageElement) => image.naturalWidth))
        .toBeGreaterThan(0);
      const problems = await drawing.evaluate((image) => {
        const found: string[] = [];
        const style = getComputedStyle(image);
        if (style.objectFit !== "contain") found.push(`object-fit ${style.objectFit}`);
        if (style.maskImage !== "none") found.push("the drawing is faded by a mask");
        const box = image.getBoundingClientRect();
        const stage = image.closest(".home-stage")!.getBoundingClientRect();
        if (box.left < stage.left || box.right > stage.right + 1 || box.bottom > stage.bottom)
          found.push("the drawing leaves the stage");
        const top = box.top + Number.parseFloat(style.paddingTop);
        const items = image
          .closest(".home-stage")!
          .querySelectorAll("button, select, a, h1, p, .world-hero-bubble");
        for (const item of items) {
          if (!item.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }))
            continue;
          const rect = item.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          if (
            rect.left < box.right - 1 &&
            box.left < rect.right - 1 &&
            rect.top < box.bottom - 1 &&
            top < rect.bottom - 1
          )
            found.push(`covered by ${(item.textContent ?? "").trim().slice(0, 30)}`);
        }
        return found;
      });
      expect(problems).toEqual([]);
    }
  });
}

test("a Studio link saved with clip and camera settings still opens", async ({ page }) => {
  const scene = JSON.parse(
    readFileSync("tests/fixtures/scene-with-clips-and-camera.json", "utf8"),
  ) as object;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`/studio#scene=${encodeURIComponent(JSON.stringify(scene))}`);
  await expect(page.getByText("Opened a shared copy. Edit to save locally.")).toBeVisible();
  await page.getByRole("button", { name: "Character", exact: true }).click();
  await expect(page.getByText(/saved with clip or camera settings/)).toBeVisible();
  await expect(page.getByLabel("Camera angle")).toHaveCount(0);
  await expect(page.getByLabel("Pose and clip")).toHaveCount(0);
  await page.getByRole("button", { name: "Fire success" }).click();
  await expect(page.locator(".director-toast")).toContainText("Checkout complete");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Export image" }).click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.(png|svg)$/u);
});

test("/motion leads to the characters", async ({ page }) => {
  await page.goto("/motion");
  await expect(page).toHaveURL(/\/characters$/u);
});
