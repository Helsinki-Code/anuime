// Pixel repair for generated mascot images. Image models often "fake"
// transparency: they paint a white or grey backdrop, or the grey-and-white
// checkerboard that editors use to show alpha, and leave a dust of stray
// specks around the figure. None of that can be fixed by prompting alone, so
// every image goes through this deterministic pass before it is inspected.
//
// Works on raw RGBA pixels with no dependencies; the host decodes and encodes.

/**
 * The flat backdrop colour the image model is asked to paint behind a cut-out:
 * pure green, or magenta when green is part of the business look.
 */
export function chromaKeyFor(
  lookText: string,
  brandColours: readonly string[] = [],
): "#00FF00" | "#FF00FF" {
  const greenBrand = brandColours.some((hex) => {
    const match = hex.match(/^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/iu);
    if (!match) return false;
    const [r, g, b] = match.slice(1, 4).map((part) => Number.parseInt(part, 16)) as [
      number,
      number,
      number,
    ];
    return g > 120 && g > r * 1.3 && g > b * 1.1;
  });
  return greenBrand ||
    /\b(green|lime|mint|emerald|olive|leaf|grass|garden|lawn|plant)/iu.test(lookText)
    ? "#FF00FF"
    : "#00FF00";
}

export type RgbaImage = {
  /** RGBA, 4 bytes per pixel, row-major. Edited in place. */
  data: Uint8Array | Uint8ClampedArray;
  width: number;
  height: number;
};

export type FinishReport = {
  /** Problems that are still in the image. Any issue means it must not be delivered. */
  issues: string[];
  /** What was repaired, for logs and the job view. */
  repairs: string[];
  /** Share of pixels that are part of the figure, 0..1. */
  coverage: number;
};

type Colour = [number, number, number];

const SOLID = 200;
const CLEAR = 16;
/** How far (RGB distance) a pixel may be from a backdrop colour and still be backdrop. */
const BACKDROP_TOLERANCE = 46;

const distance = (data: RgbaImage["data"], offset: number, colour: Colour) => {
  const dr = data[offset]! - colour[0];
  const dg = data[offset + 1]! - colour[1];
  const db = data[offset + 2]! - colour[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
};

/**
 * A pixel that is clearly a shade of the chroma key (also where the model shaded
 * or graded the backdrop): the key channel dominates the other two by a wide margin.
 */
function keyish(data: RgbaImage["data"], offset: number, key: Colour | undefined) {
  if (!key) return false;
  const r = data[offset]!;
  const g = data[offset + 1]!;
  const b = data[offset + 2]!;
  return key[1] > key[0]
    ? g >= 80 && g - Math.max(r, b) >= 60
    : Math.min(r, b) >= 80 && Math.min(r, b) - g >= 60;
}

/** The chroma-key colour in a backdrop palette, also when the model painted it darker or graded. */
function keyOf(palette: readonly Colour[]): Colour | undefined {
  return palette.find((colour) => {
    const [r, g, b] = colour;
    return (
      isKeyColour(colour) ||
      (g >= 80 && g - Math.max(r, b) >= 60) ||
      (Math.min(r, b) >= 80 && Math.min(r, b) - g >= 60)
    );
  });
}

const GREEN_KEY: Colour = [0, 255, 0];
const MAGENTA_KEY: Colour = [255, 0, 255];

function borderOffsets({ width, height }: RgbaImage): number[] {
  const offsets: number[] = [];
  for (let x = 0; x < width; x += 1) {
    offsets.push(x * 4, ((height - 1) * width + x) * 4);
  }
  for (let y = 1; y < height - 1; y += 1) {
    offsets.push(y * width * 4, (y * width + width - 1) * 4);
  }
  return offsets;
}

/**
 * The one or two colours that make up the backdrop along the image border.
 * Two colours means a painted checkerboard (or a two-tone backdrop).
 * Undefined when the border is a busy scene that cannot be cut away safely.
 */
export function backdropPalette(image: RgbaImage): Colour[] | undefined {
  const { data } = image;
  const border = borderOffsets(image).filter((offset) => data[offset + 3]! > SOLID);
  if (border.length === 0) return [];
  // A shaded or graded chroma key still counts as one key backdrop.
  for (const key of [GREEN_KEY, MAGENTA_KEY]) {
    const keyed = border.filter((offset) => keyish(data, offset, key));
    if (keyed.length / border.length >= 0.6) {
      const mean: Colour = [0, 0, 0];
      for (const offset of keyed) for (let c = 0; c < 3; c += 1) mean[c]! += data[offset + c]!;
      return [mean.map((value) => value / keyed.length) as Colour];
    }
  }
  const buckets = new Map<number, { count: number; sum: Colour }>();
  for (const offset of border) {
    const key =
      ((data[offset]! >> 4) << 8) | ((data[offset + 1]! >> 4) << 4) | (data[offset + 2]! >> 4);
    const bucket = buckets.get(key) ?? { count: 0, sum: [0, 0, 0] };
    bucket.count += 1;
    bucket.sum[0] += data[offset]!;
    bucket.sum[1] += data[offset + 1]!;
    bucket.sum[2] += data[offset + 2]!;
    buckets.set(key, bucket);
  }
  const ranked = [...buckets.values()]
    .toSorted((left, right) => right.count - left.count)
    .map((bucket) => ({
      share: bucket.count / border.length,
      colour: bucket.sum.map((value) => value / bucket.count) as Colour,
    }));
  const palette: Colour[] = [ranked[0]!.colour];
  // A second colour counts only when it is clearly part of the backdrop and not a near-duplicate.
  const second = ranked
    .slice(1)
    .find(
      (entry) =>
        entry.share >= 0.12 &&
        Math.hypot(...entry.colour.map((value, index) => value - palette[0]![index]!)) > 10,
    );
  if (second) palette.push(second.colour);
  const covered =
    border.filter((offset) =>
      palette.some((colour) => distance(data, offset, colour) <= BACKDROP_TOLERANCE),
    ).length / border.length;
  return covered >= 0.85 ? palette : undefined;
}

function matchesPalette(
  data: RgbaImage["data"],
  offset: number,
  palette: Colour[],
  tolerance: number,
) {
  return palette.some((colour) => distance(data, offset, colour) <= tolerance);
}

/** 4-connected flood fill from every border pixel that looks like backdrop. */
function floodBackdrop(image: RgbaImage, palette: Colour[]): Uint8Array {
  const { data, width, height } = image;
  const mask = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  const key = keyOf(palette);
  let head = 0;
  let tail = 0;
  const visit = (index: number) => {
    if (mask[index]) return;
    const offset = index * 4;
    if (
      data[offset + 3]! <= CLEAR ||
      matchesPalette(data, offset, palette, BACKDROP_TOLERANCE) ||
      keyish(data, offset, key)
    ) {
      mask[index] = 1;
      queue[tail++] = index;
    }
  };
  for (const offset of borderOffsets(image)) visit(offset / 4);
  while (head < tail) {
    const index = queue[head++]!;
    const x = index % width;
    if (x > 0) visit(index - 1);
    if (x < width - 1) visit(index + 1);
    if (index >= width) visit(index - width);
    if (index < width * (height - 1)) visit(index + width);
  }
  return mask;
}

/** Connected regions of a mask (8-connected), as lists of pixel indexes. */
function components(mask: Uint8Array, width: number, height: number): number[][] {
  const seen = new Uint8Array(mask.length);
  const found: number[][] = [];
  const stack: number[] = [];
  for (let start = 0; start < mask.length; start += 1) {
    if (!mask[start] || seen[start]) continue;
    const region: number[] = [];
    seen[start] = 1;
    stack.push(start);
    while (stack.length > 0) {
      const index = stack.pop()!;
      region.push(index);
      const x = index % width;
      const y = (index - x) / width;
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const next = ny * width + nx;
          if (mask[next] && !seen[next]) {
            seen[next] = 1;
            stack.push(next);
          }
        }
      }
    }
    found.push(region);
  }
  return found;
}

/**
 * Checkerboard regions trapped inside the figure (between an arm and the body,
 * for example) are not reached from the border. A trapped region is backdrop
 * when it holds both checker colours in a real checker pattern.
 */
function clearTrappedChecker(image: RgbaImage, palette: Colour[], backdrop: Uint8Array): number {
  if (palette.length < 2) return 0;
  const { data, width, height } = image;
  const candidate = new Uint8Array(width * height);
  for (let index = 0; index < candidate.length; index += 1) {
    if (!backdrop[index] && matchesPalette(data, index * 4, palette, 24)) candidate[index] = 1;
  }
  let cleared = 0;
  for (const region of components(candidate, width, height)) {
    if (region.length < 256) continue;
    const near = region.map((index) =>
      distance(data, index * 4, palette[0]!) <= distance(data, index * 4, palette[1]!) ? 0 : 1,
    );
    const share = near.filter((value) => value === 1).length / near.length;
    if (share < 0.2 || share > 0.8) continue;
    for (const index of region) backdrop[index] = 1;
    cleared += region.length;
  }
  return cleared;
}

/** A saturated chroma-key colour (pure green or magenta), never part of a character. */
export const isKeyColour = ([r, g, b]: Colour) =>
  Math.max(r, g, b) - Math.min(r, g, b) > 150 &&
  ((g > 180 && r < 110 && b < 110) || (r > 180 && b > 180 && g < 110));

/** With a chroma-key backdrop every trapped patch of the key is backdrop, whatever its size. */
function clearTrappedKey(image: RgbaImage, palette: Colour[], backdrop: Uint8Array): number {
  const key = keyOf(palette);
  if (!key) return 0;
  const { data } = image;
  let cleared = 0;
  for (let index = 0; index < backdrop.length; index += 1) {
    if (
      !backdrop[index] &&
      (distance(data, index * 4, key) <= BACKDROP_TOLERANCE * 1.6 || keyish(data, index * 4, key))
    ) {
      backdrop[index] = 1;
      cleared += 1;
    }
  }
  return cleared;
}

/** Take the key colour's spill off pixels near the cut edge (green or magenta light on hair and skin). */
function despill(image: RgbaImage, palette: Colour[]) {
  const key = keyOf(palette);
  if (!key) return;
  const { data, width, height } = image;
  const green = key[1] > key[0];
  const clearAt = (x: number, y: number) =>
    x < 0 || y < 0 || x >= width || y >= height || data[(y * width + x) * 4 + 3] === 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      if (data[offset + 3] === 0) continue;
      let near = false;
      for (let step = 1; step <= 3 && !near; step += 1) {
        near =
          clearAt(x - step, y) ||
          clearAt(x + step, y) ||
          clearAt(x, y - step) ||
          clearAt(x, y + step);
      }
      if (!near) continue;
      const [r, g, b] = [data[offset]!, data[offset + 1]!, data[offset + 2]!];
      if (green && g > Math.max(r, b)) data[offset + 1] = Math.max(r, b);
      if (!green && Math.min(r, b) > g + 30) {
        data[offset] = Math.min(r, g + 30);
        data[offset + 2] = Math.min(b, g + 30);
      }
    }
  }
}

/**
 * Soften the figure's outer edge: pixels next to the backdrop that are partly
 * backdrop-coloured get partial alpha and have the backdrop tint taken out,
 * so no white or grey halo shows on a dark page.
 */
function defringe(image: RgbaImage, palette: Colour[], backdrop: Uint8Array) {
  const { data, width, height } = image;
  if (palette.length === 0) return;
  for (let pass = 0; pass < 2; pass += 1) {
    const edge: number[] = [];
    for (let index = 0; index < backdrop.length; index += 1) {
      if (backdrop[index]) continue;
      const x = index % width;
      const touches =
        (x > 0 && backdrop[index - 1]) ||
        (x < width - 1 && backdrop[index + 1]) ||
        (index >= width && backdrop[index - width]) ||
        (index < width * (height - 1) && backdrop[index + width]);
      if (touches) edge.push(index);
    }
    for (const index of edge) {
      const offset = index * 4;
      const nearest = palette.reduce((best, colour) =>
        distance(data, offset, colour) < distance(data, offset, best) ? colour : best,
      );
      const gap = distance(data, offset, nearest);
      const alpha = Math.max(0, Math.min(1, (gap - 8) / (BACKDROP_TOLERANCE * 2.2)));
      if (alpha >= 1) continue;
      if (alpha <= 0.06) {
        data[offset + 3] = 0;
        backdrop[index] = 1;
        continue;
      }
      for (let channel = 0; channel < 3; channel += 1) {
        const value = (data[offset + channel]! - (1 - alpha) * nearest[channel]!) / alpha;
        data[offset + channel] = Math.max(0, Math.min(255, Math.round(value)));
      }
      data[offset + 3] = Math.min(data[offset + 3]!, Math.round(alpha * 255));
      backdrop[index] = 1;
    }
  }
}

/** Remove specks: small detached bits and faint pixel dust outside the figure. */
function clearSpecks(image: RgbaImage): number {
  const { data, width, height } = image;
  const solid = new Uint8Array(width * height);
  for (let index = 0; index < solid.length; index += 1) {
    const offset = index * 4;
    if (data[offset + 3]! < 40) {
      data[offset + 3] = 0;
    } else solid[index] = 1;
  }
  const regions = components(solid, width, height);
  if (regions.length <= 1) return 0;
  const largest = Math.max(...regions.map((region) => region.length));
  const keep = Math.max(24, Math.round(largest * 0.0008));
  let removed = 0;
  for (const region of regions) {
    if (region.length >= keep) continue;
    for (const index of region) data[index * 4 + 3] = 0;
    removed += 1;
  }
  return removed;
}

/**
 * Find a painted checkerboard: tiles of light grey pixels that split into two
 * tones laid out as rows XOR columns, with several squares per tile.
 * Only fully opaque tiles are looked at.
 */
export function findCheckerboard(image: RgbaImage, tile = 48): number {
  const { data, width, height } = image;
  let flagged = 0;
  for (let top = 0; top + tile <= height; top += tile / 2) {
    for (let left = 0; left + tile <= width; left += tile / 2) {
      let min = 255;
      let max = 0;
      let grey = true;
      for (let y = top; y < top + tile && grey; y += 1) {
        for (let x = left; x < left + tile; x += 1) {
          const offset = (y * width + x) * 4;
          const [r, g, b, a] = [
            data[offset]!,
            data[offset + 1]!,
            data[offset + 2]!,
            data[offset + 3]!,
          ];
          if (a < 250 || Math.max(r, g, b) - Math.min(r, g, b) > 14) {
            grey = false;
            break;
          }
          const level = (r + g + b) / 3;
          min = Math.min(min, level);
          max = Math.max(max, level);
        }
      }
      if (!grey || max - min < 12 || min < 120) continue;
      const cut = (min + max) / 2;
      const bit = (x: number, y: number) => {
        const offset = (y * width + x) * 4;
        return (data[offset]! + data[offset + 1]! + data[offset + 2]!) / 3 > cut ? 1 : 0;
      };
      let agree = 0;
      let rowFlips = 0;
      let columnFlips = 0;
      for (let y = top; y < top + tile; y += 1) {
        for (let x = left; x < left + tile; x += 1) {
          const predicted = bit(x, top) ^ bit(left, y) ^ bit(left, top);
          if (predicted === bit(x, y)) agree += 1;
        }
      }
      for (let x = left + 1; x < left + tile; x += 1)
        if (bit(x, top) !== bit(x - 1, top)) rowFlips += 1;
      for (let y = top + 1; y < top + tile; y += 1)
        if (bit(left, y) !== bit(left, y - 1)) columnFlips += 1;
      if (agree / (tile * tile) >= 0.95 && rowFlips >= 2 && columnFlips >= 2) flagged += 1;
    }
  }
  return flagged;
}

const coverageOf = ({ data, width, height }: RgbaImage) => {
  let solid = 0;
  for (let offset = 3; offset < data.length; offset += 4) if (data[offset]! >= 128) solid += 1;
  return solid / (width * height);
};

/**
 * Turn a generated image into a clean cut-out: remove a painted backdrop
 * (plain or checkerboard, also when trapped inside the figure), soften the
 * edge, clear specks, then verify the result.
 */
export function finishCutout(image: RgbaImage): FinishReport {
  const repairs: string[] = [];
  const issues: string[] = [];
  const { data } = image;
  const border = borderOffsets(image);
  const alreadyClear = border.filter((offset) => data[offset + 3]! <= CLEAR).length / border.length;
  let palette: Colour[] = [];
  if (alreadyClear < 0.95) {
    const found = backdropPalette(image);
    if (!found) {
      return {
        issues: [
          "The background is a full scene, not a plain or checker backdrop, so it cannot be cut out cleanly.",
        ],
        repairs,
        coverage: coverageOf(image),
      };
    }
    palette = found;
    const backdrop = floodBackdrop(image, palette);
    const trapped =
      clearTrappedChecker(image, palette, backdrop) + clearTrappedKey(image, palette, backdrop);
    defringe(image, palette, backdrop);
    for (let index = 0; index < backdrop.length; index += 1)
      if (backdrop[index]) data[index * 4 + 3] = 0;
    despill(image, palette);
    repairs.push(
      keyOf(palette)
        ? "Removed the chroma-key backdrop and made it truly transparent."
        : palette.length > 1
          ? "Removed a painted checkerboard backdrop and made it truly transparent."
          : "Removed a painted plain backdrop and made it truly transparent.",
    );
    if (trapped > 0) repairs.push("Cleared backdrop trapped inside the figure.");
  }
  const specks = clearSpecks(image);
  if (specks > 0) repairs.push(`Removed ${specks} stray speck${specks === 1 ? "" : "s"}.`);

  const coverage = coverageOf(image);
  issues.push(...edgeIssues(image, palette));
  const figures = countFigures(image);
  if (figures > 1)
    issues.push(
      `There are ${figures} separate figures; draw exactly one character, not a character sheet or several poses.`,
    );
  if (coverage < 0.03)
    issues.push("Almost nothing is left after the cut-out; the figure is missing or too small.");
  if (coverage > 0.92)
    issues.push("The cut-out removed almost nothing; the background is still there.");
  if (findCheckerboard(image) > 0)
    issues.push("A checkerboard pattern is still painted inside the image.");
  return { issues, repairs, coverage };
}

/**
 * What is still solid along the frame after the repair. Backdrop left on the
 * edge is a real defect. The figure itself touching the edge is fine at the
 * bottom (a waist-up or knee-up framing) and only a problem when it is cut off
 * at the top or the sides.
 */
function edgeIssues(image: RgbaImage, palette: Colour[]): string[] {
  const { data, width, height } = image;
  const key = keyOf(palette);
  const isBackdrop = (offset: number) =>
    matchesPalette(data, offset, palette, BACKDROP_TOLERANCE) || keyish(data, offset, key);
  const edges = {
    top: Array.from({ length: width }, (_, x) => x * 4),
    bottom: Array.from({ length: width }, (_, x) => ((height - 1) * width + x) * 4),
    left: Array.from({ length: height }, (_, y) => y * width * 4),
    right: Array.from({ length: height }, (_, y) => (y * width + width - 1) * 4),
  };
  const all = Object.values(edges).flat();
  const solid = (offset: number) => data[offset + 3]! > CLEAR;
  const leftover = all.filter((offset) => solid(offset) && isBackdrop(offset)).length / all.length;
  const issues: string[] = [];
  if (leftover > 0.02) issues.push("The edges of the image are still not transparent.");
  const cut = (["top", "left", "right"] as const).filter(
    (side) =>
      edges[side].filter((offset) => solid(offset) && !isBackdrop(offset)).length /
        edges[side].length >
      0.25,
  );
  if (cut.length > 0)
    issues.push(
      `The figure is cut off by the ${cut.join(" and ")} edge of the frame; leave space around it.`,
    );
  return issues;
}

/**
 * Separate solid shapes big enough to be a figure: anything at least a third
 * the size of the largest shape and over 2% of the image. A held prop is joined
 * to the figure and small sparkles are far below the bar, so a normal image
 * counts 1; a character sheet with several poses counts more.
 */
export function countFigures(image: RgbaImage): number {
  const { data, width, height } = image;
  const seen = new Uint8Array(width * height);
  const sizes: number[] = [];
  const stack: number[] = [];
  for (let start = 0; start < width * height; start += 1) {
    if (seen[start] || data[start * 4 + 3]! <= 128) continue;
    seen[start] = 1;
    stack.push(start);
    let size = 0;
    while (stack.length > 0) {
      const index = stack.pop()!;
      size += 1;
      const x = index % width;
      const neighbours = [
        x > 0 ? index - 1 : -1,
        x < width - 1 ? index + 1 : -1,
        index - width,
        index + width,
      ];
      for (const next of neighbours) {
        if (next < 0 || next >= width * height || seen[next] || data[next * 4 + 3]! <= 128)
          continue;
        seen[next] = 1;
        stack.push(next);
      }
    }
    sizes.push(size);
  }
  const largest = sizes.reduce((most, size) => Math.max(most, size), 0);
  const bar = Math.max(largest / 3, width * height * 0.02);
  return sizes.filter((size) => size >= bar).length;
}

/** Checks for an image that keeps its background (scene images). */
export function inspectScene(image: RgbaImage): FinishReport {
  const issues: string[] = [];
  if (findCheckerboard(image) > 0) {
    issues.push("A transparency checkerboard is painted into the image.");
  }
  return { issues, repairs: [], coverage: coverageOf(image) };
}

/** Parse "3:4" (or "4/5") into width / height; undefined when it is not a ratio. */
export function parseAspect(aspectRatio: string): number | undefined {
  const match = aspectRatio.match(/^\s*(\d+(?:\.\d+)?)\s*[:/x]\s*(\d+(?:\.\d+)?)\s*$/u);
  if (!match) return undefined;
  const ratio = Number(match[1]) / Number(match[2]);
  return Number.isFinite(ratio) && ratio > 0 ? ratio : undefined;
}

/**
 * Frame a finished cut-out ourselves instead of trusting the model's framing:
 * trim to the figure, then pad with transparent space to the slot's aspect
 * ratio with an even margin. A figure that runs off the bottom edge (a waist-up
 * crop) stays flush with the bottom. The model is asked to draw on a wider
 * canvas than the slot, so a portrait slot no longer crops the figure's sides.
 */
export function frameCutout(image: RgbaImage, aspectRatio: string, margin = 0.06): RgbaImage {
  const ratio = parseAspect(aspectRatio);
  const { data, width, height } = image;
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1)
      if (data[(y * width + x) * 4 + 3]! > CLEAR) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
  if (!ratio || right < 0) return image;
  const figureWidth = right - left + 1;
  const figureHeight = bottom - top + 1;
  const flushBottom = bottom >= height - 2;
  // Space around the figure: margin on every side, except the bottom when it is cropped there.
  const pad = Math.round(Math.max(figureWidth, figureHeight) * margin);
  let outWidth = figureWidth + pad * 2;
  let outHeight = figureHeight + pad + (flushBottom ? 0 : pad);
  if (outWidth / outHeight < ratio) outWidth = Math.round(outHeight * ratio);
  else outHeight = Math.round(outWidth / ratio);
  const offsetX = Math.round((outWidth - figureWidth) / 2);
  const offsetY = flushBottom
    ? outHeight - figureHeight
    : Math.round((outHeight - figureHeight) / 2);
  const out = new Uint8Array(outWidth * outHeight * 4);
  for (let y = 0; y < figureHeight; y += 1) {
    const from = ((top + y) * width + left) * 4;
    out.set(data.subarray(from, from + figureWidth * 4), ((offsetY + y) * outWidth + offsetX) * 4);
  }
  return { data: out, width: outWidth, height: outHeight };
}
