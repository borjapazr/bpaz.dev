"""Who comes out when it is dark: the trasno of the houses, and the lanterns that go in a line.

The trasno is a goblin who changes things of place. The legend says that he limps, that he wears a
red cap and that his left hand has a hole, so nobody can ask him to pick up millet. His head and
that hand move, each one round its own origin: `apps/web/src/world/scene/life/trasno.ts`.

Usage: blender --background --python art/pieces/night.py
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.living import blend
from lib.piece import bead, export, finish, new_scene, points_of, together, tube
from lib.solid import Noise, Points, capsule, carve, ellipsoid, join, to_mesh
from lib.swimmers import Fin, arc
from lib.works import Works, ink

SIDES = (-1, 1)
SKIN, RUDDY, HOLLOW = ink("#c08c62"), ink("#c4603f"), ink("#8a5c3f")
RED, DARK_RED, CUFF = ink("#a8281f"), ink("#741a16"), ink("#d8c9a4")
GREEN, LEATHER, GOLD = ink("#3f4f2c"), ink("#3a2418"), ink("#d9a93a")
GREY, PALE, BLACK = ink("#b9b2a4"), ink("#efe9dc"), ink("#120f0e")
WOOL, STRIPE = ink("#e8dfc9"), ink("#a8281f")
NOISE = Noise(17)

# Where his neck and the shoulder of his left arm are
NECK, SHOULDER = 0.352, (0.078, 0.0, 0.318)


def head() -> bpy.types.Object:
    """More nose than face, ears that hear what is said in the kitchen, and a grin."""
    ear = Fin(
        root=(0.072, 0.012, 0.462),
        out=(1, 0.32, 0.3),
        ahead=(0, 0.1, 1),
        long=0.128,
        front=((0, 0.03), (0.25, 0.036), (0.6, 0.02), (1, 0.002)),
        back=((0, -0.03), (0.25, -0.034), (0.6, -0.018), (1, -0.004)),
        thick=0.024,
    )

    def face(points: Points) -> np.ndarray:
        both = (np.abs(points[0]), points[1], points[2])
        solid = ellipsoid(points, (0, 0.004, 0.462), (0.082, 0.08, 0.082))
        solid = join(solid, ellipsoid(points, (0, -0.034, 0.402), (0.047, 0.044, 0.036)), 0.03)
        solid = join(solid, ellipsoid(both, (0.04, -0.052, 0.436), (0.029, 0.025, 0.022)), 0.018)
        # A brow for somebody who has just had an idea
        solid = join(
            solid,
            capsule(both, (0.012, -0.079, 0.487), (0.055, -0.062, 0.503), 0.0105, 0.012),
            0.01,
        )
        nose = capsule(points, (0, -0.072, 0.456), (0.004, -0.128, 0.434), 0.0155, 0.0225)
        solid = join(solid, nose, 0.012)
        solid = join(solid, ear(both), 0.014)
        return join(solid, capsule(points, (0, 0, 0.42), (0, 0, 0.345), 0.034, 0.036), 0.02)

    skull = to_mesh("skull", face, (-0.24, -0.17, 0.32), (0.24, 0.11, 0.56), 0.0052, 900)
    points = points_of(skull)
    x, y, z = points
    red = np.maximum(
        np.clip((-y - 0.09) / 0.02, 0, 1),
        np.exp(-(((np.abs(x) - 0.046) / 0.018) ** 2) - ((z - 0.437) / 0.016) ** 2) * (y < -0.03),
    )
    red = np.maximum(red, np.clip((np.abs(x) - 0.12) / 0.06, 0, 1) * 0.7)
    colours = blend(SKIN, RUDDY, red * 0.62)
    sockets = np.exp(-(((np.abs(x) - 0.031) / 0.017) ** 2) - ((z - 0.474) / 0.013) ** 2)
    parts = [finish(skull, blend(colours, HOLLOW, sockets * (y < 0) * 0.55))]
    for side in SIDES:
        parts += [
            bead((side * 0.0305, -0.0715, 0.4725), (0.0155, 0.0105, 0.0135), PALE, 7),
            bead((side * 0.0295, -0.0795, 0.472), (0.0088, 0.0048, 0.0092), ink("#6f8f2e"), 6),
            bead((side * 0.029, -0.0832, 0.472), (0.0043, 0.0024, 0.0062), BLACK, 5),
            bead((side * 0.029 + 0.003, -0.0846, 0.4765), (0.0017, 0.0012, 0.0017), PALE, 3),
        ]
        # Grey hair over the ears
        parts += [
            tube(
                arc(
                    [
                        (side * (0.074 - lock * 0.004), -0.02 + lock * 0.026, 0.5),
                        (side * (0.092 - lock * 0.002), -0.022 + lock * 0.03, 0.47),
                        (side * (0.09 - lock * 0.004), -0.012 + lock * 0.034, 0.43 - lock * 0.006),
                    ],
                    5,
                ),
                [0.013, 0.0135, 0.0115, 0.008, 0.002],
                GREY,
                5,
            )
            for lock in range(3)
        ]
    grin = arc(
        [
            (-0.037, -0.071, 0.426),
            (-0.022, -0.081, 0.41),
            (0.0, -0.0835, 0.405),
            (0.022, -0.081, 0.411),
            (0.04, -0.069, 0.43),
        ],
        9,
    )
    parts.append(tube(grin, [0.001, *[0.0042] * 7, 0.001], ink("#4a1712"), 5))
    parts.append(bead((0.012, -0.0855, 0.4075), (0.0042, 0.003, 0.005), PALE, 4))
    # A goatee that he combs with somebody else's comb
    for lock, (x, y, long) in enumerate(
        ((0, -0.071, 0.062), (-0.014, -0.064, 0.046), (0.015, -0.063, 0.05))
    ):
        parts.append(
            tube(
                arc(
                    [
                        (x, y, 0.385),
                        (x * 1.1, y - 0.014, 0.385 - long * 0.5),
                        (x * 0.7, y - 0.006 * lock, 0.385 - long),
                    ],
                    5,
                ),
                [0.0125, 0.0135, 0.0105, 0.006, 0.001],
                GREY,
                6,
            )
        )
    parts += cap()
    return together("move_trasno-head", (0, 0, NECK), parts)


def cap() -> list[bpy.types.Object]:
    """Red, long, and tired of standing: it falls to a side with its bell."""

    def cloth(points: Points) -> np.ndarray:
        spine = arc(
            [
                (0, 0.006, 0.505),
                (0.006, 0.016, 0.578),
                (0.034, 0.03, 0.642),
                (0.085, 0.04, 0.655),
                (0.125, 0.044, 0.606),
            ],
            10,
        )
        radii = (0.0835, 0.0815, 0.074, 0.063, 0.052, 0.042, 0.034, 0.026, 0.018, 0.009)
        solid = None
        for one, other, wide, narrow in zip(spine, spine[1:], radii, radii[1:], strict=False):
            piece = capsule(points, one, other, wide, narrow)
            solid = piece if solid is None else join(solid, piece, 0.012)
        x, y, z = points
        folds = np.sin(np.arctan2(y, x) * 5 + z * 60) * 0.0016 + NOISE((x, y, z), 0.05, 2) * 0.0035
        # It is open under, where his head goes
        return np.maximum(solid + folds, 0.5 - z - 0.09 * (y + 0.02))

    wool = to_mesh("wool", cloth, (-0.11, -0.11, 0.47), (0.16, 0.12, 0.75), 0.0056, 620)
    _, y, z = points_of(wool)
    rim = [
        (math.cos(a) * 0.0855, 0.006 + math.sin(a) * 0.0855, 0.511 - math.sin(a) * 0.009)
        for a in np.linspace(0, math.tau, 19)
    ]
    return [
        finish(wool, blend(RED, DARK_RED, (0.555 - z) / 0.07 * 0.7 + (y > 0.05) * 0.2)),
        tube(rim, 0.0145, DARK_RED, 6),
        bead((0.127, 0.0445, 0.588), (0.0155, 0.0155, 0.0155), GOLD, 6),
        bead((0.127, 0.0445, 0.5745), (0.0175, 0.0175, 0.004), GOLD, 5),
    ]


def body() -> bpy.types.Object:
    """A jacket with a belt, breeches, striped stockings and shoes that look at the sky."""

    def jacket(points: Points) -> np.ndarray:
        x, y, z = points
        solid = ellipsoid(points, (0, 0, 0.268), (0.082, 0.062, 0.088))
        solid = join(solid, ellipsoid(points, (0, -0.014, 0.235), (0.074, 0.062, 0.058)), 0.03)
        skirt = np.hypot(x / (0.084 + (0.235 - z) * 0.42), y / (0.068 + (0.235 - z) * 0.4)) - 1
        skirt = np.maximum(np.maximum(skirt * 0.07, 0.158 - z), z - 0.25)
        solid = join(solid, skirt, 0.014)
        collar = capsule(points, (0, 0.002, 0.338), (0, 0.004, 0.352), 0.045, 0.042)
        folds = np.sin(np.arctan2(y, x) * 9) * 0.0024 * np.clip((0.22 - z) / 0.05, 0, 1)
        return join(solid, collar, 0.012) + folds

    cloth = to_mesh("cloth", jacket, (-0.14, -0.13, 0.14), (0.14, 0.13, 0.41), 0.0066, 520)
    x, y, z = points_of(cloth)
    shade = np.clip((0.185 - z) / 0.02, 0, 1) + (np.abs(x) < 0.0035) * (y < 0)
    parts = [finish(cloth, blend(RED, DARK_RED, shade))]
    belt = [
        (math.cos(a) * 0.0865, -0.004 + math.sin(a) * 0.0745, 0.219)
        for a in np.linspace(0, math.tau, 17)
    ]
    parts.append(tube(belt, 0.0085, LEATHER, 5))
    parts.append(bead((0, -0.0835, 0.219), (0.017, 0.005, 0.0145), GOLD, 5))
    parts.append(bead((0, -0.0865, 0.219), (0.0095, 0.004, 0.0075), LEATHER, 4))
    parts += [
        bead((0.013, -0.069 + up * 0.03, 0.256 + up * 0.1), (0.006, 0.004, 0.006), GOLD, 4)
        for up in (0, 0.33, 0.66)
    ]
    for side in SIDES:

        def leg(points: Points, side: int = side) -> np.ndarray:
            hip, knee = (side * 0.036, 0.002, 0.17), (side * 0.041, -0.006, 0.098)
            return capsule(points, hip, knee, 0.034, 0.0285)

        breeches = to_mesh("breeches", leg, (-0.09, -0.05, 0.05), (0.09, 0.05, 0.22), 0.0068, 130)
        parts.append(finish(breeches, GREEN))
        for band in range(5):
            top, low = 0.092 - band * 0.0135, 0.0785 - band * 0.0135
            parts.append(
                tube(
                    [(side * 0.0415, -0.004, top), (side * 0.0415, -0.003, low)],
                    0.0205 - band * 0.0006,
                    STRIPE if band % 2 else WOOL,
                    7,
                )
            )

        def shoe(points: Points, side: int = side) -> np.ndarray:
            x = side * 0.043
            solid = capsule(points, (x, 0.008, 0.02), (x * 1.06, -0.052, 0.017), 0.023, 0.0205)
            solid = join(
                solid,
                capsule(points, (x * 1.06, -0.052, 0.018), (x * 1.1, -0.083, 0.036), 0.015, 0.0055),
                0.012,
            )
            return np.maximum(solid, 0.0015 - points[2])

        shoes = to_mesh("shoe", shoe, (-0.09, -0.11, -0.01), (0.09, 0.05, 0.07), 0.0052, 150)
        parts.append(finish(shoes, LEATHER))
    parts += arm(-1)
    return together("move_trasno", (0, 0, 0), parts)


def arm(side: int) -> list[bpy.types.Object]:
    """The right one is on his hip. The left one is up, with its hole, and it says hello."""
    shoulder = (side * SHOULDER[0], SHOULDER[1], SHOULDER[2])
    elbow, wrist = (
        ((0.148, -0.012, 0.318), (0.172, -0.034, 0.395))
        if side > 0
        else ((-0.142, 0.012, 0.268), (-0.093, -0.03, 0.222))
    )
    way = np.array(wrist) - np.array(elbow)
    way /= np.linalg.norm(way)
    palm = tuple(np.array(wrist) + way * 0.03)

    def sleeve(points: Points) -> np.ndarray:
        solid = capsule(points, shoulder, elbow, 0.0275, 0.0235)
        return join(solid, capsule(points, elbow, wrist, 0.0235, 0.025), 0.008)

    def hand(points: Points) -> np.ndarray:
        solid = ellipsoid(points, palm, (0.0225, 0.0125, 0.0235))
        across = np.cross(way, (0, 1, 0))
        for finger, lean in enumerate((-0.42, -0.12, 0.2)):
            root = np.array(palm) + across * (finger - 1) * 0.0135 + way * 0.012
            tip = root + way * 0.031 + across * lean * 0.03
            solid = join(solid, capsule(points, tuple(root), tuple(tip), 0.0074, 0.0062), 0.004)
        thumb = np.array(palm) + across * -0.02
        end = thumb + across * -0.02 + way * 0.012
        solid = join(solid, capsule(points, tuple(thumb), tuple(end), 0.0072, 0.006), 0.005)
        if side < 0:
            return solid
        hole = capsule(points, (palm[0], -0.12, palm[2]), (palm[0], 0.06, palm[2]), 0.0088, 0.0088)
        return carve(solid, hole, 0.002)

    low = tuple(np.minimum.reduce([shoulder, elbow, wrist, palm]) - 0.065)
    high = tuple(np.maximum.reduce([shoulder, elbow, wrist, palm]) + 0.075)
    cuff = tuple(np.array(wrist) - way * 0.005), tuple(np.array(wrist) + way * 0.007)
    return [
        finish(to_mesh("sleeve", sleeve, low, high, 0.0062, 190), RED),
        tube(list(cuff), 0.0285, CUFF, 8),
        finish(to_mesh("hand", hand, low, high, 0.0036, 330), SKIN),
    ]


def lantern() -> bpy.types.Object:
    """Of iron, with four glasses. The one of whoever goes in the line, and nobody sees who."""
    works = Works(4)
    iron, edge = ink("#23282c"), ink("#3a4147")
    works.box((0, 0.6, 0), (0.21, 0.035, 0.21), iron)
    works.box((0, 0.625, 0), (0.17, 0.02, 0.17), edge)
    for x in SIDES:
        for z in SIDES:
            works.box((x * 0.078, 0.735, z * 0.078), (0.018, 0.21, 0.018), iron)
    for side in range(4):
        a = side * math.pi / 2
        works.box(
            (math.cos(a) * 0.078, 0.735, math.sin(a) * 0.078),
            (0.008, 0.2, 0.008),
            edge,
        )
    works.solid(
        [
            [(x * wide, y, z * wide) for x, z in ((-1, -1), (-1, 1), (1, 1), (1, -1))]
            for y, wide in ((0.838, 0.115), (0.855, 0.115), (0.93, 0.045), (0.955, 0.03))
        ],
        iron,
    )
    works.post((0, 0.62, 0), 0.075, 0.02, ink("#efe3c2"), sides=6)
    frame = works.to_object("frame")
    ring = [
        (0, math.cos(a) * 0.026, 0.982 + math.sin(a) * 0.026) for a in np.linspace(0, math.tau, 11)
    ]
    return together("move_lantern", (0, 0, 0), [frame, tube(ring, 0.006, edge, 4)])


if __name__ == "__main__":
    new_scene()
    waving = together("move_trasno-arm", SHOULDER, arm(1))
    export("night", [body(), head(), waving, lantern()])
