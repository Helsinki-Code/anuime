import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  defaultExperiencePreferences,
  characterCues,
  getCharacterAsset,
  parseExperiencePreferences,
  resolveExperience,
  worldCssVariables,
  worldIds,
  worlds,
} from "./worlds";

const capable = { reducedMotion: false, graphics: true, visible: true, lowPerformance: false };

describe("world contracts", () => {
  it("ships original assets and two lightweight skinned models per character with every cue", () => {
    for (const id of worldIds) {
      const world = worlds[id];
      for (const path of [
        world.assets.portrait,
        world.assets.reference,
        world.assets.character.source.src,
      ]) {
        expect(existsSync(`public${path}`)).toBe(true);
      }
      for (const quality of ["low", "high"] as const) {
        const asset = getCharacterAsset(world, quality);
        if (!asset) throw Error("Missing runtime model");
        const bytes = readFileSync("public" + asset.src);
        expect(bytes.byteLength).toBeLessThan(quality === "low" ? 1500000 : 4000000);
        expect(bytes.readUInt32LE(8)).toBe(bytes.byteLength);
        const glb = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString()) as {
          skins: { joints: number[] }[];
          animations: { name: string; channels: unknown[] }[];
        };
        expect(glb.skins[0].joints.length).toBeGreaterThanOrEqual(3);
        for (const cue of characterCues)
          expect(
            glb.animations.find((a) => a.name === world.assets.character.clips[cue])?.channels
              .length,
          ).toBeGreaterThan(0);
      }
    }
  });

  it("authors separate lighting and palettes but consistent geometry for each theme", () => {
    for (const world of Object.values(worlds)) {
      const day = worldCssVariables(world, "light");
      const night = worldCssVariables(world, "dark");
      expect(day["--world-sky"]).not.toBe(night["--world-sky"]);
      expect(day["--world-radius"]).toBe(night["--world-radius"]);
      expect(world.lighting.light).not.toEqual(world.lighting.dark);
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

  it("does not silently load a large desktop model on mobile", () => {
    const world = structuredClone(worlds.kira);
    world.assets.character.mobile = null;
    world.assets.character.desktop = { src: "/desktop.glb", version: "1", status: "approved" };
    expect(getCharacterAsset(world, "high")?.src).toBe("/desktop.glb");
    expect(getCharacterAsset(world, "low")).toBeNull();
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
    expect(
      parseExperiencePreferences({ version: 1, mode: "fast", paused: "false", quality: 3 }),
    ).toEqual(defaultExperiencePreferences());
    expect(parseExperiencePreferences(null)).toEqual(defaultExperiencePreferences());
    expect(
      parseExperiencePreferences({ version: 1, mode: "balanced", characterVisible: false }).mode,
    ).toBe("balanced");
  });

  it("honors reduced motion without destroying the saved preference", () => {
    const preferences = defaultExperiencePreferences();
    expect(resolveExperience(preferences, { ...capable, reducedMotion: true })).toMatchObject({
      mode: "still",
      animate: false,
      cameraTravel: false,
    });
    expect(preferences.mode).toBe("cinematic");
    expect(resolveExperience(preferences, capable).animate).toBe(true);
  });

  it("stops hidden rendering and sound, and suppresses motion while paused", () => {
    const preferences = { ...defaultExperiencePreferences(), sound: true };
    expect(resolveExperience(preferences, { ...capable, visible: false })).toMatchObject({
      render3d: false,
      animate: false,
      sound: false,
    });
    expect(resolveExperience({ ...preferences, paused: true }, capable)).toMatchObject({
      animate: false,
      cameraTravel: false,
      sound: false,
    });
  });

  it("falls back without graphics and lowers quality under sustained performance pressure", () => {
    const preferences = { ...defaultExperiencePreferences(), quality: "high" as const };
    expect(resolveExperience(preferences, { ...capable, graphics: false })).toMatchObject({
      render3d: false,
      mode: "still",
    });
    expect(resolveExperience(preferences, { ...capable, lowPerformance: true }).quality).toBe(
      "low",
    );
  });
});
