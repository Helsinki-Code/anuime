import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  containsRect,
  defaultCharacterSlot,
  fitCharacterToSlot,
  framingCameraFor,
  framingManifest,
  getCharacterExtents,
} from "./character-framing";
import { worldIds, worlds } from "./worlds";

/** The release widths from the 2.5 plan, each in portrait and landscape. */
const viewports = [320, 390, 768, 1024, 1440, 1920].flatMap((width) => {
  const tall = Math.round(width * (width < 768 ? 2.16 : 1.33));
  const short = Math.round(width * (width < 768 ? 0.46 : 0.56));
  return [
    { width, height: tall },
    { width, height: Math.max(300, short) },
  ];
});

describe("character framing manifest", () => {
  it("covers every runtime model and matches the shipped files", () => {
    for (const id of worldIds) {
      for (const asset of [
        worlds[id].assets.character.desktop,
        worlds[id].assets.character.mobile,
      ]) {
        expect(asset).not.toBeNull();
        const record = Object.values(framingManifest.models).find((m) => m.src === asset!.src);
        expect(record).toBeDefined();
        const file = join(process.cwd(), "public", asset!.src);
        const hash = createHash("sha256").update(readFileSync(file)).digest("hex");
        // A mismatch means the model changed: re-run scripts/measure-character-framing.mjs.
        expect({ src: asset!.src, hash }).toEqual({ src: asset!.src, hash: record!.sha256 });
      }
    }
  });

  it("records an envelope that contains every clip", () => {
    for (const record of Object.values(framingManifest.models)) {
      expect(Object.keys(record.clips).length).toBeGreaterThanOrEqual(9);
      for (const clip of Object.values(record.clips)) {
        for (let axis = 0; axis < 3; axis++) {
          expect(clip.min[axis]).toBeGreaterThanOrEqual(record.envelope.min[axis] - 1e-4);
          expect(clip.max[axis]).toBeLessThanOrEqual(record.envelope.max[axis] + 1e-4);
        }
      }
    }
  });
});

describe("fitCharacterToSlot", () => {
  for (const id of worldIds) {
    for (const variant of ["desktop", "mobile"] as const) {
      it(`keeps ${id} (${variant}) fully inside the slot at every release viewport`, () => {
        const asset = worlds[id].assets.character[variant]!;
        const extents = getCharacterExtents(asset.src)!;
        expect(extents).not.toBeNull();
        for (const canvas of viewports) {
          const slot = defaultCharacterSlot(canvas);
          const fit = fitCharacterToSlot({
            extents,
            canvas,
            slot,
            camera: framingCameraFor(canvas.width < 760),
          });
          expect({ canvas, inside: containsRect(slot, fit.projected) }).toEqual({
            canvas,
            inside: true,
          });
          // The character should use the space it was given, not shrink to a speck.
          const fill = Math.max(
            fit.projected.height / slot.height,
            fit.projected.width / slot.width,
          );
          expect(fill).toBeGreaterThan(0.85);
        }
      });
    }
  }

  it("aligns to the slot bottom when asked", () => {
    const extents = getCharacterExtents(worlds.kira.assets.character.desktop!.src)!;
    const canvas = { width: 1440, height: 900 };
    const slot = { left: 800, top: 0, width: 600, height: 900 };
    const fit = fitCharacterToSlot({
      extents,
      canvas,
      slot,
      camera: framingCameraFor(false),
      padding: 0,
      align: "bottom",
    });
    expect(fit.projected.top + fit.projected.height).toBeCloseTo(900, 0);
  });

  it("never returns a non-finite transform for degenerate slots", () => {
    const extents = getCharacterExtents(worlds.mochi.assets.character.mobile!.src)!;
    const fit = fitCharacterToSlot({
      extents,
      canvas: { width: 320, height: 300 },
      slot: { left: 0, top: 0, width: 1, height: 1 },
      camera: framingCameraFor(true),
    });
    expect(Number.isFinite(fit.scale)).toBe(true);
    expect(fit.position.every(Number.isFinite)).toBe(true);
  });
});
