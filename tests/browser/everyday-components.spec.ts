import { expect, test, type Page } from "@playwright/test";

/** How the rebuilt everyday components answer a mouse, a keyboard and a blocked browser. */
const characters = ["kira", "mochi", "atlas"] as const;
type Character = (typeof characters)[number];

async function open(page: Page, item: string, character: Character) {
  await page.goto(`/components/${item}`);
  // Kira is already chosen when the page arrives, so for Kira choose Mochi first: only a page that
  // is running can answer.
  for (const name of character === "kira" ? ["mochi", "kira"] : [character]) {
    const option = page.locator(`[data-preview-character-option="${name}"]`);
    await expect(async () => {
      await option.click();
      await expect(option).toHaveAttribute("aria-pressed", "true", { timeout: 500 });
    }).toPass();
  }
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

for (const character of characters) {
  test.describe(`${character} navigation`, () => {
    test("tabs move with the arrow keys and show one page", async ({ page }) => {
      const stage = await open(page, "anuime-tabs", character);
      await stage.getByRole("tab", { name: "Brief" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(stage.getByRole("tab", { name: "Tokens" })).toHaveAttribute(
        "aria-selected",
        "true",
      );
      await expect(stage.getByRole("tabpanel")).toHaveCount(1);
      await expect(stage.getByRole("tabpanel")).toContainText("remain explicit");
      await page.keyboard.press("End");
      await expect(stage.getByRole("tab", { name: "Code" })).toBeFocused();
    });

    test("pagination moves, folds far pages and stops at the end", async ({ page }) => {
      const stage = await open(page, "anuime-pagination", character);
      const pages = stage.getByRole("navigation", { name: "Pagination" });
      await pages.getByRole("button", { name: "Page 5" }).click();
      await expect(pages.locator("[aria-current=page]")).toHaveText("5");
      await expect(pages.getByRole("button", { name: "Next page" })).toBeDisabled();
      const many = stage.getByRole("navigation", { name: "Many pages" });
      await expect(many.getByRole("button", { name: /^Page/u })).toHaveCount(5);
    });

    test("accordion opens one row at a time from the keyboard", async ({ page }) => {
      const stage = await open(page, "anuime-accordion", character);
      await expect(stage.getByText("Tab to a question")).toBeVisible();
      await stage.locator("summary").nth(1).focus();
      await page.keyboard.press("Enter");
      await expect(stage.getByText("They come from the theme")).toBeVisible();
      await expect(stage.locator("details[open]")).toHaveCount(1);
    });

    test("sidebar marks the page you are on", async ({ page }) => {
      const stage = await open(page, "anuime-sidebar", character);
      await stage.getByRole("link", { name: "People" }).click();
      await expect(stage.locator("[aria-current=page]")).toHaveText("People");
    });

    test("stepper goes forward, back and says when it is done", async ({ page }) => {
      const stage = await open(page, "anuime-stepper", character);
      const current = stage.locator("[aria-current=step]");
      await expect(current).toContainText("Review");
      await stage.getByRole("button", { name: "Back" }).click();
      await expect(current).toContainText("Draft");
      const forward = stage.locator("button").nth(1);
      for (let press = 0; press < 3; press += 1) await forward.click();
      await expect(current).toHaveCount(0);
      await expect(forward).toBeDisabled();
      await expect(stage.getByText(", done")).toHaveCount(3);
    });
  });

  test.describe(`${character} feedback`, () => {
    test("a note is announced, stays while you read it, and closes", async ({ page }) => {
      const stage = await open(page, "anuime-toast", character);
      await stage.getByRole("button", { name: "Raise an error" }).click();
      const note = page.getByText("Upload failed");
      await expect(note).toBeVisible();
      await note.hover();
      await page.waitForTimeout(6000);
      await expect(note).toBeVisible();
      await page.getByRole("button", { name: "Dismiss: Upload failed" }).click();
      await expect(note).toHaveCount(0);
    });

    test("a tooltip shows on focus, names the control and leaves on Escape", async ({ page }) => {
      const stage = await open(page, "anuime-tooltip", character);
      const control = stage.getByRole("button", { name: "Focus or hover" });
      await control.focus();
      await expect(stage.getByRole("tooltip")).toBeVisible();
      await expect(control).toHaveAccessibleDescription("Saves to every device");
      await page.keyboard.press("Escape");
      await expect(stage.getByRole("tooltip")).toBeHidden();
    });

    test("alerts close one by one", async ({ page }) => {
      const stage = await open(page, "anuime-alert", character);
      const close = stage.getByRole("button", { name: /Dismiss|Close/u });
      for (let left = await close.count(); left > 0; left -= 1) {
        await close.first().click();
        await expect(close).toHaveCount(left - 1);
      }
      await stage.getByRole("button", { name: "Bring them back" }).click();
      await expect(close.first()).toBeVisible();
    });
  });

  test.describe(`${character} overlays`, () => {
    test("dialog opens, closes on Escape and gives focus back", async ({ page }) => {
      const stage = await open(page, "anuime-dialog", character);
      const trigger = stage.getByRole("button", { name: "Open dialog" });
      await trigger.click();
      const dialog = page.getByRole("dialog", { name: "Invite your team" });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAccessibleDescription(
        "Anyone with the link can join until Friday.",
      );
      await expect(dialog.getByRole("button", { name: "Done" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      await trigger.click();
      await page.mouse.click(5, 5);
      await expect(dialog).toBeHidden();
    });

    test("alert dialog waits for an answer, safe one first", async ({ page }) => {
      const stage = await open(page, "anuime-alert-dialog", character);
      await stage.getByRole("button", { name: "Delete project" }).click();
      const dialog = page.getByRole("alertdialog", { name: "Delete this project?" });
      await expect(dialog.getByRole("button", { name: "Keep it" })).toBeFocused();
      await page.mouse.click(5, 5);
      await expect(dialog).toBeVisible();
      await dialog.getByRole("button", { name: "Delete" }).click();
      await expect(dialog).toBeHidden();
      await expect(stage.getByText("Deleted.")).toBeVisible();
    });

    test("sheet and drawer reach their edge and close", async ({ page }) => {
      const width = page.viewportSize()!.width;
      const sheets = await open(page, "anuime-sheet", character);
      await sheets.getByRole("button", { name: "Open settings" }).click();
      const sheet = page.getByRole("dialog", { name: "Settings" });
      await expect
        .poll(async () => {
          const box = await sheet.boundingBox();
          return Math.round(box!.x + box!.width);
        })
        .toBe(width);
      await sheet.getByRole("button", { name: "Close" }).click();
      await expect(sheet).toBeHidden();
      const drawers = await open(page, "anuime-drawer", character);
      await drawers.getByRole("button", { name: "From the left" }).click();
      const drawer = page.getByRole("dialog", { name: "Filters" });
      await expect.poll(async () => Math.round((await drawer.boundingBox())!.x)).toBe(0);
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
    });

    test("command palette finds, points and runs from the keyboard", async ({ page }) => {
      const stage = await open(page, "anuime-command-palette", character);
      await stage.getByRole("button", { name: "Open command palette" }).click();
      const input = page.getByRole("combobox", { name: "Search commands" });
      const commands = page.getByRole("listbox", { name: "Commands" });
      await expect(input).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(commands.getByRole("option", { selected: true })).toContainText("Find a page");
      await input.fill("zzz");
      await expect(commands.getByRole("option")).toHaveCount(0);
      await input.fill("invite");
      await page.keyboard.press("Enter");
      await expect(input).toBeHidden();
      await expect(stage.getByText("Invite someone.")).toBeVisible();
    });
  });

  test.describe(`${character} data`, () => {
    test("a table sorts from its heading and says which way", async ({ page }) => {
      const stage = await open(page, "anuime-data-table", character);
      const first = stage.locator("tbody tr").first();
      await expect(first).toContainText("South server");
      const heading = stage.getByRole("columnheader", { name: "Load" });
      await expect(heading).toHaveAttribute("aria-sort", "descending");
      await heading.getByRole("button").press("Enter");
      await expect(heading).toHaveAttribute("aria-sort", "ascending");
      await expect(first).toContainText("East server");
    });

    test("bar chart is one stop, then the arrow keys", async ({ page }) => {
      const stage = await open(page, "anuime-bar-chart", character);
      const chart = stage.getByRole("group", { name: "Orders each day this week" });
      await chart.locator("button[tabindex='0']").focus();
      await expect(chart.getByRole("button", { name: "Thu, 10 orders" })).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(chart.getByRole("button", { name: "Fri, 6 orders" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      await expect(chart.locator("p")).toContainText("6");
    });

    test("progress says how far along it is", async ({ page }) => {
      const stage = await open(page, "anuime-progress", character);
      await expect(stage.getByRole("progressbar", { name: "Uploading photos" })).toHaveAttribute(
        "aria-valuenow",
        "68",
      );
      await stage.getByRole("button", { name: "Add more" }).click();
      await expect(stage.getByRole("progressbar", { name: "Storage used" })).toHaveAttribute(
        "aria-valuenow",
        "84",
      );
    });

    test("profile card shows its whole picture and stays pressed", async ({ page }) => {
      const stage = await open(page, "anuime-profile-card", character);
      const picture = stage.locator("article img");
      await expect(picture).toHaveCSS("object-fit", "contain");
      await expect
        .poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth))
        .toBeGreaterThan(100);
      const follow = stage.getByRole("button", { name: /^Follow /u });
      await follow.click();
      await expect(follow).toHaveAttribute("aria-pressed", "true");
      await expect(follow).toContainText("Following");
    });

    test("carousel moves with its buttons and arrow keys, and stops at the ends", async ({
      page,
    }) => {
      const stage = await open(page, "anuime-carousel", character);
      const previous = stage.getByRole("button", { name: "Previous" });
      await expect(previous).toHaveAttribute("aria-disabled", "true");
      await stage.getByRole("button", { name: "Next" }).click();
      await expect(stage.getByText("2 of 5")).toBeVisible();
      await expect(previous).toHaveAttribute("aria-disabled", "false");
      await stage.getByRole("list").focus();
      await page.keyboard.press("ArrowLeft");
      await expect(stage.getByText("1 of 5")).toBeVisible();
    });
  });

  test.describe(`${character} redraws`, () => {
    test("a switch flips and says so, and a disabled one stays put", async ({ page }) => {
      const stage = await open(page, "anuime-switch", character);
      const summary = stage.getByRole("switch", { name: "Weekly summary" });
      await summary.click();
      await expect(summary).toBeChecked();
      await page.keyboard.press("Space");
      await expect(summary).not.toBeChecked();
      await expect(stage.getByRole("switch", { name: "Beta features" })).toBeDisabled();
    });

    test("a toggle stays down until pressed again", async ({ page }) => {
      const stage = await open(page, "anuime-toggle", character);
      const muted = stage.getByRole("button", { name: "Muted" });
      await muted.click();
      await expect(muted).toHaveAttribute("aria-pressed", "true");
      await muted.click();
      await expect(muted).toHaveAttribute("aria-pressed", "false");
    });

    test("a popover opens, takes focus and gives it back", async ({ page }) => {
      const stage = await open(page, "anuime-popover", character);
      const trigger = stage.getByRole("button", { name: "Open contextual note" });
      await trigger.click();
      const panel = stage.getByRole("region", { name: "Construction note" });
      await expect(panel).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(panel).toHaveCount(0);
      await expect(trigger).toBeFocused();
    });

    test("a hover card shows on focus and leaves on Escape", async ({ page }) => {
      const stage = await open(page, "anuime-hover-card", character);
      await stage.getByRole("button").focus();
      await expect(stage.getByRole("tooltip")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(stage.getByRole("tooltip")).toBeHidden();
    });

    test("a context menu opens at the pointer and from the keys", async ({ page }) => {
      const stage = await open(page, "anuime-context-menu", character);
      const zone = stage.getByRole("button", { name: /Right-click here/u });
      await zone.click({ button: "right", position: { x: 40, y: 30 } });
      const menu = stage.getByRole("menu", { name: "Context actions" });
      await expect(menu.getByRole("menuitem", { name: "Inspect signal" })).toBeFocused();
      await page.keyboard.press("ArrowDown");
      await expect(menu.getByRole("menuitem", { name: "Duplicate" })).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(menu).toHaveCount(0);
      await expect(zone).toBeFocused();
      await page.keyboard.press("Shift+F10");
      await expect(menu).toBeVisible();
    });

    test("a menubar moves sideways and takes its open menu along", async ({ page }) => {
      const stage = await open(page, "anuime-menubar", character);
      const bar = stage.getByRole("menubar");
      await bar.getByRole("menuitem", { name: "File" }).click();
      await expect(stage.getByRole("menu", { name: "File" })).toBeVisible();
      await page.keyboard.press("ArrowRight");
      await expect(stage.getByRole("menu", { name: "Edit" })).toBeVisible();
      await expect(stage.getByRole("menu", { name: "File" })).toHaveCount(0);
      await page.keyboard.press("Escape");
      await expect(bar.getByRole("menuitem", { name: "Edit" })).toBeFocused();
    });

    test("a toolbar moves with the arrow keys", async ({ page }) => {
      const stage = await open(page, "anuime-toolbar", character);
      await stage.getByRole("button", { name: "Edit" }).focus();
      await page.keyboard.press("ArrowRight");
      await expect(stage.getByRole("button", { name: "Copy" })).toBeFocused();
      await page.keyboard.press("End");
      await expect(stage.getByRole("button", { name: "Delete" })).toBeFocused();
    });

    test("a field ties its label and note to the control", async ({ page }) => {
      const stage = await open(page, "anuime-field", character);
      const box = stage.getByRole("textbox", { name: "Workspace name" });
      await expect(box).toHaveAccessibleDescription("Your team sees this in the sidebar.");
    });

    test("site navigation folds behind a button on a phone", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 800 });
      const stage = await open(page, "anuime-navigation-menu", character);
      const docs = stage.getByRole("link", { name: "Docs" });
      await expect(docs).toBeHidden();
      await stage.getByRole("button", { name: "Menu" }).click();
      await expect(docs).toBeVisible();
      expect((await docs.boundingBox())?.height).toBeGreaterThanOrEqual(44);
    });
  });
}
