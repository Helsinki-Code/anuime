import { expect, test } from "@playwright/test";

/** Premium product experiences (AnUIme 2.5, section 10): each template is a working product. */

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("Kira portfolio: gallery, case studies, writing and validated contact", async ({ page }) => {
  await page.goto("/templates/kira");
  const app = page.locator(".premium-app");
  await app.getByRole("button", { name: "Motion", exact: true }).click();
  await expect(app.locator(".kp-card")).toHaveCount(1);
  await app.getByRole("button", { name: /Afterimage, Motion/ }).click();
  await expect(app.getByRole("heading", { name: "Afterimage" })).toBeFocused();
  await app.getByRole("button", { name: /Next: Night Signal/ }).click();
  await expect(app.getByRole("heading", { name: "Night Signal" })).toBeVisible();
  await app.getByRole("button", { name: "Writing" }).click();
  await app.getByRole("button", { name: /Cutting on the beat/ }).click();
  await expect(app.getByText("6 minute read")).toBeVisible();
  await app.getByRole("button", { name: "Contact" }).click();
  await app.getByRole("button", { name: "Send message" }).click();
  await expect(app.getByRole("alert")).toContainText("Check the highlighted fields");
  await app.getByLabel("Name").fill("Vee");
  await app.getByLabel("Email").fill("vee@example.com");
  await app.getByLabel("Project in a sentence").fill("A title sequence for a short film festival.");
  await app.getByRole("button", { name: "Send message" }).click();
  await expect(app.getByRole("status").filter({ hasText: "Message sent" })).toBeVisible();
});

test("Mochi community: onboarding, posting, reactions, events and achievements", async ({
  page,
}) => {
  await page.goto("/templates/mochi");
  const app = page.locator(".premium-app");
  await app.getByRole("button", { name: "Continue" }).click();
  await expect(app.getByText("Choose a name the club will see.")).toBeVisible();
  await app.getByLabel("Display name").fill("Vee");
  await app.getByRole("button", { name: "Continue" }).click();
  await app.getByText("Tea", { exact: true }).click();
  await app.getByRole("button", { name: "Continue" }).click();
  await app.getByRole("button", { name: "Join the club" }).click();
  await app.getByLabel("Share a thought").fill("Hello moonlit club!");
  await app.getByRole("button", { name: "Post", exact: true }).click();
  await expect(app.locator(".mc-post").first()).toContainText("Hello moonlit club!");
  const sparkle = app.getByRole("button", { name: /^Sparkle, 12/ });
  await sparkle.click();
  await expect(app.getByRole("button", { name: /^Sparkle, 13/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await app.getByRole("button", { name: "Events" }).click();
  await app.getByRole("button", { name: "RSVP" }).first().click();
  await app.getByRole("button", { name: "RSVP" }).first().click();
  await app.getByRole("button", { name: "Achievements" }).click();
  await expect(app.locator(".mc-achievements li[data-unlocked]")).toHaveCount(2);
  await app.getByRole("button", { name: "Members" }).click();
  await expect(app.locator(".mc-board li[data-me]")).toContainText("Vee");
});

test("Atlas SaaS: auth errors, invitations, seats, roles, billing and states", async ({ page }) => {
  await page.goto("/templates/atlas");
  const app = page.locator(".premium-app");
  await app.getByLabel("Password").fill("wrong-password");
  await app.getByRole("button", { name: "Sign in" }).click();
  await expect(app.getByRole("alert")).toContainText("Email or password is incorrect");
  await app.getByLabel("Password").fill("correct-horse");
  await app.getByRole("button", { name: "Sign in" }).click();
  const nav = app.getByRole("navigation", { name: "Application" });
  await expect(app.getByRole("heading", { name: "Orbit Studio" })).toBeVisible();

  await nav.getByRole("button", { name: /Team$/ }).click();
  await app.getByLabel("Role for Ada").selectOption("viewer");
  await expect(app.getByRole("alert")).toContainText("at least one owner");
  await app.getByLabel("Invite by email").fill("max@orbit.studio");
  await app.getByRole("button", { name: "Send invite" }).click();
  await expect(app.getByText("No seats left")).toBeVisible();

  await nav.getByRole("button", { name: /Billing$/ }).click();
  await app.getByRole("button", { name: "Upgrade" }).first().click();
  await app.getByRole("button", { name: "Confirm" }).click();
  await expect(app.getByText("Team plan · $29/month")).toBeVisible();
  await expect(app.getByText("INV-1040")).toBeVisible();

  await nav.getByRole("button", { name: /Team$/ }).click();
  await app.getByLabel("Invite by email").fill("max@orbit.studio");
  await app.getByRole("button", { name: "Send invite" }).click();
  await expect(
    app.getByRole("cell", { name: /max@orbit.studio Invitation pending/ }),
  ).toBeVisible();

  for (const [state, text] of [
    ["loading", "Loading team"],
    ["empty", "No teammates data yet"],
    ["error", "Could not reach the workspace service"],
  ] as const) {
    await app.getByLabel("Preview state").selectOption(state);
    await expect(app.getByText(text)).toBeVisible();
  }
});
