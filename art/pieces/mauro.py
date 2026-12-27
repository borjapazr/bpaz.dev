"""Mauro, the brother, with a cap back to front and a shirt for playing. And his ball.

He has the joints of Borja, in the same places: the website moves both with the same code, see
`apps/web/src/world/scene/figure.ts`. He is modelled standing, with his arms down.

Usage: blender --background --python art/pieces/mauro.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import bead, export, finish, new_scene, points_of, together
from lib.solid import Points, capsule, ellipsoid, join, to_mesh
from lib.somebody import (
    DARK,
    NECK,
    SIDES,
    SKIN,
    WHITE,
    arm,
    back_of_hair,
    chest,
    eyes,
    hem,
    mix,
    neck,
    on_front,
    reach,
    skin_of_face,
    smile,
    stripe,
    thread,
)
from lib.works import Works, ink

YELLOW, COBALT, COBALT_DARK = ink("#ffcd2e"), ink("#15389b"), ink("#0c2061")
HAIR = ink("#3a2318")
ORANGE = ink("#d9651f")


def crown(points: Points) -> np.ndarray:
    """Back to front: the strap crosses the forehead."""
    solid = ellipsoid(points, (0, 0.006, 0.806), (0.1, 0.106, 0.112))
    solid = np.maximum(solid, 0.832 - points[2] - points[1] * 0.12)
    return np.maximum(solid, -ellipsoid(points, (0, -0.1, 0.838), (0.036, 0.05, 0.022)))


def peak(points: Points) -> np.ndarray:
    """It keeps the sun off his neck."""
    lifted = (points[0], points[1], points[2] + (points[0] / 0.076) ** 2 * 0.012)
    solid = ellipsoid(lifted, (0, 0.112, 0.828), (0.078, 0.092, 0.0075))
    return np.maximum(solid, 0.075 - points[1])


def head() -> bpy.types.Object:
    top = to_mesh("cap", crown, (-0.13, -0.13, 0.8), (0.13, 0.13, 0.94), 0.0055, 760)
    behind = to_mesh("peak", peak, (-0.1, 0.05, 0.79), (0.1, 0.23, 0.86), 0.004, 260)

    def seam(turn: float) -> bpy.types.Object:
        spots = [
            (
                math.sin(turn) * 0.1008 * math.cos(up),
                0.006 - math.cos(turn) * 0.1068 * math.cos(up),
                0.806 + 0.1128 * math.sin(up),
            )
            for up in np.linspace(0.34, 1.5, 7)
        ]
        return thread("seam", spots, 0.0016, COBALT_DARK, 60)

    parts = [
        skin_of_face(),
        back_of_hair(HAIR),
        finish(top, COBALT),
        finish(behind, YELLOW),
        bead((0, 0.006, 0.919), (0.01, 0.01, 0.005), YELLOW, 6),
        smile(),
        *(seam(math.pi / 6 + step * math.pi / 3) for step in range(6)),
        # One eyebrow up: he has just had an idea
        *eyes(HAIR, (0.824, 0.8315)),
    ]
    return together("move_head", NECK, parts)


def cloth(points: Points) -> np.ndarray:
    solid = np.maximum(chest(points), 0.352 - points[2])
    return np.maximum(solid, -ellipsoid(points, (0, -0.028, 0.672), (0.05, 0.07, 0.05)))


def shirt() -> bpy.types.Object:
    body = to_mesh("body", cloth, (-0.18, -0.12, 0.33), (0.18, 0.12, 0.68), 0.0075, 1400)
    letter = [(-0.032, 0.47), (-0.032, 0.545), (0, 0.5), (0.032, 0.545), (0.032, 0.47)]
    fine = [
        (one[0] + (other[0] - one[0]) * part / 3, one[1] + (other[1] - one[1]) * part / 3)
        for one, other in pairwise(letter)
        for part in range(3)
    ] + [letter[-1]]
    collar = []
    for step in range(17):
        a = step / 16 * math.tau
        x, y = 0.044 * math.cos(a), -0.016 + 0.044 * math.sin(a)
        collar.append(tuple(reach(cloth, (x, y, 0.8), (0, 0, -1))))
    parts = [
        finish(body, YELLOW),
        finish(to_mesh("neck", neck, (-0.12, -0.07, 0.55), (0.12, 0.07, 0.68), 0.008, 260), SKIN),
        thread("letter", on_front(cloth, fine), 0.0058, COBALT, 340),
        thread("hem", hem(cloth, (0, 0), 0.36), 0.0055, COBALT, 260),
        thread("collar", collar, 0.0055, COBALT, 220),
    ]
    return together("move_shirt", (0, 0, 0), parts)


def shorts(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, 0.002, 0.395), (0.108, 0.08, 0.055))
    for side in SIDES:
        start, end = (side * 0.054, 0.002, 0.38), (side * 0.057, 0.002, 0.22)
        solid = join(solid, capsule(points, start, end, 0.054, 0.056), 0.012)
    return np.maximum(solid, 0.212 - points[2])


def leg(side: int) -> list[bpy.types.Object]:
    x = side * 0.057
    middle = (side * 0.058, 0.002)

    def one(points: Points) -> np.ndarray:
        """His shorts, on this side only: from here on the other leg is not there."""
        return capsule(points, (side * 0.054, 0.002, 0.38), (x, 0.002, 0.22), 0.054, 0.056)

    def shin(points: Points) -> np.ndarray:
        solid = capsule(points, (side * 0.056, 0, 0.25), (x, 0.004, 0.06), 0.033, 0.026)
        return join(
            solid, ellipsoid(points, (side * 0.056, 0.01, 0.15), (0.031, 0.034, 0.05)), 0.02
        )

    def shoe(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (*middle, 0.045), (0.036, 0.046, 0.04))
        toe = ellipsoid(points, (middle[0], -0.038, 0.034), (0.04, 0.062, 0.029))
        return np.maximum(join(solid, toe, 0.02), 0.012 - points[2])

    def sole(points: Points) -> np.ndarray:
        flat = ellipsoid(points, (middle[0], -0.022, 0.014), (0.043, 0.082, 0.03))
        return np.maximum(np.maximum(flat, points[2] - 0.02), 0.004 - points[2])

    low, high = (min(x, 0) - 0.06, -0.13, 0.0), (max(x, 0) + 0.06, 0.09, 0.3)
    stripe = [
        tuple(reach(one, (side * 0.3, 0.002, z), (-side, 0, 0))) for z in (0.4, 0.34, 0.28, 0.225)
    ]
    sock = [(x, 0.004, 0.06), (x, 0.005, 0.105)]
    return [
        finish(to_mesh("shin", shin, low, high, 0.007, 300), SKIN),
        thread("sock", sock, 0.0315, WHITE, 160),
        finish(to_mesh("shoe", shoe, low, high, 0.006, 360), WHITE),
        finish(to_mesh("sole", sole, low, high, 0.004, 200), YELLOW),
        thread("stripe", stripe, 0.0075, YELLOW, 120),
        thread("hem", hem(one, middle, 0.222), 0.005, YELLOW, 200),
    ]


def legs() -> bpy.types.Object:
    """Wide shorts, bare shins, socks and white shoes. They bend at 0.4 and at 0.2."""
    cloths = to_mesh("shorts", shorts, (-0.14, -0.1, 0.18), (0.14, 0.1, 0.46), 0.0075, 1000)
    return together("move_body", (0, 0, 0), [finish(cloths, COBALT), *leg(-1), *leg(1)])


def ball() -> bpy.types.Object:
    """Orange, with its black lines and a skin that has seen a lot of cement."""
    radius = 0.085
    solid = to_mesh(
        "skin",
        lambda p: ellipsoid(p, (0, 0, 0), (radius, radius, radius)),
        (-0.1, -0.1, -0.1),
        (0.1, 0.1, 0.1),
        0.0052,
        2200,
    )
    x, y, z = (axis / radius for axis in points_of(solid))
    lines = np.maximum.reduce([stripe(x, 0, 0.03, 0.02), stripe(y, 0, 0.03, 0.02)])
    curve = np.abs(np.hypot(z, y * 0.55) - 0.62) * (np.abs(x) > 0.2)
    lines = np.maximum(lines, stripe(np.where(np.abs(x) > 0.2, curve, 1), 0, 0.03, 0.02))
    return together("move_ball", (0, 0, 0), [finish(solid, mix(ORANGE, DARK, lines))])


def horns() -> bpy.types.Object:
    """Two fingers in the air. They go behind the head of whoever is not looking."""

    def two(points: Points) -> np.ndarray:
        fist = ellipsoid(points, (0, 0, -0.012), (0.03, 0.021, 0.026))
        for side in SIDES:
            finger = capsule(points, (side * 0.011, 0, 0), (side * 0.026, 0, 0.062), 0.0088, 0.0075)
            fist = join(fist, finger, 0.005)
        return fist

    hand = to_mesh("two", two, (-0.05, -0.04, -0.05), (0.05, 0.04, 0.08), 0.004, 420)
    return together("move_horns", (0, 0, 0), [finish(hand, SKIN)])


def hilt() -> bpy.types.Object:
    """A piece of pipe from the shed, with some tape. What comes out of it is light."""
    works = Works(3)
    works.post((0, -0.055, 0), 0.11, 0.0135, ink("#aeb6bb"), sides=10)
    for up in range(4):
        works.post((0, -0.048 + up * 0.014, 0), 0.007, 0.0155, ink("#23262a"), sides=10)
    works.post((0, 0.046, 0), 0.012, 0.0175, ink("#8a9298"), sides=10)
    works.box((0, 0.022, 0.015), (0.008, 0.014, 0.008), ink("#d8463a"))
    return works.to_object("move_hilt")


if __name__ == "__main__":
    new_scene()
    everything = [head(), shirt(), legs(), *arm(-1, band=WHITE), *arm(1), ball(), horns(), hilt()]
    export("mauro", everything)
