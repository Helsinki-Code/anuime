/**
 * Creator character marketplace: prices, split, payout timing and the rules every server path
 * shares. Pure functions only, so the rules are unit tested without Stripe or Supabase.
 *
 * Values marked "open" are defaults for questions the spec leaves to vikky
 * (https://claude.ai/artifact/FK7UzYcQdwPkc9Pmzv7wZ7). Change them here and every path follows.
 */

/** One premium tier, everything included. */
export const CREATOR_FEE_CENTS = 99_900;
/** The first founding creators pay less. */
export const FOUNDING_FEE_CENTS = 69_900;
export const FOUNDING_SLOTS = 10;

/** Share of each sale that goes to the creator, in percent. */
export const CREATOR_SHARE = 80;
/** Share when AnUIme's own marketing brought the buyer. */
export const CREATOR_SHARE_MARKETED = 70;
/** How long an AnUIme marketing visit counts for a later purchase. */
export const ATTRIBUTION_DAYS = 30;
/** Creator money waits this long so refunds and disputes can come out first. */
export const PAYOUT_HOLD_DAYS = 14;

/** Open: minimum and maximum sale price. */
export const MIN_PRICE_CENTS = 1_900;
export const MAX_PRICE_CENTS = 99_900;

/** Open: the license every buyer gets (mirrors the template license). */
export const STANDARD_LICENSE =
  "Standard license: use this character kit in one end product, including one client project. " +
  "Keep the purchased release and get its updates for twelve months. No resale or redistribution " +
  "of the kit itself, and no use of the character outside that product. The creator keeps " +
  "ownership of the character; AnUIme hosts and sells it on the creator's behalf.";

/** Open: each character's design belongs to its creator alone. */
export const EXCLUSIVE_DESIGNS = true;

/** Ids the house cast and site routes already use, so no creator character can take them. */
export const RESERVED_SLUGS = new Set([
  "kira",
  "mochi",
  "atlas",
  "apply",
  "new",
  "admin",
  "review",
  "creators",
  "account",
]);

/**
 * Countries where a standard Stripe Connect platform can pay out (Stripe's cross-border list).
 * India is not on it: those creators are asked to contact us until payouts there are set up.
 */
export const PAYOUT_COUNTRIES: Record<string, string> = {
  AU: "Australia",
  AT: "Austria",
  BE: "Belgium",
  BG: "Bulgaria",
  CA: "Canada",
  HR: "Croatia",
  CY: "Cyprus",
  CZ: "Czechia",
  DK: "Denmark",
  EE: "Estonia",
  FI: "Finland",
  FR: "France",
  DE: "Germany",
  GR: "Greece",
  HU: "Hungary",
  IE: "Ireland",
  IT: "Italy",
  LV: "Latvia",
  LI: "Liechtenstein",
  LT: "Lithuania",
  LU: "Luxembourg",
  MT: "Malta",
  NL: "Netherlands",
  NO: "Norway",
  PL: "Poland",
  PT: "Portugal",
  RO: "Romania",
  SG: "Singapore",
  SK: "Slovakia",
  SI: "Slovenia",
  ES: "Spain",
  SE: "Sweden",
  CH: "Switzerland",
  GB: "United Kingdom",
  US: "United States",
};

export const STATUSES = [
  "applied",
  "accepted",
  "rejected",
  "paid",
  "briefed",
  "production",
  "review",
  "approved",
  "live",
  "delisted",
] as const;
export type CreatorStatus = (typeof STATUSES)[number];

export const STATUS_LABELS: Record<CreatorStatus, string> = {
  applied: "Application received",
  accepted: "Accepted · waiting for payment",
  rejected: "Not accepted",
  paid: "Paid · write your brief",
  briefed: "Brief received",
  production: "In production",
  review: "In review",
  approved: "Approved · ready to publish",
  live: "Live",
  delisted: "Taken down",
};

/** Moves an admin may make by hand. Payment, brief and publish move by themselves. */
const ADMIN_MOVES: Partial<Record<CreatorStatus, CreatorStatus[]>> = {
  briefed: ["production"],
  production: ["review"],
  review: ["production"],
  live: ["delisted"],
  delisted: ["live"],
  approved: ["production"],
};
export function adminCanMove(from: CreatorStatus, to: CreatorStatus) {
  return ADMIN_MOVES[from]?.includes(to) ?? false;
}

/** The review and IP check. Every item must pass before a character can go live. */
export const REVIEW_CHECKS = {
  original: "Not a copy or close variant of an existing anime, game or brand character",
  reverseImage: "Reverse image search on the reference sheets found no match",
  nameClear: "Name and trademark search found no conflict",
  content: "Fits the content rules (extra care for characters who are minors)",
  sheets: "The 8 reference sheets are consistent",
  // The key is stored with past reviews. Creators who paid before 2026-12-22 still get a 3D model.
  rig: "Poses and powers pass framing and size checks (so does the 3D model, for orders paid before 22 December 2026)",
  components: "Components pass accessibility and theme checks",
  ownership: "Creator confirmed they own any art they supplied and accepted the agreement",
} as const;
export type ReviewCheck = keyof typeof REVIEW_CHECKS;
export function reviewPassed(checks: Partial<Record<string, boolean>>) {
  return (Object.keys(REVIEW_CHECKS) as ReviewCheck[]).every((key) => checks[key] === true);
}

/** Fee for an accepted application, given how many founding spots are already taken. */
export function feeFor(foundingTaken: number) {
  const founding = foundingTaken < FOUNDING_SLOTS;
  return { founding, cents: founding ? FOUNDING_FEE_CENTS : CREATOR_FEE_CENTS };
}

/** A sale price in whole dollars from a form, checked against the limits. */
export function parsePrice(value: string): { cents: number } | { error: string } {
  const amount = Number(value.replace(/[$,\s]/gu, ""));
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter a price in US dollars." };
  const cents = Math.round(amount * 100);
  if (cents % 100 !== 0) return { error: "Use a whole-dollar price." };
  if (cents < MIN_PRICE_CENTS || cents > MAX_PRICE_CENTS)
    return {
      error: `Prices run from $${MIN_PRICE_CENTS / 100} to $${MAX_PRICE_CENTS / 100}.`,
    };
  return { cents };
}

export function slugify(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, 40);
}
export function slugAllowed(slug: string) {
  return /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/u.test(slug) && !RESERVED_SLUGS.has(slug);
}

/** Where a buyer came from, as the browser remembers it. */
export type Visit = { via: "anuime" | "creator"; ref?: string; at: number };
export type SaleSource = "creator" | "anuime" | "direct";

/**
 * Which share applies. The creator's own link always wins, so creators never lose share on
 * traffic they bring. An AnUIme campaign counts only inside the attribution window.
 */
export function saleSource(visit: Visit | null, creatorSlug: string, now = Date.now()): SaleSource {
  if (!visit || !Number.isFinite(visit.at) || visit.at > now) return "direct";
  if (visit.via === "creator") return visit.ref === creatorSlug ? "creator" : "direct";
  return now - visit.at <= ATTRIBUTION_DAYS * 86_400_000 ? "anuime" : "direct";
}
export function shareFor(source: SaleSource) {
  return source === "anuime" ? CREATOR_SHARE_MARKETED : CREATOR_SHARE;
}

/**
 * Splits one sale. Open question in the spec: split on gross or after Stripe's fee. Default: after
 * the fee, so both sides carry it in proportion. Amounts are in the smallest unit of the
 * platform's settlement currency (what Stripe's balance transaction reports).
 */
export function splitSale(net: number, share: number) {
  const creator = Math.max(0, Math.floor((net * share) / 100));
  return { creator, platform: net - creator };
}

export function payoutDate(paidAt: number) {
  return new Date(paidAt + PAYOUT_HOLD_DAYS * 86_400_000);
}

/** The library SKU a creator kit is sold and downloaded under. */
export const kitSku = (slug: string) => "creator:" + slug;

/** Public text fields a creator character page shows. */
export type CreatorPage = {
  tagline?: string;
  story?: string;
  personality?: string;
  world?: string;
  voice?: string;
  accent?: string;
  hero?: string;
  gallery?: string[];
  includes?: string[];
};

/** Keeps only safe page fields: plain text, a hex colour and https image links on our hosts. */
export function cleanPage(input: unknown): CreatorPage {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const text = (key: string, max: number) =>
    typeof raw[key] === "string"
      ? raw[key]
          .replace(/\p{Cc}/gu, (c) => (c === "\n" ? c : ""))
          .trim()
          .slice(0, max)
      : undefined;
  const image = (value: unknown) => {
    if (typeof value !== "string") return undefined;
    if (value.startsWith("/") && !value.startsWith("//")) return value.slice(0, 300);
    try {
      const url = new URL(value);
      return url.protocol === "https:" &&
        (url.hostname === "anuime.com" || url.hostname.endsWith(".public.blob.vercel-storage.com"))
        ? url.href.slice(0, 300)
        : undefined;
    } catch {
      return undefined;
    }
  };
  const list = (value: unknown, max: number) =>
    Array.isArray(value) ? value.slice(0, max) : typeof value === "string" ? value.split("\n") : [];
  const accent = text("accent", 7);
  return {
    tagline: text("tagline", 140),
    story: text("story", 4000),
    personality: text("personality", 1500),
    world: text("world", 1500),
    voice: text("voice", 600),
    accent: accent && /^#[0-9a-f]{6}$/iu.test(accent) ? accent.toLowerCase() : undefined,
    hero: image(raw.hero),
    gallery: list(raw.gallery, 12)
      .map(image)
      .filter((v): v is string => !!v),
    includes: list(raw.includes, 20)
      .map((v) => (typeof v === "string" ? v.trim().slice(0, 120) : ""))
      .filter(Boolean),
  };
}

/** What the $999 buys, shown on /creators and as a page default. */
export const INCLUDED = [
  "Full character design with an 8-sheet reference pack: silhouette, expressions, outfits, signature moves",
  "Full-body drawn poses and a set of powers: motion and sound built around your character's weapon",
  "A complete component kit with its own theme",
  "Backstory, personality, mannerisms and voice direction",
  "A dedicated character page and homepage promotion at launch",
  "Marketing support from AnUIme",
  `${CREATOR_SHARE}% of every sale (${CREATOR_SHARE_MARKETED}% when our marketing brings the buyer)`,
];
