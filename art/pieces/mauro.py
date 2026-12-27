"""Mauro, the brother, with a cap back to front and a shirt for playing. And his ball.

He has the joints of Borja, in the same places: the website moves both with the same code, see
`apps/web/src/world/scene/figure.ts`. He is modelled standing, with his arms down.

Usage: blender --background --python art/pieces/mauro.py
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
from lib.solid import Points, capsule, ellipsoid, join, to_mesh
from lib.works import Works, ink

SIDES = (-1, 1)
SKIN = (0.76, 0.43, 0.3)
YELLOW, COBALT, COBALT_DARK = ink("#ffcd2e"), ink("#15389b"), ink("#0c2061")
WHITE, DARK = ink("#f3f3f0"), ink("#1c1714")
HAIR = ink("#3a2318")
ORANGE = ink("#d9651f")

# As in Borja: where each arm hangs from, and where it bends
SHOULDER, ELBOW = (0.128, 0, 0.603), (0.128, 0, 0.448)


def mix(first, second, part: np.ndarray) -> np.ndarray:
    first, second = np.asarray(first, dtype=float), np.asarray(second, dtype=float)
    return first + (second - first) * np.clip(part, 0, 1)[:, None]


def band(value: np.ndarray, middle: float, half: float, soft: float = 0.002) -> np.ndarray:
    """One inside a band and nothing outside it."""
    return np.clip((half - np.abs(value - middle)) / soft + 0.5, 0, 1)


Shape = Callable[[Points], np.ndarray]


def reach(shape: Shape, start: Place, way: Place, far: float = 0.3) -> np.ndarray:
    """Where a straight line meets the skin of a shape. What is sewn on it needs to know."""
    steps = np.linspace(0, far, 400)
    line = tuple(origin + steps * step for origin, step in zip(start, way, strict=True))
    inside = np.nonzero(shape(line) < 0)[0]
    first = steps[inside[0]] if len(inside) else far
    return np.asarray(start) + np.asarray(way) * first


def thread(name: str, spots: list, thick: float, colour, triangles: int) -> bpy.types.Object:
    """A cord that goes through some points: a seam, an eyebrow or a letter."""

    def cord(points: Points) -> np.ndarray:
        solid = capsule(points, spots[0], spots[1], thick)
        for one, other in pairwise(spots[1:]):
            solid = np.minimum(solid, capsule(points, one, other, thick))
        return solid

    low, high = np.min(spots, axis=0) - thick * 4, np.max(spots, axis=0) + thick * 4
    step = max(thick * 0.45, 0.0018)
    return finish(to_mesh(name, cord, tuple(low), tuple(high), step, triangles), colour)


def on_front(shape: Shape, spots: list[tuple[float, float]], out: float = 0.0) -> list:
    """Points given by their side and their height, laid on what looks to the front."""
    return [tuple(reach(shape, (x, -0.2, z), (0, 1, 0)) - (0, out, 0)) for x, z in spots]


def hem(shape: Shape, middle: tuple[float, float], height: float, count: int = 18) -> list:
    """The turn that a cloth takes at a height, from outside."""
    spots = []
    for step in range(count + 1):
        a = step / count * math.tau
        way = (-math.cos(a), -math.sin(a), 0)
        start = (middle[0] + math.cos(a) * 0.25, middle[1] + math.sin(a) * 0.25, height)
        spots.append(tuple(reach(shape, start, way)))
    return spots


def face(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, 0.004, 0.785), (0.088, 0.094, 0.108))
    solid = join(solid, ellipsoid(points, (0, -0.02, 0.728), (0.07, 0.07, 0.062)), 0.04)
    solid = join(solid, ellipsoid(points, (0, -0.074, 0.692), (0.024, 0.016, 0.014)), 0.02)
    for side in SIDES:
        cheek = ellipsoid(points, (side * 0.043, -0.062, 0.742), (0.03, 0.028, 0.026))
        ear = ellipsoid(points, (side * 0.091, 0.008, 0.775), (0.014, 0.02, 0.028))
        solid = join(join(solid, cheek, 0.03), ear, 0.008)
    nose = capsule(points, (0, -0.086, 0.795), (0, -0.103, 0.768), 0.009, 0.0145)
    solid = join(solid, nose, 0.012)
    return join(solid, capsule(points, (0, 0.004, 0.7), (0, 0.004, 0.63), 0.04), 0.02)


def hair(points: Points) -> np.ndarray:
    """Short, what is seen under the cap."""
    solid = ellipsoid(points, (0, 0.012, 0.79), (0.0935, 0.096, 0.107))
    solid = np.maximum(solid, -ellipsoid(points, (0, -0.105, 0.765), (0.081, 0.1, 0.115)))
    for side in SIDES:
        gap = ellipsoid(points, (side * 0.098, 0.004, 0.758), (0.03, 0.024, 0.036))
        solid = np.maximum(solid, -gap)
    solid = np.maximum(solid, 0.728 - points[2])
    return solid - 0.0022 * np.sin(points[0] * 230) * np.sin(points[2] * 170)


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


def eyes() -> list[bpy.types.Object]:
    parts = []
    for side in SIDES:
        x, y, z = on_front(face, [(side * 0.036, 0.797)])[0]
        parts += [
            bead((x, y + 0.004, z), (0.0195, 0.0135, 0.021), WHITE, 10),
            bead(
                (x - side * 0.0015, y - 0.0075, z), (0.0108, 0.005, 0.0118), (0.09, 0.05, 0.03), 8
            ),
            bead((x - side * 0.002, y - 0.0115, z), (0.0052, 0.003, 0.0062), DARK, 6),
            bead((x - side * 0.005, y - 0.0138, z + 0.0045), (0.0018, 0.0012, 0.0018), WHITE, 5),
        ]
        # One eyebrow up: he has just had an idea
        up = 0.8315 if side > 0 else 0.824
        line = [(side * 0.016, up - 0.001), (side * 0.036, up + 0.003), (side * 0.056, up - 0.005)]
        parts.append(thread("brow", on_front(face, line, 0.002), 0.0046, HAIR, 90))
    return parts


def head() -> bpy.types.Object:
    low, high = (-0.13, -0.14, 0.62), (0.13, 0.14, 0.92)
    skin = to_mesh("face", face, low, high, 0.0055, 1900)
    x, y, z = points_of(skin)
    # Warmer on the cheeks, the nose and the ears
    warm = np.exp(-(((np.abs(x) - 0.047) / 0.024) ** 2) - ((z - 0.752) / 0.022) ** 2) * (y < -0.03)
    warm = np.maximum(warm, np.exp(-((x / 0.016) ** 2) - ((z - 0.768) / 0.014) ** 2) * (y < -0.08))
    warm = np.maximum(warm, np.clip((np.abs(x) - 0.088) / 0.01, 0, 1) * 0.7)
    top = to_mesh("cap", crown, (-0.13, -0.13, 0.8), (0.13, 0.13, 0.94), 0.0055, 760)
    behind = to_mesh("peak", peak, (-0.1, 0.05, 0.79), (0.1, 0.23, 0.86), 0.004, 260)
    smile = [(math.sin(a) * 0.036, 0.744 - math.cos(a) * 0.019) for a in np.linspace(-0.95, 1.2, 9)]
    seams = [
        thread(
            "seam",
            [
                (
                    math.sin(a) * 0.1008 * math.cos(b),
                    0.006 - math.cos(a) * 0.1068 * math.cos(b),
                    0.806 + 0.1128 * math.sin(b),
                )
                for b in np.linspace(0.34, 1.5, 7)
            ],
            0.0016,
            COBALT_DARK,
            60,
        )
        for a in (math.pi / 6 + step * math.pi / 3 for step in range(6))
    ]
    parts = [
        finish(skin, mix(SKIN, (0.78, 0.3, 0.2), warm * 0.5)),
        finish(to_mesh("hair", hair, low, high, 0.006, 700), HAIR),
        finish(top, COBALT),
        finish(behind, YELLOW),
        bead((0, 0.006, 0.919), (0.01, 0.01, 0.005), YELLOW, 6),
        thread("smile", on_front(face, smile), 0.0034, (0.25, 0.05, 0.04), 160),
        *seams,
        *eyes(),
    ]
    return together("move_head", (0, 0, 0.672), parts)


def cloth(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, 0.002, 0.52), (0.112, 0.078, 0.15))
    solid = join(solid, ellipsoid(points, (0, 0.002, 0.42), (0.114, 0.082, 0.07)), 0.05)
    yoke = capsule(points, (-0.082, 0.004, 0.603), (0.082, 0.004, 0.603), 0.047)
    solid = np.maximum(join(solid, yoke, 0.05), 0.352 - points[2])
    return np.maximum(solid, -ellipsoid(points, (0, -0.028, 0.672), (0.05, 0.07, 0.05)))


def neck(points: Points) -> np.ndarray:
    solid = capsule(points, (-0.05, 0.004, 0.61), (0.05, 0.004, 0.61), 0.036)
    return join(solid, capsule(points, (0, 0.004, 0.6), (0, 0.004, 0.66), 0.039), 0.02)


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


def arm(side: int) -> list[bpy.types.Object]:
    name = "left" if side > 0 else "right"
    x = side * SHOULDER[0]

    def upper(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (x - side * 0.004, 0, 0.602), (0.042, 0.043, 0.044))
        return join(solid, capsule(points, (x, 0, 0.59), (x, 0, ELBOW[2]), 0.034, 0.028), 0.02)

    def lower(points: Points) -> np.ndarray:
        return capsule(points, (x, 0, ELBOW[2]), (x, 0, 0.3), 0.0285, 0.0205)

    def fingers(points: Points) -> np.ndarray:
        """On their own: sometimes there are two other ones in their place."""
        solid = ellipsoid(points, (x, -0.002, 0.27), (0.017, 0.028, 0.034))
        for finger in range(4):
            across = -0.021 + finger * 0.014
            start, end = (x, across, 0.25), (x - side * 0.004, across * 1.15, 0.226)
            solid = join(solid, capsule(points, start, end, 0.0076, 0.0064), 0.003)
        root, tip = (x - side * 0.004, -0.026, 0.278), (x - side * 0.012, -0.043, 0.252)
        return join(solid, capsule(points, root, tip, 0.0085, 0.007), 0.006)

    low, high = (min(x, 0) - 0.07, -0.07, 0.2), (max(x, 0) + 0.07, 0.07, 0.67)
    limb = finish(to_mesh("lower", lower, low, high, 0.006, 260), SKIN)
    hand = finish(to_mesh("fingers", fingers, low, high, 0.005, 640), SKIN)
    lower_arm = [limb]
    if side < 0:
        # To dry his forehead
        lower_arm.append(thread("band", [(x, 0, 0.314), (x, 0, 0.333)], 0.0262, WHITE, 140))
    return [
        together(
            f"move_arm-{name}",
            (x, 0, SHOULDER[2]),
            [finish(to_mesh("upper", upper, low, high, 0.007, 420), SKIN)],
        ),
        together(f"move_forearm-{name}", (x, 0, ELBOW[2]), lower_arm),
        together(f"move_fingers-{name}", (x, 0, ELBOW[2]), [hand]),
    ]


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
    lines = np.maximum.reduce([band(x, 0, 0.03, 0.02), band(y, 0, 0.03, 0.02)])
    curve = np.abs(np.hypot(z, y * 0.55) - 0.62) * (np.abs(x) > 0.2)
    lines = np.maximum(lines, band(np.where(np.abs(x) > 0.2, curve, 1), 0, 0.03, 0.02))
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
    everything = [head(), shirt(), legs(), *arm(-1), *arm(1), ball(), horns(), hilt()]
    export("mauro", everything)
