import { describe, expect, it } from "vitest";

import {
  finishCutout,
  findCheckerboard,
  inspectScene,
  type RgbaImage,
} from "../src/mascot-cutout.js";

const SIZE = 256;

function canvas(paint: (x: number, y: number) => [number, number, number, number]): RgbaImage {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) data.set(paint(x, y), (y * SIZE + x) * 4);
  }
  return { data, width: SIZE, height: SIZE };
}

const alphaAt = (image: RgbaImage, x: number, y: number) => image.data[(y * SIZE + x) * 4 + 3];
const inDisc = (x: number, y: number, r: number) => (x - 128) ** 2 + (y - 128) ** 2 <= r * r;
const checker = (x: number, y: number): [number, number, number, number] =>
  (Math.floor(x / 16) + Math.floor(y / 16)) % 2 === 0 ? [255, 255, 255, 255] : [204, 204, 204, 255];

describe("mascot cut-out repair", () => {
  it("turns a painted white backdrop into real transparency and clears specks", () => {
    const specks = new Set(["20,20", "21,20", "230,40", "40,230"]);
    const image = canvas((x, y) =>
      inDisc(x, y, 70)
        ? [200, 40, 60, 255]
        : specks.has(`${x},${y}`)
          ? [30, 30, 30, 255]
          : [252, 252, 250, 255],
    );
    const report = finishCutout(image);
    expect(report.issues).toEqual([]);
    expect(report.repairs.join(" ")).toMatch(/plain backdrop/u);
    expect(report.repairs.join(" ")).toMatch(/speck/u);
    expect(alphaAt(image, 0, 0)).toBe(0);
    expect(alphaAt(image, 20, 20)).toBe(0);
    expect(alphaAt(image, 230, 40)).toBe(0);
    expect(alphaAt(image, 128, 128)).toBe(255);
  });

  it("removes a painted checkerboard, also where it is trapped inside the figure", () => {
    // A thick ring: the checker inside the ring is not reachable from the border.
    const image = canvas((x, y) =>
      inDisc(x, y, 100) && !inDisc(x, y, 45) ? [40, 60, 160, 255] : checker(x, y),
    );
    expect(findCheckerboard(image)).toBeGreaterThan(0);
    const report = finishCutout(image);
    expect(report.issues).toEqual([]);
    expect(report.repairs.join(" ")).toMatch(/checkerboard/u);
    expect(report.repairs.join(" ")).toMatch(/trapped/u);
    expect(alphaAt(image, 128, 128)).toBe(0);
    expect(alphaAt(image, 128, 128 - 70)).toBe(255);
    expect(findCheckerboard(image)).toBe(0);
  });

  it("refuses to cut a full scene instead of guessing", () => {
    const image = canvas((x, y) => [(x * 7 + y * 3) % 256, (x * 13) % 256, (y * 11) % 256, 255]);
    expect(finishCutout(image).issues[0]).toMatch(/full scene/u);
  });

  it("keeps an image that is already transparent and only tidies it", () => {
    const image = canvas((x, y) => (inDisc(x, y, 60) ? [10, 120, 90, 255] : [0, 0, 0, 0]));
    const report = finishCutout(image);
    expect(report.issues).toEqual([]);
    expect(report.repairs).toEqual([]);
  });

  it("flags a checkerboard painted into a scene image", () => {
    const painted = canvas((x, y) => (x < 128 ? checker(x, y) : [90, 140, 200, 255]));
    expect(inspectScene(painted).issues[0]).toMatch(/checkerboard/u);
    const plain = canvas((x) => [Math.round(x / 2) + 60, 150, 200, 255]);
    expect(inspectScene(plain).issues).toEqual([]);
  });
});

describe("chroma-key cut-out", () => {
  it("removes a key backdrop everywhere, also trapped inside the figure, and picks a safe key", async () => {
    const { chromaKeyFor } = await import("../src/mascot-cutout.js");
    const image = canvas((x, y) =>
      inDisc(x, y, 100) && !inDisc(x, y, 40) ? [250, 250, 250, 255] : [0, 255, 0, 255],
    );
    const report = finishCutout(image);
    expect(report.issues).toEqual([]);
    expect(report.repairs.join(" ")).toMatch(/chroma-key/u);
    expect(alphaAt(image, 128, 128)).toBe(0);
    // White clothing next to the key stays.
    expect(alphaAt(image, 128, 128 - 70)).toBe(255);
    expect(chromaKeyFor("navy coveralls, a pipe wrench")).toBe("#00FF00");
    expect(chromaKeyFor("a green polo shirt, a lawn mower")).toBe("#FF00FF");
    expect(chromaKeyFor("", ["#16a34a"])).toBe("#FF00FF");
  });

  it("removes a shaded, graded key backdrop with a floor shadow", () => {
    // The model darkened the key toward the bottom and painted a shadow under the figure.
    const image = canvas((x, y) => {
      if (inDisc(x, y, 70)) return [200, 40, 60, 255];
      const g = 255 - Math.round(y * 0.4);
      const shadow = y > 200 && Math.abs(x - 128) < 60 ? 60 : 0;
      return [20 + (x % 7), g - shadow, 30, 255];
    });
    const report = finishCutout(image);
    expect(report.issues).toEqual([]);
    expect(alphaAt(image, 0, 255)).toBe(0);
    expect(alphaAt(image, 128, 220)).toBe(0);
    expect(alphaAt(image, 128, 128)).toBe(255);
  });

  it("accepts a figure cropped by the bottom edge but flags one cut off at the side", () => {
    const body = (x: number, y: number) => Math.abs(x - 128) < 50 && y > 60;
    const waistUp = canvas((x, y) => (body(x, y) ? [40, 60, 160, 255] : [0, 255, 0, 255]));
    expect(finishCutout(waistUp).issues).toEqual([]);
    const sideCut = canvas((x, y) =>
      x > 150 && y > 20 && y < 236 ? [40, 60, 160, 255] : [0, 255, 0, 255],
    );
    expect(finishCutout(sideCut).issues.join(" ")).toMatch(/right edge/u);
  });
});
