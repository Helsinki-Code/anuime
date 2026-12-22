import { expect, test, type Page } from "@playwright/test";

/** How the specials and signature components answer a mouse and a keyboard. */
async function open(page: Page, item: string) {
  await page.goto(`/components/${item}`);
  await page.waitForLoadState("networkidle");
  return page.locator("[data-component-specimen]").first();
}

for (const [item, label] of [
  ["anuime-guard-toggle", "Guard the drafts"],
  ["anuime-moon-toggle", "Night mode"],
  ["anuime-failsafe-switch", "Lock the door"],
] as const) {
  test(`${item} turns on from the keyboard`, async ({ page }) => {
    const stage = await open(page, item);
    const control = stage.getByRole("switch", { name: label });
    await expect(control).not.toBeChecked();
    await control.focus();
    await page.keyboard.press("Space");
    await expect(control).toBeChecked();
    await expect(control).toBeFocused();
  });
}

for (const [item, name, done] of [
  ["anuime-cut-button", "Deploy", "Clean."],
  ["anuime-wish-button", "Make a wish", "It bloomed!"],
  ["anuime-build-button", "Build it", "System locked"],
] as const) {
  test(`${item} says when it is done`, async ({ page }) => {
    const stage = await open(page, item);
    const run = stage.getByRole("button").first();
    await expect(run).toHaveAccessibleName(name);
    await run.click();
    await expect(run).toContainText(done, { timeout: 6000 });
    await expect(stage.getByRole("button").nth(1)).toBeDisabled();
  });
}

for (const item of ["anuime-cut-list", "anuime-pearl-shelf", "anuime-load-stack"]) {
  test(`${item} is put in order with the arrow keys`, async ({ page }) => {
    const stage = await open(page, item);
    const list = stage.getByRole("list").first();
    const pieces = list.getByRole("button");
    const names = () =>
      list.getByRole("listitem").evaluateAll((all) => all.map((one) => one.textContent));
    const before = await names();
    await pieces.nth(1).focus();
    await page.keyboard.press(item === "anuime-pearl-shelf" ? "ArrowLeft" : "ArrowUp");
    await expect.poll(names).not.toEqual(before);
  });
}

for (const item of ["anuime-closed-eye-field", "anuime-whisper-field", "anuime-bolted-field"]) {
  test(`${item} shows and hides what was typed`, async ({ page }) => {
    const stage = await open(page, item);
    const field = stage.locator("input").first();
    await expect(field).toHaveAttribute("type", "password");
    await stage.getByRole("button", { name: /^Show/ }).click();
    await expect(field).toHaveAttribute("type", "text");
    await stage.getByRole("button", { name: /^Hide/ }).click();
    await expect(field).toHaveAttribute("type", "password");
  });
}

test("one breath gives time to keep a file, then lets it go", async ({ page }) => {
  const stage = await open(page, "anuime-one-breath");
  const drop = stage.getByRole("button", { name: /^Delete/ });
  const count = await drop.count();
  await drop.first().click();
  await stage.getByRole("button", { name: /^Stop/ }).click();
  await expect(drop).toHaveCount(count);
  await drop.first().click();
  await expect(stage.getByRole("button", { name: /^Stop/ })).toHaveCount(0, { timeout: 8000 });
  await expect(drop).toHaveCount(count - 1);
});

test("three bolts lock one after another", async ({ page }) => {
  const stage = await open(page, "anuime-three-bolts");
  const said = stage.getByRole("status");
  const safe = await said.textContent();
  await stage.getByRole("button", { name: "Change something" }).click();
  await expect(said).not.toHaveText(safe!);
  await expect(said).toHaveText(safe!, { timeout: 6000 });
});

test("a retired component leads to its replacement", async ({ page }) => {
  await page.goto("/components/anuime-mochi-pearl-button");
  await expect(page).toHaveURL(/\/components\/anuime-wish-button$/u);
});
