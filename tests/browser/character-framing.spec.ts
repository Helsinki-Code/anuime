import { expect, test, type Page } from "@playwright/test";

/**
 * Release gate for the 3D character stage (AnUIme 2.5, P0).
 *
 * Every character is loaded at the six release widths in portrait and landscape. The test
 * asserts that the model finishes loading with its textures, that exactly one model file is
 * downloaded, that no control overlaps the character slot, and it saves a screenshot of each
 * composition (plus one mid-signature frame) for visual review in
 * test-results/character-framing/.
 */

const widths = [320, 390, 768, 1024, 1440, 1920];
const characters = ["Kira", "Mochi", "Atlas"] as const;

function viewportsFor(width: number) {
  const phone = width < 768;
  return [
    { orientation: "portrait", width, height: Math.round(width * (phone ? 2.16 : 1.33)) },
    {
      orientation: "landscape",
      width,
      height: Math.max(320, Math.round(width * (phone ? 0.46 : 0.56))),
    },
  ] as const;
}

test.use({
  launchOptions: {
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  },
  contextOptions: { reducedMotion: "no-preference" },
});

type Rect = { left: number; top: number; right: number; bottom: number };
const intersects = (a: Rect, b: Rect) =>
  a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;

/** Full-page capture clipped to the stage, so the sticky site header never covers the shot. */
async function captureStage(page: Page, path: string) {
  const box = await page.locator(".home-stage").evaluate((element) => {
    const rect = element.getBoundingClientRect();
    return {
      x: rect.left + scrollX,
      y: rect.top + scrollY,
      width: rect.width,
      height: rect.height,
    };
  });
  await page.screenshot({ path, fullPage: true, clip: box });
}

async function controlOverlaps(page: Page) {
  return page.evaluate(() => {
    const slot = document.querySelector("[data-character-slot]")?.getBoundingClientRect();
    if (!slot) return ["missing slot"];
    const stage = document.querySelector(".home-stage");
    const controls = stage?.querySelectorAll("button, select, a, h1, p") ?? [];
    const hits: string[] = [];
    for (const control of controls) {
      // Closed <details> content keeps a layout box in current Chromium; skip what isn't shown.
      if (!control.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }))
        continue;
      const rect = control.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (
        rect.left < slot.right - 1 &&
        slot.left < rect.right - 1 &&
        rect.top < slot.bottom - 1 &&
        slot.top < rect.bottom - 1
      )
        hits.push(`${control.tagName}:${(control.textContent ?? "").trim().slice(0, 30)}`);
    }
    return hits;
  });
}

for (const width of widths) {
  for (const viewport of viewportsFor(width)) {
    test(`characters frame cleanly at ${width}px ${viewport.orientation}`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      const models: string[] = [];
      const textureErrors: string[] = [];
      page.on("request", (request) => {
        if (request.url().endsWith(".glb")) models.push(new URL(request.url()).pathname);
      });
      page.on("console", (message) => {
        const text = message.text();
        if (/texture|Content Security Policy|3D stage fallback/i.test(text))
          textureErrors.push(text);
      });
      // Returning visitor: resume Kira without replaying the opening.
      await page.addInitScript(() => localStorage.setItem("anuime.character.v1", "kira"));
      await page.goto("/");
      const stage = page.locator(".home-stage");

      for (const character of characters) {
        models.length = 0;
        await page
          .getByRole("group", { name: "Choose a character world" })
          .getByRole("button", { name: new RegExp(character) })
          .click();
        await page.getByRole("button", { name: "View in 3D" }).click();
        await expect(stage).toHaveAttribute("data-model-state", "ready", { timeout: 45_000 });

        const expected = viewport.width < 760 ? "mobile" : "desktop";
        expect(models).toEqual([
          `/characters/3d-models/${character.toLowerCase()}-${expected}.glb`,
        ]);
        expect(await controlOverlaps(page)).toEqual([]);

        await page.waitForTimeout(600);
        await captureStage(
          page,
          `test-results/character-framing/${character.toLowerCase()}-${width}-${viewport.orientation}.png`,
        );
        await page.getByRole("button", { name: new RegExp(`Play ${character}`) }).click();
        await page.waitForTimeout(450);
        await captureStage(
          page,
          `test-results/character-framing/${character.toLowerCase()}-${width}-${viewport.orientation}-signature.png`,
        );
        await page.getByRole("button", { name: "Show illustration" }).click();
      }
      expect(textureErrors).toEqual([]);
    });
  }
}

test("illustrated fallback stays inside the slot when the model is unavailable", async ({
  page,
}) => {
  await page.route("**/*.glb", (route) => route.abort());
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.addInitScript(() => localStorage.setItem("anuime.character.v1", "kira"));
  await page.goto("/");
  await page.getByRole("button", { name: "View in 3D" }).click();
  const stage = page.locator(".home-stage");
  await expect(stage).toHaveAttribute("data-model-state", "fallback", { timeout: 30_000 });
  const [slot, art] = await Promise.all([
    page.locator("[data-character-slot]").boundingBox(),
    page.locator(".world-stage-character").boundingBox(),
  ]);
  expect(slot && art).toBeTruthy();
  const toRect = (box: { x: number; y: number; width: number; height: number }): Rect => ({
    left: box.x,
    top: box.y,
    right: box.x + box.width,
    bottom: box.y + box.height,
  });
  expect(intersects(toRect(slot!), toRect(art!))).toBe(true);
  expect(Math.abs(art!.x - slot!.x)).toBeLessThan(2);
  expect(Math.abs(art!.height - slot!.height)).toBeLessThan(2);
  await expect(page.getByRole("status").filter({ hasText: "Illustrated mode" })).toBeVisible();
});
