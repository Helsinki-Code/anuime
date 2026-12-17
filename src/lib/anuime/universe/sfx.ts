import type { CharacterId } from "./types";

/**
 * Procedural sound effects (2.5 plan, section 6).
 *
 * Every effect is synthesised at runtime with the Web Audio API from the recipes below, so the
 * launch set is original, needs no third-party license and weighs nothing to download. Recorded
 * or licensed effects can replace a recipe later through the audio ledger.
 */
export type SfxId =
  | "select"
  | "hover"
  | "confirm"
  | "success"
  | "error"
  | "open"
  | "close"
  | "signature"
  | "weapon"
  | "loading"
  | "toggle"
  | "type"
  | "notify"
  | "switch"
  | "lighting";

export const sfxIds: readonly SfxId[] = [
  "select",
  "hover",
  "confirm",
  "success",
  "error",
  "open",
  "close",
  "signature",
  "weapon",
  "loading",
  "toggle",
  "type",
  "notify",
  "switch",
  "lighting",
];

export interface ToneStep {
  /** Seconds from the start of the effect. */
  at: number;
  duration: number;
  wave: OscillatorType | "noise";
  from: number;
  to?: number;
  gain: number;
  /** Optional filter for noise bursts. */
  filter?: { type: BiquadFilterType; frequency: number; q?: number };
}

export interface SfxRecipe {
  id: SfxId;
  character: CharacterId;
  caption: string;
  steps: readonly ToneStep[];
}

const blade = (from: number, to: number, at = 0, gain = 0.22): ToneStep => ({
  at,
  duration: 0.16,
  wave: "noise",
  from,
  to,
  gain,
  filter: { type: "bandpass", frequency: from, q: 6 },
});
const chime = (from: number, at = 0, gain = 0.16, duration = 0.5): ToneStep => ({
  at,
  duration,
  wave: "sine",
  from,
  gain,
});
const clunk = (from: number, at = 0, gain = 0.28): ToneStep => ({
  at,
  duration: 0.12,
  wave: "square",
  from,
  to: from * 0.5,
  gain,
});

const recipes: Record<CharacterId, Record<SfxId, Omit<SfxRecipe, "id" | "character">>> = {
  kira: {
    select: { caption: "Short blade tick", steps: [blade(3200, 5200, 0, 0.12)] },
    hover: {
      caption: "Faint signal hum",
      steps: [{ at: 0, duration: 0.08, wave: "sine", from: 1760, gain: 0.04 }],
    },
    confirm: {
      caption: "Clean blade click",
      steps: [blade(2600, 4800), chime(1320, 0.05, 0.06, 0.18)],
    },
    success: {
      caption: "Precision slash",
      steps: [blade(1800, 7000, 0, 0.26), chime(1568, 0.12, 0.1, 0.4)],
    },
    error: {
      caption: "Interrupted signal",
      steps: [
        { at: 0, duration: 0.09, wave: "sawtooth", from: 440, to: 220, gain: 0.12 },
        { at: 0.13, duration: 0.09, wave: "sawtooth", from: 440, to: 200, gain: 0.12 },
      ],
    },
    open: { caption: "Split reveal", steps: [blade(900, 3600, 0, 0.16)] },
    close: { caption: "Blade return", steps: [blade(3600, 900, 0, 0.14)] },
    signature: {
      caption: "Signal Cut",
      steps: [
        { at: 0, duration: 0.4, wave: "sine", from: 110, to: 220, gain: 0.12 },
        blade(1200, 9000, 0.42, 0.32),
        chime(1975, 0.55, 0.12, 0.6),
      ],
    },
    weapon: {
      caption: "Hikari ignites",
      steps: [{ at: 0, duration: 0.5, wave: "sawtooth", from: 220, to: 660, gain: 0.08 }],
    },
    loading: {
      caption: "Blade energy charge",
      steps: [{ at: 0, duration: 0.7, wave: "triangle", from: 330, to: 990, gain: 0.07 }],
    },
    toggle: { caption: "Guard click", steps: [clunk(1400, 0, 0.1)] },
    type: { caption: "Key tick", steps: [blade(5000, 5200, 0, 0.05)] },
    notify: {
      caption: "Signal ping",
      steps: [chime(1760, 0, 0.1, 0.25), chime(2637, 0.09, 0.08, 0.3)],
    },
    switch: {
      caption: "Rain hush",
      steps: [
        {
          at: 0,
          duration: 0.5,
          wave: "noise",
          from: 2000,
          gain: 0.06,
          filter: { type: "highpass", frequency: 2000 },
        },
      ],
    },
    lighting: {
      caption: "City lights shift",
      steps: [{ at: 0, duration: 0.35, wave: "sine", from: 220, to: 330, gain: 0.08 }],
    },
  },
  mochi: {
    select: { caption: "Soft pearl tap", steps: [chime(1047, 0, 0.12, 0.25)] },
    hover: { caption: "Tiny sparkle", steps: [chime(2093, 0, 0.04, 0.15)] },
    confirm: {
      caption: "Bubbly pop",
      steps: [{ at: 0, duration: 0.12, wave: "sine", from: 500, to: 1200, gain: 0.16 }],
    },
    success: {
      caption: "Magical bloom",
      steps: [chime(1047, 0), chime(1319, 0.08), chime(1568, 0.16), chime(2093, 0.24, 0.12, 0.8)],
    },
    error: {
      caption: "Fading sparkles",
      steps: [chime(1568, 0, 0.1, 0.3), chime(1175, 0.12, 0.08, 0.3), chime(880, 0.24, 0.06, 0.4)],
    },
    open: {
      caption: "Gentle expansion",
      steps: [{ at: 0, duration: 0.4, wave: "sine", from: 400, to: 800, gain: 0.08 }],
    },
    close: {
      caption: "Gentle fold",
      steps: [{ at: 0, duration: 0.35, wave: "sine", from: 800, to: 400, gain: 0.08 }],
    },
    signature: {
      caption: "Dream Cache",
      steps: [
        chime(784, 0),
        chime(988, 0.1),
        chime(1175, 0.2),
        chime(1568, 0.3),
        chime(1976, 0.4),
        chime(2349, 0.5, 0.14, 1.1),
      ],
    },
    weapon: {
      caption: "Luminelle hums",
      steps: [{ at: 0, duration: 0.8, wave: "triangle", from: 523, to: 659, gain: 0.08 }],
    },
    loading: {
      caption: "Orbiting pearls",
      steps: [chime(880, 0, 0.06, 0.2), chime(1109, 0.2, 0.06, 0.2), chime(1319, 0.4, 0.06, 0.2)],
    },
    toggle: {
      caption: "Squishy toggle",
      steps: [{ at: 0, duration: 0.1, wave: "sine", from: 700, to: 900, gain: 0.12 }],
    },
    type: { caption: "Soft patter", steps: [chime(1760, 0, 0.03, 0.08)] },
    notify: {
      caption: "Music-box ping",
      steps: [chime(1568, 0, 0.12, 0.6), chime(2093, 0.15, 0.1, 0.7)],
    },
    switch: {
      caption: "Dreamy whoosh",
      steps: [
        {
          at: 0,
          duration: 0.6,
          wave: "noise",
          from: 800,
          gain: 0.05,
          filter: { type: "lowpass", frequency: 1200 },
        },
      ],
    },
    lighting: { caption: "Moonlight chime", steps: [chime(659, 0, 0.1, 0.9)] },
  },
  atlas: {
    select: { caption: "Mechanical latch", steps: [clunk(800, 0, 0.14)] },
    hover: {
      caption: "Servo tick",
      steps: [{ at: 0, duration: 0.05, wave: "square", from: 1200, gain: 0.03 }],
    },
    confirm: { caption: "Bolt seats", steps: [clunk(300), clunk(600, 0.06, 0.12)] },
    success: {
      caption: "System lock",
      steps: [clunk(220, 0, 0.3), clunk(440, 0.1, 0.2), chime(880, 0.18, 0.08, 0.4)],
    },
    error: {
      caption: "Diagnostic warning",
      steps: [
        { at: 0, duration: 0.14, wave: "square", from: 330, gain: 0.1 },
        { at: 0.2, duration: 0.14, wave: "square", from: 330, gain: 0.1 },
      ],
    },
    open: {
      caption: "Mechanical unfolding",
      steps: [clunk(260), clunk(390, 0.08), clunk(520, 0.16)],
    },
    close: { caption: "Panels retract", steps: [clunk(520), clunk(390, 0.08), clunk(260, 0.16)] },
    signature: {
      caption: "Gridforge Assembly",
      steps: [
        { at: 0, duration: 0.5, wave: "sawtooth", from: 80, to: 160, gain: 0.12 },
        clunk(110, 0.55, 0.4),
        clunk(220, 0.7),
        clunk(330, 0.82),
        chime(660, 0.95, 0.08, 0.5),
      ],
    },
    weapon: {
      caption: "Gauntlet transforms",
      steps: [clunk(180), clunk(240, 0.1), clunk(300, 0.2), clunk(360, 0.3)],
    },
    loading: {
      caption: "Assembly sequence",
      steps: [clunk(400, 0, 0.08), clunk(400, 0.2, 0.08), clunk(500, 0.4, 0.08)],
    },
    toggle: { caption: "Switch throw", steps: [clunk(600, 0, 0.12)] },
    type: { caption: "Relay tick", steps: [clunk(1600, 0, 0.03)] },
    notify: {
      caption: "Console beep",
      steps: [{ at: 0, duration: 0.12, wave: "square", from: 988, gain: 0.06 }],
    },
    switch: {
      caption: "Hangar door",
      steps: [
        {
          at: 0,
          duration: 0.7,
          wave: "noise",
          from: 300,
          gain: 0.08,
          filter: { type: "lowpass", frequency: 400 },
        },
      ],
    },
    lighting: {
      caption: "Floodlights engage",
      steps: [
        clunk(150, 0, 0.18),
        { at: 0.05, duration: 0.4, wave: "sine", from: 120, to: 60, gain: 0.08 },
      ],
    },
  },
};

export function sfxRecipe(character: CharacterId, id: SfxId): SfxRecipe {
  return { id, character, ...recipes[character][id] };
}

export const sfxCatalog: readonly SfxRecipe[] = (["kira", "mochi", "atlas"] as const).flatMap(
  (character) => sfxIds.map((id) => sfxRecipe(character, id)),
);
