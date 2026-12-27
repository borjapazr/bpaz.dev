"""The cow at the door of the stable: black and white, for milk, and always chewing.

She is seen from as near as Borja, so she has what the ones of the meadows do not need: the bones of
the hips, an udder, two claws on each hoof, her tags in the ears and a jaw that moves.

Usage: blender --background --python art/pieces/milker.py
"""

import sys
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import Place, bead, export, finish, new_scene, points_of, together
from lib.solid import Noise, Points, capsule, carve, ellipsoid, join, to_mesh
from lib.somebody import SIDES, mix, reach, thread
from lib.works import Works, ink

BLACK, WHITE, PINK = ink("#1f1a18"), ink("#efebe2"), ink("#d9a197")
DARK, HORN, YELLOW = ink("#141110"), ink("#4a4038"), ink("#f0b81e")
UDDER = ink("#e0a99b")
SPOTS, FINE = Noise(23), Noise(4)

# Where each part turns. The website has the same numbers, in `scene/life/milker.ts`
NECK, JAW = (0, -0.33, 0.68), (0, -0.655, 0.775)
TAIL, EAR = (0, 0.565, 0.755), (0.07, -0.605, 0.868)


def _mirror(points: Points) -> Points:
    return np.abs(points[0]), points[1], points[2]


def _chain(points: Points, spots: list[Place], thick: tuple[float, ...], soft: float) -> np.ndarray:
    solid = np.full_like(points[0], 1.0)
    for (one, other), (first, last) in zip(pairwise(spots), pairwise(thick), strict=True):
        solid = join(solid, capsule(points, one, other, first, last), soft)
    return solid


def body(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = ellipsoid(points, (0, 0.1, 0.605), (0.192, 0.42, 0.195))
    solid = join(solid, ellipsoid(points, (0, 0.16, 0.51), (0.172, 0.3, 0.13)), 0.08)
    solid = join(solid, ellipsoid(points, (0, -0.27, 0.6), (0.155, 0.2, 0.2)), 0.09)
    solid = join(solid, ellipsoid(points, (0, 0.42, 0.665), (0.155, 0.16, 0.14)), 0.08)
    # The line of the back and the bones of the hips: what tells a cow from a sausage
    solid = join(
        solid,
        _chain(
            points, [(0, -0.3, 0.775), (0, 0.1, 0.778), (0, 0.52, 0.788)], (0.03, 0.027, 0.03), 0.05
        ),
        0.07,
    )
    solid = join(solid, ellipsoid(side, (0.122, 0.34, 0.772), (0.034, 0.045, 0.03)), 0.045)
    solid = join(solid, ellipsoid(side, (0.055, 0.56, 0.735), (0.03, 0.03, 0.035)), 0.04)
    solid = join(solid, ellipsoid(side, (0.115, -0.255, 0.6), (0.062, 0.115, 0.165)), 0.06)
    solid = join(solid, ellipsoid(points, (0, -0.4, 0.46), (0.055, 0.1, 0.1)), 0.07)
    solid = join(solid, capsule(points, (0, -0.28, 0.68), (0, -0.42, 0.72), 0.135, 0.115), 0.09)
    front = [(0.108, -0.29, 0.5), (0.11, -0.305, 0.285), (0.11, -0.296, 0.1), (0.11, -0.305, 0.055)]
    solid = join(solid, _chain(side, front, (0.066, 0.04, 0.0285, 0.032), 0.016), 0.05)
    back = [
        (0.108, 0.41, 0.58),
        (0.118, 0.385, 0.395),
        (0.118, 0.475, 0.275),
        (0.116, 0.452, 0.1),
        (0.116, 0.442, 0.055),
    ]
    solid = join(solid, _chain(side, back, (0.105, 0.062, 0.036, 0.0285, 0.032), 0.02), 0.05)
    # Knees and hocks have a knot
    solid = join(solid, ellipsoid(side, (0.11, -0.312, 0.283), (0.039, 0.036, 0.042)), 0.02)
    return join(solid, ellipsoid(side, (0.118, 0.482, 0.278), (0.033, 0.034, 0.042)), 0.02)


def coat(points: Points) -> np.ndarray:
    """Black islands on white, with their coast well drawn. Legs and belly are white."""
    x, y, z = points
    spots = SPOTS((x * 0.9 + 3, y, z), 0.36, 2) + 0.05 * FINE(points, 0.05, 2)
    low = np.clip((0.44 - z) / 0.08, 0, 1)
    island = np.clip((spots - 0.0 - low * 0.8) / 0.02 + 0.5, 0, 1)
    colours = mix(WHITE, BLACK, island)
    # The mud of the yard, up to the knees, and some shade under her
    mud = np.clip((0.24 - z) / 0.2, 0, 1) * (0.45 + 0.4 * FINE(points, 0.04, 2))
    colours = mix(colours, ink("#8a7355"), np.clip(mud, 0, 0.6))
    return colours * np.clip(0.75 + 0.5 * z, 0, 1)[:, None]


def _feet() -> list[bpy.types.Object]:
    parts = []
    for side in SIDES:
        for x, y in ((0.11, -0.312), (0.116, 0.436)):

            def hoof(points: Points, x=side * x, y=y) -> np.ndarray:
                solid = np.full_like(points[0], 1.0)
                for claw in SIDES:
                    one = ellipsoid(
                        points, (x + claw * 0.0175, y - 0.012, 0.022), (0.0195, 0.041, 0.034)
                    )
                    solid = join(solid, one, 0.003)
                return np.maximum(solid, 0.001 - points[2])

            low, high = (side * x - 0.06, y - 0.08, -0.01), (side * x + 0.06, y + 0.06, 0.08)
            parts.append(finish(to_mesh("hoof", hoof, low, high, 0.006, 150), HORN))
    return parts


def _udder() -> bpy.types.Object:
    def shape(points: Points) -> np.ndarray:
        side = _mirror(points)
        solid = ellipsoid(points, (0, 0.27, 0.4), (0.105, 0.125, 0.09))
        solid = join(solid, ellipsoid(side, (0.045, 0.3, 0.362), (0.055, 0.062, 0.052)), 0.03)
        for y in (0.225, 0.315):
            solid = join(
                solid, capsule(side, (0.048, y, 0.34), (0.052, y, 0.285), 0.0135, 0.0095), 0.014
            )
        return solid

    return finish(
        to_mesh("udder", shape, (-0.15, 0.12, 0.25), (0.15, 0.43, 0.5), 0.009, 520), UDDER
    )


def head(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = capsule(points, (0, -0.36, 0.7), (0, -0.585, 0.8), 0.118, 0.077)
    # The skin that hangs from her neck
    solid = join(solid, ellipsoid(points, (0, -0.45, 0.6), (0.024, 0.09, 0.075)), 0.06)
    solid = join(solid, ellipsoid(points, (0, -0.645, 0.842), (0.077, 0.095, 0.078)), 0.04)
    solid = join(solid, capsule(points, (0, -0.68, 0.83), (0, -0.835, 0.715), 0.064, 0.047), 0.03)
    solid = join(solid, ellipsoid(points, (0, -0.872, 0.69), (0.0585, 0.05, 0.046)), 0.025)
    # Wide over the eyes, and the eyes to the sides
    solid = join(solid, ellipsoid(side, (0.061, -0.682, 0.868), (0.025, 0.035, 0.02)), 0.022)
    solid = carve(solid, ellipsoid(side, (0.088, -0.705, 0.84), (0.019, 0.022, 0.02)), 0.012)
    solid = join(solid, ellipsoid(side, (0.05, -0.655, 0.785), (0.034, 0.05, 0.045)), 0.03)
    nostril = ellipsoid(side, (0.031, -0.917, 0.7), (0.0125, 0.013, 0.0095))
    return carve(solid, nostril, 0.006)


def jaw(points: Points) -> np.ndarray:
    solid = capsule(points, (0, -0.68, 0.765), (0, -0.83, 0.668), 0.05, 0.034)
    return join(solid, ellipsoid(points, (0, -0.856, 0.654), (0.043, 0.036, 0.022)), 0.02)


def face_paint(points: Points) -> np.ndarray:
    """A black head with a white star that comes down to a pink nose."""
    x, y, z = points
    neck = coat(points)
    along = np.clip((-0.6 - y) / 0.25, 0, 1)
    star = 0.03 + 0.012 * np.sin(along * 9) - 0.012 * along + 0.006 * FINE(points, 0.03, 2)
    front = (z - 0.79 + (y + 0.7) * -0.72) > 0
    colours = mix(np.asarray(BLACK), WHITE, np.clip((star - np.abs(x)) / 0.006 + 0.5, 0, 1) * front)
    colours = mix(neck, colours, np.clip((-0.53 - y) / 0.02 + 0.5, 0, 1))
    nose = np.clip((-0.826 - y - (z - 0.7) * 0.25) / 0.012 + 0.5, 0, 1)
    colours = mix(colours, PINK, nose)
    inside = np.exp(-(((np.abs(x) - 0.031) / 0.0115) ** 2) - ((z - 0.7) / 0.0095) ** 2) * (
        y < -0.895
    )
    return mix(colours, DARK, inside * 0.9)


def _eyes() -> list[bpy.types.Object]:
    parts = []
    for side in SIDES:
        x, y, z = side * 0.069, -0.702, 0.842
        lid = [
            (x + side * (0.013 - abs(a) * 0.006), y + a * 0.021, z + 0.0155 - a * a * 0.011)
            for a in np.linspace(-1, 1, 7)
        ]
        parts += [
            bead((x - side * 0.0022, y, z), (0.0165, 0.0225, 0.0185), ink("#cfc4b6"), 9),
            bead((x, y - 0.001, z), (0.0168, 0.0175, 0.017), ink("#3d2618"), 9),
            bead((x + side * 0.0035, y - 0.002, z), (0.0142, 0.0095, 0.0105), DARK, 7),
            bead((x + side * 0.0142, y - 0.007, z + 0.007), (0.0036, 0.0045, 0.0045), (1, 1, 1), 5),
            thread("lid", lid, 0.0036, ink("#2c2421"), 70),
        ]
    return parts


def ear(points: Points) -> np.ndarray:
    """Out to the side, as a leaf with its hollow forward."""
    x, y, z = points
    thin = (x, (y + 0.6) * 1.9 - 0.6, z)
    solid = join(
        capsule(thin, (0.072, -0.6, 0.868), (0.135, -0.6, 0.858), 0.02, 0.038),
        capsule(thin, (0.135, -0.6, 0.858), (0.208, -0.6, 0.838), 0.038, 0.012),
        0.02,
    )
    return carve(solid, ellipsoid(points, (0.14, -0.628, 0.858), (0.05, 0.0165, 0.02)), 0.008)


def _ear(side: int) -> bpy.types.Object:
    def shape(points: Points) -> np.ndarray:
        return ear((points[0] * side, points[1], points[2]))

    low, high = (min(0, side * 0.24), -0.67, 0.78), (max(0, side * 0.24), -0.54, 0.92)
    leaf = to_mesh("ear", shape, low, high, 0.0055, 260)
    x, y, z = points_of(leaf)
    inside = np.exp(-(((np.abs(x) - 0.14) / 0.045) ** 2) - ((z - 0.858) / 0.02) ** 2) * (y < -0.605)
    tag = Works(3)
    # Every one of them has a number, and here nobody says which
    tag.box((side * 0.152, 0.822, 0.624), (0.034, 0.04, 0.006), YELLOW, 0.06)
    tag.box((side * 0.152, 0.822, 0.628), (0.02, 0.008, 0.002), DARK)
    pivot = (side * EAR[0], EAR[1], EAR[2])
    name = f"move_ear-{'left' if side > 0 else 'right'}"
    return together(
        name,
        pivot,
        [finish(leaf, mix(np.asarray(BLACK), PINK, inside * 0.7)), tag.to_object("tag")],
    )


def _tail() -> bpy.types.Object:
    cord = [(0, 0.56, 0.76), (0, 0.605, 0.7), (0, 0.61, 0.52), (0, 0.605, 0.33)]

    def shape(points: Points) -> np.ndarray:
        solid = _chain(points, cord, (0.021, 0.0155, 0.0125, 0.011), 0.012)
        tuft = ellipsoid(points, (0, 0.606, 0.25), (0.026, 0.026, 0.085))
        return join(
            solid, tuft - 0.004 * np.sin(np.arctan2(points[0], points[1] - 0.606) * 7), 0.02
        )

    thing = to_mesh("tail", shape, (-0.05, 0.5, 0.14), (0.05, 0.68, 0.8), 0.0068, 260)
    z = points_of(thing)[2]
    return together(
        "move_tail", TAIL, [finish(thing, mix(BLACK, WHITE, np.clip((0.36 - z) / 0.03, 0, 1)))]
    )


def _forelock() -> list[bpy.types.Object]:
    """Some hair between the ears, that nobody combs."""
    parts = []
    for x, lean in ((-0.022, -0.014), (0, 0.004), (0.022, 0.016)):
        top = reach(head, (x, -0.625, 1.05), (0, 0, -1))
        line = [
            tuple(top - (0, 0, 0.008)),
            (x + lean * 0.5, -0.66, float(top[2]) + 0.004),
            (x + lean, -0.7, float(top[2]) - 0.014),
        ]
        parts.append(thread("forelock", line, 0.0095, WHITE if x == 0 else BLACK, 80))
    return parts


if __name__ == "__main__":
    new_scene()
    trunk = to_mesh("body", body, (-0.26, -0.6, 0.0), (0.26, 0.68, 0.9), 0.0115, 3400)
    top = to_mesh("head", head, (-0.17, -0.96, 0.48), (0.17, -0.22, 0.98), 0.0085, 2300)
    under = to_mesh("jaw", jaw, (-0.08, -0.92, 0.6), (0.08, -0.6, 0.84), 0.0075, 320)
    chin = points_of(under)
    pink = np.clip((-0.8 - chin[1]) / 0.02, 0, 1)
    export(
        "milker",
        [
            together(
                "move_body", (0, 0, 0), [finish(trunk, coat(points_of(trunk))), _udder(), *_feet()]
            ),
            together(
                "move_head", NECK, [finish(top, face_paint(points_of(top))), *_eyes(), *_forelock()]
            ),
            together("move_jaw", JAW, [finish(under, mix(np.asarray(BLACK), PINK, pink))]),
            _ear(-1),
            _ear(1),
            _tail(),
        ],
    )
