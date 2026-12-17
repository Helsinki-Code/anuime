#!/usr/bin/env node
/**
 * Measures every runtime character model through every authored animation clip and writes
 * the maximum skinned extents to src/lib/anuime/character-framing.json. The browser frames
 * characters from these extents, so hair, footwear and weapons stay visible in every pose.
 *
 *   node scripts/measure-character-framing.mjs          # write
 *   node scripts/measure-character-framing.mjs --check  # fail when the manifest is stale
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { AnimationMixer, Box3, LoopOnce, Vector3 } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

// The loader reports progress through a DOM event that Node does not provide.
globalThis.ProgressEvent ??= class ProgressEvent extends Event {
  constructor(type, init = {}) {
    super(type);
    Object.assign(this, init);
  }
};

const root = new URL("..", import.meta.url).pathname;
const modelDir = join(root, "public/characters/3d-models");
const output = join(root, "src/lib/anuime/character-framing.json");
const characters = ["kira", "mochi", "atlas"];
const variants = ["desktop", "mobile"];
const samplesPerSecond = 30;
/** Pointer-follow yaw applied by the stage (radians either side of front). */
const yawLimit = 0.3;

/** Remove embedded images so the loader can run without a DOM; geometry and skins are untouched. */
function geometryOnly(buffer) {
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString("utf8"));
  delete json.images;
  delete json.textures;
  delete json.samplers;
  for (const material of json.materials ?? []) {
    delete material.pbrMetallicRoughness?.baseColorTexture;
    delete material.pbrMetallicRoughness?.metallicRoughnessTexture;
    delete material.normalTexture;
    delete material.emissiveTexture;
    delete material.occlusionTexture;
    delete material.extensions;
  }
  delete json.extensionsUsed;
  delete json.extensionsRequired;
  const binOffset = 20 + jsonLength;
  const bin = buffer.subarray(binOffset + 8, binOffset + 8 + buffer.readUInt32LE(binOffset));
  return { json, bin };
}

async function parse(file) {
  const { json, bin } = geometryOnly(readFileSync(file));
  json.buffers = [
    {
      byteLength: bin.byteLength,
      uri: "data:application/octet-stream;base64," + bin.toString("base64"),
    },
  ];
  return new Promise((resolve, reject) =>
    new GLTFLoader().parse(JSON.stringify(json), "", resolve, reject),
  );
}

const round = (value) => Math.round(value * 10000) / 10000;

function measure(scene, clip, mixer) {
  const box = new Box3();
  const meshes = [];
  scene.traverse((object) => object.isSkinnedMesh && meshes.push(object));
  const frame = new Box3();
  const add = () => {
    scene.updateMatrixWorld(true);
    for (const mesh of meshes) {
      mesh.computeBoundingBox();
      frame.copy(mesh.boundingBox).applyMatrix4(mesh.matrixWorld);
      box.union(frame);
    }
  };
  if (!clip) {
    add();
    return box;
  }
  mixer.stopAllAction();
  const action = mixer.clipAction(clip);
  action.setLoop(LoopOnce, 1);
  action.clampWhenFinished = true;
  action.reset().play();
  const steps = Math.max(2, Math.ceil(clip.duration * samplesPerSecond));
  for (let step = 0; step <= steps; step++) {
    mixer.setTime((clip.duration * step) / steps);
    add();
  }
  return box;
}

/** Horizontal extents after yawing the box corners around its vertical centre line. */
function yawedExtents(box) {
  const centre = box.getCenter(new Vector3());
  let min = Infinity;
  let max = -Infinity;
  for (const angle of [-yawLimit, 0, yawLimit]) {
    for (const x of [box.min.x, box.max.x]) {
      for (const z of [box.min.z, box.max.z]) {
        const rx = (x - centre.x) * Math.cos(angle) + (z - centre.z) * Math.sin(angle);
        min = Math.min(min, rx);
        max = Math.max(max, rx);
      }
    }
  }
  return { min: round(centre.x + min), max: round(centre.x + max) };
}

const manifest = { version: 1, yawLimit, samplesPerSecond, models: {} };
for (const character of characters) {
  for (const variant of variants) {
    const name = `${character}-${variant}`;
    const file = join(modelDir, `${name}.glb`);
    const gltf = await parse(file);
    const mixer = new AnimationMixer(gltf.scene);
    const rest = measure(gltf.scene, null, mixer);
    const clips = {};
    const all = rest.clone();
    for (const clip of gltf.animations) {
      const box = measure(gltf.scene, clip, mixer);
      all.union(box);
      clips[clip.name] = {
        duration: round(clip.duration),
        min: box.min.toArray().map(round),
        max: box.max.toArray().map(round),
      };
    }
    manifest.models[name] = {
      src: `/characters/3d-models/${name}.glb`,
      sha256: createHash("sha256").update(readFileSync(file)).digest("hex"),
      rest: { min: rest.min.toArray().map(round), max: rest.max.toArray().map(round) },
      envelope: { min: all.min.toArray().map(round), max: all.max.toArray().map(round) },
      yawedX: yawedExtents(all),
      clips,
    };
  }
}

const text = JSON.stringify(manifest, null, 2) + "\n";
if (process.argv.includes("--check")) {
  // Compare data, not text: the repository formatter may re-wrap the JSON arrays.
  const current = JSON.parse(readFileSync(output, "utf8"));
  if (JSON.stringify(current) !== JSON.stringify(manifest)) {
    console.error(
      "character-framing.json is stale. Run: node scripts/measure-character-framing.mjs",
    );
    process.exit(1);
  }
  console.log("character-framing.json matches the runtime models.");
} else {
  writeFileSync(output, text);
  console.log(`Wrote ${output}`);
}
