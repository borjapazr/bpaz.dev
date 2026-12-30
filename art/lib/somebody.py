"""People with joints, as Borja has them: what every one of them shares.

The website moves all of them with the same code, `apps/web/src/world/scene/life/figure.ts`, so
their shoulders, elbows, hips and knees are always in the same places. They are modelled standing,
with their arms down, and they look at -Y.
"""

import math
from collections.abc import Callable
from itertools import pairwise

import bpy
import numpy as np

from lib.piece import Place, bead, finish, points_of, together
from lib.solid import Points, capsule, ellipsoid, join, to_mesh
from lib.works import ink

SIDES = (-1, 1)
SKIN = (0.76, 0.43, 0.3)
WHITE, DARK, IRIS = ink("#f3f3f0"), ink("#1c1714"), (0.09, 0.05, 0.03)

# Where each arm hangs from, and where it bends. They are in `domain/life/pose.ts` too
SHOULDER, ELBOW = (0.128, 0, 0.603), (0.128, 0, 0.448)
NECK = (0, 0, 0.672)


def mix(first, second, part: np.ndarray) -> np.ndarray:
    first, second = np.asarray(first, dtype=float), np.asarray(second, dtype=float)
    return first + (second - first) * np.clip(part, 0, 1)[:, None]


def stripe(value: np.ndarray, middle: float, half: float, soft: float = 0.002) -> np.ndarray:
    """One inside a stripe and nothing outside it."""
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


def short_hair(points: Points) -> np.ndarray:
    """With nothing on it."""
    solid = ellipsoid(points, (0, 0.012, 0.802), (0.0955, 0.1, 0.108))
    window = ellipsoid(points, (0, -0.11, 0.77), (0.08, 0.1, 0.088))
    solid = np.maximum(np.maximum(solid, -window), 0.72 - points[2])
    return solid - 0.003 * np.sin(points[0] * 170 + points[1] * 60)


def eyes(brows, up: tuple[float, float] = (0.8265, 0.8265)) -> list[bpy.types.Object]:
    """With their eyebrows, that say what somebody is thinking. `up` is how high each one is."""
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
        high = up[0 if side < 0 else 1]
        line = [
            (side * 0.016, high - 0.001),
            (side * 0.036, high + 0.003),
            (side * 0.056, high - 0.005),
        ]
        parts.append(thread("brow", on_front(face, line, 0.002), 0.0046, brows, 90))
    return parts


def skin_of_face(paint=None) -> bpy.types.Object:
    """Warmer on the cheeks, the nose and the ears. `paint` may add a beard."""
    skin = to_mesh("face", face, (-0.13, -0.14, 0.62), (0.13, 0.14, 0.92), 0.0055, 1900)
    x, y, z = points_of(skin)
    warm = np.exp(-(((np.abs(x) - 0.047) / 0.024) ** 2) - ((z - 0.752) / 0.022) ** 2) * (y < -0.03)
    warm = np.maximum(warm, np.exp(-((x / 0.016) ** 2) - ((z - 0.768) / 0.014) ** 2) * (y < -0.08))
    warm = np.maximum(warm, np.clip((np.abs(x) - 0.088) / 0.01, 0, 1) * 0.7)
    colours = mix(SKIN, (0.78, 0.3, 0.2), warm * 0.5)
    return finish(skin, paint(colours, (x, y, z)) if paint else colours)


def smile(open_: float = 1.0) -> bpy.types.Object:
    """A bit more to one side: nobody smiles with both."""
    line = [
        (math.sin(a) * 0.036, 0.744 - math.cos(a) * 0.019 * open_)
        for a in np.linspace(-0.95, 1.2, 9)
    ]
    return thread("smile", on_front(face, line), 0.0034, (0.25, 0.05, 0.04), 160)


def back_of_hair(colour) -> bpy.types.Object:
    low, high = (-0.13, -0.14, 0.62), (0.13, 0.14, 0.92)
    return finish(to_mesh("hair", hair, low, high, 0.006, 700), colour)


def arm(
    side: int, upper=SKIN, lower=SKIN, thick: float = 0.0, band=None, hand=SKIN
) -> list[bpy.types.Object]:
    """Its three parts: upper arm, forearm and hand. The first two may be in a sleeve."""
    name = "left" if side > 0 else "right"
    x = side * SHOULDER[0]

    def to_elbow(points: Points) -> np.ndarray:
        solid = ellipsoid(
            points, (x - side * 0.004, 0, 0.602), (0.042 + thick, 0.043 + thick, 0.044 + thick)
        )
        return join(
            solid,
            capsule(points, (x, 0, 0.59), (x, 0, ELBOW[2]), 0.034 + thick, 0.028 + thick),
            0.02,
        )

    def to_wrist(points: Points) -> np.ndarray:
        return capsule(points, (x, 0, ELBOW[2]), (x, 0, 0.3), 0.0285 + thick, 0.0205 + thick)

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
    limb = finish(to_mesh("lower", to_wrist, low, high, 0.006, 260), lower)
    palm = finish(to_mesh("fingers", fingers, low, high, 0.005, 640), hand)
    lower_arm = [limb]
    if band is not None and side < 0:
        # On the right wrist, to dry the forehead
        lower_arm.append(thread("band", [(x, 0, 0.314), (x, 0, 0.333)], 0.0262, band, 140))
    return [
        together(
            f"move_arm-{name}",
            (x, 0, SHOULDER[2]),
            [finish(to_mesh("upper", to_elbow, low, high, 0.007, 420), upper)],
        ),
        together(f"move_forearm-{name}", (x, 0, ELBOW[2]), lower_arm),
        together(f"move_fingers-{name}", (x, 0, ELBOW[2]), [palm]),
    ]


def trousers(cloth, boots, sole=None) -> bpy.types.Object:
    """Long ones, and something on the feet. They bend at the hip and at the knee."""

    def legs(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0.002, 0.395), (0.104, 0.076, 0.055))
        for side in SIDES:
            thigh = capsule(
                points, (side * 0.053, 0.002, 0.38), (side * 0.056, 0, 0.2), 0.052, 0.042
            )
            shin = capsule(
                points, (side * 0.056, 0, 0.2), (side * 0.057, 0.004, 0.06), 0.042, 0.038
            )
            solid = join(solid, join(thigh, shin, 0.012), 0.012)
        # Some air between them, or the cloth would go from one to the other when they open
        air = np.minimum(0.012 - np.abs(points[0]), 0.335 - points[2])
        return np.maximum(np.maximum(solid, air), 0.045 - points[2])

    parts = [
        finish(to_mesh("legs", legs, (-0.13, -0.1, 0.02), (0.13, 0.1, 0.46), 0.0075, 1500), cloth)
    ]
    for side in SIDES:
        x = side * 0.058

        def boot(points: Points, x=x) -> np.ndarray:
            solid = ellipsoid(points, (x, 0.002, 0.045), (0.038, 0.046, 0.042))
            solid = join(solid, ellipsoid(points, (x, -0.038, 0.034), (0.04, 0.062, 0.029)), 0.02)
            return np.maximum(solid, 0.008 - points[2])

        low, high = (min(x, 0) - 0.06, -0.13, 0.0), (max(x, 0) + 0.06, 0.09, 0.12)
        parts.append(finish(to_mesh("boot", boot, low, high, 0.006, 380), boots))
        if sole is not None:

            def flat(points: Points, x=x) -> np.ndarray:
                solid = ellipsoid(points, (x, -0.022, 0.014), (0.043, 0.082, 0.03))
                return np.maximum(np.maximum(solid, points[2] - 0.018), 0.003 - points[2])

            parts.append(finish(to_mesh("sole", flat, low, high, 0.004, 200), sole))
    return together("move_body", (0, 0, 0), parts)


def chest(points: Points) -> np.ndarray:
    """From the hips to the shoulders, for what is worn on it."""
    solid = ellipsoid(points, (0, 0.002, 0.52), (0.112, 0.078, 0.15))
    solid = join(solid, ellipsoid(points, (0, 0.002, 0.42), (0.114, 0.082, 0.07)), 0.05)
    yoke = capsule(points, (-0.082, 0.004, 0.603), (0.082, 0.004, 0.603), 0.047)
    return join(solid, yoke, 0.05)


def neck(points: Points) -> np.ndarray:
    solid = capsule(points, (-0.05, 0.004, 0.61), (0.05, 0.004, 0.61), 0.036)
    return join(solid, capsule(points, (0, 0.004, 0.6), (0, 0.004, 0.66), 0.039), 0.02)
