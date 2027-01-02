"""Mr. Mars, the alter ego of Borja: his own head, inside a suit that he has made at home.

A hard white torso with a control panel, soft joints that fold where he bends, an orange tape here
and there, and a helmet with its shell, its lamps and a glass that the website makes transparent.
He has the joints of everybody. See `scene/life/mr-mars.ts`.

Usage: blender --background --python art/pieces/mr-mars.py
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.heads import head
from lib.looks import BORJA
from lib.piece import bead, export, finish, new_scene, points_of, together
from lib.solid import Points, capsule, ellipsoid, join, to_mesh
from lib.somebody import ELBOW, NECK, SHOULDER, SIDES, chest, hem, mix, on_front, thread
from lib.works import Works, ink

WHITE, SOFT, GREY = ink("#f1efe9"), ink("#d5d2c9"), ink("#8f9296")
MARS, RUST, DARK = ink("#dd5a2b"), ink("#a93c1c"), ink("#25282d")
GLASS_MIDDLE, GLASS = (0, 0.006, 0.803), (0.137, 0.143, 0.153)


def _folds(along: np.ndarray, size: float, deep: float) -> np.ndarray:
    """Cloth full of air, that goes in at each ring."""
    return deep * np.abs(np.sin(along * math.pi / size)) ** 0.6


# From the neck down ------------------------------------------------------------


def torso(points: Points) -> np.ndarray:
    """Hard down to the ribs, and soft from there to the belt."""
    z = points[2]
    solid = chest(points) - 0.024
    solid = join(solid, ellipsoid(points, (0, 0.0, 0.565), (0.134, 0.098, 0.085)), 0.03)
    solid = join(solid, ellipsoid(points, (0, 0.002, 0.4), (0.138, 0.1, 0.058)), 0.03)
    soft = np.clip((0.505 - z) / 0.02, 0, 1) * np.clip((z - 0.4) / 0.02, 0, 1)
    solid = solid + 0.004 - _folds(z, 0.034, 0.009) * soft - 0.004 * (1 - soft)
    return np.maximum(np.maximum(solid, 0.35 - z), z - 0.668)


def _panel(works: Works) -> None:
    """On the chest: some switches, a dial and a screen that says that everything is fine."""
    works.box((0, 0.565, 0.128), (0.118, 0.078, 0.034), GREY, tilt=-0.06)
    works.box((0, 0.565, 0.1465), (0.106, 0.066, 0.008), WHITE, tilt=-0.06)
    works.box((-0.028, 0.574, 0.152), (0.04, 0.032, 0.005), DARK, tilt=-0.06)
    for step, tall in enumerate((0.006, 0.013, 0.009, 0.018, 0.011)):
        works.box((-0.042 + step * 0.007, 0.564 + tall / 2, 0.1555), (0.0035, tall, 0.002), MARS)
    for step, colour in enumerate((MARS, ink("#e9b93a"), ink("#4aa36a"))):
        works.ball((0.012 + step * 0.0145, 0.583, 0.153), (0.0052, 0.0052, 0.004), colour, 5)
    for step in range(3):
        works.box((0.012 + step * 0.0145, 0.558, 0.154), (0.006, 0.018, 0.008), GREY, tilt=0.3)
    works.box((-0.028, 0.543, 0.151), (0.04, 0.008, 0.004), RUST)


def _backpack(works: Works) -> None:
    works.box((0, 0.545, -0.152), (0.215, 0.25, 0.11), WHITE)
    works.box((0, 0.545, -0.212), (0.17, 0.2, 0.02), SOFT)
    works.box((0, 0.68, -0.15), (0.18, 0.035, 0.09), GREY)
    for side in SIDES:
        works.post((side * 0.055, 0.45, -0.226), 0.17, 0.021, ink("#c9ccd0"), sides=9)
        works.ball((side * 0.055, 0.622, -0.226), (0.021, 0.016, 0.021), MARS, 6)
    works.box((0, 0.44, -0.226), (0.17, 0.018, 0.016), MARS)
    works.beam((0.085, 0.69, -0.16), (0.092, 0.93, -0.165), 0.007, 0.007, GREY)
    works.ball((0.092, 0.94, -0.165), (0.0145, 0.0145, 0.0145), MARS, 6)


def body() -> bpy.types.Object:
    low, high = (-0.2, -0.17, 0.33), (0.2, 0.17, 0.7)
    suit = to_mesh("suit", torso, low, high, 0.0062, 2300)
    z = points_of(suit)[2]
    parts = [finish(suit, mix(WHITE, SOFT, (z < 0.505) * (z > 0.395)))]
    # A tape on each side, from the shoulder to the ribs
    for side in SIDES:
        tape = on_front(torso, [(side * 0.108, up) for up in np.linspace(0.632, 0.512, 9)])
        parts.append(thread("tape", tape, 0.0078, MARS, 150))
    works = Works(4)
    _panel(works)
    _backpack(works)
    parts.append(works.to_object("panel"))
    # The planet of the flag, on his heart
    for x, z, size, colour in (
        (0.083, 0.612, 0.019, MARS),
        (0.078, 0.616, 0.005, RUST),
        (0.089, 0.607, 0.004, RUST),
    ):
        px, py, pz = on_front(torso, [(x, z)])[0]
        parts.append(
            bead((px, py - (0.004 if colour is RUST else 0), pz), (size, 0.006, size), colour, 9)
        )
    # Two hoses, from the panel to what he breathes in
    for side in SIDES:
        hose = [
            (side * 0.038, -0.128, 0.6),
            (side * 0.046, -0.15, 0.622),
            (side * 0.064, -0.142, 0.647),
            (side * 0.078, -0.105, 0.662),
        ]
        parts.append(thread("hose", hose, 0.0105, GREY, 200))
    turns = np.linspace(0, math.tau, 29)
    for up, wide, thick, colour in ((0.664, 0.108, 0.0125, GREY), (0.683, 0.106, 0.0085, MARS)):
        ring = [(wide * math.cos(a), 0.004 + wide * math.sin(a), up) for a in turns]
        parts.append(thread("ring", ring, thick, colour, 420))
    parts.append(thread("belt", hem(torso, (0, 0), 0.385, 24), 0.0125, MARS, 360))
    return together("move_shirt", (0, 0, 0), parts)


def helmet() -> bpy.types.Object:
    """A shell from ear to ear, open at the front, with a lamp on each side."""

    def shell(points: Points) -> np.ndarray:
        x, y, z = points
        outside = ellipsoid(points, GLASS_MIDDLE, tuple(value + 0.011 for value in GLASS))
        inside = ellipsoid(points, GLASS_MIDDLE, tuple(value + 0.001 for value in GLASS))
        # What the face looks through: wide, and with round corners
        across, up = np.abs(x) / 0.128, (z - 0.8) / 0.112
        window = np.maximum((across**4 + up**4) ** 0.25 - 1, (y - 0.02) / 0.1) * 0.1
        return np.maximum(np.maximum(np.maximum(outside, -inside), -window), 0.676 - z)

    low, high = (-0.17, -0.17, 0.66), (0.17, 0.18, 0.99)
    dome = to_mesh("shell", shell, low, high, 0.0052, 1000)
    out = [value + 0.0105 for value in GLASS]
    over = [
        (0, GLASS_MIDDLE[1] - out[1] * math.cos(a), GLASS_MIDDLE[2] + out[2] * math.sin(a))
        for a in np.linspace(0.92, 2.75, 15)
    ]
    parts = [finish(dome, WHITE), thread("tape", over, 0.0105, MARS, 260)]
    works = Works(6)
    for side in SIDES:
        works.ball((side * 0.149, 0.8, -0.012), (0.018, 0.034, 0.034), GREY, 9)
        works.ball((side * 0.163, 0.8, -0.012), (0.008, 0.02, 0.02), MARS, 8)
        works.box((side * 0.15, 0.862, 0.045), (0.028, 0.026, 0.05), GREY)
        works.ball((side * 0.15, 0.862, 0.072), (0.011, 0.0105, 0.006), ink("#fff3c8"), 7)
    parts.append(works.to_object("lamps"))
    return together("helmet", NECK, parts)


def visor() -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=26, ring_count=18, radius=1)
    glass = bpy.context.object
    glass.scale, glass.location = GLASS, GLASS_MIDDLE
    bpy.ops.object.transform_apply()
    return together("move_glass", NECK, [finish(glass, (1, 1, 1))])


# Arms and legs --------------------------------------------------------------------


def limb(
    points: Points, one: tuple, other: tuple, thick: tuple[float, float], rings: float
) -> np.ndarray:
    """A sleeve of air: it folds from one end to the other."""
    along = one[2] - points[2]
    return capsule(points, one, other, *thick) + 0.004 - _folds(along, rings, 0.009)


def arms() -> list[bpy.types.Object]:
    parts = []
    for side in SIDES:
        name = "left" if side > 0 else "right"
        x = side * SHOULDER[0]
        elbow, wrist = (x, 0, ELBOW[2]), (x, 0, 0.318)

        def upper(points: Points, x=x, elbow=elbow, side=side) -> np.ndarray:
            ball = ellipsoid(points, (x - side * 0.004, 0, 0.6), (0.059, 0.06, 0.06))
            return join(ball, limb(points, (x, 0, 0.575), elbow, (0.049, 0.044), 0.036), 0.016)

        def lower(points: Points, elbow=elbow, wrist=wrist) -> np.ndarray:
            return limb(points, elbow, wrist, (0.046, 0.036), 0.036)

        def glove(points: Points, x=x, side=side) -> np.ndarray:
            solid = ellipsoid(points, (x, -0.002, 0.268), (0.026, 0.036, 0.037))
            for finger in range(4):
                across = -0.027 + finger * 0.018
                start, end = (x, across, 0.25), (x - side * 0.007, across * 1.12, 0.215)
                solid = join(solid, capsule(points, start, end, 0.0115, 0.0105), 0.003)
            root, tip = (x - side * 0.004, -0.032, 0.28), (x - side * 0.014, -0.054, 0.247)
            return join(solid, capsule(points, root, tip, 0.0125, 0.0115), 0.006)

        low, high = (min(x, 0) - 0.09, -0.09, 0.18), (max(x, 0) + 0.09, 0.09, 0.69)
        hand = to_mesh("glove", glove, low, high, 0.0048, 620)
        # The tips are of rubber
        tips = np.clip((0.226 - points_of(hand)[2]) / 0.004, 0, 1)
        parts += [
            together(
                f"move_arm-{name}",
                (x, 0, SHOULDER[2]),
                [
                    finish(to_mesh("upper", upper, low, high, 0.006, 700), WHITE),
                    thread("band", [(x, 0, 0.551), (x, 0, 0.56)], 0.0615, MARS, 220),
                ],
            ),
            together(
                f"move_forearm-{name}",
                elbow,
                [
                    finish(to_mesh("lower", lower, low, high, 0.006, 460), WHITE),
                    thread("cuff", [(x, 0, 0.311), (x, 0, 0.324)], 0.0405, GREY, 170),
                    thread("line", [(x, 0, 0.336), (x, 0, 0.342)], 0.0465, MARS, 160),
                ],
            ),
            together(f"move_fingers-{name}", elbow, [finish(hand, mix(SOFT, MARS, tips))]),
        ]
    return parts


def legs() -> bpy.types.Object:
    def trousers(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0.002, 0.385), (0.125, 0.093, 0.056))
        for side in SIDES:
            hip, knee = (side * 0.062, 0.002, 0.375), (side * 0.066, 0, 0.2)
            thigh = limb(points, hip, knee, (0.0605, 0.055), 0.042)
            shin = limb(points, knee, (side * 0.068, 0.004, 0.09), (0.055, 0.05), 0.04)
            solid = join(solid, join(thigh, shin, 0.01), 0.012)
        # Some air between them, or the cloth would go from one to the other when they open
        air = np.minimum(0.007 - np.abs(points[0]), 0.325 - points[2])
        return np.maximum(np.maximum(solid, air), 0.075 - points[2])

    low, high = (-0.16, -0.12, 0.05), (0.16, 0.12, 0.46)
    parts = [finish(to_mesh("legs", trousers, low, high, 0.0068, 2100), WHITE)]
    for side in SIDES:
        x = side * 0.068

        def boot(points: Points, x=x) -> np.ndarray:
            solid = capsule(points, (x, 0.004, 0.1), (x, 0.004, 0.05), 0.053, 0.05)
            solid = join(solid, ellipsoid(points, (x, -0.045, 0.046), (0.05, 0.074, 0.041)), 0.022)
            return np.maximum(np.maximum(solid, 0.02 - points[2]), points[2] - 0.112)

        def sole(points: Points, x=x) -> np.ndarray:
            flat = ellipsoid(points, (x, -0.024, 0.02), (0.057, 0.1, 0.06))
            treads = 0.004 * np.sign(np.sin(points[1] * 190))
            return np.maximum(np.maximum(flat, points[2] - 0.028), 0.006 + treads - points[2])

        low, high = (min(x, 0) - 0.07, -0.15, -0.01), (max(x, 0) + 0.07, 0.1, 0.15)
        parts += [
            finish(to_mesh("boot", boot, low, high, 0.0058, 420), GREY),
            finish(to_mesh("sole", sole, low, high, 0.0048, 300), MARS),
            thread("top", [(x, 0.004, 0.104), (x, 0.004, 0.113)], 0.0635, MARS, 200),
            bead((x, -0.05, 0.203), (0.038, 0.018, 0.037), MARS, 9),
            bead((x, -0.062, 0.203), (0.024, 0.01, 0.023), RUST, 8),
        ]
    return together("move_body", (0, 0, 0), parts)


if __name__ == "__main__":
    new_scene()
    him = together("move_head", NECK, [head(BORJA), helmet()])
    export("mr-mars", [him, visor(), body(), legs(), *arms()])
