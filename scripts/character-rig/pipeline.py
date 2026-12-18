"""Rig, animate and export one AnUIme character runtime model with Blender (bpy).

Run: python pipeline.py -- <id> <unrigged.glb> <out.glb> [preview_prefix]
Usually run through build.sh. Blender axes: Z up, the character faces -Y and its right
side is -X. Heat weights are solved on a welded copy, then kept off coats with capsules.
"""
import bpy, sys, math, json
import numpy as np
from mathutils import Vector, Quaternion, Euler, Matrix
from mathutils.kdtree import KDTree

sys.path.insert(0, __import__("os").path.dirname(__import__("os").path.abspath(__file__)))
from characters import CHARACTERS

argv = sys.argv[sys.argv.index("--") + 1 :]
cid, src, out = argv[0], argv[1], argv[2]
preview = argv[3] if len(argv) > 3 else None
C = CHARACTERS[cid]
FPS = 30

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
scn.render.fps = FPS
bpy.ops.import_scene.gltf(filepath=src)
mesh = [o for o in bpy.data.objects if o.type == "MESH" and o.name != "Icosphere"][0]
mw = mesh.matrix_world.copy()
mesh.parent = None
mesh.matrix_world = mw
for o in list(bpy.data.objects):
    if o is not mesh:
        bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)
for m in list(mesh.modifiers):
    mesh.modifiers.remove(m)
mesh.vertex_groups.clear()
bpy.context.view_layer.objects.active = mesh
mesh.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
mesh.name = cid

V = np.array([v.co[:] for v in mesh.data.vertices])


def depth_at(x, z, r=0.03):
    """Middle of the body's depth around a landmark seen from the front."""
    d = np.hypot(V[:, 0] - x, V[:, 2] - z)
    near = V[d < r]
    if len(near) < 8:
        near = V[np.argsort(d)[:40]]
    return float((np.percentile(near[:, 1], 10) + np.percentile(near[:, 1], 90)) / 2)


# ---------- skeleton ----------
bones = {}
for name, (head, tail, parent) in C["bones"].items():
    h = Vector((head[0], head[2] if len(head) == 3 else depth_at(head[0], head[1]), head[-1]))
    t = Vector((tail[0], tail[2] if len(tail) == 3 else depth_at(tail[0], tail[1]), tail[-1]))
    bones[name] = (h, t, parent)
# Feet point forward along -Y.
for name, (h, t, p) in list(bones.items()):
    if name.startswith("foot"):
        bones[name] = (h, Vector((t.x, h.y - 0.06, t.z)), p)

props = C.get("props", {})
arm_data = bpy.data.armatures.new(cid + "-rig")
rig = bpy.data.objects.new("Rig", arm_data)
scn.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode="EDIT")
for name, (h, t, p) in bones.items():
    b = arm_data.edit_bones.new(name)
    b.head, b.tail = h, t
    b.roll = 0
for name, (h, t, p) in bones.items():
    if p:
        eb = arm_data.edit_bones[name]
        eb.parent = arm_data.edit_bones[p]
        eb.use_connect = (eb.head - eb.parent.tail).length < 1e-5
for pname, spec in props.items():
    parent = arm_data.edit_bones[spec["bone"]]
    b = arm_data.edit_bones.new(pname)
    if "head" in spec:
        hx, hz, dy = spec["head"]
        b.head = Vector((hx, depth_at(hx, hz) + dy, hz))
    else:
        b.head = parent.head.lerp(parent.tail, spec.get("along", 1.0))
    b.tail = b.head + (Vector(spec["dir"]) if "dir" in spec else (parent.tail - parent.head).normalized() * 0.05)
    b.parent = parent
    b.use_deform = True
bpy.ops.object.mode_set(mode="OBJECT")
REST = {b.name: b.matrix_local.copy() for b in arm_data.bones}

# ---------- weights: heat weights on a welded copy, copied back by position ----------
weld = mesh.copy()
weld.data = mesh.data.copy()
scn.collection.objects.link(weld)
bpy.ops.object.select_all(action="DESELECT")
weld.select_set(True)
bpy.context.view_layer.objects.active = weld
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.mesh.remove_doubles(threshold=0.0005)
bpy.ops.object.mode_set(mode="OBJECT")
# Props must not take heat weights.
for pname in props:
    arm_data.bones[pname].use_deform = False
bpy.ops.object.select_all(action="DESELECT")
weld.select_set(True)
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type="ARMATURE_AUTO")
for pname in props:
    arm_data.bones[pname].use_deform = True

names = [n for n in bones]
gid = {g.index: g.name for g in weld.vertex_groups}
WW = np.zeros((len(weld.data.vertices), len(names)))
for v in weld.data.vertices:
    for g in v.groups:
        WW[v.index, names.index(gid[g.group])] = g.weight
kd = KDTree(len(weld.data.vertices))
for v in weld.data.vertices:
    kd.insert(v.co, v.index)
kd.balance()
W = np.zeros((len(V), len(names)))
for i, co in enumerate(V):
    _, j, _ = kd.find(Vector(co))
    W[i] = WW[j]
bpy.data.objects.remove(weld, do_unlink=True)


def seg_dist(P, a, b):
    a, b = np.array(a), np.array(b)
    ab = b - a
    t = np.clip(((P - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(P - (a + t[:, None] * ab), axis=1)


def smooth(lo, hi, x):
    t = np.clip((x - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


# Keep limb bones off the coat: each limb bone only moves skin near its own segment.
for name, radius in C["capsules"].items():
    k = names.index(name)
    h, t, _ = bones[name]
    d = seg_dist(V, h, t)
    W[:, k] *= 1 - smooth(radius * 0.65, radius, d)

# Rigid pieces (held props, hanging charms) follow one bone fully.
for box in C.get("rigid", []):
    lo, hi = np.array(box["min"]), np.array(box["max"])
    sel = np.all((V >= lo) & (V <= hi), axis=1)
    W[sel] = 0
    W[sel, names.index(box["bone"])] = 1

# Anything left unweighted goes to its nearest torso or leg bone.
core = [n for n in names if not any(s in n for s in ("arm", "hand", "shoulder"))]
total = W.sum(1)
lost = total < 1e-3
if lost.any():
    dists = np.stack([seg_dist(V[lost], bones[n][0], bones[n][1]) for n in core], 1)
    pick = np.argmin(dists, 1)
    for row, c in zip(np.where(lost)[0], pick):
        W[row, names.index(core[c])] = 1
# Keep the four strongest influences, as glTF does.
order = np.argsort(-W, 1)
mask = np.zeros_like(W, bool)
np.put_along_axis(mask, order[:, :4], True, 1)
W = np.where(mask, W, 0)
W /= W.sum(1, keepdims=True)

groups = {n: mesh.vertex_groups.new(name=n) for n in names}
for k, n in enumerate(names):
    idx = np.where(W[:, k] > 1e-4)[0]
    for i in idx:
        groups[n].add([int(i)], float(W[i, k]), "REPLACE")
mod = mesh.modifiers.new("Armature", "ARMATURE")
mod.object = rig
mesh.parent = rig

# ---------- prop meshes ----------
def prop_material(name, rgb, strength):
    img = bpy.data.images.new(name + "-tex", 8, 8, alpha=False)
    px = []
    for y in range(8):
        for x in range(8):
            f = 0.75 + 0.25 * (x / 7)
            px += [rgb[0] * f, rgb[1] * f, rgb[2] * f, 1]
    img.pixels = px
    img.pack()
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes["Principled BSDF"]
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = strength
    bsdf.inputs["Roughness"].default_value = 0.3
    return mat


for pname, spec in props.items():
    bm_verts, bm_faces = [], []
    import bmesh

    bm = bmesh.new()
    for part in spec["parts"]:
        kind, size, offset = part["kind"], part["size"], Vector(part["at"])
        if kind == "box":
            geom = bmesh.ops.create_cube(bm, size=1)
            vs = geom["verts"]
            bmesh.ops.scale(bm, vec=Vector(size), verts=vs)
        else:
            geom = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=size)
            vs = geom["verts"]
        bmesh.ops.translate(bm, vec=offset, verts=vs)
    me = bpy.data.meshes.new(pname)
    bm.to_mesh(me)
    bm.free()
    # Bone space: +Y along the bone, so build along Y then place at the bone's rest frame.
    ob = bpy.data.objects.new(pname, me)
    scn.collection.objects.link(ob)
    ob.matrix_world = REST[pname]
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    uv = me.uv_layers.new()
    for loop in uv.data:
        loop.uv = (0.5, 0.5)
    me.materials.append(prop_material(pname, spec["color"], spec.get("glow", 3)))
    vg = ob.vertex_groups.new(name=pname)
    vg.add(list(range(len(me.vertices))), 1.0, "REPLACE")
    m2 = ob.modifiers.new("Armature", "ARMATURE")
    m2.object = rig
    ob.parent = rig

# ---------- animation ----------
D = math.radians


def basis(bone, rot):
    """Rotation given in armature axes (degrees XYZ), relative to the parent, as a pose basis."""
    rl = REST[bone].to_quaternion()
    rw = Euler((D(rot[0]), D(rot[1]), D(rot[2])), "XYZ").to_quaternion()
    return rl.inverted() @ rw @ rl


for pb in rig.pose.bones:
    pb.rotation_mode = "QUATERNION"

all_bones = list(bones) + list(props)
FEET = [n for n in bones if n.startswith("foot")]
GROUND = min(min(arm_data.bones[f].head_local.z, arm_data.bones[f].tail_local.z) for f in FEET)
for clip, spec in C["clips"].items():
    act = bpy.data.actions.new(clip)
    act.use_fake_user = True
    rig.animation_data_create()
    rig.animation_data.action = act
    prev = {}
    for t, pose in spec["keys"]:
        frame = round(t * FPS)
        for name in all_bones:
            pb = rig.pose.bones[name]
            q = basis(name, pose.get(name, (0, 0, 0))) if name in bones else Quaternion()
            if name in prev:
                q.make_compatible(prev[name])
            prev[name] = q.copy()
            pb.rotation_quaternion = q
            pb.keyframe_insert("rotation_quaternion", frame=frame)
        # Keep the feet on the floor: drop the hips by however much the legs shortened.
        # Only an upward lift (a hop or a float) leaves the ground.
        hips = rig.pose.bones[C["root"]]
        hips.location = (0, 0, 0)
        bpy.context.view_layer.update()
        posed = min(min(rig.pose.bones[f].head.z, rig.pose.bones[f].tail.z) for f in FEET)
        lift = Vector(pose.get("lift", (0, 0, 0)))
        lift.z = max(lift.z, 0) + (GROUND - posed)
        hips.location = REST[C["root"]].to_quaternion().inverted() @ lift
        hips.keyframe_insert("location", frame=frame)
        for pname in props:
            pb = rig.pose.bones[pname]
            s = pose.get(pname, 0.0)
            pb.scale = (s, s, s) if s > 0 else (0.001, 0.001, 0.001)
            pb.keyframe_insert("scale", frame=frame)
    rig.animation_data.action = None

# Leave the rig in the idle pose for previews.
rig.animation_data.action = bpy.data.actions["idle"]

if preview:
    import os
    scn.render.engine = "CYCLES"
    scn.cycles.device = "CPU"
    scn.cycles.samples = 6
    scn.cycles.use_denoising = False
    w = bpy.data.worlds.new("w")
    scn.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[1].default_value = 1.6
    scn.render.resolution_x, scn.render.resolution_y = 360, 480
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    scn.collection.objects.link(cam)
    scn.camera = cam
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 1.5
    cam.location = (-1.3, -2.8, 0.6)
    cam.rotation_euler = (D(90), 0, D(-25))
    for clip, frames in C.get("preview", {}).items():
        rig.animation_data.action = bpy.data.actions[clip]
        for f in frames:
            scn.frame_set(f)
            scn.render.filepath = f"{preview}-{clip}-{f:03d}.png"
            bpy.ops.render.render(write_still=True)
    rig.animation_data.action = bpy.data.actions["idle"]

bpy.ops.object.select_all(action="DESELECT")
for o in [rig, mesh] + [bpy.data.objects[p] for p in props]:
    o.select_set(True)
bpy.ops.export_scene.gltf(
    filepath=out,
    export_format="GLB",
    use_selection=True,
    export_animation_mode="ACTIONS",
    export_skins=True,
    export_def_bones=True,
    export_force_sampling=True,
    export_frame_step=C.get("frame_step", 2),
    export_optimize_animation_size=True,
    export_reset_pose_bones=True,
    export_yup=True,
    export_apply=False,
    export_cameras=False,
    export_lights=False,
    export_extras=False,
)
print("EXPORTED", out)
