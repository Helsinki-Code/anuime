import { expect, test } from "@playwright/test";

/**
 * Studio 3.0 (AnUIme 2.5, sections 9 and 14): responsive grids, resize handles with alignment
 * guides, multiple pages, undo and redo, export, and save and reload of local projects.
 */

test.skip(
  ({ isMobile }) => isMobile,
  "Desktop editing workflow; mobile panels are covered elsewhere.",
);

test("resize, pages, undo, export, save and reload", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/studio");
  await page.getByRole("button", { name: "Start from scratch" }).click();
  const add = page.getByRole("button", { name: /^Add to/ });
  for (let i = 0; i < 3; i++) await add.click();
  await page.locator(".scene-outline button", { hasText: "Section" }).first().click();
  await page.getByLabel("Layout").selectOption("grid");
  await page.getByLabel("Desktop", { exact: true }).fill("4");

  const nodes = page.locator(".scene-preview-device .canvas-node");
  await expect(nodes).toHaveCount(3);
  await nodes.first().dispatchEvent("pointerdown");
  const handle = page.getByRole("button", { name: /Resize width, 1 of 4 columns on desktop/ });
  await expect(handle).toBeVisible();
  const before = (await nodes.first().boundingBox())!;
  const grip = (await handle.boundingBox())!;
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + before.width * 1.1, grip.y + grip.height / 2, { steps: 8 });
  await expect(page.locator(".scene-guide")).toHaveCount(5);
  await expect(page.locator(".scene-guide-label")).toHaveText("2 / 4 columns");
  await page.mouse.up();
  await expect(page.getByLabel("Columns spanned")).toHaveValue("2");
  const wide = (await nodes.first().boundingBox())!.width;
  expect(wide).toBeGreaterThan(before.width * 1.8);

  // Keyboard resizing is the accessible alternative to dragging.
  await page.getByRole("button", { name: /Resize width, 2 of 4/ }).press("ArrowRight");
  await expect(page.getByLabel("Columns spanned")).toHaveValue("3");
  await page.keyboard.press("Control+z");
  await expect(page.getByLabel("Columns spanned")).toHaveValue("2");
  await page.keyboard.press("Control+Shift+z");
  await expect(page.getByLabel("Columns spanned")).toHaveValue("3");

  await page.getByLabel("New page").fill("Pricing plans");
  await page.getByRole("button", { name: "Add page" }).click();
  await add.click();
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  const nav = page.getByRole("navigation", { name: "Pages" });
  await expect(nav.getByRole("link")).toHaveText(["Home", "Pricing plans"]);
  await nav.getByRole("link", { name: "Home" }).click();
  // Only the resized node carries a span; it keeps three of four columns in preview.
  await expect(page.locator(".scene-preview-device .scene-layout > [data-span-item]")).toHaveCount(
    1,
  );

  await page.getByRole("button", { name: "Code", exact: true }).click();
  await expect(page.locator(".scene-code")).toContainText('page === "pricing-plans"');
  await expect(page.locator(".scene-code")).toContainText('"--scene-desktop-span":3');
  await expect(page.locator(".scene-studio-bar [role=status]")).toHaveText("Saved on this device");

  await page.goto("/studio/projects");
  await expect(page.getByText(/2 pages/)).toBeVisible();
  await page
    .getByRole("link", { name: /Open in Studio/ })
    .first()
    .click();
  await expect(page.locator(".scene-pages li > button")).toHaveCount(2);
  await page.locator(".scene-preview-device .canvas-node").first().dispatchEvent("pointerdown");
  await expect(page.getByLabel("Columns spanned")).toHaveValue("3");
});
