// The Make Mascot agent: AnUIme's own model (claude-sonnet-5-5 through the
// Neon AI Gateway by default) reads the customer's site and decides the
// business, the theme and where images belong. The calling agent only has to
// hand over the site. Everything the model says is validated here; when the
// answer is missing or unusable the deterministic planner is used instead.

import { SLOT_KINDS, type SlotKind } from "./mascot-catalog.js";
import { editSlots, type MascotSlot, type ScanPage, type SlotAddition } from "./mascot-plan.js";
import { filterThemeText, THEMED_INDUSTRIES, type ThemeOverride } from "./mascot-theme.js";

export type SiteBrief = {
  business?: string;
  /** One line on how copy and mascot should sound for this business. */
  tone?: string;
  theme?: ThemeOverride;
  slots?: MascotSlot[];
};

export function buildSiteBriefPrompt(input: {
  siteName?: string;
  pages: readonly ScanPage[];
  brief?: string;
  business?: string;
}): string {
  const pages = input.pages.slice(0, 30).map((page) => ({
    route: page.route,
    purpose: page.purpose?.slice(0, 300),
    sections: (page.sections ?? []).slice(0, 12).map((section) => ({
      name: section.name.slice(0, 80),
      copy: section.copy?.slice(0, 300),
    })),
  }));
  return [
    "You plan mascot illustrations for a small business website. A fixed anime character will be drawn in every image; you decide what they wear and do so the images fit this business.",
    "Read the site below and answer with JSON only, in this shape:",
    JSON.stringify({
      business: "what the business does, one line, e.g. 'Family dental clinic in Austin'",
      tone: "how the mascot should come across here, one line, e.g. 'calm, gentle, reassuring for nervous patients'",
      theme: {
        outfit: "a real work outfit for this business",
        props: ["up to 4 real tools of the trade"],
        setting: "a simple setting from this business",
        activities: { hero: "what the character is doing in the hero image" },
      },
      slots: [
        {
          kind: SLOT_KINDS.join("|"),
          route: "a route from the site",
          section: "the section the image sits in",
          reason: "why an image helps here, one line",
          activity: "what the character does in this image, true to the business",
        },
      ],
    }),
    "Rules:",
    "- Only use routes that appear in the site. Pick 3 to 10 slots, only where an image helps a visitor (hero, empty states, 404, errors, loading, success, onboarding, pricing, sign-in, about, call to action). Never more than one slot per section.",
    "- Outfits, props and activities must be accurate for the trade and safe, friendly and work-appropriate. No weapons, no brands or logos, nothing medical-graphic.",
    "- Never describe the character's face, hair, eyes, skin or body: those are fixed.",
    `- Industries AnUIme already knows: ${THEMED_INDUSTRIES.join(", ")}. Any other business is fine too.`,
    input.business ? `The customer describes the business as: ${input.business}` : "",
    input.siteName ? `Site name: ${input.siteName}` : "",
    input.brief ? `Brief for a site that does not exist yet: ${input.brief.slice(0, 2000)}` : "",
    `Site: ${JSON.stringify(pages)}`,
  ]
    .filter(Boolean)
    .join("\n");
}

const text = (value: unknown, field: string, max: number) => {
  if (typeof value !== "string") return undefined;
  try {
    return filterThemeText(value, field, max);
  } catch {
    return undefined;
  }
};

/** Read the agent's plan. Anything invalid is dropped, never trusted. */
export function parseSiteBrief(answer: string, pages: readonly ScanPage[]): SiteBrief {
  const json = answer.match(/\{[\s\S]*\}/u)?.[0];
  if (!json) return {};
  let raw: Record<string, unknown>;
  try {
    raw = JSON.parse(json) as Record<string, unknown>;
  } catch {
    return {};
  }
  const brief: SiteBrief = {};
  const business = text(raw.business, "business", 300);
  if (business) brief.business = business;
  const tone = text(raw.tone, "tone", 200);
  if (tone) brief.tone = tone;

  const theme = (raw.theme ?? {}) as Record<string, unknown>;
  const override: ThemeOverride = {};
  const outfit = text(theme.outfit, "outfit", 200);
  if (outfit) override.outfit = outfit;
  const setting = text(theme.setting, "setting", 200);
  if (setting) override.setting = setting;
  const props = Array.isArray(theme.props)
    ? theme.props.flatMap((prop) => text(prop, "prop", 80) ?? []).slice(0, 4)
    : [];
  if (props.length > 0) override.props = props;
  const activities: Partial<Record<SlotKind, string>> = {};
  for (const [kind, value] of Object.entries((theme.activities ?? {}) as Record<string, unknown>)) {
    const activity = (SLOT_KINDS as readonly string[]).includes(kind)
      ? text(value, "activity", 200)
      : undefined;
    if (activity) activities[kind as SlotKind] = activity;
  }
  if (Object.keys(activities).length > 0) override.activities = activities;
  if (Object.keys(override).length > 0) brief.theme = override;

  const routes = new Set(["/", ...pages.map((page) => page.route)]);
  const picks: (SlotAddition & { reason?: string })[] = [];
  const seen = new Set<string>();
  for (const item of Array.isArray(raw.slots) ? raw.slots.slice(0, 12) : []) {
    const pick = item as Record<string, unknown>;
    const kind = pick.kind as SlotKind;
    const route = typeof pick.route === "string" ? pick.route.trim() : "/";
    if (!(SLOT_KINDS as readonly string[]).includes(kind) || !routes.has(route)) continue;
    const section = text(pick.section, "section", 80) ?? kind;
    const key = `${route}#${section.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    picks.push({
      kind,
      route,
      section,
      activity: text(pick.activity, "activity", 200),
      reason: text(pick.reason, "reason", 160),
    });
  }
  if (picks.length >= 1) {
    try {
      const slots = editSlots([], [], picks);
      slots.forEach((slot, index) => {
        const reason = picks[index]?.reason;
        if (reason) slot.reason = reason;
      });
      brief.slots = slots;
    } catch {
      // Too many or invalid picks: the deterministic planner decides instead.
    }
  }
  return brief;
}
