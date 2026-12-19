import type { CharacterId } from "./schema.js";

// Make Mascot: fixed vocabularies. Slot prompts are assembled only from these
// lists, never from free text an agent sends, so the catalogue is also the
// first layer of the content filter.

export const SLOT_KINDS = [
  "hero",
  "not-found",
  "error",
  "empty-state",
  "loading",
  "onboarding",
  "pricing",
  "success",
  "auth",
  "about",
  "call-to-action",
] as const;
export type SlotKind = (typeof SLOT_KINDS)[number];

export const MOODS = [
  "confident",
  "welcoming",
  "focused",
  "playful",
  "calm",
  "apologetic",
  "curious",
  "celebrating",
  "determined",
  "thoughtful",
] as const;
export type Mood = (typeof MOODS)[number];

export const POSES = [
  "standing-greeting",
  "signature-stance",
  "action-mid-move",
  "pointing-at-content",
  "looking-for-something",
  "shrugging",
  "repairing",
  "waiting-idle",
  "presenting-offer",
  "cheering",
  "thumbs-up",
  "waving-from-edge",
  "leaning-on-frame",
  "sitting-relaxed",
  "portrait-bust",
] as const;
export type Pose = (typeof POSES)[number];

export const ASPECT_RATIOS = ["1:1", "4:5", "3:4", "16:9", "3:2"] as const;
export type AspectRatio = (typeof ASPECT_RATIOS)[number];

export type SlotTemplate = {
  /** Words in a route, page purpose, section name or copy that point at this spot. */
  signals: RegExp;
  pose: Pose;
  mood: Mood;
  /** Longest edge in CSS pixels the image is designed for. */
  sizePx: number;
  aspectRatio: AspectRatio;
  transparent: boolean;
  targetComponent: string;
  placement: string;
  reason: string;
};

export const SLOT_TEMPLATES: Record<SlotKind, SlotTemplate> = {
  hero: {
    signals: /\b(hero|landing|home|headline|above the fold|masthead|banner|intro)\b/iu,
    pose: "signature-stance",
    mood: "confident",
    sizePx: 1200,
    aspectRatio: "4:5",
    transparent: true,
    targetComponent: "anuime-character-key-art",
    placement: "Beside the headline, overlapping the section edge, behind the call to action.",
    reason:
      "The hero is the first thing visitors see, so the mascot sets the site's character here.",
  },
  "not-found": {
    signals: /\b(404|not[- ]?found|missing page|lost)\b/iu,
    pose: "looking-for-something",
    mood: "curious",
    sizePx: 720,
    aspectRatio: "1:1",
    transparent: true,
    targetComponent: "anuime-empty",
    placement: "Centred above the message, with the link back home underneath.",
    reason: "A lost visitor is more likely to stay when the page answers with personality.",
  },
  error: {
    signals:
      /\b(500|error|something went wrong|failed|failure|offline|outage|maintenance|crash)\b/iu,
    pose: "repairing",
    mood: "apologetic",
    sizePx: 720,
    aspectRatio: "1:1",
    transparent: true,
    targetComponent: "anuime-alert",
    placement: "Left of the error message, small enough that the retry button stays first.",
    reason: "A mascot that is visibly fixing things softens a failure and keeps trust.",
  },
  "empty-state": {
    signals:
      /\b(empty|no (?:results|items|data|projects|messages|orders)|nothing (?:here|yet)|zero state|get started)\b/iu,
    pose: "pointing-at-content",
    mood: "welcoming",
    sizePx: 640,
    aspectRatio: "1:1",
    transparent: true,
    targetComponent: "anuime-empty",
    placement: "Inside the empty area, pointing at the button that creates the first item.",
    reason: "An empty screen needs a guide, and pointing at the first action raises activation.",
  },
  loading: {
    signals: /\b(loading|loader|spinner|skeleton|progress|please wait|splash)\b/iu,
    pose: "waiting-idle",
    mood: "calm",
    sizePx: 480,
    aspectRatio: "1:1",
    transparent: true,
    targetComponent: "anuime-spinner",
    placement: "Centred in the loading surface, replaced by content when it arrives.",
    reason: "Waiting feels shorter with a character to look at than with a bare spinner.",
  },
  onboarding: {
    signals:
      /\b(onboarding|welcome|setup|set up|getting started|tour|step \d|wizard|first run|invite)\b/iu,
    pose: "standing-greeting",
    mood: "welcoming",
    sizePx: 800,
    aspectRatio: "3:4",
    transparent: true,
    targetComponent: "anuime-card",
    placement: "At the side of the step card, facing the form fields.",
    reason: "New users finish setup more often when a guide walks them through each step.",
  },
  pricing: {
    signals: /\b(pricing|plans?|price|subscribe|upgrade|billing|checkout|cart)\b/iu,
    pose: "presenting-offer",
    mood: "confident",
    sizePx: 800,
    aspectRatio: "3:4",
    transparent: true,
    targetComponent: "anuime-card",
    placement: "Next to the recommended plan, gesturing at it without covering the price.",
    reason: "Pointing the mascot at the recommended plan gives the page one clear focus.",
  },
  success: {
    signals:
      /\b(success|thank you|thanks|confirmation|confirmed|order placed|payment received|done|complete[d]?|congratulations)\b/iu,
    pose: "cheering",
    mood: "celebrating",
    sizePx: 720,
    aspectRatio: "1:1",
    transparent: true,
    targetComponent: "anuime-alert",
    placement: "Above the confirmation message, entering with the success animation.",
    reason: "A celebration at the moment of success makes the product memorable.",
  },
  auth: {
    signals:
      /\b(sign[- ]?in|log[- ]?in|sign[- ]?up|register|password|forgot|verify|authentication)\b/iu,
    pose: "leaning-on-frame",
    mood: "welcoming",
    sizePx: 960,
    aspectRatio: "3:4",
    transparent: false,
    targetComponent: "anuime-card",
    placement: "In the side panel of the sign-in screen, opposite the form.",
    reason:
      "Sign-in is the most repeated screen, so it is the cheapest place to build familiarity.",
  },
  about: {
    signals: /\b(about|team|story|mission|who we are|company|contact)\b/iu,
    pose: "sitting-relaxed",
    mood: "thoughtful",
    sizePx: 960,
    aspectRatio: "3:2",
    transparent: false,
    targetComponent: "anuime-card",
    placement: "As the section illustration, beside the opening paragraph.",
    reason: "The about page is where a brand explains itself, and the mascot is part of that.",
  },
  "call-to-action": {
    signals:
      /\b(cta|call to action|newsletter|join|waitlist|book a demo|try (?:it )?free|footer)\b/iu,
    pose: "waving-from-edge",
    mood: "playful",
    sizePx: 640,
    aspectRatio: "1:1",
    transparent: true,
    targetComponent: "anuime-button",
    placement: "Peeking over the top edge of the closing call-to-action band.",
    reason: "A last appearance next to the final button gives the page a closing beat.",
  },
};

/** A new site described only by a brief always gets these spots. */
export const BRIEF_DEFAULT_KINDS: readonly SlotKind[] = ["hero", "not-found", "loading"];

/** How each fixed pose is described for a character. */
export const POSE_DIRECTIONS: Record<Pose, Record<CharacterId, string>> = {
  "standing-greeting": {
    kira: "standing straight, one hand raised in a short two-finger greeting, both blades sheathed",
    mochi: "up on her toes with a small wave, staff held behind her shoulders",
    atlas: "standing with feet planted wide, raising his open right hand, hammer folded away",
  },
  "signature-stance": {
    kira: "low ready stance, Hikari drawn and angled forward, Kurayami still sheathed at her hip",
    mochi:
      "up on her toes, staff behind her shoulders, head tilted, pearls in a halo, one eye winking",
    atlas:
      "planted wide, hammer resting head-down beside him, a blueprint glowing in front of him, Rivet on his shoulder",
  },
  "action-mid-move": {
    kira: "mid-slash with Hikari, body turned three-quarters, coat tail trailing the cut",
    mochi: "spinning her staff overhead while pearls swirl around her",
    atlas: "bringing the hammer down in a ground strike while panels lock together",
  },
  "pointing-at-content": {
    kira: "pointing to her left with Hikari's sheathed hilt, eyes on the viewer",
    mochi: "pointing to her left with the tip of her staff, leaning in",
    atlas: "pointing to his left with a rolled blueprint, Rivet hovering at the spot",
  },
  "looking-for-something": {
    kira: "one hand shading her eyes, scanning the distance, the other hand resting on a hilt",
    mochi: "peering into an open book with a puzzled tilt of the head",
    atlas: "holding a blueprint upside down and scratching his beard while Rivet scans the ground",
  },
  shrugging: {
    kira: "a small one-shoulder shrug with a wry half-smile",
    mochi: "both palms up in a soft shrug, pearls drooping a little",
    atlas: "a broad open-handed shrug with the hammer over one shoulder",
  },
  repairing: {
    kira: "kneeling to reconnect a severed light cable, the cybernetic forearm lit at the seam",
    mochi: "gently pressing a glowing pearl back into a cracked panel",
    atlas: "kneeling with a wrench at an open panel while Rivet holds a light",
  },
  "waiting-idle": {
    kira: "leaning back against a wall with arms crossed, one foot up, eyes closed",
    mochi: "sitting cross-legged in the air, slowly turning a pearl between her fingers",
    atlas: "sitting on an upturned crate, checking a gauge while Rivet circles overhead",
  },
  "presenting-offer": {
    kira: "one open palm extended to her right as if presenting something, standing tall",
    mochi: "both hands cupped forward, offering a softly glowing pearl",
    atlas: "one arm sweeping toward a finished structure to his right",
  },
  cheering: {
    kira: "one fist raised, a rare open smile, Hikari sheathed",
    mochi: "jumping with both arms up, pearls bursting outward like confetti",
    atlas: "both fists raised, hammer planted beside him, Rivet doing a loop",
  },
  "thumbs-up": {
    kira: "a short thumbs-up with the cybernetic hand, slight nod",
    mochi: "a double thumbs-up with a wide smile",
    atlas: "a firm thumbs-up, the other hand resting on the hammer",
  },
  "waving-from-edge": {
    kira: "leaning in from the right edge of the frame, two-finger wave, only head and shoulders in view",
    mochi: "peeking over the bottom edge of the frame, waving, only head and hands in view",
    atlas: "leaning in from the left edge of the frame with a raised hand, Rivet peeking above him",
  },
  "leaning-on-frame": {
    kira: "leaning one shoulder on a doorway frame, arms loosely crossed, calm look",
    mochi: "leaning on her staff with both hands, smiling",
    atlas: "leaning on the planted hammer, relaxed, Rivet on his shoulder",
  },
  "sitting-relaxed": {
    kira: "sitting on a rooftop ledge, one knee up, blades laid beside her",
    mochi: "sitting on a crescent moon, legs swinging, staff across her lap",
    atlas: "sitting at a workbench with a mug, sketching on a blueprint",
  },
  "portrait-bust": {
    kira: "head-and-shoulders portrait, three-quarter view, steady eye contact",
    mochi: "head-and-shoulders portrait, three-quarter view, bright smile",
    atlas: "head-and-shoulders portrait, three-quarter view, a slight grin",
  },
};

export const MOOD_DIRECTIONS: Record<Mood, string> = {
  confident: "confident, composed expression",
  welcoming: "warm, welcoming expression",
  focused: "focused, attentive expression",
  playful: "playful, lightly teasing expression",
  calm: "calm, unhurried expression",
  apologetic: "slightly apologetic expression, still reassuring",
  curious: "curious, searching expression",
  celebrating: "delighted, celebrating expression",
  determined: "determined, set expression",
  thoughtful: "thoughtful, reflective expression",
};

// The locked reference pack: 8 fixed sheets per character. These are the
// consistency layer, not website images. They are made once and never regenerated.
export const REFERENCE_SHEETS = [
  { id: "front", file: "01-front-turnaround.png", title: "Front turnaround, full body" },
  { id: "side-back", file: "02-side-back-turnaround.png", title: "Side and back turnaround" },
  { id: "face", file: "03-face-closeup.png", title: "Face close-up, neutral" },
  { id: "expressions", file: "04-expression-sheet.png", title: "Expression sheet (8 faces)" },
  { id: "outfit", file: "05-outfit-sheet.png", title: "Outfit sheet" },
  { id: "props", file: "06-signature-props.png", title: "Signature prop sheet" },
  { id: "style", file: "07-colour-line-style.png", title: "Colour and line style card" },
  { id: "actions", file: "08-signature-actions.png", title: "Three signature action poses" },
] as const;
export type ReferenceSheetId = (typeof REFERENCE_SHEETS)[number]["id"];

export type CharacterSpec = {
  name: string;
  /** One paragraph the image model reads on every request. */
  description: string;
  /** The details models get wrong. The on-model check grades each line. */
  checklist: readonly string[];
  /**
   * Who the character is, whatever they wear. A site theme swaps the outfit and
   * props, but these lines always hold and are always graded.
   */
  identity: readonly string[];
  /** How alt text names the character: what a visitor sees, never a name they do not know. */
  altLabel: string;
  /**
   * Signature anchors: two or three small, fixed items that appear in every
   * image whatever the outfit, so the character is recognisable in any job.
   */
  anchors: readonly string[];
};

export const CHARACTER_SPECS: Record<CharacterId, CharacterSpec> = {
  kira: {
    name: "Kira Tsukishiro",
    description:
      "Kira Tsukishiro, 19. Black hair, chin-length in front and longer at the back, never a long ponytail. Violet-grey eyes. A cybernetic right forearm with a thin silver seam where it meets the elbow. Midnight-black high-collar coat cut short at the back, silver piping, violet light seams. Twin blades: Hikari (light) and Kurayami (dark).",
    checklist: [
      "Hair is black and chin-length in front; there is no long ponytail.",
      "She carries exactly two swords (Hikari and Kurayami), drawn or sheathed.",
      "Her right forearm is cybernetic, with a silver seam at the elbow.",
      "Eyes are violet-grey.",
      "The coat is midnight black with a high collar and violet light seams.",
    ],
    altLabel: "An anime-style woman with black chin-length hair",
    anchors: [
      "her cybernetic right forearm with the thin silver seam at the elbow, left uncovered or visible at the cuff",
      "two short thin violet ribbons tied into her loose back hair; the hair stays loose and is never gathered into a ponytail",
      "a thin violet light-seam line along the collar or cuff of whatever she wears",
    ],
    identity: [
      "Hair is black and chin-length in front, longer at the back; there is no long ponytail.",
      "Eyes are violet-grey.",
      "Her right forearm is cybernetic, with a thin silver seam at the elbow, wherever the arm is visible (when she faces the viewer it is the arm on the viewer's left).",
      "Face, build and line style match the reference sheets.",
    ],
  },
  mochi: {
    name: "Yume Mochizuki (Mochi)",
    description:
      "Yume Mochizuki, called Mochi, 17. Pink-to-lavender gradient hair in two loose buns with ribbon tails. Large amber eyes. A layered cream and sakura robe with oversized sleeves, a lavender bow, crescent hairpins and a halo of pearls. She carries Luminelle, a celestial staff. A faint static shimmer runs along her left side.",
    checklist: [
      "Hair is a pink-to-lavender gradient in two loose buns with ribbon tails.",
      "Eyes are large and amber.",
      "She carries one celestial staff (Luminelle).",
      "The robe is layered cream and sakura with oversized sleeves and a lavender bow.",
      "Pearls float near her as a halo or trail.",
    ],
    altLabel: "An anime-style girl with pink and lavender hair in buns",
    anchors: [
      "silver crescent-moon hairpins in her buns",
      "lavender ribbon tails hanging from her buns",
      "one small glowing pearl charm on a cord or pinned to her clothing",
    ],
    identity: [
      "Hair is a pink-to-lavender gradient in two loose buns with ribbon tails.",
      "Eyes are large and amber.",
      "Crescent hairpins sit in her hair.",
      "Face, petite build and line style match the reference sheets.",
    ],
  },
  atlas: {
    name: "Atlas Rennick",
    description:
      "Atlas Rennick, 28. Dark brown skin, a short beard and close-cropped hair with a grey streak. Steel-blue eyes. A burn scar across his left palm. Heavy, modular, practical workwear. Gridforge, a gauntlet that unfolds into a structural hammer. Rivet, a palm-sized repair drone, stays near him.",
    checklist: [
      "Skin is dark brown; he has a short beard and close-cropped hair with a grey streak.",
      "Eyes are steel-blue.",
      "He has the Gridforge gauntlet or its hammer form, and only one hammer.",
      "Rivet, a palm-sized repair drone, is present when the framing allows.",
      "Clothing is heavy modular workwear, not armour and not a suit.",
    ],
    altLabel: "An anime-style man with a short beard",
    anchors: [
      "a cobalt-blue survey-diamond pin on the chest or collar",
      "squared panel-bracket shapes at the corners of his collar",
      "a cobalt band around the left sleeve",
    ],
    identity: [
      "Skin is dark brown; he has a short beard and close-cropped hair with a grey streak.",
      "Eyes are steel-blue.",
      "He is tall and broad-shouldered.",
      "Face, build and line style match the reference sheets.",
    ],
  },
};

// Pricing proposals from the spec, in USD. One credit is one delivered image.
export const CREDIT_PACKS = {
  credits20: { name: "Make Mascot · 20 credits", credits: 20, price: 9 },
  credits60: { name: "Make Mascot · 60 credits", credits: 60, price: 24 },
  credits150: { name: "Make Mascot · 150 credits", credits: 150, price: 54 },
} as const;
export type CreditPackSku = keyof typeof CREDIT_PACKS;

export const EXCLUSIVE_VARIANT = {
  sku: "exclusive",
  name: "Make Mascot · exclusive variant",
  price: 149,
} as const;

/** A full site motion plan costs a flat number of credits. */
export const FULL_MOTION_PLAN_CREDITS = 5;
/** A regeneration the customer asks for. Check-driven retries are free. */
export const REGENERATION_CREDITS = 1;

export const LIMITS = {
  maxSlotsPerPlan: 40,
  maxPagesPerScan: 60,
  maxUrlsPerScan: 5,
  scansAndQuotesPerHour: 20,
  imagesPerHour: 30,
  imagesPerDay: 200,
  /** The first try plus 2 free retries, then the slot is flagged for review. */
  maxAttemptsPerSlot: 4,
  /** Free low-resolution previews per plan and per account each day. */
  previewsPerPlan: 3,
  previewsPerDay: 10,
  /** Server-side problems (gateway down, storage error) a slot rides out before it is marked failed. */
  maxTemporaryStrikes: 6,
  /** A claimed slot that has not finished after this long can be claimed again. */
  staleClaimMs: 5 * 60_000,
} as const;

export const LICENCE_SUMMARY =
  "You may use the delivered images and motion code on your own websites, apps and marketing for this product, forever, including after credits run out. You may not resell the images as standalone art, train models on them, or present the character as your own creation or trademark. The characters stay AnUIme's; other customers can use the same character but never your images or style seed.";
