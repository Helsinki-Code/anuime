import type { CharacterId, CinematicScene } from "./types";

/**
 * Character introductions (2.5 plan, section 5, scene 03).
 *
 * Shot lists are authored here so the prerender and the real-time fallback follow the same
 * cinematography. `renders` stays null until landscape and portrait footage is delivered; the
 * site then plays the real-time version built from the same shots.
 */
const scene = (
  character: CharacterId,
  setting: string,
  shots: CinematicScene["shots"],
): CinematicScene => ({
  id: `${character}.intro`,
  character,
  version: "0.1",
  durationSeconds: shots.reduce((end, shot) => Math.max(end, shot.at + shot.duration), 0),
  setting,
  shots,
  renders: { landscape: null, portrait: null },
  status: "placeholder",
});

export const cinematics: Record<CharacterId, CinematicScene> = {
  kira: scene("kira", "Rainy futuristic rooftop", [
    {
      at: 0,
      duration: 3,
      description: "Rain over Signal District, neon reflections",
      camera: "Slow push across the skyline",
      audio: "Rain bed, distant synth pad",
    },
    {
      at: 3,
      duration: 3,
      description: "Approaching footsteps; Kira enters frame",
      camera: "Low tracking shot on boots",
      audio: "Footsteps",
    },
    {
      at: 6,
      duration: 3,
      description: "Thumb settles on Hikari's guard; she studies the viewer",
      camera: "Close-up, rack focus to eyes",
    },
    {
      at: 9,
      duration: 2.5,
      description: "Blade draw and a luminous slash",
      camera: "Whip pan following the arc",
      audio: "Signal Cut",
    },
    {
      at: 11.5,
      duration: 3,
      description: "The cut separates into floating UI components",
      camera: "Pull back to reveal the interface",
      audio: "Kira: I'll cut through the noise.",
    },
  ]),
  mochi: scene("mochi", "Floating dream garden", [
    {
      at: 0,
      duration: 3,
      description: "Moonlit garden; pearls drift between flowers",
      camera: "Dreamy crane down",
      audio: "Music box motif",
    },
    {
      at: 3,
      duration: 3.5,
      description: "Mochi gathers pearls, tilting her head",
      camera: "Medium shot circling her",
      audio: "Chimes",
    },
    {
      at: 6.5,
      duration: 3,
      description: "Luminelle transforms in a swirl of light",
      camera: "Low angle, staff in foreground",
      audio: "Dream Cache",
    },
    {
      at: 9.5,
      duration: 3.5,
      description: "Pearls bloom into interface elements",
      camera: "Push in through the blossoms",
      audio: "Mochi: Let's bring your dream to life!",
    },
    {
      at: 13,
      duration: 2.5,
      description: "Elements settle into a complete app; she claps",
      camera: "Wide, gentle settle",
    },
  ]),
  atlas: scene("atlas", "Industrial hangar", [
    {
      at: 0,
      duration: 3,
      description: "Hangar lights power on row by row",
      camera: "Static wide, lights sweep",
      audio: "Floodlights engage",
    },
    {
      at: 3,
      duration: 3,
      description: "Atlas adjusts Gridforge; servos whir",
      camera: "Close-up on the gauntlet",
      audio: "Gauntlet transforms",
    },
    {
      at: 6,
      duration: 3,
      description: "A holographic blueprint projects from his hand",
      camera: "Over-the-shoulder through the hologram",
    },
    {
      at: 9,
      duration: 3,
      description: "Gauntlet becomes a hammer; he strikes the floor",
      camera: "Low angle, slight shake on impact",
      audio: "Gridforge Assembly",
    },
    {
      at: 12,
      duration: 3.5,
      description: "Panels rise and lock into a dashboard",
      camera: "Crane up to reveal the structure",
      audio: "Atlas: Initiating assembly.",
    },
  ]),
};
