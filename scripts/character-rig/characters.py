"""Skeleton landmarks and authored clips for Kira, Mochi and Atlas.

Landmarks are (x, z) in the runtime model; depth is measured from the mesh.
Clip rotations are degrees about armature axes, relative to the parent:
  rx < 0 swings a hanging limb forward; rx > 0 leans spine/head forward.
  ry > 0 swings a hanging limb toward the character's right (-X).
  rz > 0 turns toward the character's left (+X).
"""


def legs(rx_thigh=-18, rx_shin=36, both=True, left_scale=0.6):
    pose = {"thigh.R": (rx_thigh, 0, 0), "shin.R": (rx_shin, 0, 0), "foot.R": (-(rx_shin + rx_thigh), 0, 0)}
    if both:
        k = left_scale
        pose.update({"thigh.L": (rx_thigh * k, 0, 0), "shin.L": (rx_shin * k, 0, 0), "foot.L": (-(rx_shin + rx_thigh) * k, 0, 0)})
    return pose


def merge(*poses):
    out = {}
    for p in poses:
        out.update(p)
    return out


def skeleton(hips, spine, chest, neck, head, arms, legs_):
    b = {
        "hips": ((0, hips), (0, spine), None),
        "spine": ((0, spine), (0, chest), "hips"),
        "chest": ((0, chest), (0, neck), "spine"),
        "neck": ((0, neck), (0, neck + 0.06), "chest"),
        "head": ((0, neck + 0.06), (0, head), "neck"),
    }
    for side, pts in arms.items():
        sh0, sh1, el, wr, tip = pts
        b[f"shoulder.{side}"] = (sh0, sh1, "chest")
        b[f"upper_arm.{side}"] = (sh1, el, f"shoulder.{side}")
        b[f"forearm.{side}"] = (el, wr, f"upper_arm.{side}")
        b[f"hand.{side}"] = (wr, tip, f"forearm.{side}")
    for side, (hip, knee, ankle) in legs_.items():
        b[f"thigh.{side}"] = (hip, knee, "hips")
        b[f"shin.{side}"] = (knee, ankle, f"thigh.{side}")
        b[f"foot.{side}"] = (ankle, (ankle[0], 0.012), f"shin.{side}")
    return b


ARM_CAPS = lambda r: {
    "shoulder.R": r + 0.01, "shoulder.L": r + 0.01,
    "upper_arm.R": r, "upper_arm.L": r,
    "forearm.R": r - 0.005, "forearm.L": r - 0.005,
    "hand.R": r - 0.01, "hand.L": r - 0.01,
}

# ------------------------------------------------------------------ Kira
KIRA = {
    "root": "hips",
    "bones": skeleton(
        0.50, 0.60, 0.74, 0.88, 1.11,
        {
            "R": ((-0.02, 0.87), (-0.09, 0.87), (-0.15, 0.66), (-0.16, 0.54), (-0.165, 0.48)),
            "L": ((0.03, 0.87), (0.11, 0.87), (0.22, 0.73), (0.11, 0.64), (0.07, 0.61)),
        },
        {"R": ((-0.06, 0.50), (-0.08, 0.29), (-0.08, 0.07)), "L": ((0.08, 0.50), (0.135, 0.29), (0.177, 0.07))},
    ),
    "capsules": ARM_CAPS(0.055),
    "rigid": [],
    "props": {
        # Hikari: a photon katana that ignites from her right hand.
        "prop.katana": {
            "bone": "hand.R",
            "along": 0.45,
            "color": (0.35, 0.95, 1.0),
            "glow": 4,
            "parts": [
                {"kind": "box", "size": (0.007, 0.34, 0.02), "at": (0, 0.2, 0)},
                {"kind": "box", "size": (0.034, 0.006, 0.034), "at": (0, 0.028, 0)},
                {"kind": "box", "size": (0.012, 0.06, 0.012), "at": (0, 0.0, 0)},
            ],
        }
    },
    "clips": {
        "idle": {"keys": [
            (0, {}),
            (1.05, {"chest": (2, 0, 1), "head": (-2, 0, 3), "upper_arm.R": (-3, 2, 0), "lift": (0, 0, -0.003)}),
            (2.1, {"chest": (0, 0, -1), "head": (0, 0, -2)}),
            (3.15, {"chest": (2, 0, -1), "head": (-2, 0, -3), "upper_arm.R": (-2, 1, 0), "lift": (0, 0, -0.003)}),
            (4.2, {}),
        ]},
        "greeting": {"keys": [
            (0, {}),
            (0.35, {"head": (14, 0, 0), "chest": (3, 0, 0), "upper_arm.R": (-30, 12, 0), "forearm.R": (-95, 0, 0)}),
            (0.7, {"head": (4, 0, 6), "upper_arm.R": (-35, 18, 0), "forearm.R": (-112, 0, 0), "hand.R": (-10, 0, 0)}),
            (1.05, {"head": (0, 0, 3), "upper_arm.R": (-15, 8, 0), "forearm.R": (-40, 0, 0)}),
            (1.45, {}),
        ]},
        "attention": {"keys": [
            (0, {}),
            (0.3, {"head": (-6, 0, 14), "chest": (0, 0, 6), "spine": (-2, 0, 0)}),
            (0.95, {"head": (-3, 0, 8), "chest": (0, 0, 3)}),
        ]},
        "confirmation": {"keys": [
            (0, {}), (0.25, {"head": (14, 0, 0)}), (0.5, {}), (0.75, {"head": (9, 0, 0)}), (1.1, {}),
        ]},
        "recovery": {"keys": [
            (0, {}),
            (0.3, merge(legs(-14, 28), {"lift": (0, 0, -0.018), "chest": (-8, 0, 0), "head": (-8, 0, 0),
                                         "upper_arm.R": (-30, 10, 0), "forearm.R": (-60, 0, 0)})),
            (0.9, merge(legs(-10, 20), {"lift": (0, 0, -0.012), "chest": (-4, 0, 0), "upper_arm.R": (-20, 6, 0), "forearm.R": (-45, 0, 0)})),
            (1.9, {}),
        ]},
        # Signal Cut: lower stance, draw, one luminous cut, sheathe.
        "action": {"keys": [
            (0, {}),
            (0.3, merge(legs(-18, 36), {"lift": (0, 0, -0.025), "chest": (6, 0, 16), "head": (0, 0, -12),
                                        "upper_arm.R": (-40, 0, 14), "forearm.R": (-45, 0, 0)})),
            (0.4, merge(legs(-18, 36), {"lift": (0, 0, -0.025), "chest": (6, 0, 17), "head": (0, 0, -13),
                                        "upper_arm.R": (-42, 0, 16), "forearm.R": (-42, 0, 0), "prop.katana": 1})),
            (0.6, merge(legs(-22, 42), {"lift": (0, 0, -0.03), "chest": (4, 0, -12), "spine": (0, 0, -4), "head": (0, 0, 8),
                                        "upper_arm.R": (-75, 0, -20), "forearm.R": (-10, 0, 0), "prop.katana": 1})),
            (0.95, merge(legs(-22, 42), {"lift": (0, 0, -0.03), "chest": (4, 0, -14), "spine": (0, 0, -4), "head": (0, 0, 9),
                                         "upper_arm.R": (-72, 0, -28), "forearm.R": (-8, 0, 0), "prop.katana": 1})),
            (1.2, merge(legs(-10, 20), {"lift": (0, 0, -0.012), "chest": (2, 0, 6), "upper_arm.R": (-35, 0, 20),
                                        "forearm.R": (-50, 0, 0), "prop.katana": 1})),
            (1.32, merge(legs(-6, 12), {"lift": (0, 0, -0.006), "chest": (1, 0, 4), "upper_arm.R": (-25, 0, 12), "forearm.R": (-35, 0, 0)})),
            (1.8, {}),
        ]},
        "loading": {"keys": [
            (0, {}), (1.3, {"head": (8, 0, -10), "chest": (2, 0, -4), "upper_arm.R": (-8, 4, 0), "forearm.R": (-15, 0, 0)}), (2.6, {}),
        ]},
        "empty": {"keys": [
            (0, {}),
            (0.7, {"shoulder.R": (0, 12, 0), "shoulder.L": (0, -8, 0), "head": (0, 12, 0), "upper_arm.R": (-10, 15, 0), "forearm.R": (-30, 0, 0)}),
            (1.7, {"shoulder.R": (0, 10, 0), "shoulder.L": (0, -6, 0), "head": (0, 10, 0), "upper_arm.R": (-10, 14, 0), "forearm.R": (-28, 0, 0)}),
            (2.8, {}),
        ]},
        "farewell": {"keys": [
            (0, {}),
            (0.4, {"upper_arm.R": (-25, 35, 0), "forearm.R": (-70, 0, 0), "head": (5, 0, -8)}),
            (0.7, {"upper_arm.R": (-25, 35, 0), "forearm.R": (-70, 20, 0), "head": (5, 0, -8)}),
            (1.0, {"upper_arm.R": (-25, 35, 0), "forearm.R": (-70, -8, 0), "head": (5, 0, -6)}),
            (1.3, {"upper_arm.R": (-15, 18, 0), "forearm.R": (-35, 0, 0), "head": (2, 0, -3)}),
            (1.65, {}),
        ]},
    },
    "preview": {"action": [0, 12, 18, 28], "greeting": [21]},
}

# ------------------------------------------------------------------ Mochi
MOCHI = {
    "root": "hips",
    "bones": skeleton(
        0.52, 0.62, 0.74, 0.86, 1.10,
        {
            "R": ((-0.02, 0.85), (-0.08, 0.85), (-0.17, 0.79), (-0.245, 0.785), (-0.32, 0.775)),
            "L": ((0.02, 0.85), (0.08, 0.85), (0.175, 0.72), (0.22, 0.655), (0.265, 0.63)),
        },
        {"R": ((-0.05, 0.52), (-0.055, 0.27), (-0.05, 0.08)), "L": ((0.06, 0.52), (0.065, 0.27), (0.07, 0.08))},
    ),
    "capsules": ARM_CAPS(0.07),
    # Luminelle's charm string hangs from her right hand.
    "rigid": [{"min": (-0.40, -0.5, 0.40), "max": (-0.205, 0.5, 1.05), "bone": "hand.R"}],
    "props": {
        # Dream Cache: a constellation of pearls released above her hands.
        "prop.pearls": {
            "bone": "chest",
            "head": (0.0, 0.96, -0.16),
            "dir": (0, 0, 0.05),
            "color": (1.0, 0.82, 0.93),
            "glow": 3,
            "parts": [
                {"kind": "ball", "size": 0.02, "at": p}
                for p in [(-0.15, 0.0, 0), (-0.1, 0.09, 0.02), (-0.035, 0.14, -0.02), (0.035, 0.16, 0.02),
                          (0.1, 0.1, -0.02), (0.15, 0.02, 0), (0, 0.06, 0.03)]
            ],
        }
    },
    "clips": {
        "idle": {"keys": [
            (0, {}),
            (1.0, {"lift": (0, 0, 0.006), "upper_arm.R": (0, 5, 0), "upper_arm.L": (0, -5, 0), "head": (0, 4, 0)}),
            (2.0, {"head": (2, 0, 0)}),
            (3.0, {"lift": (0, 0, 0.006), "upper_arm.R": (0, 4, 0), "upper_arm.L": (0, -4, 0), "head": (0, -4, 0)}),
            (4.0, {}),
        ]},
        "greeting": {"keys": [
            (0, {}),
            (0.2, merge(legs(-8, 16), {"lift": (0, 0, -0.012)})),
            (0.38, {"lift": (0, 0, 0.022), "upper_arm.L": (-10, -30, 0), "forearm.L": (0, -25, 0), "head": (0, 10, 0)}),
            (0.6, {"upper_arm.L": (-10, -38, 0), "forearm.L": (0, -45, 0), "head": (0, 10, 0)}),
            (0.82, {"upper_arm.L": (-10, -38, 0), "forearm.L": (0, -10, 0), "head": (0, 8, 0)}),
            (1.04, {"upper_arm.L": (-10, -38, 0), "forearm.L": (0, -45, 0), "head": (0, 8, 0)}),
            (1.5, {}),
        ]},
        "attention": {"keys": [
            (0, {}),
            (0.3, {"chest": (10, 0, 0), "head": (6, 10, 0), "upper_arm.R": (-10, -5, 0), "upper_arm.L": (-10, 5, 0)}),
            (0.95, {"chest": (6, 0, 0), "head": (4, 8, 0)}),
        ]},
        "confirmation": {"keys": [
            (0, {}), (0.2, {"head": (12, 0, 0), "lift": (0, 0, 0.012)}), (0.45, {}),
            (0.7, {"head": (10, 6, 0), "lift": (0, 0, 0.01)}), (1.1, {}),
        ]},
        "recovery": {"keys": [
            (0, {}), (0.35, {"head": (0, 12, 0), "chest": (0, 6, 0)}), (0.7, {"head": (0, -12, 0), "chest": (0, -6, 0)}),
            (1.05, {"head": (0, 8, 0)}), (1.9, {}),
        ]},
        "action": {"keys": [
            (0, {}),
            (0.35, {"chest": (6, 0, 0), "head": (8, 0, 0), "upper_arm.R": (-25, -10, 0), "upper_arm.L": (-25, 10, 0),
                    "forearm.R": (0, -10, 0), "forearm.L": (0, 10, 0)}),
            (0.6, {"chest": (-4, 0, 0), "head": (-10, 0, 0), "upper_arm.R": (0, 18, 0), "upper_arm.L": (0, -18, 0),
                   "lift": (0, 0, 0.012)}),
            (0.72, {"chest": (-6, 0, 0), "head": (-12, 0, 0), "upper_arm.R": (0, 22, 0), "upper_arm.L": (0, -22, 0),
                    "forearm.R": (0, 12, 0), "forearm.L": (0, -12, 0), "lift": (0, 0, 0.018), "prop.pearls": 1}),
            (1.2, {"chest": (-6, 0, 12), "head": (-12, 0, 6), "upper_arm.R": (0, 22, 0), "upper_arm.L": (0, -22, 0),
                   "forearm.R": (0, 12, 0), "forearm.L": (0, -12, 0), "lift": (0, 0, 0.018), "prop.pearls": 1.1}),
            (1.7, {"chest": (-4, 0, -6), "head": (-8, 0, -4), "upper_arm.R": (0, 22, 0), "upper_arm.L": (0, -22, 0),
                   "lift": (0, 0, 0.01), "prop.pearls": 1.15}),
            (1.85, {"upper_arm.R": (0, 12, 0), "upper_arm.L": (0, -12, 0), "lift": (0, 0, 0.005)}),
            (2.2, {}),
        ]},
        "loading": {"keys": [
            (0, {}), (1.3, {"head": (6, -8, 0), "chest": (0, -4, 0), "upper_arm.R": (0, 6, 0)}), (2.6, {}),
        ]},
        "empty": {"keys": [
            (0, {}),
            (0.7, {"shoulder.R": (0, 12, 0), "shoulder.L": (0, -12, 0), "head": (0, 10, 0), "forearm.R": (0, 15, 0), "forearm.L": (0, -15, 0)}),
            (1.7, {"shoulder.R": (0, 10, 0), "shoulder.L": (0, -10, 0), "head": (0, 8, 0), "forearm.R": (0, 12, 0), "forearm.L": (0, -12, 0)}),
            (2.8, {}),
        ]},
        "farewell": {"keys": [
            (0, {}),
            (0.35, {"upper_arm.L": (-10, -36, 0), "forearm.L": (0, -40, 0), "head": (0, 8, 0)}),
            (0.6, {"upper_arm.L": (-10, -36, 0), "forearm.L": (0, -8, 0), "head": (0, 8, 0)}),
            (0.85, {"upper_arm.L": (-10, -36, 0), "forearm.L": (0, -40, 0), "head": (0, 8, 0)}),
            (1.15, {"upper_arm.L": (-5, -18, 0), "forearm.L": (0, -15, 0), "head": (4, 4, 0)}),
            (1.65, {}),
        ]},
    },
    "preview": {"action": [0, 10, 21, 36], "greeting": [18]},
}

# ------------------------------------------------------------------ Atlas
ATLAS = {
    "root": "hips",
    "bones": skeleton(
        0.52, 0.62, 0.75, 0.88, 1.07,
        {
            "R": ((-0.03, 0.88), (-0.12, 0.87), (-0.19, 0.71), (-0.2, 0.79), (-0.2, 0.84)),
            "L": ((0.03, 0.88), (0.13, 0.87), (0.19, 0.71), (0.17, 0.62), (0.16, 0.57)),
        },
        {"R": ((-0.06, 0.52), (-0.07, 0.26), (-0.07, 0.08)), "L": ((0.08, 0.52), (0.09, 0.26), (0.10, 0.08))},
    ),
    "capsules": ARM_CAPS(0.07),
    # The tablet in his right hand moves as one piece.
    "rigid": [{"min": (-0.28, -0.25, 0.72), "max": (-0.07, -0.095, 0.94), "bone": "hand.R"}],
    "props": {
        # Gridforge: the gauntlet unfolds into a structural hammer.
        "prop.hammer": {
            "bone": "hand.L",
            "along": 0.5,
            "color": (0.45, 0.78, 1.0),
            "glow": 2.5,
            "parts": [
                {"kind": "box", "size": (0.016, 0.22, 0.016), "at": (0, 0.1, 0)},
                {"kind": "box", "size": (0.11, 0.06, 0.06), "at": (0, 0.22, 0)},
            ],
        }
    },
    "clips": {
        "idle": {"keys": [
            (0, {}),
            (1.1, {"chest": (2, 0, 0), "head": (8, 0, -5), "lift": (0, 0, -0.003)}),
            (2.2, {"head": (2, 0, 0)}),
            (3.3, {"chest": (2, 0, 0), "head": (-2, 0, 4), "lift": (0, 0, -0.003)}),
            (4.4, {}),
        ]},
        "greeting": {"keys": [
            (0, {}),
            (0.35, {"head": (-6, 0, 0), "upper_arm.L": (-45, -15, 0), "forearm.L": (-70, 0, 0)}),
            (0.7, {"head": (10, 0, 0), "upper_arm.L": (-50, -18, 0), "forearm.L": (-80, 0, 0)}),
            (1.05, {"head": (2, 0, 0), "upper_arm.L": (-20, -6, 0), "forearm.L": (-30, 0, 0)}),
            (1.45, {}),
        ]},
        "attention": {"keys": [
            (0, {}), (0.3, {"head": (-8, 0, -12), "chest": (0, 0, -8)}), (0.95, {"head": (-4, 0, -8), "chest": (0, 0, -4)}),
        ]},
        "confirmation": {"keys": [
            (0, {}), (0.22, {"head": (15, 0, 0)}), (0.5, {}), (0.72, {"head": (10, 0, 0)}), (1.1, {}),
        ]},
        "recovery": {"keys": [
            (0, {}),
            (0.35, {"head": (-4, 0, 10), "upper_arm.R": (12, 0, 0)}),
            (0.7, {"head": (-4, 0, -10), "upper_arm.R": (12, 0, 0)}),
            (1.1, {"head": (4, 0, 0)}),
            (1.9, {}),
        ]},
        # Gridforge Assembly: the gauntlet becomes a hammer and strikes the ground.
        "action": {"keys": [
            (0, {}),
            (0.2, {"upper_arm.R": (10, 0, 0), "head": (-4, 0, 6), "upper_arm.L": (-40, -10, 0), "forearm.L": (-50, 0, 0)}),
            (0.3, {"upper_arm.R": (12, 0, 0), "head": (-6, 0, 6), "upper_arm.L": (-60, -12, 0), "forearm.L": (-50, 0, 0), "prop.hammer": 1}),
            (0.6, {"upper_arm.R": (12, 0, 0), "chest": (-6, 0, 10), "head": (-8, 0, 4),
                   "upper_arm.L": (-80, -14, 0), "forearm.L": (-60, 0, 0), "prop.hammer": 1}),
            (0.85, merge(legs(-20, 38), {"lift": (0, 0, -0.03), "upper_arm.R": (10, 0, 0), "chest": (18, 0, -4),
                                         "spine": (8, 0, 0), "head": (4, 0, 0),
                                         "upper_arm.L": (-48, -6, 0), "forearm.L": (-28, 0, 0), "prop.hammer": 1})),
            (1.25, merge(legs(-20, 38), {"lift": (0, 0, -0.03), "upper_arm.R": (10, 0, 0), "chest": (16, 0, -4),
                                         "spine": (8, 0, 0), "head": (-2, 0, 0),
                                         "upper_arm.L": (-46, -6, 0), "forearm.L": (-26, 0, 0), "prop.hammer": 1})),
            (1.5, merge(legs(-8, 16), {"lift": (0, 0, -0.01), "chest": (5, 0, 0), "upper_arm.L": (-20, -4, 0),
                                       "forearm.L": (-25, 0, 0), "prop.hammer": 1})),
            (1.62, {"chest": (3, 0, 0), "upper_arm.L": (-15, -3, 0), "forearm.L": (-20, 0, 0)}),
            (2.0, {}),
        ]},
        "loading": {"keys": [
            (0, {}), (1.3, {"head": (12, 0, -6), "forearm.R": (-6, 0, 0)}), (2.6, {}),
        ]},
        "empty": {"keys": [
            (0, {}),
            (0.7, {"shoulder.R": (0, 8, 0), "shoulder.L": (0, -10, 0), "head": (4, -8, 0), "upper_arm.L": (-15, -18, 0), "forearm.L": (-30, 0, 0)}),
            (1.7, {"shoulder.R": (0, 6, 0), "shoulder.L": (0, -8, 0), "head": (4, -6, 0), "upper_arm.L": (-12, -15, 0), "forearm.L": (-25, 0, 0)}),
            (2.8, {}),
        ]},
        "farewell": {"keys": [
            (0, {}),
            (0.4, {"upper_arm.L": (-40, -25, 0), "forearm.L": (-75, 0, 0), "head": (6, 0, 6)}),
            (0.75, {"upper_arm.L": (-40, -25, 0), "forearm.L": (-75, -15, 0), "head": (6, 0, 6)}),
            (1.15, {"upper_arm.L": (-18, -10, 0), "forearm.L": (-30, 0, 0), "head": (2, 0, 2)}),
            (1.65, {}),
        ]},
    },
    "preview": {"action": [0, 9, 18, 26], "greeting": [21]},
}

CHARACTERS = {"kira": KIRA, "mochi": MOCHI, "atlas": ATLAS}
