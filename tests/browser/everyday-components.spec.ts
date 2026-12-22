import { expect, test, type Page } from "@playwright/test";

/** How the rebuilt everyday components answer a mouse, a keyboard and a blocked browser. */
const characters = ["kira", "mochi", "atlas"] as const;
type Character = (typeof characters)[number];

async function open(page: Page, item: string, character: Character) {
  await page.goto(`/components/${item}`);
  const option = page.locator(`[data-preview-character-option="${character}"]`);
  // One character is already chosen when the page arrives, so choose another first. Only a page
  // that is running can answer.
  const other = page.locator(
    `[data-preview-character-option="${character === "kira" ? "mochi" : "kira"}"]`,
  );
  await expect(async () => {
    await other.click();
    await expect(other).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
  }).toPass();
  await option.click();
  await expect(option).toHaveAttribute("aria-pressed", "true");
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

for (const character of characters) {
  test.describe(`${character} form controls`, () => {
    test("text field says what is wrong, then that it is right", async ({ page }) => {
      const stage = await open(page, "anuime-input", character);
      const email = stage.getByLabel("Email");
      await expect(email).toHaveAttribute("aria-invalid", "true");
      await expect(email).toHaveAccessibleDescription("The end of the address is missing.");
      await email.fill("hello@anuime.com");
      await expect(email).not.toHaveAttribute("aria-invalid", "true");
      await expect(email).toHaveAccessibleDescription("That works.");
    });

    test("combobox filters, moves and chooses from the keyboard", async ({ page }) => {
      const stage = await open(page, "anuime-combobox", character);
      const field = stage.getByRole("combobox");
      await field.fill("b");
      await expect(stage.getByRole("option")).toHaveText(["Badge", "Button"]);
      await page.keyboard.press("ArrowDown");
      await expect(stage.getByRole("option", { name: "Button" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await page.keyboard.press("Enter");
      await expect(field).toHaveValue("Button");
      await expect(field).toBeFocused();
      await expect(stage.getByRole("listbox")).toHaveCount(0);
      await field.fill("zzz");
      await expect(stage.getByRole("option")).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(field).toHaveAttribute("aria-expanded", "false");
    });

    test("select, checkbox, radio and slider answer the keyboard", async ({ page }) => {
      let stage = await open(page, "anuime-select", character);
      await stage.getByRole("combobox").selectOption("atlas");
      await expect(stage.getByRole("combobox")).toHaveValue("atlas");

      stage = await open(page, "anuime-checkbox", character);
      const parent = stage.getByRole("checkbox", { name: "Email me" });
      expect(await parent.evaluate((box: HTMLInputElement) => box.indeterminate)).toBe(true);
      await parent.focus();
      await page.keyboard.press("Space");
      await expect(stage.getByRole("checkbox", { name: "Monthly summary" })).toBeChecked();

      stage = await open(page, "anuime-radio-group", character);
      await stage.getByRole("radio", { name: "Standard" }).focus();
      await page.keyboard.press("ArrowDown");
      await expect(stage.getByRole("radio", { name: "Express" })).toBeChecked();

      stage = await open(page, "anuime-slider", character);
      const lower = stage.getByRole("slider", { name: "Price minimum" });
      await lower.focus();
      await page.keyboard.press("End");
      // It stops at the upper thumb.
      await expect(lower).toHaveValue("75");
    });

    test("code entry takes a pasted code with a space in it", async ({ page }) => {
      const stage = await open(page, "anuime-input-otp", character);
      const code = stage.getByLabel("Verification code");
      await code.fill("123 456");
      await expect(code).toHaveValue("123456");
    });

    test("calendar moves by day, week and month", async ({ page }) => {
      const stage = await open(page, "anuime-calendar", character);
      const calendar = stage.getByRole("group", { name: "Launch date" });
      await calendar.getByRole("button", { name: "Wednesday, January 13, 2027" }).focus();
      await page.keyboard.press("ArrowDown");
      await expect(calendar.getByRole("button", { name: /January 20/u })).toBeFocused();
      await page.keyboard.press("PageDown");
      await expect(calendar.getByRole("button", { name: /February 20/u })).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(
        calendar.getByRole("gridcell", { name: /February 20/u, selected: true }),
      ).toBeVisible();
    });

    test("date field takes a day from its calendar and gives focus back", async ({ page }) => {
      const stage = await open(page, "anuime-date-control", character);
      const opener = stage.getByRole("button", { name: "Open the calendar for Launch date" });
      await opener.click();
      await expect(stage.getByRole("button", { name: /January 13/u })).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Enter");
      await expect(stage.getByLabel("Launch date", { exact: true })).toHaveValue("2027-01-14");
      await expect(opener).toBeFocused();
    });

    test("number stepper stops at its limits", async ({ page }) => {
      const stage = await open(page, "anuime-number-stepper", character);
      const count = stage.getByRole("spinbutton", { name: "Quantity" });
      await count.focus();
      await page.keyboard.press("ArrowUp");
      await expect(count).toHaveAttribute("aria-valuenow", "4");
      await page.keyboard.press("End");
      await expect(count).toHaveAttribute("aria-valuenow", "6");
      await expect(stage.getByRole("button", { name: "More: Quantity" })).toBeDisabled();
    });

    test("file drop holds files, refuses a big one, and lets go", async ({ page }) => {
      const stage = await open(page, "anuime-file-drop", character);
      const input = stage.getByLabel("Attachments", { exact: true });
      await input.setInputFiles([
        { name: "plan.txt", mimeType: "text/plain", buffer: Buffer.from("plan") },
        { name: "film.mov", mimeType: "video/quicktime", buffer: Buffer.alloc(6_000_000) },
      ]);
      await expect(stage.getByText("plan.txt")).toBeVisible();
      await expect(stage.getByText("film.mov is larger than 5.0 MB.")).toBeVisible();
      expect(await input.evaluate((field: HTMLInputElement) => field.files?.length)).toBe(1);
      await stage.getByRole("button", { name: "Remove plan.txt" }).click();
      await expect(stage.getByText("plan.txt")).toHaveCount(0);
    });

    test("tags are added, refused twice, and removed", async ({ page }) => {
      const stage = await open(page, "anuime-tag-input", character);
      const field = stage.getByRole("textbox");
      await field.fill("fresh");
      await page.keyboard.press("Enter");
      await expect(stage.getByRole("listitem")).toHaveCount(4);
      await field.fill("fresh");
      await page.keyboard.press("Enter");
      await expect(stage.getByRole("listitem")).toHaveCount(4);
      await page.keyboard.press("Backspace");
      await expect(stage.getByRole("listitem")).toHaveCount(3);
    });

    test("rating moves with the arrow keys", async ({ page }) => {
      const stage = await open(page, "anuime-rating", character);
      await stage.getByRole("radio", { name: /^4 of 5/u }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(stage.getByRole("radio", { name: /^5 of 5/u })).toBeChecked();
    });
  });
}
