"""Copita: white, medium size, and always running. Each part that moves is an object of its own.

Her coat is made of tufts that lie one over another, as tiles do: longer on the chest, the thighs
and the tail, and nearly flat on the face, or it would cover what makes her look at you.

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
EAR = (0.055, -0.352, 0.722)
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


def tufts(along: np.ndarray, across: np.ndarray, long: float, wide: float) -> np.ndarray:
    """From 0, where a tuft is born, to 1, at its tip. `along` grows as the hair does."""
    row = np.floor(along / long)
    side = across / wide + 0.5 * (row % 2)
    # Each one ends in a point: its middle goes farther than its sides
    point = np.abs(side % 1 * 2 - 1)
    return (along / long + 0.55 * point) % 1


# What she is made of ------------------------------------------------------------


def body(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = ellipsoid(points, (0, -0.15, 0.395), (0.096, 0.155, 0.122))
    solid = join(solid, ellipsoid(points, (0, 0.05, 0.42), (0.08, 0.19, 0.085)), 0.06)
    solid = join(solid, ellipsoid(points, (0, 0.2, 0.415), (0.088, 0.105, 0.098)), 0.05)
    solid = join(solid, capsule(points, (0, -0.2, 0.44), (0, -0.315, 0.6), 0.08, 0.06), 0.05)
    # What she is proud of
    solid = join(solid, ellipsoid(points, (0, -0.275, 0.43), (0.066, 0.06, 0.105)), 0.04)
    solid = join(solid, ellipsoid(side, (0.066, -0.185, 0.37), (0.042, 0.066, 0.09)), 0.03)
    return join(solid, ellipsoid(side, (0.06, 0.195, 0.375), (0.052, 0.085, 0.095)), 0.03)


def coat(points: Points) -> np.ndarray:
    """How thick it is at each point: it falls backwards and down."""
    x, y, z = points
    bent = 0.03 * NOISE(points, 0.12, 2)
    turn = np.arctan2(x, z - 0.36) * 0.1
    on_back = tufts(y * 0.8 - z * 0.5 + bent, turn + bent, 0.062, 0.05)
    on_chest = tufts(-z + bent, x + bent * 0.6, 0.055, 0.042)
    chest = np.clip((-0.2 - y) / 0.05, 0, 1)
    low = np.clip((0.42 - z) / 0.12, 0, 1)
    long = 0.007 + 0.009 * chest + 0.007 * low
    # Flat under the collar
    collar = np.abs((y - COLLAR[1]) * -0.58 + (z - COLLAR[2]) * 0.81)
    long = long * np.clip(collar / 0.035, 0.1, 1)
    return long * (on_back * (1 - chest) + on_chest * chest) ** 1.4


def skull(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = ellipsoid(points, (0, -0.365, 0.668), (0.076, 0.08, 0.07))
    solid = join(solid, ellipsoid(side, (0.04, -0.385, 0.632), (0.038, 0.052, 0.038)), 0.03)
    # The muzzle, with a step between it and the forehead
    solid = join(
        solid, capsule(points, (0, -0.42, 0.642), (0, -0.503, 0.636), 0.041, 0.0285), 0.022
    )
    solid = join(solid, ellipsoid(side, (0.017, -0.492, 0.624), (0.019, 0.03, 0.0165)), 0.012)
    solid = join(solid, ellipsoid(side, (0.029, -0.42, 0.7), (0.023, 0.02, 0.014)), 0.02)
    solid = join(solid, ellipsoid(points, (0, -0.345, 0.728), (0.04, 0.05, 0.022)), 0.03)
    socket = ellipsoid(side, (0.036, -0.449, 0.68), (0.017, 0.016, 0.015))
    solid = carve(solid, socket, 0.012)
    # She laughs: the mouth is open, and under it there is a jaw
    gap = np.maximum(
        np.abs(points[2] - 0.6085 - (points[1] + 0.5) * 0.12) - 0.0055, points[1] + 0.432
    )
    solid = np.maximum(solid, -gap)
    jaw = capsule(points, (0, -0.4, 0.606), (0, -0.487, 0.5945), 0.028, 0.0175)
    return join(solid, jaw, 0.006)


def face_coat(points: Points) -> np.ndarray:
    """Flat until the eyes, and from there backwards it opens on the cheeks."""
    x, y, z = points
    bent = 0.02 * NOISE(points, 0.09, 2)
    behind = np.clip((y + 0.42) / 0.05, 0, 1)
    lies = tufts(y + (0.7 - z) * 0.7 + bent, np.arctan2(x, z - 0.6) * 0.07 + bent, 0.05, 0.04)
    crown = np.clip((z - 0.715) / 0.02, 0, 1) * np.clip(1 - np.abs(x) / 0.05, 0, 1)
    return 0.012 * behind * lies**1.4 + 0.009 * crown * tufts(y + bent, x, 0.034, 0.03)


def leaf(points: Points, one: Place, other: Place, first: float, last: float) -> np.ndarray:
    """A bone that is wide and thin: what is seen of it, from outside, is its width."""
    along = np.subtract(other, one)
    thin = np.cross(along, (0, 1, 0))
    thin = thin / np.linalg.norm(thin)
    away = sum((axis - start) * way for axis, start, way in zip(points, one, thin, strict=True))
    flat = tuple(axis + away * way * 1.9 for axis, way in zip(points, thin, strict=True))
    return capsule(flat, one, other, first, last)


def ear(points: Points) -> np.ndarray:
    """It hangs next to the cheek, wide in its middle."""
    root, middle, tip = (0.056, -0.35, 0.724), (0.096, -0.364, 0.688), (0.107, -0.386, 0.618)
    solid = leaf(points, root, middle, 0.024, 0.036)
    return join(solid, leaf(points, middle, tip, 0.036, 0.014), 0.022)


def plume(points: Points) -> np.ndarray:
    spots = [TAIL, (0, 0.36, 0.525), (0, 0.4, 0.61), (0, 0.375, 0.695), (0, 0.315, 0.735)]
    return _chain(points, spots, (0.03, 0.036, 0.05, 0.042, 0.012), 0.025)


def plume_coat(points: Points) -> np.ndarray:
    """It opens as a fan, away from her back."""
    x, y, z = points
    bent = 0.02 * NOISE(points, 0.08, 2)
    along = np.arctan2(z - 0.6, 0.3 - y) * -0.13
    return 0.02 * tufts(along + bent, x + bent, 0.055, 0.036) ** 1.3


def thigh(front: bool) -> Shape:
    hip, knee = (HIP["front"], KNEE["front"]) if front else (HIP["back"], KNEE["back"])

    def shape(points: Points) -> np.ndarray:
        if front:
            return capsule(points, hip, knee, 0.046, 0.03)
        solid = capsule(points, hip, knee, 0.056, 0.036)
        return join(solid, ellipsoid(points, (0.068, 0.205, 0.31), (0.038, 0.062, 0.075)), 0.02)

    return shape


def shin(front: bool) -> Shape:
    x, knee = (HIP["front"][0], KNEE["front"]) if front else (HIP["back"][0], KNEE["back"])
    bones = (
        ([knee, (x, -0.178, 0.12), (x, -0.186, 0.045)], (0.0285, 0.0225, 0.022))
        if front
        else ([knee, (x, 0.246, 0.128), (x, 0.236, 0.045)], (0.033, 0.0215, 0.0205))
    )
    paw = -0.2 if front else 0.219

    def shape(points: Points) -> np.ndarray:
        solid = _chain(points, *bones, 0.014)
        solid = join(solid, ellipsoid(points, (x, paw, 0.024), (0.0285, 0.038, 0.0235)), 0.014)
        # Four fingers
        for finger in range(4):
            across = (finger - 1.5) * 0.0135
            toe = (x + across, paw - 0.031 + abs(finger - 1.5) * 0.005, 0.0165)
            solid = join(solid, ellipsoid(points, toe, (0.0085, 0.0135, 0.0145)), 0.004)
        return np.maximum(solid, 0.002 - points[2])

    return shape


def leg_coat(points: Points) -> np.ndarray:
    """Longer behind, as feathers, and nothing on the paws."""
    x, y, z = points
    bent = 0.02 * NOISE(points, 0.07, 2)
    front = y < 0
    behind = np.clip((y - np.where(front, -0.18, 0.2)) / 0.03, 0, 1)
    long = (0.0015 + 0.014 * behind) * np.clip((z - 0.07) / 0.05, 0, 1)
    return long * tufts(-z + bent, x + y * 0.5 + bent, 0.05, 0.032) ** 1.4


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
    # Under each tip there is some shade, and under the belly a bit more
    thick = hair(where)
    lit = np.clip(0.35 + thick / max(1e-6, float(thick.max())) * 0.9, 0, 1)
    lit = np.where(thick < 0.0015, 1, lit) * np.clip(0.8 + where[2] * 0.6, 0, 1)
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
        major_radius=0.084,
        minor_radius=0.0135,
        major_segments=22,
        minor_segments=6,
    )
    ring = bpy.context.object
    # A neck is deeper than it is wide
    ring.scale = (0.88, 1.04, 1)
    bpy.ops.object.transform_apply()
    return [finish(ring, RED), bead((0, -0.358, 0.466), (0.0165, 0.0065, 0.0165), GOLD, 8)]


def look() -> list[bpy.types.Object]:
    """Eyes, nose, mouth and tongue."""
    parts = [
        # Her nose, that is wet, so it shines
        bead((0, -0.53, 0.65), (0.0175, 0.0125, 0.0128), BLACK, 9),
        bead((0.0055, -0.5405, 0.6555), (0.0042, 0.002, 0.0028), ink("#8d8a88"), 5),
        # The tongue goes out to one side
        thread(
            "tongue",
            [
                (0.004, -0.455, 0.607),
                (0.006, -0.497, 0.606),
                (0.009, -0.513, 0.594),
                (0.01, -0.516, 0.575),
            ],
            0.0105,
            PINK,
            150,
        ),
    ]
    for side in SIDES:
        x, y, z = reach(skull, (side * 0.036, -0.6, 0.679), (0, 1, 0), 0.4)
        parts += [
            bead((x, y + 0.004, z), (0.0148, 0.0115, 0.0158), BROWN, 9),
            bead((x - side * 0.001, y - 0.0032, z), (0.0102, 0.0062, 0.0112), BLACK, 8),
            bead((x + 0.0035, y - 0.0088, z + 0.005), (0.0034, 0.0018, 0.0036), (1, 1, 1), 5),
            bead((x - 0.0035, y - 0.0084, z - 0.0045), (0.0017, 0.001, 0.0017), (1, 1, 1), 4),
        ]
        lid = [
            (x + across * 0.0165, y - 0.0015 + across**2 * 0.006, z + 0.0125 - across**2 * 0.011)
            for across in np.linspace(-1, 1, 7)
        ]
        parts.append(thread("lid", lid, 0.0028, ink("#3b2a22"), 60))
    # What is seen between her lips
    parts.append(bead((0, -0.462, 0.6095), (0.0245, 0.05, 0.0062), ink("#5a2a2a"), 8))
    return parts


def copita() -> list[bpy.types.Object]:
    trunk = furry("trunk", body, coat, ((-0.17, -0.4, 0.22), (0.17, 0.36, 0.68)), 0.0062, 3000)
    head = furry(
        "head", skull, face_coat, ((-0.12, -0.56, 0.54), (0.12, -0.24, 0.79)), 0.0042, 2600
    )
    fan = furry("fan", plume, plume_coat, ((-0.1, 0.22, 0.4), (0.1, 0.5, 0.8)), 0.0062, 800)
    left = furry(
        "ear",
        ear,
        lambda points: 0.0035 * tufts(-points[2], points[1], 0.045, 0.03),
        ((0.02, -0.45, 0.58), (0.17, -0.29, 0.78)),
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
                leg_coat,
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
