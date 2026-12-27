"""Copita: white, medium size, and always running. Each part that moves is an object of its own.

Her body is smooth, with hair so fine that it is only drawn on it. Where a dog has long hair, on the
chest, the cheeks, the elbows, the thighs, the belly and the tail, there are locks: each one has a
root, a way to fall and a point.

Usage: blender --background --python art/pieces/copita.py
"""

import math
import sys
from collections.abc import Callable
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import Place, bead, export, finish, new_scene, points_of, together
from lib.solid import Noise, Points, capsule, carve, ellipsoid, join, to_mesh
from lib.somebody import reach, thread
from lib.works import ink

SIDES = (-1, 1)
WHITE, SHADE, CREAM = ink("#f7f3ea"), ink("#c4bbad"), ink("#dcc3a0")
BLACK, BROWN, PINK = ink("#1b1716"), ink("#4a2a18"), ink("#e08a86")
RED, GOLD = ink("#c22a22"), ink("#d9a93a")
NOISE = Noise(5)

# Where each part turns. The website has the same numbers, in `scene/copita.ts`
NECK, TAIL = (0, -0.3, 0.57), (0, 0.29, 0.465)
HIP = {"front": (0.07, -0.195, 0.34), "back": (0.072, 0.2, 0.35)}
KNEE = {"front": (0.07, -0.165, 0.215), "back": (0.072, 0.15, 0.225)}
EAR = (0.06, -0.345, 0.732)
COLLAR = (0, -0.283, 0.545)

Shape = Callable[[Points], np.ndarray]


def _mirror(points: Points) -> Points:
    return np.abs(points[0]), points[1], points[2]


def _chain(points: Points, spots: list[Place], thick: tuple[float, ...], soft: float) -> np.ndarray:
    """A few bones one after another."""
    solid = np.full_like(points[0], 1.0)
    for (one, other), (first, last) in zip(pairwise(spots), pairwise(thick), strict=True):
        solid = join(solid, capsule(points, one, other, first, last), soft)
    return solid


# What she is made of ------------------------------------------------------------


def lock(points: Points, spots: list[Place], wide: float) -> np.ndarray:
    """A lock of hair: thick where it leaves the body, and it ends in nothing."""
    parts = len(spots) - 1
    thick = tuple(wide * (1 - (step / parts) ** 1.6) + 0.0022 for step in range(parts + 1))
    return _chain(points, spots, thick, 0.01)


def grown(solid: np.ndarray, points: Points, locks: list, soft: float = 0.012) -> np.ndarray:
    for spots, wide in locks:
        solid = join(solid, lock(points, spots, wide), soft)
    return solid


# On one side, and the other is the same. Root, middle and point of each, and how thick it is
CHEST = [
    ([(0, -0.292, 0.45), (0, -0.322, 0.41), (0, -0.322, 0.355)], 0.03),
    ([(0.034, -0.282, 0.455), (0.042, -0.309, 0.415), (0.038, -0.315, 0.362)], 0.027),
    ([(0.062, -0.255, 0.46), (0.072, -0.276, 0.42), (0.07, -0.288, 0.372)], 0.025),
    ([(0.017, -0.284, 0.395), (0.021, -0.306, 0.355), (0.019, -0.298, 0.3)], 0.028),
    ([(0.05, -0.262, 0.4), (0.057, -0.281, 0.36), (0.053, -0.279, 0.31)], 0.026),
    ([(0, -0.248, 0.345), (0, -0.258, 0.31), (0, -0.24, 0.262)], 0.028),
]
FLANKS = [
    *(
        (
            [(0.05, y, 0.345), (0.053, y + 0.014, 0.322), (0.047, y + 0.034, 0.292 + abs(y) * 0.1)],
            0.024,
        )
        for y in (-0.12, -0.07, -0.02, 0.03, 0.08)
    ),
    # Over the shoulders and the back of the neck, a bit of a mane
    ([(0.05, -0.2, 0.54), (0.079, -0.172, 0.5), (0.086, -0.142, 0.45)], 0.03),
    ([(0.0, -0.2, 0.585), (0.0, -0.165, 0.545), (0.0, -0.12, 0.515)], 0.034),
    # What she sits on
    ([(0.05, 0.285, 0.45), (0.055, 0.318, 0.41), (0.048, 0.328, 0.36)], 0.028),
    ([(0.066, 0.27, 0.37), (0.067, 0.296, 0.335), (0.06, 0.3, 0.29)], 0.026),
    ([(0.016, 0.292, 0.43), (0.018, 0.322, 0.385), (0.015, 0.324, 0.335)], 0.026),
]


def body(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = ellipsoid(points, (0, -0.15, 0.4), (0.097, 0.155, 0.118))
    solid = join(solid, ellipsoid(points, (0, 0.05, 0.415), (0.085, 0.2, 0.09)), 0.07)
    solid = join(solid, ellipsoid(points, (0, 0.205, 0.415), (0.092, 0.105, 0.1)), 0.06)
    solid = join(solid, capsule(points, (0, -0.19, 0.45), (0, -0.305, 0.585), 0.092, 0.07), 0.06)
    solid = join(solid, ellipsoid(side, (0.06, -0.185, 0.38), (0.048, 0.072, 0.09)), 0.04)
    solid = join(solid, ellipsoid(side, (0.056, 0.2, 0.385), (0.055, 0.088, 0.095)), 0.04)
    return grown(solid, side, [*CHEST, *FLANKS])


def coat(points: Points) -> np.ndarray:
    """So short that it is only a drawing: lines that go backwards and down."""
    x, y, z = points
    line = NOISE((x * 1.0 + z * 0.3, y * 0.22, z * 0.55 + y * 0.2), 0.016, 2)
    return 0.0028 * line


CHEEKS = [
    ([(0.05, -0.375, 0.655), (0.078, -0.352, 0.63), (0.087, -0.328, 0.592)], 0.028),
    ([(0.048, -0.39, 0.625), (0.066, -0.364, 0.592), (0.067, -0.342, 0.556)], 0.026),
    ([(0.024, -0.4, 0.605), (0.034, -0.378, 0.574), (0.032, -0.36, 0.542)], 0.024),
]
CROWN = [
    ([(0.0, -0.355, 0.738), (0.004, -0.39, 0.7535), (0.009, -0.428, 0.744)], 0.0125),
    ([(-0.02, -0.345, 0.736), (-0.024, -0.375, 0.75), (-0.026, -0.41, 0.741)], 0.0115),
    ([(0.02, -0.34, 0.736), (0.03, -0.37, 0.748), (0.037, -0.404, 0.738)], 0.0115),
]


def skull(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = ellipsoid(points, (0, -0.36, 0.672), (0.086, 0.086, 0.078))
    solid = join(solid, ellipsoid(side, (0.044, -0.382, 0.634), (0.04, 0.054, 0.04)), 0.035)
    # A short muzzle, with a step between it and the forehead
    solid = join(solid, capsule(points, (0, -0.42, 0.643), (0, -0.487, 0.637), 0.046, 0.034), 0.022)
    solid = join(solid, ellipsoid(side, (0.0185, -0.482, 0.624), (0.0215, 0.03, 0.0185)), 0.012)
    solid = join(solid, ellipsoid(side, (0.03, -0.425, 0.707), (0.026, 0.02, 0.013)), 0.02)
    socket = ellipsoid(side, (0.039, -0.452, 0.684), (0.018, 0.015, 0.0165))
    solid = carve(solid, socket, 0.012)
    # She laughs: the mouth is open, and under it there is a jaw
    gap = np.abs(points[2] - 0.6065 - (points[1] + 0.48) * 0.16) - 0.006
    solid = np.maximum(solid, -np.maximum(gap, points[1] + 0.425))
    jaw = capsule(points, (0, -0.4, 0.606), (0, -0.473, 0.592), 0.03, 0.0195)
    solid = join(solid, jaw, 0.006)
    return grown(grown(solid, side, CHEEKS), points, CROWN, 0.012)


def face_coat(points: Points) -> np.ndarray:
    """Nothing until the eyes, and from there backwards, the same lines."""
    return coat(points) * np.clip((points[1] + 0.42) / 0.04, 0.12, 1)


def leaf(points: Points, one: Place, other: Place, first: float, last: float) -> np.ndarray:
    """A bone that is wide and thin: what is seen of it, from outside, is its width."""
    along = np.subtract(other, one)
    thin = np.cross(along, (0, 1, 0))
    thin = thin / np.linalg.norm(thin)
    away = sum((axis - start) * way for axis, start, way in zip(points, one, thin, strict=True))
    flat = tuple(axis + away * way * 1.7 for axis, way in zip(points, thin, strict=True))
    return capsule(flat, one, other, first, last)


def ear(points: Points) -> np.ndarray:
    """It hangs next to the cheek, wide in its middle, and ends in a few hairs."""
    root, middle, tip = (0.064, -0.345, 0.737), (0.102, -0.359, 0.692), (0.121, -0.379, 0.618)
    solid = leaf(points, root, middle, 0.028, 0.041)
    solid = join(solid, leaf(points, middle, tip, 0.041, 0.02), 0.03)
    hairs = [
        ([(0.116, -0.384, 0.64), (0.121, -0.394, 0.61), (0.122, -0.398, 0.585)], 0.013),
        ([(0.116, -0.367, 0.64), (0.122, -0.37, 0.606), (0.122, -0.368, 0.578)], 0.013),
    ]
    return grown(solid, points, hairs, 0.008)


def plume(points: Points) -> np.ndarray:
    """It goes up and over her back, and opens as a fan."""
    spots = [TAIL, (0, 0.352, 0.53), (0, 0.375, 0.615), (0, 0.345, 0.69), (0, 0.285, 0.722)]
    solid = _chain(points, spots, (0.03, 0.03, 0.034, 0.03, 0.014), 0.025)
    locks = []
    for step in range(9):
        part = step / 8
        turn = 0.35 + part * 2.75
        root = (0, 0.3 + 0.072 * math.sin(turn), 0.615 - 0.1 * math.cos(turn))
        out = (0, math.sin(turn + 0.35), -math.cos(turn + 0.35))
        long = 0.062 + 0.03 * math.sin(part * math.pi)
        for aside in (-1, 1) if step % 2 else (0,):
            middle = tuple(a + b * long * 0.55 for a, b in zip(root, out, strict=True))
            tip = tuple(a + b * long for a, b in zip(root, out, strict=True))
            droops = (0, 0.004, -0.014)
            locks.append(
                (
                    [
                        (aside * 0.012, root[1], root[2]),
                        (aside * 0.03, middle[1], middle[2]),
                        (aside * 0.034, tip[1] + droops[1], tip[2] + droops[2]),
                    ],
                    0.027,
                )
            )
    return grown(solid, points, locks, 0.012)


ELBOW = [
    ([(0.07, -0.16, 0.27), (0.072, -0.128, 0.24), (0.07, -0.116, 0.195)], 0.022),
    ([(0.07, -0.158, 0.225), (0.071, -0.138, 0.19), (0.07, -0.134, 0.15)], 0.018),
]
BREECHES = [
    ([(0.07, 0.24, 0.33), (0.073, 0.276, 0.29), (0.07, 0.282, 0.235)], 0.028),
    ([(0.071, 0.2, 0.27), (0.074, 0.235, 0.235), (0.071, 0.243, 0.19)], 0.026),
]


def thigh(front: bool) -> Shape:
    def shape(points: Points) -> np.ndarray:
        if front:
            shoulder = (0.058, HIP["front"][1], HIP["front"][2] + 0.012)
            solid = capsule(points, shoulder, KNEE["front"], 0.05, 0.036)
            return grown(solid, points, ELBOW)
        hip = (0.06, HIP["back"][1], HIP["back"][2] + 0.01)
        solid = capsule(points, hip, KNEE["back"], 0.058, 0.041)
        solid = join(solid, ellipsoid(points, (0.062, 0.205, 0.315), (0.041, 0.066, 0.078)), 0.02)
        return grown(solid, points, BREECHES)

    return shape


def shin(front: bool) -> Shape:
    x, knee = (HIP["front"][0], KNEE["front"]) if front else (HIP["back"][0], KNEE["back"])
    bones = (
        ([knee, (x, -0.178, 0.12), (x, -0.186, 0.045)], (0.034, 0.0275, 0.0265))
        if front
        else ([knee, (x, 0.246, 0.128), (x, 0.236, 0.045)], (0.038, 0.026, 0.0255))
    )
    paw = -0.2 if front else 0.219
    heel = [([(x, paw + 0.036, 0.09), (x, paw + 0.052, 0.07), (x, paw + 0.05, 0.045)], 0.014)]

    def shape(points: Points) -> np.ndarray:
        solid = grown(_chain(points, *bones, 0.016), points, heel, 0.008)
        solid = join(solid, ellipsoid(points, (x, paw, 0.026), (0.0325, 0.041, 0.0255)), 0.014)
        # Four fingers
        for finger in range(4):
            across = (finger - 1.5) * 0.0152
            toe = (x + across, paw - 0.033 + abs(finger - 1.5) * 0.005, 0.018)
            solid = join(solid, ellipsoid(points, toe, (0.0094, 0.0145, 0.016)), 0.0035)
        return np.maximum(solid, 0.002 - points[2])

    return shape


# How it is put together -----------------------------------------------------------


def furry(
    name: str,
    shape: Shape,
    hair: Shape,
    box: tuple[Place, Place],
    step: float,
    triangles: int,
    tint: Shape | None = None,
) -> bpy.types.Object:
    thing = to_mesh(name, lambda points: shape(points) - hair(points), *box, step, triangles)
    where = points_of(thing)
    # A bit of shade in each line, and more under her
    lit = np.clip(0.86 + hair(where) * 110, 0.45, 1) * np.clip(0.8 + where[2] * 0.55, 0, 1)
    white, shade = np.asarray(WHITE), np.asarray(SHADE)
    colour = shade + (white - shade) * lit[:, None]
    if tint is not None:
        part = np.clip(tint(where), 0, 1)[:, None]
        colour = colour + (np.asarray(CREAM) - colour) * part
    return finish(thing, colour)


def mirrored(thing: bpy.types.Object, name: str) -> bpy.types.Object:
    """The same one for the other side."""
    other = thing.copy()
    other.data = thing.data.copy()
    bpy.context.scene.collection.objects.link(other)
    for point in other.data.vertices:
        point.co.x *= -1
    other.data.flip_normals()
    other.name = other.data.name = name
    return other


def collar() -> list[bpy.types.Object]:
    bpy.ops.mesh.primitive_torus_add(
        location=COLLAR,
        rotation=(math.radians(54), 0, 0),
        major_radius=0.094,
        minor_radius=0.0135,
        major_segments=22,
        minor_segments=6,
    )
    ring = bpy.context.object
    # A neck is deeper than it is wide
    ring.scale = (0.88, 1.04, 1)
    bpy.ops.object.transform_apply()
    return [finish(ring, RED), bead((0, -0.366, 0.459), (0.0175, 0.0065, 0.0175), GOLD, 8)]


def look() -> list[bpy.types.Object]:
    """Eyes, nose, mouth and tongue."""
    parts = [
        # Her nose, that is wet, so it shines
        bead((0, -0.5165, 0.6575), (0.0195, 0.0135, 0.0142), BLACK, 9),
        bead((0.0055, -0.5285, 0.6635), (0.0042, 0.002, 0.0028), ink("#8d8a88"), 5),
        # The tongue goes out to one side
        thread(
            "tongue",
            [
                (0.004, -0.44, 0.608),
                (0.006, -0.484, 0.604),
                (0.009, -0.501, 0.591),
                (0.01, -0.504, 0.571),
            ],
            0.0105,
            PINK,
            150,
        ),
    ]
    for side in SIDES:
        x, y, z = reach(skull, (side * 0.039, -0.6, 0.684), (0, 1, 0), 0.4)
        parts += [
            bead((x, y + 0.004, z), (0.0168, 0.013, 0.018), BROWN, 9),
            bead((x - side * 0.001, y - 0.0032, z), (0.0122, 0.0075, 0.0134), BLACK, 8),
            bead((x + 0.004, y - 0.0102, z + 0.0056), (0.004, 0.002, 0.0042), (1, 1, 1), 5),
            bead((x - 0.004, y - 0.0098, z - 0.0052), (0.002, 0.0012, 0.002), (1, 1, 1), 4),
        ]
        lid = [
            (x + across * 0.0185, y - 0.0015 + across**2 * 0.006, z + 0.0145 - across**2 * 0.0125)
            for across in np.linspace(-1, 1, 7)
        ]
        parts.append(thread("lid", lid, 0.0028, ink("#3b2a22"), 60))
    # What is seen between her lips
    parts.append(bead((0, -0.447, 0.6085), (0.027, 0.05, 0.0068), ink("#5a2a2a"), 8))
    return parts


def copita() -> list[bpy.types.Object]:
    trunk = furry("trunk", body, coat, ((-0.17, -0.4, 0.22), (0.17, 0.37, 0.69)), 0.0058, 3000)
    head = furry(
        "head", skull, face_coat, ((-0.13, -0.56, 0.51), (0.13, -0.24, 0.81)), 0.0042, 2600
    )
    fan = furry("fan", plume, coat, ((-0.09, 0.18, 0.4), (0.09, 0.5, 0.84)), 0.0058, 1000)
    left = furry(
        "ear",
        ear,
        coat,
        ((0.02, -0.45, 0.55), (0.18, -0.28, 0.79)),
        0.0042,
        460,
        tint=lambda points: (0.74 - points[2]) / 0.09 * 0.8,
    )
    # An ear hangs from her head: its pivot is where it is born
    parts = [
        together("move_body", (0, 0, 0.4), [trunk, *collar()]),
        together("move_head", NECK, [head, *look()]),
        together("move_tail", TAIL, [fan]),
        together("move_ear-right", (-EAR[0], EAR[1], EAR[2]), [mirrored(left, "other")]),
        together("move_ear-left", EAR, [left]),
    ]
    for front in (True, False):
        where = "front" if front else "back"
        y = HIP[where][1]
        for piece, shape, hair, pivot, box, triangles in (
            (
                "leg",
                thigh(front),
                coat,
                HIP[where],
                ((0.0, y - 0.13, 0.16), (0.16, y + 0.13, 0.45)),
                360,
            ),
            (
                "shin",
                shin(front),
                coat,
                KNEE[where],
                ((0.0, y - 0.13, -0.01), (0.16, y + 0.13, 0.28)),
                520,
            ),
        ):
            one = furry(piece, shape, hair, box, 0.005, triangles)
            other = mirrored(one, "other")
            x, south, up = pivot
            parts += [
                together(f"move_{piece}-{where}-left", pivot, [one]),
                together(f"move_{piece}-{where}-right", (-x, south, up), [other]),
            ]
    return parts


if __name__ == "__main__":
    new_scene()
    export("copita", copita())
