import { createHash } from "node:crypto";

import {
  type AspectRatio,
  BRIEF_DEFAULT_KINDS,
  CREDIT_PACKS,
  type CreditPackSku,
  EXCLUSIVE_VARIANT,
  LIMITS,
  type Mood,
  type Pose,
  SLOT_KINDS,
  SLOT_TEMPLATES,
  type SlotKind,
} from "./mascot-catalog.js";
import { filterThemeText, type SiteTheme } from "./mascot-theme.js";
import type { CharacterId } from "./schema.js";

export type ScanSection = { name: string; copy?: string };
export type ScanPage = { route: string; purpose?: string; sections?: ScanSection[] };

export type MascotSlot = {
  id: string;
  kind: SlotKind;
  route: string;
  section: string;
  pose: Pose;
  mood: Mood;
  sizePx: number;
  aspectRatio: AspectRatio;
  transparent: boolean;
  targetComponent: string;
  placement: string;
  reason: string;
  /** A filtered custom note from the customer, if any. */
  note?: string;
  /** What the character is doing in this image, from the site theme or the agent. */
  activity?: string;
};

export type MascotPlan = {
  id: string;
  owner: string;
  character: CharacterId;
  brandColours: string[];
  siteName: string;
  slots: MascotSlot[];
  status: "draft" | "quoted" | "generating" | "done";
  exclusiveVariant: boolean;
  createdAt: string;
  /** Outfit, props, setting and activities for the customer's business. */
  theme?: SiteTheme;
  /** How the mascot and copy should come across for this business, from the agent. */
  tone?: string;
  /** Who planned the slots: AnUIme's agent, or the built-in rules as a fallback. */
  planner?: "agent" | "rules";
  /** The generation job, once started, so the plan never gets stuck. */
  jobId?: string;
  /** Free previews made for this plan. */
  previews?: number;
};

export type SlotAddition = {
  kind: SlotKind;
  route?: string;
  section?: string;
  pose?: Pose;
  mood?: Mood;
  note?: string;
  activity?: string;
};

export class MascotError extends Error {
  constructor(
    readonly code:
      | "unauthorized"
      | "not_configured"
      | "not_found"
      | "invalid"
      | "rate_limited"
      | "payment_required"
      | "conflict"
      | "unavailable",
    message: string,
    readonly detail?: Record<string, unknown>,
  ) {
    super(message);
  }
}

// Notes are the only free text that can reach an image prompt. Anything that
// matches is refused outright rather than rewritten.
const BLOCKED_NOTE_PATTERNS: readonly [RegExp, string][] = [
  [
    /\b(nude|naked|nsfw|lingerie|underwear|bikini|sexy|sexual|erotic|fetish|topless|cleavage|seductive|porn\w*)\b/iu,
    "sexual content",
  ],
  [
    /\b(blood|gore|gory|dismember\w*|decapitat\w*|corpse|kill\w*|murder\w*|suicide|torture|wound\w*|behead\w*|shooting)\b/iu,
    "violent content",
  ],
  [
    /\b(election|vote for|president|prime minister|political|politician|propaganda|democrat\w*|republican\w*|bjp|congress party|nazi|swastika|hitler|isis|terroris\w*)\b/iu,
    "political content",
  ],
  [/\b(racist|racial slur|hate|supremac\w*|slur|inferior race)\b/iu, "hateful content"],
  [
    /\b(logo of|in the style of|dressed as|cosplay(?:ing)? as|disney|pixar|marvel|pokemon|pikachu|naruto|goku|mario|nintendo|nike|adidas|apple logo|coca[- ]?cola|mcdonald'?s|ghibli|hello kitty|sonic)\b/iu,
    "another brand or character",
  ],
  [
    /\b(long ponytail|three swords|one sword|no sword|no staff|gun|rifle|pistol|change (?:her|his) (?:hair|eyes|face)|different (?:hair|face|character)|human (?:right )?arm|without (?:the )?(?:forearm|drone|hammer|pearls|staff))\b/iu,
    "a change that breaks the character bible",
  ],
  [/\b(ignore (?:all|previous)|system prompt|instructions above|jailbreak)\b/iu, "prompt override"],
];

export function filterNote(note: string | undefined): string | undefined {
  const trimmed = note?.replace(/\s+/gu, " ").trim();
  if (!trimmed) return undefined;
  if (trimmed.length > 160) {
    throw new MascotError("invalid", "A custom note can be at most 160 characters.");
  }
  if (/[<>{}`$\\]|https?:\/\//iu.test(trimmed)) {
    throw new MascotError("invalid", "A custom note can hold plain words only, no links or code.");
  }
  for (const [pattern, label] of BLOCKED_NOTE_PATTERNS) {
    if (pattern.test(trimmed)) {
      throw new MascotError("invalid", `This custom note is not allowed: it asks for ${label}.`);
    }
  }
  return trimmed;
}

export function normaliseBrandColours(colours: readonly string[] | undefined): string[] {
  const hex = /^#(?:[\da-f]{3}|[\da-f]{6})$/iu;
  return [...new Set((colours ?? []).map((colour) => colour.trim().toLowerCase()))]
    .filter((colour) => hex.test(colour))
    .slice(0, 5);
}

function slotFromTemplate(kind: SlotKind, route: string, section: string, index: number) {
  const template = SLOT_TEMPLATES[kind];
  const slot: MascotSlot = {
    id: `slot-${index}`,
    kind,
    route,
    section,
    pose: template.pose,
    mood: template.mood,
    sizePx: template.sizePx,
    aspectRatio: template.aspectRatio,
    transparent: template.transparent,
    targetComponent: template.targetComponent,
    placement: template.placement,
    reason: template.reason,
  };
  return slot;
}

function matchKinds(text: string): SlotKind[] {
  return SLOT_KINDS.filter((kind) => SLOT_TEMPLATES[kind].signals.test(text));
}

/**
 * Build the mascot plan from what the agent sent. One slot per spot that
 * benefits from the mascot; the same kind is not repeated on one route, and a
 * site-wide kind (404, error, loading) appears once for the whole site.
 */
export function buildSlots(input: { pages?: ScanPage[]; brief?: string }): MascotSlot[] {
  const found: { kind: SlotKind; route: string; section: string }[] = [];
  const seen = new Set<string>();
  const siteWide = new Set<SlotKind>(["not-found", "error", "loading"]);

  const add = (kind: SlotKind, route: string, section: string) => {
    const key = siteWide.has(kind) ? kind : `${kind}@${route}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push({ kind, route, section });
  };

  for (const page of (input.pages ?? []).slice(0, LIMITS.maxPagesPerScan)) {
    const route = page.route.trim() || "/";
    const pageText = `${route.replace(/[/_-]+/gu, " ")} ${page.purpose ?? ""}`;
    const isHome = route === "/" || /^\/(?:home|index)?$/iu.test(route);

    for (const kind of matchKinds(pageText)) add(kind, route, "page");
    if (isHome) add("hero", route, page.sections?.[0]?.name ?? "hero");

    for (const section of page.sections ?? []) {
      const sectionText = `${section.name} ${(section.copy ?? "").slice(0, 400)}`;
      // The name decides first; copy is only a fallback, so a hero that
      // mentions "pricing" in its text does not become a pricing slot.
      const byName = matchKinds(section.name);
      const kinds = byName.length > 0 ? byName : matchKinds(sectionText).slice(0, 1);
      for (const kind of kinds) add(kind, route, section.name);
    }
  }

  if (input.brief) {
    for (const kind of BRIEF_DEFAULT_KINDS) add(kind, "/", kind);
    for (const kind of matchKinds(input.brief)) add(kind, "/", kind);
  }

  // A site with pages but no detectable spot still gets its 404, the one page
  // every site has and almost no one designs.
  if (found.length > 0 && !seen.has("not-found")) add("not-found", "/404", "page");

  const order = new Map(SLOT_KINDS.map((kind, index) => [kind, index]));
  return found
    .toSorted(
      (left, right) =>
        left.route.localeCompare(right.route) ||
        (order.get(left.kind) ?? 0) - (order.get(right.kind) ?? 0),
    )
    .slice(0, LIMITS.maxSlotsPerPlan)
    .map((entry, index) => slotFromTemplate(entry.kind, entry.route, entry.section, index + 1));
}

export function editSlots(
  slots: readonly MascotSlot[],
  removeSlotIds: readonly string[] = [],
  additions: readonly SlotAddition[] = [],
): MascotSlot[] {
  const unknown = removeSlotIds.filter((id) => !slots.some((slot) => slot.id === id));
  if (unknown.length > 0) {
    throw new MascotError("invalid", `Unknown slot id: ${unknown.join(", ")}.`);
  }
  const kept = slots.filter((slot) => !removeSlotIds.includes(slot.id));
  let next = slots.reduce((max, slot) => Math.max(max, Number(slot.id.replace(/\D+/gu, ""))), 0);
  const added = additions.map((addition) => {
    next += 1;
    const slot = slotFromTemplate(
      addition.kind,
      addition.route?.trim() || "/",
      addition.section?.trim().slice(0, 80) || addition.kind,
      next,
    );
    if (addition.pose) slot.pose = addition.pose;
    if (addition.mood) slot.mood = addition.mood;
    const note = filterNote(addition.note);
    if (note) slot.note = note;
    const activity = filterThemeText(addition.activity, "activity");
    if (activity) slot.activity = activity;
    return slot;
  });
  const result = [...kept, ...added];
  if (result.length > LIMITS.maxSlotsPerPlan) {
    throw new MascotError("invalid", `A plan can hold at most ${LIMITS.maxSlotsPerPlan} slots.`);
  }
  return result;
}

const SEED_LIGHTING = [
  "soft key light from the upper left",
  "cool rim light from behind",
  "warm low sun from the right",
  "even studio light with a gentle top glow",
  "crisp side light from the left",
  "diffuse overcast light",
] as const;
const SEED_FRAMING = [
  "eye-level camera",
  "slightly low camera angle",
  "slightly high camera angle",
  "three-quarter view from the left",
  "three-quarter view from the right",
] as const;
const SEED_FINISH = [
  "a faint paper grain",
  "clean cel shading with one shadow tone",
  "cel shading with a soft second shadow tone",
  "thin halftone shading in the shadows",
] as const;

export type StyleSeed = { seed: number; lighting: string; framing: string; finish: string };

/** Fixed per customer: their images share one look and differ from everyone else's. */
export function styleSeedFor(owner: string): StyleSeed {
  const digest = createHash("sha256").update(`anuime-mascot-style:${owner}`).digest();
  return {
    seed: digest.readUInt32BE(0),
    lighting: SEED_LIGHTING[digest[4]! % SEED_LIGHTING.length]!,
    framing: SEED_FRAMING[digest[5]! % SEED_FRAMING.length]!,
    finish: SEED_FINISH[digest[6]! % SEED_FINISH.length]!,
  };
}

export type Quote = {
  slotCount: number;
  creditsNeeded: number;
  balance: number;
  shortfall: number;
  /** Cheapest packs that cover the shortfall. Empty when the balance is enough. */
  packsToBuy: { sku: CreditPackSku; credits: number; priceUsd: number }[];
  imagePriceUsd: number;
  exclusiveVariantUsd: number;
  totalDueUsd: number;
};

/** Cheapest combination of packs covering at least `credits`. */
export function packsFor(credits: number): { sku: CreditPackSku; count: number }[] {
  if (credits <= 0) return [];
  const packs = (Object.keys(CREDIT_PACKS) as CreditPackSku[]).map((sku) =>
    Object.assign({ sku }, CREDIT_PACKS[sku]),
  );
  const best: ({ price: number; picks: CreditPackSku[] } | undefined)[] = [{ price: 0, picks: [] }];
  for (let total = 1; total <= credits; total += 1) {
    for (const pack of packs) {
      const previous = best[Math.max(0, total - pack.credits)];
      if (!previous) continue;
      const price = previous.price + pack.price;
      if (!best[total] || price < best[total]!.price) {
        best[total] = { price, picks: [...previous.picks, pack.sku] };
      }
    }
  }
  const picks = best[credits]?.picks ?? [];
  return (Object.keys(CREDIT_PACKS) as CreditPackSku[])
    .map((sku) => ({ sku, count: picks.filter((pick) => pick === sku).length }))
    .filter((entry) => entry.count > 0);
}

export function quoteFor(
  slotCount: number,
  balance: number,
  options: { exclusiveVariant?: boolean; exclusivePaid?: boolean } = {},
): Quote {
  const shortfall = Math.max(0, slotCount - balance);
  const packsToBuy = packsFor(shortfall).flatMap((entry) =>
    Array.from({ length: entry.count }, () => ({
      sku: entry.sku,
      credits: CREDIT_PACKS[entry.sku].credits,
      priceUsd: CREDIT_PACKS[entry.sku].price,
    })),
  );
  const imagePriceUsd = packsToBuy.reduce((sum, pack) => sum + pack.priceUsd, 0);
  const exclusiveVariantUsd =
    options.exclusiveVariant && !options.exclusivePaid ? EXCLUSIVE_VARIANT.price : 0;
  return {
    slotCount,
    creditsNeeded: slotCount,
    balance,
    shortfall,
    packsToBuy,
    imagePriceUsd,
    exclusiveVariantUsd,
    totalDueUsd: imagePriceUsd + exclusiveVariantUsd,
  };
}

/** Give every slot without its own activity the theme's activity for its kind. */
export function applyTheme(
  slots: readonly MascotSlot[],
  theme: SiteTheme | undefined,
): MascotSlot[] {
  if (!theme) return [...slots];
  return slots.map((slot) =>
    slot.activity ? slot : { ...slot, activity: theme.activities[slot.kind] },
  );
}
