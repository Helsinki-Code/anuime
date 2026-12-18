import { describe, expect, it } from "vitest";

import { sceneCatalog } from "../scene-catalog";
import { exportSceneSource } from "../scene-export";
import { createScene, validateScene } from "../scenes";
import {
  actionsFor,
  activeKeyframes,
  addKeyframe,
  createDirection,
  directionWarnings,
  removeKeyframe,
  retargetDirection,
  setTimelineDuration,
  updateKeyframe,
} from "./director";

describe("Character Director", () => {
  it("creates the plan's success rule for every character, with resolvable references", () => {
    for (const character of ["kira", "mochi", "atlas"] as const) {
      const direction = createDirection(character);
      expect(directionWarnings(direction)).toEqual([]);
      const actions = actionsFor(direction, "success").map((action) => action.type);
      expect(actions).toEqual(["play-clip", "particles", "toast", "voice", "return-idle"]);
      expect(actionsFor(direction, "error")).toEqual([]);
    }
  });

  it("round-trips through scene validation and rejects malformed direction data", () => {
    const scene = { ...createScene("mochi", "scene-1"), direction: createDirection("mochi") };
    const result = validateScene(scene, sceneCatalog);
    expect(result.valid).toBe(true);
    expect(result.document?.direction).toEqual(scene.direction);
    const broken = { ...scene, direction: { ...scene.direction, scale: 9 } };
    expect(validateScene(broken, sceneCatalog).valid).toBe(false);
    const extra = { ...scene, direction: { ...scene.direction, script: "alert(1)" } };
    expect(validateScene(extra, sceneCatalog).valid).toBe(false);
  });

  it("keeps scenes without direction valid (v1 files)", () => {
    expect(validateScene(createScene("kira", "scene-2"), sceneCatalog).valid).toBe(true);
  });

  it("edits keyframes within the timeline and reports what plays when", () => {
    let direction = createDirection("kira");
    direction = addKeyframe(direction, "track-effects", {
      id: "kf-fx",
      at: 5900,
      duration: 900,
      value: "sparks",
    });
    const fx = direction.timeline.tracks.find((track) => track.kind === "effects")?.keyframes[0];
    expect(fx).toMatchObject({ at: 5900, duration: 100 });
    direction = updateKeyframe(direction, "track-effects", "kf-fx", { at: 1000, duration: 500 });
    expect(activeKeyframes(direction, 1200).effects?.id).toBe("kf-fx");
    expect(activeKeyframes(direction, 1600).effects).toBeNull();
    expect(activeKeyframes(direction, 100).character?.id).toBe("kf-greet");
    direction = setTimelineDuration(direction, 1200);
    for (const track of direction.timeline.tracks)
      for (const frame of track.keyframes)
        expect(frame.at + frame.duration).toBeLessThanOrEqual(1200);
    direction = removeKeyframe(direction, "track-effects", "kf-fx");
    expect(activeKeyframes(direction, 1100).effects).toBeNull();
  });

  it("retargets clips, lines and effects when the character changes", () => {
    const atlas = retargetDirection(createDirection("kira"), "atlas");
    expect(atlas.character).toBe("atlas");
    expect(directionWarnings(atlas)).toEqual([]);
    expect(actionsFor(atlas, "success")).toContainEqual({ type: "particles", effect: "grid" });
  });

  it("exports direction data with the scene source", () => {
    const scene = { ...createScene("atlas", "scene-3"), direction: createDirection("atlas") };
    expect(exportSceneSource(scene).source).toContain("export const direction = ");
    expect(exportSceneSource(createScene("atlas", "scene-4")).source).not.toContain("direction");
  });
});
