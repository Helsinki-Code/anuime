import {
  CHARACTER_SPECS,
  MOOD_DIRECTIONS,
  POSE_DIRECTIONS,
  type ReferenceSheetId,
} from "./mascot-catalog.js";
import type { MascotSlot, StyleSeed } from "./mascot-plan.js";
import type { SiteTheme } from "./mascot-theme.js";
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
};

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
    `Props they may use: ${theme.props.join(", ")}. Leave out their usual signature weapon and gear unless the activity needs it.`,
    `Activity: ${activity}.`,
    "The activity must be clear at a glance and true to how the job is really done, safe and friendly.",
  ];
}

function sharedLines({ slot, brandColours, styleSeed, variantNote, theme }: SlotPromptInput) {
  return [
    `Mood: ${MOOD_DIRECTIONS[slot.mood]}.`,
    `Use: a website mascot image for the ${slot.kind} spot. Aspect ratio ${slot.aspectRatio}. One character only, full figure inside the frame unless the activity needs a closer framing.`,
    slot.transparent
      ? "Background: fully transparent (alpha), no floor, no shadow plate, clean cut-out edges. Keep only the props the activity needs."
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
    "No text, letters, logos, watermarks, signatures or UI in the image. Anime cel-shaded illustration, not 3D, not photo.",
  ];
}

/** What the vision model is asked when it grades a result against the pack. */
export function buildCheckPrompt(
  character: CharacterId,
  context: { theme?: SiteTheme; activity?: string } = {},
): string {
  const spec = CHARACTER_SPECS[character];
  const { theme, activity } = context;
  const lines = theme
    ? [
        ...spec.identity,
        `They wear an outfit for the business (${theme.business}): ${theme.outfit}. A different outfit from the sheets is correct here.`,
        ...(activity ? [`They are clearly shown ${activity}.`] : []),
      ]
    : [...spec.checklist, ...(activity ? [`They are clearly shown ${activity}.`] : [])];
  return [
    `The first image is a newly generated picture of ${spec.name}. The images after it are the approved reference sheets.`,
    theme
      ? "Grade whether the first image is unmistakably the same person as the references, dressed and acting for the business below. A line passes when it is true or cannot be seen because of the framing."
      : "Grade the first image against the references and this checklist. A line passes when it is true or cannot be seen because of the framing.",
    ...lines.map((line, index) => `${index + 1}. ${line}`),
    `${lines.length + 1}. The face, palette and line style match the reference sheets.`,
    `${lines.length + 2}. There is exactly one character and no text, logo or watermark.`,
    'Answer with JSON only: {"pass": boolean, "failures": ["short reason", ...]}. "pass" is true only when every line passes.',
  ].join("\n");
}

export function parseCheckAnswer(answer: string): { pass: boolean; failures: string[] } {
  const json = answer.match(/\{[\s\S]*\}/u)?.[0];
  if (!json) return { pass: false, failures: ["The check returned no verdict."] };
  try {
    const parsed = JSON.parse(json) as { pass?: unknown; failures?: unknown };
    const failures = Array.isArray(parsed.failures)
      ? parsed.failures.filter((item): item is string => typeof item === "string").slice(0, 8)
      : [];
    return { pass: parsed.pass === true && failures.length === 0, failures };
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

export function buildAltText(character: CharacterId, slot: MascotSlot): string {
  const name = CHARACTER_SPECS[character].name.replace(/\s*\(.*\)$/u, "");
  return `${name}, ${slot.activity ?? POSE_DIRECTIONS[slot.pose][character]}, ${KIND_ALT[slot.kind]}.`;
}
