"""Copita: white, medium size, and always running. Each part that moves is an object of its own.

Usage: blender --background --python art/pieces/copita.py
"""

import math
import sys
from collections.abc import Callable
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import bead, export, finish, new_scene, points_of, together
from lib.solid import Noise, Points, capsule, ellipsoid, join, to_mesh

WHITE = np.array((0.86, 0.83, 0.77))
CREAM = np.array((0.66, 0.55, 0.42))
SHADE = np.array((0.34, 0.3, 0.26))
DARK = (0.012, 0.01, 0.01)
PINK = (0.62, 0.2, 0.2)
RED = (0.55, 0.03, 0.025)
GOLD = (0.8, 0.5, 0.06)


class Coat:
    """Locks of wavy hair: long along the body, narrow across it, and bent by some noise."""

    def __init__(self, seed: int, along: tuple[float, float, float]) -> None:
        self.bend, self.locks = Noise(seed), Noise(seed + 1)
        self.along = along

    def __call__(self, points: Points) -> np.ndarray:
        bent = [axis + 0.035 * self.bend(points, 0.16, 2) for axis in points]
        stretched = tuple(axis / size for axis, size in zip(bent, self.along, strict=True))
        # The absolute value leaves sharp partings between round locks
        return 1 - 2 * np.abs(self.locks(stretched, 1, 2))


def body(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, -0.13, 0.4), (0.108, 0.19, 0.128))
    solid = join(solid, ellipsoid(points, (0, 0.08, 0.415), (0.092, 0.19, 0.1)), 0.06)
    solid = join(solid, ellipsoid(points, (0, 0.215, 0.405), (0.102, 0.12, 0.118)), 0.06)
    solid = join(solid, ellipsoid(points, (0, -0.265, 0.4), (0.078, 0.075, 0.12)), 0.05)
    neck = capsule(points, (0, -0.22, 0.45), (0, -0.33, 0.585), 0.074)
    solid = join(solid, neck, 0.06)
    for side in (-1, 1):
        solid = join(solid, ellipsoid(points, (side * 0.072, -0.2, 0.34), (0.05, 0.07, 0.11)), 0.04)
        solid = join(
            solid, ellipsoid(points, (side * 0.07, 0.215, 0.34), (0.052, 0.095, 0.115)), 0.04
        )
    return solid


def head(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, -0.375, 0.655), (0.08, 0.09, 0.076))
    solid = join(solid, ellipsoid(points, (0, -0.48, 0.628), (0.041, 0.066, 0.036)), 0.03)
    solid = join(solid, ellipsoid(points, (0, -0.39, 0.712), (0.06, 0.062, 0.034)), 0.03)
    for side in (-1, 1):
        solid = join(
            solid, ellipsoid(points, (side * 0.046, -0.4, 0.622), (0.04, 0.055, 0.045)), 0.03
        )
        ear = capsule(
            points, (side * 0.07, -0.352, 0.7), (side * 0.108, -0.362, 0.585), 0.026, 0.044
        )
        solid = np.minimum(solid, ear)
    return solid


def tail(points: Points) -> np.ndarray:
    curl = [(0, 0.3, 0.47), (0, 0.375, 0.53), (0, 0.4, 0.61), (0, 0.365, 0.675)]
    thick = (0.034, 0.055, 0.066, 0.042)
    solid = np.full_like(points[0], 1.0)
    for start, end, first, last in zip(curl, curl[1:], thick, thick[1:], strict=False):
        solid = join(solid, capsule(points, start, end, first, last), 0.02)
    return solid


def leg(side: int, front: bool) -> Callable[[Points], np.ndarray]:
    x = side * 0.074
    bones = (
        [(x, -0.2, 0.33), (x, -0.195, 0.18), (x, -0.2, 0.045)]
        if front
        else [(x, 0.22, 0.33), (x, 0.185, 0.2), (x, 0.262, 0.115), (x, 0.245, 0.04)]
    )
    thick = (0.05, 0.036, 0.03) if front else (0.062, 0.043, 0.029, 0.028)

    def distance(points: Points) -> np.ndarray:
        solid = np.full_like(points[0], 1.0)
        for start, end, first, last in zip(bones, bones[1:], thick, thick[1:], strict=False):
            solid = join(solid, capsule(points, start, end, first, last), 0.02)
        paw = (x, bones[-1][1] - 0.018, 0.026)
        return join(solid, ellipsoid(points, paw, (0.034, 0.046, 0.026)), 0.015)

    return distance


def furry(
    name: str,
    shape: Callable[[Points], np.ndarray],
    coat: Coat,
    low: tuple[float, float, float],
    high: tuple[float, float, float],
    triangles: int,
    depth: float = 0.024,
    cream: Callable[[Points], np.ndarray] | None = None,
    bald: Callable[[Points], np.ndarray] | None = None,
) -> bpy.types.Object:
    def grown(points: Points) -> np.ndarray:
        hair = depth * coat(points)
        return shape(points) - (hair * (1 - np.clip(bald(points), 0, 1)) if bald else hair)

    thing = to_mesh(name, grown, low, high, 0.0085, triangles)
    points = points_of(thing)
    locks = np.clip(0.5 + 0.5 * coat(points), 0, 1)[:, None]
    colour = SHADE + (WHITE - SHADE) * locks**1.1
    if cream:
        colour = colour + (CREAM - colour) * np.clip(cream(points), 0, 1)[:, None] * 0.75
    # Less light gets under the belly
    colour = colour * np.clip(0.72 + 0.7 * points[2], 0, 1)[:, None]
    return finish(thing, colour)


def collar() -> bpy.types.Object:
    bpy.ops.mesh.primitive_torus_add(
        location=(0, -0.292, 0.548),
        rotation=(math.radians(52), 0, 0),
        major_radius=0.094,
        minor_radius=0.013,
        major_segments=20,
        minor_segments=6,
    )
    thing = bpy.context.object
    bpy.ops.object.transform_apply()
    return finish(thing, RED)


def on_the_ears(points: Points) -> np.ndarray:
    return (np.abs(points[0]) - 0.078) / 0.02


def round_the_eyes(points: Points) -> np.ndarray:
    """Short hair on the face, or it would cover what makes her look at you."""
    return (-0.4 - points[1]) / 0.04


def copita() -> list[bpy.types.Object]:
    trunk = furry(
        "trunk", body, Coat(5, (0.055, 0.1, 0.085)), (-0.2, -0.46, 0.16), (0.2, 0.4, 0.72), 2400
    )
    face = [
        furry(
            "face",
            head,
            Coat(9, (0.045, 0.055, 0.075)),
            (-0.18, -0.6, 0.5),
            (0.18, -0.24, 0.8),
            1700,
            depth=0.012,
            cream=on_the_ears,
            bald=round_the_eyes,
        ),
        bead((0, -0.549, 0.642), (0.02, 0.014, 0.0145), DARK),
        bead((0, -0.532, 0.596), (0.016, 0.022, 0.006), PINK),
    ]
    for side in (-1, 1):
        face.append(bead((side * 0.034, -0.461, 0.674), (0.0135, 0.0115, 0.0145), DARK))
        face.append(bead((side * 0.031, -0.472, 0.679), (0.0034,) * 3, (1, 1, 1), 4))
    plume = furry(
        "plume", tail, Coat(13, (0.045, 0.045, 0.07)), (-0.12, 0.2, 0.38), (0.12, 0.54, 0.8), 640
    )
    parts = [
        together(
            "move_body",
            (0, 0, 0.4),
            [trunk, collar(), bead((0, -0.368, 0.482), (0.015, 0.007, 0.015), GOLD, 6)],
        ),
        together("move_head", (0, -0.31, 0.58), face),
        together("move_tail", (0, 0.31, 0.47), [plume]),
    ]
    for front in (True, False):
        for side in (-1, 1):
            name = f"move_leg-{'front' if front else 'back'}-{'left' if side < 0 else 'right'}"
            y = -0.2 if front else 0.22
            limb = furry(
                name,
                leg(side, front),
                Coat(17, (0.05, 0.05, 0.075)),
                (side * 0.074 - 0.11, y - 0.13, -0.03),
                (side * 0.074 + 0.11, y + 0.15, 0.44),
                360,
                depth=0.013,
            )
            parts.append(together(name, (side * 0.074, y, 0.33), [limb]))
    return parts


new_scene()
export("copita", copita())
