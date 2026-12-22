import type { CharacterId } from "./characters";

/**
 * Approved concept art (2026-12-18 concept sheets and site mockups), cut into the pieces the
 * Home, Components and Character pages use. Crops live in public/characters/concepts/ and are
 * made by cutting the sheets, never by redrawing them. The character bibles stay canonical when
 * a sheet disagrees with them.
 */
export interface ConceptOutfit {
  id: string;
  label: string;
  src: string;
}

export interface ConceptExpression {
  id: string;
  label: string;
  src: string;
}

export interface CharacterConceptArt {
  /** Wide painted scene of the character by day and by night, for large areas. */
  scene: { day: string; night: string };
  /** Action drawing with the whole weapon, shown whole over the world on the home stage. */
  stage: { src: string; width: number; height: number };
  /** Short line shown in the subtitle bubble next to the hero character. */
  bubble: string;
  /** What the companion says when a component is summoned. */
  summonLine: string;
  /** Label for the Ask palette, e.g. "Ask Kira". */
  ask: string;
  outfits: readonly ConceptOutfit[];
  /** Index into `outfits` for the outfit shown first. */
  defaultOutfit: number;
  expressions: readonly ConceptExpression[];
  /** Expression used for the small docked companion bust. */
  companion: ConceptExpression;
  weaponSheet: string;
  /** The weapon sheet's light treatment, used as the card background. */
  weaponTone: "dark" | "light";
}

const base = "/characters/concepts/";
const scene = (character: CharacterId) => ({
  day: `/characters/scenes/${character}-day.webp`,
  night: `/characters/scenes/${character}-night.webp`,
});
const outfit = (character: CharacterId, id: string, label: string): ConceptOutfit => ({
  id,
  label,
  src: `${base}${character}-outfit-${id}.webp`,
});
const face = (character: CharacterId, id: string, label: string): ConceptExpression => ({
  id,
  label,
  src: `${base}${character}-face-${id}.webp`,
});

const kiraFaces = [
  face("kira", "calm", "Calm"),
  face("kira", "focused", "Focused"),
  face("kira", "soft-smile", "Soft smile"),
  face("kira", "cold-anger", "Cold anger"),
  face("kira", "holding-back-tears", "Holding back tears"),
  face("kira", "determined", "Determined"),
] as const;

const mochiFaces = [
  face("mochi", "excited", "Big grin"),
  face("mochi", "curious", "Curious"),
  face("mochi", "wink", "Wink"),
  face("mochi", "relief", "Teary relief"),
  face("mochi", "pout", "Pout"),
  face("mochi", "hurt", "Quiet and hurt"),
] as const;

const atlasFaces = [
  face("atlas", "reassuring", "Reassuring"),
  face("atlas", "raised-eyebrow", "Raised eyebrow"),
  face("atlas", "half-smile", "Dry half-smile"),
  face("atlas", "controlled-anger", "Controlled anger"),
  face("atlas", "exhausted", "Exhausted"),
  face("atlas", "guilty", "Guilty"),
] as const;

export const conceptArt: Record<CharacterId, CharacterConceptArt> = {
  kira: {
    scene: scene("kira"),
    stage: { src: "/characters/cast/kira2.webp", width: 1000, height: 530 },
    bubble: "One clean cut.",
    summonLine: "Clean.",
    ask: "Ask Kira",
    outfits: [
      outfit("kira", "formal", "Formal"),
      outfit("kira", "signal-guard", "Signal Guard"),
      outfit("kira", "off-duty", "Off Duty"),
      outfit("kira", "signal-stitch", "Signal Stitch"),
    ],
    defaultOutfit: 1,
    expressions: kiraFaces,
    companion: kiraFaces[2],
    weaponSheet: `${base}kira-weapon-sheet.webp`,
    weaponTone: "dark",
  },
  mochi: {
    scene: scene("mochi"),
    stage: { src: "/characters/cast/mochi2.webp", width: 520, height: 585 },
    bubble: "Make a wish!",
    summonLine: "It bloomed!",
    ask: "Ask Mochi",
    outfits: [
      outfit("mochi", "weaver", "Weaver"),
      outfit("mochi", "pyjamas", "Pyjamas"),
      outfit("mochi", "night-market", "Night Market"),
      outfit("mochi", "everyones-dream", "Everyone’s Dream"),
    ],
    defaultOutfit: 0,
    expressions: mochiFaces,
    companion: mochiFaces[2],
    weaponSheet: `${base}mochi-weapon-sheet.webp`,
    weaponTone: "light",
  },
  atlas: {
    scene: scene("atlas"),
    stage: { src: "/characters/cast/atlas2.webp", width: 640, height: 493 },
    bubble: "Give me the impossible.",
    summonLine: "Small fix.",
    ask: "Ask Atlas",
    outfits: [
      outfit("atlas", "rig", "Rig"),
      outfit("atlas", "hangar-shift", "Hangar Shift"),
      outfit("atlas", "lattice-era", "Lattice Era"),
      outfit("atlas", "three-keys", "Three Keys"),
    ],
    defaultOutfit: 0,
    expressions: atlasFaces,
    companion: atlasFaces[0],
    weaponSheet: `${base}atlas-weapon-sheet.webp`,
    weaponTone: "dark",
  },
};

/** The character's full-body cutout with the whole weapon, for cards. Always show it uncropped. */
export function characterCutout(character: CharacterId): string {
  return `/characters/cast/${character}1.webp`;
}

/** Fixed character colours, matching the themes, for surfaces that show all three worlds at once. */
export const worldInk: Record<
  CharacterId,
  {
    bg: string;
    surface: string;
    accent: string;
    /** Accent that reads as small text on `bg` and `surface` (WCAG AA). */
    accentText: string;
    /** Text colour on an `accent` fill (WCAG AA). */
    onAccent: string;
    text: string;
    muted: string;
  }
> = {
  kira: {
    bg: "#0b0b14",
    surface: "#16161f",
    accent: "#8b5cf6",
    accentText: "#a78bfa",
    onAccent: "#0b0b14",
    text: "#ececf2",
    muted: "#9695a6",
  },
  mochi: {
    bg: "#fff4e9",
    surface: "#fffdfa",
    accent: "#f2afc5",
    accentText: "#a23a68",
    onAccent: "#4a2a44",
    text: "#4a2a44",
    muted: "#76556f",
  },
  atlas: {
    bg: "#12181f",
    surface: "#1f2733",
    accent: "#5ad1e6",
    accentText: "#5ad1e6",
    onAccent: "#12181f",
    text: "#e6eef3",
    muted: "#a3b5c3",
  },
};
