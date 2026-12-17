// Offline asset build. Run from the site root with meshoptimizer 1.1.1 and pngjs 7.
import { readFileSync, writeFileSync } from "node:fs";

import { MeshoptSimplifier } from "meshoptimizer";
import { PNG } from "pngjs";
import { Quaternion, Euler, Matrix4 } from "three";
await MeshoptSimplifier.ready;
const folder = "public/characters/3d-models/";
const smooth = (lo, hi, x) => {
  const t = Math.max(0, Math.min(1, (x - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};
const pad = (n) => Math.ceil(n / 4) * 4;
const u32 = (n) => {
  const b = Buffer.alloc(4);
  b.writeUInt32LE(n);
  return b;
};
const profiles = { kira: [0.828, 0.006, 1], mochi: [0.791, 0.018, 1.45], atlas: [0.846, 0, 0.64] };
for (const [id, [neck, axis, energy]] of Object.entries(profiles)) {
  const file = readFileSync(folder + id + "-3d-model.glb");
  const length = file.readUInt32LE(12);
  const source = JSON.parse(file.subarray(20, 20 + length));
  function buffer(i) {
    const view = source.bufferViews[i],
      offset = 28 + length + (view.byteOffset || 0);
    return file.subarray(offset, offset + view.byteLength);
  }
  const positions = new Float32Array(Uint8Array.from(buffer(0)).buffer);
  const normal = new Float32Array(Uint8Array.from(buffer(1)).buffer);
  const uv = new Float32Array(Uint8Array.from(buffer(2)).buffer);
  const indices = new Uint32Array(Uint8Array.from(buffer(3)).buffer);
  const texture = PNG.sync.read(buffer(source.images[0].bufferView));
  const height = -source.accessors[0].min[2];
  for (const low of [false, true]) {
    const [triangles] = MeshoptSimplifier.simplifyWithAttributes(
      indices,
      positions,
      3,
      uv,
      2,
      [0.07, 0.07],
      null,
      low ? 54000 : 144000,
      0.035,
      ["Permissive", "Prune"],
    );
    const [remap, count] = MeshoptSimplifier.compactMesh(triangles);
    const pos = new Float32Array(count * 3),
      norm = new Float32Array(count * 3),
      tex = new Float32Array(count * 2);
    const joints = new Uint8Array(count * 4),
      weights = new Uint8Array(count * 4);
    const min = [Infinity, Infinity, Infinity],
      max = min.map((x) => -x);
    for (let i = 0; i < remap.length; i++) {
      const k = remap[i];
      if (k >= count) continue;
      const x = positions[3 * i],
        y = -positions[3 * i + 2],
        z = positions[3 * i + 1];
      pos.set([x, y, z], k * 3);
      norm.set([normal[3 * i], -normal[3 * i + 2], normal[3 * i + 1]], k * 3);
      tex.set(uv.subarray(i * 2, i * 2 + 2), k * 2);
      for (let a = 0; a < 3; a++) {
        min[a] = Math.min(min[a], pos[k * 3 + a]);
        max[a] = Math.max(max[a], pos[k * 3 + a]);
      }
      const spine = Math.round(255 * smooth(0.41, 0.63, y / height));
      const head = Math.round(
        255 *
          smooth(neck - 0.04, neck + 0.06, y / height) *
          (1 - smooth(0.083, 0.15, Math.abs(x - axis))),
      );
      joints.set([0, 1, 2, 0], 4 * k);
      weights.set([255 - spine, spine - head, head, 0], 4 * k);
    }
    const model = {
      asset: { version: "2.0", generator: "AnUIme character runtime" },
      scene: 0,
      scenes: [{ nodes: [0, 1] }],
      nodes: [
        { mesh: 0, skin: 0, name: id },
        { name: "Root", children: [2] },
        { name: "Spine", translation: [0, height * 0.5, 0], children: [3] },
        { name: "Head", translation: [axis, height * (neck - 0.5), 0] },
      ],
      skins: [],
      meshes: [],
      bufferViews: [],
      accessors: [],
      animations: [],
      textures: source.textures,
      images: [],
      samplers: source.samplers,
      materials: source.materials,
      extensionsUsed: source.extensionsUsed,
    };
    const parts = [];
    let offset = 0;
    function add(bytes) {
      const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const view =
        model.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: data.length }) - 1;
      parts.push(data, Buffer.alloc(pad(data.length) - data.length));
      offset += pad(data.length);
      return view;
    }
    function acc(bytes, type, extra = {}) {
      const size = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[type];
      return (
        model.accessors.push({
          bufferView: add(bytes),
          componentType:
            bytes instanceof Float32Array
              ? 5126
              : bytes instanceof Uint8Array
                ? 5121
                : bytes instanceof Uint16Array
                  ? 5123
                  : 5125,
          type,
          count: bytes.length / size,
          ...extra,
        }) - 1
      );
    }
    model.meshes.push({
      primitives: [
        {
          attributes: {
            POSITION: acc(pos, "VEC3", { min, max }),
            NORMAL: acc(norm, "VEC3"),
            TEXCOORD_0: acc(tex, "VEC2"),
            JOINTS_0: acc(joints, "VEC4"),
            WEIGHTS_0: acc(weights, "VEC4", { normalized: true }),
          },
          indices: acc(count < 65536 ? new Uint16Array(triangles) : triangles, "SCALAR"),
          material: 0,
        },
      ],
    });
    model.skins.push({
      joints: [1, 2, 3],
      skeleton: 1,
      inverseBindMatrices: acc(
        new Float32Array(
          [
            new Matrix4(),
            new Matrix4().makeTranslation(0, -height * 0.5, 0),
            new Matrix4().makeTranslation(-axis, -height * neck, 0),
          ].flatMap((m) => m.toArray()),
        ),
        "MAT4",
      ),
    });
    // Five key poses per beat, XYZ angles in radians. All return to the bind pose.
    const cues = {
      idle: [4.2, [0, 0.45, 1, 0.5, 0], [0.015, 0, 0.008], [-0.025, 0.034, 0]],
      greeting: [1.45, [0, 0.8, 1, -0.12, 0], [0.11, 0.025, 0], [0.09, 0.04, -0.03]],
      attention: [0.95, [0, 1, 0.92, 0.9, 0], [-0.02, 0.05, 0], [-0.065, 0.19, 0.045]],
      confirmation: [1.1, [0, -0.18, 1, 0.1, 0], [0.038, 0, 0], [0.165, 0, 0.012]],
      recovery: [1.9, [0, 0.65, 1, 0.28, 0], [0.048, 0, 0.03], [0.08, -0.06, 0.09]],
      action: [0.86, [0, -0.22, 1, 0.12, 0], [0.04, -0.115, 0.03], [-0.04, 0.13, -0.04]],
      loading: [2.6, [0, 0.9, 0, -0.9, 0], [0, 0.034, 0], [0, 0.16, -0.026]],
      empty: [2.8, [0, -0.9, 0.24, 1, 0], [0, 0.045, 0.012], [0.06, 0.19, 0.035]],
      farewell: [1.65, [0, 0.84, -0.52, 0.4, 0], [0, 0.08, -0.026], [0.045, 0.045, 0.11]],
    };
    for (const [name, [duration, curve, body, face]] of Object.entries(cues)) {
      const times = Float32Array.from(curve, (_, i) => (duration * i) / 4);
      const input = acc(times, "SCALAR", { min: [0], max: [times[4]] });
      const clip = { name, channels: [], samplers: [] };
      for (const [idx, angles] of [body, face].entries()) {
        const keys = curve.flatMap((amp) =>
          new Quaternion()
            .setFromEuler(new Euler(...angles.map((angle) => angle * amp * energy)))
            .toArray(),
        );
        clip.samplers.push({ input, output: acc(new Float32Array(keys), "VEC4") });
        clip.channels.push({ sampler: idx, target: { node: 2 + idx, path: "rotation" } });
      }
      model.animations.push(clip);
    }
    const side = low ? 512 : 1024;
    const mip = new PNG({ width: side, height: side });
    const stride = texture.width / side;
    if (stride !== texture.height / side || !Number.isInteger(stride))
      throw Error("Expected square texture");
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const pixel = 4 * (y * side + x);
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          for (let a = 0; a < stride; a++)
            for (let b = 0; b < stride; b++)
              sum += texture.data[((y * stride + a) * texture.width + x * stride + b) * 4 + c];
          mip.data[pixel + c] = Math.round(sum / (stride * stride));
        }
        mip.data[pixel + 3] = 255;
      }
    model.images.push({
      bufferView: add(PNG.sync.write(mip, { colorType: 2 })),
      mimeType: "image/png",
    });
    model.buffers = [{ byteLength: offset }];
    const json = Buffer.from(JSON.stringify(model)),
      jl = pad(json.length);
    const glb = Buffer.concat([
      Buffer.from("glTF"),
      u32(2),
      u32(28 + jl + offset),
      u32(jl),
      Buffer.from("JSON"),
      json,
      Buffer.alloc(jl - json.length, 32),
      u32(offset),
      u32(0x004e4942),
      ...parts,
    ]);
    const output = folder + id + (low ? "-mobile" : "-desktop") + ".glb";
    writeFileSync(output, glb);
    console.log(output, count, triangles.length / 3, glb.length);
  }
}
