import manifest from "./character-framing.json";

/**
 * Responsive character framing.
 *
 * The stage never hard-codes a camera distance or a character scale. It measures a "slot" in
 * the page layout (the space left after navigation, controls, subtitles and safe areas), then
 * fits the character's maximum animated extent into that slot with a perspective camera.
 *
 * Extents come from `scripts/measure-character-framing.mjs`, which samples every authored
 * clip at 30 fps and records the skinned bounds, plus the horizontal growth from the
 * pointer-follow yaw. That keeps hair, footwear, weapons and accessories inside the frame
 * throughout every animation, not just the rest pose.
 */

export type Vec3 = readonly [number, number, number];

export interface CharacterExtents {
  min: Vec3;
  max: Vec3;
  /** Horizontal extent once the pointer-follow yaw is applied. */
  yawedX: { min: number; max: number };
}

export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface FramingCamera {
  /** Vertical field of view in degrees. */
  fov: number;
  /** Camera distance on +Z, looking toward the origin along -Z. */
  distance: number;
}

export interface FramingInput {
  extents: CharacterExtents;
  canvas: { width: number; height: number };
  slot: ScreenRect;
  camera: FramingCamera;
  /** Breathing room inside the slot, as a fraction of each slot dimension. */
  padding?: number;
  /** Where the character sits inside a slot that is wider or taller than needed. */
  align?: "center" | "bottom";
}

export interface FramingResult {
  scale: number;
  position: Vec3;
  /** Projected rectangle of the full animated envelope, in canvas pixels. */
  projected: ScreenRect;
  /** World-space Y of the character's feet; environments rest their floor here. */
  floorY: number;
}

export interface CharacterFramingRecord {
  src: string;
  sha256: string;
  rest: { min: number[]; max: number[] };
  envelope: { min: number[]; max: number[] };
  yawedX: { min: number; max: number };
  clips: Record<string, { duration: number; min: number[]; max: number[] }>;
}

export const framingManifest: {
  version: number;
  yawLimit: number;
  samplesPerSecond: number;
  models: Record<string, CharacterFramingRecord>;
} = manifest;

/** The yaw limit the extents were measured with. The stage must not rotate further. */
export const characterYawLimit = framingManifest.yawLimit;

const vec3 = (values: number[]): Vec3 => [values[0] ?? 0, values[1] ?? 0, values[2] ?? 0];

/** Measured extents for a runtime model URL, or null when the model was never measured. */
export function getCharacterExtents(src: string): CharacterExtents | null {
  const record = Object.values(framingManifest.models).find((model) => model.src === src);
  if (!record) return null;
  return {
    min: vec3(record.envelope.min),
    max: vec3(record.envelope.max),
    yawedX: record.yawedX,
  };
}

/** Desktop and mobile get separate compositions: a tighter lens and more room on phones. */
export function framingCameraFor(compact: boolean): FramingCamera {
  return compact ? { fov: 30, distance: 12 } : { fov: 32, distance: 12 };
}

function corners(extents: CharacterExtents): Vec3[] {
  const xs = [extents.yawedX.min, extents.yawedX.max];
  const ys = [extents.min[1], extents.max[1]];
  const zs = [extents.min[2], extents.max[2]];
  const points: Vec3[] = [];
  for (const x of xs) for (const y of ys) for (const z of zs) points.push([x, y, z]);
  return points;
}

/** Project a world point to canvas pixels for a camera on +Z looking down -Z. */
export function projectPoint(
  point: Vec3,
  camera: FramingCamera,
  canvas: { width: number; height: number },
): [number, number] {
  const depth = camera.distance - point[2];
  const halfHeight = depth * Math.tan((camera.fov * Math.PI) / 360);
  const aspect = canvas.width / canvas.height;
  const ndcX = point[0] / (halfHeight * aspect);
  const ndcY = point[1] / halfHeight;
  return [((ndcX + 1) / 2) * canvas.width, ((1 - ndcY) / 2) * canvas.height];
}

function projectEnvelope(
  extents: CharacterExtents,
  scale: number,
  position: Vec3,
  camera: FramingCamera,
  canvas: { width: number; height: number },
): ScreenRect {
  let left = Infinity;
  let right = -Infinity;
  let top = Infinity;
  let bottom = -Infinity;
  for (const corner of corners(extents)) {
    const [x, y] = projectPoint(
      [
        position[0] + corner[0] * scale,
        position[1] + corner[1] * scale,
        position[2] + corner[2] * scale,
      ],
      camera,
      canvas,
    );
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  return { left, top, width: right - left, height: bottom - top };
}

/** Pixels per world unit on the z = 0 plane. */
function pixelsPerUnit(camera: FramingCamera, canvas: { height: number }) {
  return canvas.height / (2 * camera.distance * Math.tan((camera.fov * Math.PI) / 360));
}

/**
 * Fit the animated envelope inside the slot. Iterates scale and offset against the true
 * perspective projection so the nearest corners (which project largest) also stay inside.
 */
export function fitCharacterToSlot({
  extents,
  canvas,
  slot,
  camera,
  padding = 0.04,
  align = "center",
}: FramingInput): FramingResult {
  const safe = {
    left: slot.left + slot.width * padding,
    top: slot.top + slot.height * padding,
    width: Math.max(1, slot.width * (1 - padding * 2)),
    height: Math.max(1, slot.height * (1 - padding * 2)),
  };
  const height = Math.max(1e-6, extents.max[1] - extents.min[1]);
  const width = Math.max(1e-6, extents.yawedX.max - extents.yawedX.min);
  const ppu = pixelsPerUnit(camera, canvas);
  let scale = Math.min(safe.height / (height * ppu), safe.width / (width * ppu));
  const centreZ = (extents.min[2] + extents.max[2]) / 2;
  let position: Vec3 = [0, 0, -centreZ * scale];
  let projected = projectEnvelope(extents, scale, position, camera, canvas);

  for (let i = 0; i < 8; i++) {
    const ratio = Math.min(safe.width / projected.width, safe.height / projected.height);
    scale *= ratio;
    position = [position[0], position[1], -centreZ * scale];
    projected = projectEnvelope(extents, scale, position, camera, canvas);
    const targetX = safe.left + safe.width / 2;
    const targetY =
      align === "bottom"
        ? safe.top + safe.height - projected.height / 2
        : safe.top + safe.height / 2;
    const dx = targetX - (projected.left + projected.width / 2);
    const dy = targetY - (projected.top + projected.height / 2);
    position = [position[0] + dx / ppu, position[1] - dy / ppu, position[2]];
    projected = projectEnvelope(extents, scale, position, camera, canvas);
    if (Math.abs(ratio - 1) < 1e-4 && Math.abs(dx) < 0.25 && Math.abs(dy) < 0.25) break;
  }
  // Perspective can leave a sub-pixel overshoot after the last step; shrink until contained.
  for (let i = 0; i < 4 && !containsRect(safe, projected); i++) {
    scale *= 0.995;
    projected = projectEnvelope(extents, scale, position, camera, canvas);
  }

  return {
    scale,
    position,
    projected,
    floorY: position[1] + extents.min[1] * scale,
  };
}

export function containsRect(outer: ScreenRect, inner: ScreenRect, tolerance = 0.5) {
  return (
    inner.left >= outer.left - tolerance &&
    inner.top >= outer.top - tolerance &&
    inner.left + inner.width <= outer.left + outer.width + tolerance &&
    inner.top + inner.height <= outer.top + outer.height + tolerance
  );
}

/**
 * Slot used when a page provides no `[data-character-slot]` element: the right part of a
 * wide stage, or the upper band of a narrow one, below the stage's own top controls.
 */
export function defaultCharacterSlot(canvas: { width: number; height: number }): ScreenRect {
  if (canvas.width < 760) {
    const top = Math.min(140, canvas.height * 0.18);
    return { left: 16, top, width: canvas.width - 32, height: canvas.height * 0.48 };
  }
  const left = canvas.width * 0.56;
  return {
    left,
    top: canvas.height * 0.06,
    width: canvas.width - left - canvas.width * 0.04,
    height: canvas.height * 0.88,
  };
}
