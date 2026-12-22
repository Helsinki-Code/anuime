import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { conceptArt } from "./concept-art";
import {
  defaultExperiencePreferences,
  parseExperiencePreferences,
  resolveExperience,
  worldCssVariables,
  worldIds,
  worlds,
} from "./worlds";

const capable = { reducedMotion: false, visible: true };

describe("world contracts", () => {
  it("points every world at artwork that ships with the site", () => {
    for (const id of worldIds) {
      const { portrait, reference, fallback } = worlds[id].assets;
      for (const path of [portrait, reference, fallback.src, conceptArt[id].stage.src])
        expect(existsSync(`public${path}`)).toBe(true);
    }
  });

  it("authors separate palettes but consistent geometry for each theme", () => {
    for (const world of Object.values(worlds)) {
      const day = worldCssVariables(world, "light");
      const night = worldCssVariables(world, "dark");
      expect(day["--world-sky"]).not.toBe(night["--world-sky"]);
      expect(day["--world-radius"]).toBe(night["--world-radius"]);
    }
  });

  it("reads theme tokens where one matches and keeps scene colours as fallbacks", () => {
    for (const world of Object.values(worlds)) {
      for (const theme of ["light", "dark"] as const) {
        const palette = world.palettes[theme];
        const themed = worldCssVariables(world, theme);
        expect(themed["--world-accent"]).toBe(`var(--anuime-accent, ${palette.accent})`);
        expect(themed["--world-surface"]).toBe(`var(--anuime-surface, ${palette.surface})`);
        expect(themed["--world-text"]).toBe(`var(--foreground, ${palette.text})`);
        expect(themed["--world-sky"]).toBe(palette.sky);
        expect(themed["--world-horizon"]).toBe(palette.horizon);
        const scene = worldCssVariables(world, theme, { colors: "scene" });
        for (const role of Object.keys(palette) as (keyof typeof palette)[])
          expect(scene[`--world-${role}`]).toBe(palette[role]);
      }
    }
  });
});

describe("experience preferences", () => {
  it("defaults to cinematic with sound off", () => {
    expect(defaultExperiencePreferences()).toMatchObject({ mode: "cinematic", sound: false });
  });

  it("rejects unknown versions and invalid types from storage", () => {
    expect(parseExperiencePreferences({ version: 2, sound: true })).toEqual(
      defaultExperiencePreferences(),
    );
    expect(parseExperiencePreferences({ version: 1, mode: "fast", paused: "false" })).toEqual(
      defaultExperiencePreferences(),
    );
    expect(parseExperiencePreferences(null)).toEqual(defaultExperiencePreferences());
  });

  it("still loads preferences saved with the retired balanced mode and graphics quality", () => {
    expect(
      parseExperiencePreferences({
        version: 1,
        mode: "balanced",
        quality: "low",
        characterVisible: false,
      }),
    ).toEqual({ ...defaultExperiencePreferences(), characterVisible: false });
    expect(parseExperiencePreferences({ version: 1, mode: "still", quality: "high" }).mode).toBe(
      "still",
    );
  });

  it("honors reduced motion without destroying the saved preference", () => {
    const preferences = defaultExperiencePreferences();
    expect(resolveExperience(preferences, { ...capable, reducedMotion: true })).toMatchObject({
      mode: "still",
      animate: false,
    });
    expect(preferences.mode).toBe("cinematic");
    expect(resolveExperience(preferences, capable).animate).toBe(true);
  });

  it("stops hidden motion and sound, and suppresses motion while paused", () => {
    const preferences = { ...defaultExperiencePreferences(), sound: true };
    expect(resolveExperience(preferences, { ...capable, visible: false })).toMatchObject({
      animate: false,
      sound: false,
    });
    expect(resolveExperience({ ...preferences, paused: true }, capable)).toMatchObject({
      animate: false,
      sound: false,
    });
  });
});
