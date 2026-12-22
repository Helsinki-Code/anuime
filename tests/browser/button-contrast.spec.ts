import { expect, test, type Locator } from "@playwright/test";

/** Lowest WCAG contrast between a button's own fill and any text inside it. */
function contrast(button: Locator) {
  return button.evaluate((element) => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const paint = (colors: string[]) => {
      for (const color of colors) {
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
      }
      const [r, g, b] = context.getImageData(0, 0, 1, 1).data;
      const linear = (value: number) =>
        value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4;
      return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
    };
    const fill = getComputedStyle(element).backgroundColor;
    const ratios = [element, ...element.querySelectorAll("*")].map((node) => {
      const text = paint(["#fff", fill, getComputedStyle(node).color]);
      const back = paint(["#fff", fill]);
      return (Math.max(text, back) + 0.05) / (Math.min(text, back) + 0.05);
    });
    return Math.min(...ratios);
  });
}

for (const colorScheme of ["light", "dark"] as const) {
  test(`pressed Studio buttons are readable in ${colorScheme} mode`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
    await page.goto("/studio");
    // A click before the page is interactive does nothing, so repeat it until the scene opens.
    await expect(async () => {
      await page.getByRole("button", { name: /^Kira/ }).first().click({ timeout: 1000 });
      await expect(page.getByRole("button", { name: "Hide character" })).toBeVisible({
        timeout: 1000,
      });
    }).toPass();
    const pressed = page.locator('.scene-studio button[aria-pressed="true"]:visible');
    // The mode, the page, the layer and "Hide character".
    expect(await pressed.count()).toBeGreaterThanOrEqual(4);
    for (const button of await pressed.all()) {
      expect(await contrast(button), await button.innerText()).toBeGreaterThanOrEqual(4.5);
    }
  });
}

for (const character of ["kira", "mochi", "atlas"]) {
  test(`the main home button is readable day and night for ${character}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(
      (value) => localStorage.setItem("anuime.character.v1", value),
      character,
    );
    await page.goto("/");
    const stage = page.locator(`.home-stage[data-world="${character}"]`);
    const button = stage.getByRole("link", { name: "Explore components" });
    await expect(button).toBeVisible();
    expect(await contrast(button)).toBeGreaterThanOrEqual(4.5);
    await expect(async () => {
      await stage.getByRole("button", { name: "Day lighting" }).click({ timeout: 1000 });
      await expect(stage).toHaveAttribute("data-world-theme", "light", { timeout: 1000 });
    }).toPass();
    expect(await contrast(button)).toBeGreaterThanOrEqual(4.5);
  });
}
