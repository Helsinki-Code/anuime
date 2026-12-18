"""Post-process Blender exports for the AnUIme runtime.

- prop joints start hidden (scale ~0) so no clip means no weapon on screen;
- skin weights are stored as normalized bytes, like the previous runtime files.
"""
import json, struct, sys
import numpy as np

for path in sys.argv[1:]:
    b = open(path, "rb").read()
    n = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + n])
    binlen = struct.unpack("<I", b[20 + n:24 + n])[0]
    bin_ = b[28 + n:28 + n + binlen]
    views = [bytes(bin_[v.get("byteOffset", 0):v.get("byteOffset", 0) + v["byteLength"]]) for v in j["bufferViews"]]
    for m in j["meshes"]:
        for prim in m["primitives"]:
            k = prim["attributes"].get("WEIGHTS_0")
            acc = j["accessors"][k]
            if acc["componentType"] != 5126:
                continue
            assert acc.get("byteOffset", 0) == 0 and "byteStride" not in j["bufferViews"][acc["bufferView"]]
            w = np.frombuffer(views[acc["bufferView"]], np.float32).reshape(-1, 4)
            q = np.round(w / np.maximum(w.sum(1, keepdims=True), 1e-9) * 255).astype(np.int32)
            q[np.arange(len(q)), q.argmax(1)] += 255 - q.sum(1)
            views[acc["bufferView"]] = q.astype(np.uint8).tobytes()
            j["bufferViews"][acc["bufferView"]]["byteLength"] = len(views[acc["bufferView"]])
            acc["componentType"] = 5121
            acc["normalized"] = True
    out, off = [], 0
    for v, data in zip(j["bufferViews"], views):
        v["byteOffset"] = off
        out.append(data + b"\0" * ((4 - len(data) % 4) % 4))
        off += len(out[-1])
    blob = b"".join(out)
    j["buffers"] = [{"byteLength": len(blob)}]
    for node in j["nodes"]:
        if node.get("name", "").startswith("prop."):
            node["scale"] = [0.001, 0.001, 0.001]
    j["asset"]["generator"] = "AnUIme character rig (scripts/character-rig)"
    js = json.dumps(j, separators=(",", ":")).encode()
    js += b" " * ((4 - len(js) % 4) % 4)
    glb = b"glTF" + struct.pack("<II", 2, 12 + 8 + len(js) + 8 + len(blob))
    glb += struct.pack("<I", len(js)) + b"JSON" + js + struct.pack("<I", len(blob)) + b"BIN\0" + blob
    open(path, "wb").write(glb)
    print(path, len(glb))
