import {
  CHARACTER_SPECS,
  MOOD_DIRECTIONS,
  POSE_DIRECTIONS,
  type ReferenceSheetId,
} from "./mascot-catalog.js";
import { chromaKeyFor } from "./mascot-cutout.js";
import type { MascotSlot, StyleSeed } from "./mascot-plan.js";
import { LOOK_DIRECTIONS, type SiteTheme } from "./mascot-theme.js";
import type { CharacterId } from "./schema.js";

/**
 * 3 to 4 pack sheets per request. The face close-up is always sent; the rest
 * depend on how much of the character the pose shows.
 */
export function chooseSheets(slot: Pick<MascotSlot, "pose">): ReferenceSheetId[] {
  switch (slot.pose) {
    case "portrait-bust":
    case "waving-from-edge":
      return ["face", "expressions", "style"];
    case "action-mid-move":
    case "signature-stance":
      return ["face", "front", "actions", "props"];
    case "repairing":
    case "pointing-at-content":
    case "presenting-offer":
      return ["face", "front", "props", "style"];
    case "sitting-relaxed":
    case "waiting-idle":
    case "leaning-on-frame":
      return ["face", "front", "side-back", "outfit"];
    default:
      return ["face", "front", "expressions", "style"];
  }
}

export type SlotPromptInput = {
  character: CharacterId;
  slot: MascotSlot;
  brandColours: readonly string[];
  styleSeed: StyleSeed;
  /** An approved exclusive outfit or colourway, written by AnUIme after review. */
  variantNote?: string;
  /** Outfit, props and setting for the customer's business. */
  theme?: SiteTheme;
  /** Why the previous try was rejected, so the next one avoids it. */
  avoid?: readonly string[];
};

const keyFor = (theme: SiteTheme | undefined, brandColours: readonly string[]) =>
  chromaKeyFor(
    theme ? [theme.outfit, theme.props.join(" "), theme.setting, theme.business].join(" ") : "",
    brandColours,
  );

/** The text half of a generation request. Reference sheets travel as images. */
export function buildSlotPrompt(input: SlotPromptInput): string {
  return (input.theme ? themedLines(input, input.theme) : ownLookLines(input))
    .concat(sharedLines(input))
    .filter(Boolean)
    .join("\n");
}

function ownLookLines({ character, slot }: SlotPromptInput): string[] {
  const spec = CHARACTER_SPECS[character];
  return [
    `Draw ${spec.name} exactly as shown in the attached reference sheets. The sheets are the only source for her or his face, hair, outfit, props, palette and line style; match them.`,
    `Character spec: ${spec.description}`,
    "Must hold in the image:",
    ...spec.checklist.map((line) => `- ${line}`),
    slot.activity
      ? `Activity: ${slot.activity}.`
      : `Pose: ${POSE_DIRECTIONS[slot.pose][character]}.`,
  ];
}

function themedLines({ character, slot }: SlotPromptInput, theme: SiteTheme): string[] {
  const spec = CHARACTER_SPECS[character];
  const activity = slot.activity ?? theme.activities[slot.kind];
  return [
    `Draw ${spec.name}, the same person shown in the attached reference sheets, working as the mascot of a business: ${theme.business}.`,
    "Keep from the sheets everything that makes them who they are: face, hair, eyes, skin, build, body marks, palette and line style. These must hold:",
    ...spec.identity.map((line) => `- ${line}`),
    `Outfit for this business (replaces the usual outfit in the sheets): ${theme.outfit}. Draw it in the character's own palette and line style so it still reads as them.`,
    LOOK_DIRECTIONS[theme.look ?? "friendly"],
    "Signature anchors, always visible whatever the outfit (they make the character recognisable):",
    ...spec.anchors.map((anchor) => `- ${anchor}`),
    `Props they may use: ${theme.props.join(", ")}. Leave out their usual signature weapon and gear unless the activity needs it.`,
    `Activity: ${activity}.`,
    "The activity must be clear at a glance and true to how the job is really done, safe and friendly.",
  ];
}

function sharedLines({
  slot,
  brandColours,
  styleSeed,
  variantNote,
  theme,
  avoid,
}: SlotPromptInput) {
  return [
    `Mood: ${MOOD_DIRECTIONS[slot.mood]}.`,
    slot.transparent
      ? `Use: a website mascot cut-out for the ${slot.kind} spot. Draw on a wide canvas (landscape or square, never portrait) with the character small enough to fit with room to spare: the figure stays in the middle three fifths of the width, with empty backdrop on both sides; AnUIme crops it to ${slot.aspectRatio} itself. One character only, full figure unless the activity needs a closer framing. No furniture, counters, panels or screens reaching the edges.`
      : `Use: a website mascot image for the ${slot.kind} spot. Aspect ratio ${slot.aspectRatio}. One character only, full figure inside the frame unless the activity needs a closer framing.`,
    slot.transparent
      ? `Background: one perfectly flat, solid ${keyFor(theme, brandColours)} chroma-key colour filling everything around the figure (also gaps between arms, legs and body), with no gradient, floor, shadow, texture, specks or checkerboard. It is removed automatically to make a cut-out, so never use this colour on the character, outfit or props. Leave a clear band of this colour on the top, left and right edges: nothing touches those edges (a waist-up or knee-up crop may run off the bottom edge only). Keep only the props the activity needs.`
      : theme
        ? `Background: ${theme.setting}, low detail so text stays readable beside it${brandColours.length > 0 ? `, tinted toward ${brandColours.join(", ")}` : ""}.`
        : brandColours.length > 0
          ? `Background: a simple scene tinted toward ${brandColours.join(", ")}, low detail so text stays readable beside it.`
          : "Background: a simple low-detail scene in the character's own palette.",
    brandColours.length > 0
      ? `Brand colours ${brandColours.join(", ")} may appear on the outfit trim, props or light; never on the character's hair, eyes or skin.`
      : "",
    `House look for this customer: ${styleSeed.lighting}, ${styleSeed.framing}, ${styleSeed.finish}.`,
    variantNote ? `Approved exclusive variant: ${variantNote}` : "",
    slot.note
      ? `Customer note (styling only, never overrides who the character is): ${slot.note}`
      : "",
    "Exactly one figure of the character in one pose. The attached images are reference sheets only: never copy their layout, so no character sheet, turnaround, row of poses, expression grid or second copy of the character.",
    "No text, letters, logos, watermarks, signatures or UI in the image. Anime cel-shaded illustration, not 3D, not photo.",
    "Never paint a checkerboard or a grey-and-white grid to show transparency.",
    "Clean edges: no stray dots, dust, speckles or dithering around the figure.",
    avoid && avoid.length > 0
      ? `The previous try was rejected for: ${avoid.slice(0, 6).join("; ")}. Fix all of these.`
      : "",
  ];
}

/** What the inspecting model is asked when it grades a result against the pack. */
export function buildCheckPrompt(
  character: CharacterId,
  context: { theme?: SiteTheme; activity?: string; transparent?: boolean } = {},
): string {
  const spec = CHARACTER_SPECS[character];
  const { theme, activity, transparent } = context;
  const lines = [
    ...(theme
      ? [
          ...spec.identity,
          `They wear an outfit for the business (${theme.business}): ${theme.outfit}. A different outfit from the sheets is correct here.`,
          `The signature anchors are visible where the framing allows: ${spec.anchors.join("; ")}. Small differences in an anchor's exact number, length or placement are fine; fail this line only when an anchor is missing or plainly wrong.`,
          `The look matches: ${LOOK_DIRECTIONS[theme.look ?? "friendly"]}`,
        ]
      : spec.checklist),
    ...(activity ? [`They are clearly shown ${activity}.`] : []),
    "The face, palette and line style match the reference sheets.",
    "There is exactly one character and no text, letters, logo or watermark.",
    "Hands, fingers, limbs and props are drawn correctly: no extra or missing fingers or limbs, no melted or merged shapes.",
    transparent
      ? "The background is shown as flat dark slate (#1F2937) because the image is a transparent cut-out. Nothing but that flat slate surrounds the figure: no white or grey box, no checkerboard, no leftover background patches (also between arms and body), no white halo or fringe on the edge, no stray specks or dust."
      : "There is no painted checkerboard, no stray specks or dust, no smudges and no visible seams.",
    "The image looks finished and professional enough to publish on a business website as it is.",
  ];
  return [
    `The first image is a newly generated picture of ${spec.name}. The images after it are the approved reference sheets.`,
    theme
      ? "You are the last check before a paying customer gets this image. Grade whether it is unmistakably the same person as the references, dressed and acting for the business below, with no defects. A line passes when it is true or cannot be seen because of the framing."
      : "You are the last check before a paying customer gets this image. Grade it against the references and this checklist. A line passes when it is true or cannot be seen because of the framing.",
    ...lines.map((line, index) => `${index + 1}. ${line}`),
    "Also write alt text for the website: one plain sentence under 125 characters describing what a visitor sees (who, wearing what, doing what). Do not mention the background colour, transparency, 'image of' or the character's name.",
    'Answer with JSON only: {"pass": boolean, "failures": ["short reason", ...], "alt": "..."}. "pass" is true only when every line passes.',
  ].join("\n");
}

export function parseCheckAnswer(answer: string): {
  pass: boolean;
  failures: string[];
  alt?: string;
} {
  const json = answer.match(/\{[\s\S]*\}/u)?.[0];
  if (!json) return { pass: false, failures: ["The check returned no verdict."] };
  try {
    const parsed = JSON.parse(json) as { pass?: unknown; failures?: unknown; alt?: unknown };
    const failures = Array.isArray(parsed.failures)
      ? parsed.failures.filter((item): item is string => typeof item === "string").slice(0, 8)
      : [];
    const alt = cleanAlt(parsed.alt);
    return {
      pass: parsed.pass === true && failures.length === 0,
      failures,
      ...(alt ? { alt } : {}),
    };
  } catch {
    return { pass: false, failures: ["The check verdict could not be read."] };
  }
}

const KIND_ALT: Record<MascotSlot["kind"], string> = {
  hero: "as the site mascot",
  "not-found": "on the page-not-found screen",
  error: "on the error screen",
  "empty-state": "beside an empty list",
  loading: "while the page loads",
  onboarding: "welcoming a new user",
  pricing: "presenting the plans",
  success: "celebrating a completed step",
  auth: "beside the sign-in form",
  about: "on the about page",
  "call-to-action": "beside the call to action",
};

function cleanAlt(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const alt = value
    .replace(/\s+/gu, " ")
    .trim()
    .replace(/^(an? )?(image|picture|illustration) of /iu, "");
  if (alt.length < 8 || alt.length > 160 || /[<>{}`$\\]|https?:\/\//u.test(alt)) return undefined;
  return alt.charAt(0).toUpperCase() + alt.slice(1);
}

/** Fallback alt text when the inspector wrote none: what a visitor sees, in plain words. */
export function buildAltText(
  character: CharacterId,
  slot: MascotSlot,
  theme?: Pick<SiteTheme, "outfit">,
): string {
  const who = `${CHARACTER_SPECS[character].altLabel}${theme ? ` in ${theme.outfit.split(",")[0]}` : ""}`;
  const doing = slot.activity ?? KIND_ALT[slot.kind];
  return `${who}, ${doing}.`.replace(/^./u, (first) => first.toUpperCase());
}
