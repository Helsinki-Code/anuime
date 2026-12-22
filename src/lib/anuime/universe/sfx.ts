import { anuimeScale, anuimeTune, type AnuimeScore } from "@/lib/anuime-power-sound";

import type { CharacterId } from "./types";

/**
 * The site's own sounds, played on the same three weapons as the powers: Hikari's clean tone,
 * Luminelle's music box and Gridforge's plates. All of them are made in the browser, so there is
 * nothing to license or download. Each one has a caption.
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

export interface SfxRecipe {
  id: SfxId;
  character: CharacterId;
  caption: string;
  score: AnuimeScore;
}

const recipes: Record<CharacterId, Record<SfxId, Omit<SfxRecipe, "id" | "character">>> = {
  kira: {
    select: { caption: "A short tick", score: (voice) => voice.tick(0, 0.16) },
    hover: { caption: "A faint tick", score: (voice) => voice.tick(0, 0.05, 6200) },
    confirm: {
      caption: "A tick, then steel",
      score: (voice) => {
        voice.tick(0, 0.18);
        voice.steel(0.04, 0.06);
      },
    },
    success: { caption: "One clean tone", score: (voice) => voice.hikari(0, 0.26) },
    error: { caption: "Steel, turning something aside", score: (voice) => voice.steel(0, 0.2) },
    open: { caption: "A rush of air", score: (voice) => voice.air(0, 0.24, 0.16) },
    close: {
      caption: "A blade going home",
      score: (voice) => {
        voice.air(0, 0.16, 0.1);
        voice.tick(0.16, 0.14, 3000);
      },
    },
    signature: {
      caption: "Signal Cut: silence, then one clean tone",
      score: (voice) => voice.hikari(0.3, 0.32),
    },
    weapon: {
      caption: "Hikari leaves her scabbard",
      score: (voice) => {
        voice.air(0, 0.4, 0.14);
        voice.steel(0.5, 0.06, 2400);
        voice.hikari(0.66, 0.26);
      },
    },
    loading: { caption: "Static", score: (voice) => voice.hush(0, 0.6, 0.08) },
    toggle: { caption: "A guard clicking", score: (voice) => voice.tick(0, 0.2, 3000) },
    type: { caption: "A key tick", score: (voice) => voice.tick(0, 0.06, 4600) },
    notify: { caption: "One quiet tone", score: (voice) => voice.hikari(0, 0.12) },
    switch: { caption: "A step", score: (voice) => voice.air(0, 0.34, 0.24) },
    lighting: { caption: "Static, fading", score: (voice) => voice.hush(0, 0.5, 0.07) },
  },
  mochi: {
    select: { caption: "One music box note", score: (voice) => voice.chime(0, 1046.5, 0.12) },
    hover: { caption: "A tiny chime", score: (voice) => voice.chime(0, 2093, 0.03) },
    confirm: {
      caption: "Two music box notes",
      score: (voice) => {
        voice.chime(0, 784, 0.14);
        voice.chime(0.1, 1046.5, 0.14);
      },
    },
    success: {
      caption: "A glass bell",
      score: (voice) => {
        voice.bell(0, 0.14);
      },
    },
    error: {
      caption: "Two notes, falling",
      score: (voice) => {
        voice.chime(0, 784, 0.12);
        voice.chime(0.18, 587.33, 0.12);
      },
    },
    open: {
      caption: "Three notes, rising",
      score: (voice) =>
        anuimeScale.slice(0, 3).forEach((pitch, i) => voice.chime(i * 0.08, pitch, 0.1)),
    },
    close: {
      caption: "Three notes, falling",
      score: (voice) =>
        anuimeScale
          .slice(0, 3)
          .toReversed()
          .forEach((pitch, i) => voice.chime(i * 0.08, pitch, 0.1)),
    },
    signature: {
      caption: "Dream Cache: a scale of eight, then a glass bell",
      score: (voice) => {
        anuimeScale.forEach((pitch, i) => voice.chime(i * 0.09, pitch, 0.16));
        voice.bell(0.76, 0.12);
      },
    },
    weapon: {
      caption: "Four notes from Luminelle, then a glass bell",
      score: (voice) => {
        anuimeTune.forEach((pitch, i) => voice.chime(i * 0.16, pitch, 0.18));
        voice.bell(0.7, 0.11);
      },
    },
    loading: {
      caption: "Four soft notes",
      score: (voice) => anuimeTune.forEach((pitch, i) => voice.chime(i * 0.2, pitch, 0.08)),
    },
    toggle: { caption: "Boing", score: (voice) => voice.boing(0, 0.16) },
    type: { caption: "A soft tap", score: (voice) => voice.chime(0, 1760, 0.025) },
    notify: {
      caption: "Two chimes",
      score: (voice) => {
        voice.chime(0, 1318.5, 0.14);
        voice.chime(0.14, 1568, 0.12);
      },
    },
    switch: { caption: "A giggle", score: (voice) => voice.giggle(0, 0.07) },
    lighting: { caption: "One low chime", score: (voice) => voice.chime(0, 523.25, 0.14) },
  },
  atlas: {
    select: { caption: "A plate seating", score: (voice) => voice.plate(0, 0.12, 620) },
    hover: { caption: "A small click", score: (voice) => voice.tick(0, 0.05, 2600) },
    confirm: { caption: "A ratchet, then a click", score: (voice) => voice.ratchet(0, 0.2) },
    success: {
      caption: "A plate, then a ratchet-click",
      score: (voice) => {
        voice.plate(0, 0.16, 420);
        voice.ratchet(0.1, 0.24);
      },
    },
    error: {
      caption: "Two dull knocks",
      score: (voice) => {
        voice.thud(0, 120, 0.3);
        voice.thud(0.2, 100, 0.3);
      },
    },
    open: { caption: "Three plates unfolding", score: (voice) => voice.cascade(0, 3, 0.07, 0.12) },
    close: {
      caption: "Two plates folding away",
      score: (voice) => {
        voice.plate(0, 0.12, 460);
        voice.plate(0.08, 0.12, 380);
      },
    },
    signature: {
      caption: "Gridforge Assembly: plates cascade, then one heavy strike",
      score: (voice) => {
        voice.cascade(0, 7, 0.05, 0.12);
        voice.strike(0.5, 0.5);
        voice.ratchet(0.8, 0.2);
      },
    },
    weapon: {
      caption: "Gridforge assembling",
      score: (voice) => {
        voice.cascade(0, 6, 0.07, 0.13);
        voice.ratchet(0.5, 0.24);
      },
    },
    loading: { caption: "A low hum", score: (voice) => voice.hum(0, 0.8, 0.09) },
    toggle: { caption: "A bolt turning", score: (voice) => voice.ratchet(0, 0.14) },
    type: { caption: "A small knock", score: (voice) => voice.tick(0, 0.05, 1800) },
    notify: { caption: "One ping", score: (voice) => voice.ping(0, 0.14) },
    switch: { caption: "A strike, far off", score: (voice) => voice.strike(0, 0.22) },
    lighting: { caption: "Two chirps from Rivet", score: (voice) => voice.chirp(0, 0.1) },
  },
};

export function sfxRecipe(character: CharacterId, id: SfxId): SfxRecipe {
  return { id, character, ...recipes[character][id] };
}

export const sfxCatalog: readonly SfxRecipe[] = (["kira", "mochi", "atlas"] as const).flatMap(
  (character) => sfxIds.map((id) => sfxRecipe(character, id)),
);
