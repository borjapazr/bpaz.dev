"""Who lives in the sea of the map: arroaces, a humpback whale, an octopus as big as a boat, the
Nautilus, and a bottle with a message.

What moves on the website has its hinge at the origin: the fluke of the whale, and each arm of the
octopus, that is straight here and curls there: `apps/web/src/world/scene/life/sea-creatures.ts`.

Usage: blender --background --python art/pieces/sea-life.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.living import blend
from lib.piece import Colour, bead, export, finish, new_scene, points_of, together, tube
from lib.solid import Noise, Points, capsule, ellipsoid, join, to_mesh
from lib.swimmers import Fin, Trunk, arc, mirrored, ripple
from lib.works import Works, ink

SIDES = (-1, 1)
BLACK, GLINT = ink("#0a0d11"), (1.0, 1.0, 1.0)


def eye(place: tuple[float, float, float], size: float, iris: Colour) -> list[bpy.types.Object]:
    """Small, dark and with a light in it: without the light nobody is at home."""
    x, y, z = place
    side = math.copysign(1, y)
    return [
        bead((x, y, z), (size, size * 0.62, size), iris, 6),
        bead((x, y + side * size * 0.34, z), (size * 0.6, size * 0.4, size * 0.66), BLACK, 5),
        bead(
            (x + size * 0.3, y + side * size * 0.62, z + size * 0.34),
            (size * 0.2,) * 3,
            GLINT,
            3,
        ),
    ]


def dolphin() -> bpy.types.Object:
    """An arroaz, two metres and a bit: grey as wet slate on its back, and it always smiles."""
    trunk = Trunk(
        top=(
            (-1.04, 0.0),
            (-1.0, 0.04),
            (-0.82, 0.066),
            (-0.52, 0.14),
            (-0.2, 0.215),
            (0.12, 0.243),
            (0.42, 0.226),
            (0.62, 0.196),
            (0.76, 0.166),
            (0.845, 0.112),
            (0.9, 0.052),
            (1.02, 0.036),
            (1.12, 0.026),
            (1.15, 0.0),
        ),
        bottom=(
            (-1.04, 0.0),
            (-1.0, 0.04),
            (-0.82, 0.07),
            (-0.52, 0.142),
            (-0.2, 0.21),
            (0.12, 0.236),
            (0.42, 0.208),
            (0.62, 0.16),
            (0.76, 0.112),
            (0.845, 0.08),
            (0.9, 0.062),
            (1.02, 0.046),
            (1.12, 0.032),
            (1.15, 0.0),
        ),
        wide=(
            (-1.04, 0.0),
            (-1.0, 0.026),
            (-0.82, 0.045),
            (-0.52, 0.105),
            (-0.2, 0.175),
            (0.12, 0.208),
            (0.42, 0.196),
            (0.62, 0.168),
            (0.76, 0.138),
            (0.845, 0.102),
            (0.9, 0.07),
            (1.02, 0.05),
            (1.12, 0.034),
            (1.15, 0.0),
        ),
        middle=((-1.04, 0.02), (-0.5, 0.0), (0.6, 0.0), (0.85, -0.02), (1.15, -0.04)),
    )
    # It leans back like a wave that is about to break
    dorsal = Fin(
        root=(-0.03, 0, 0.2),
        out=(-0.62, 0, 1),
        ahead=(1, 0, 0),
        long=0.36,
        front=((0, 0.2), (0.3, 0.16), (0.6, 0.095), (0.85, 0.02), (1, -0.06)),
        back=((0, -0.13), (0.3, -0.045), (0.6, -0.028), (0.85, -0.045), (1, -0.075)),
        thick=0.066,
    )
    flipper = Fin(
        root=(0.42, 0.13, -0.1),
        out=(-0.55, 1, -0.62),
        ahead=(1, 0.2, 0),
        long=0.42,
        front=((0, 0.09), (0.3, 0.085), (0.6, 0.05), (0.85, 0.0), (1, -0.05)),
        back=((0, -0.07), (0.3, -0.075), (0.6, -0.07), (0.85, -0.068), (1, -0.07)),
        thick=0.052,
    )
    fluke = Fin(
        root=(-0.97, 0, 0.02),
        out=(-0.3, 1, 0),
        ahead=(1, 0, 0),
        long=0.4,
        front=((0, 0.1), (0.3, 0.075), (0.6, 0.03), (0.85, -0.03), (1, -0.09)),
        back=((0, -0.06), (0.15, -0.1), (0.45, -0.095), (0.8, -0.09), (1, -0.108)),
        thick=0.05,
    )

    def shape(points: Points) -> np.ndarray:
        both = mirrored(points)
        solid = join(trunk(points), dorsal(points), 0.03)
        solid = join(solid, flipper(both), 0.028)
        return join(solid, fluke(both), 0.03)

    body = to_mesh("body", shape, (-1.36, -0.66, -0.52), (1.22, 0.66, 0.62), 0.0115, 1500)
    points = points_of(body)
    x, y, z = points
    level = trunk.level(points) + ripple(points, 0.9) * 0.05
    back, side, belly = ink("#3d4a56"), ink("#7f8f9c"), ink("#ece4dc")
    colours = blend(side, back, (level - 0.12) / 0.36)
    colours = blend(colours, belly, (-level - 0.42) / 0.2)
    # Its fins are of the colour of its back, over and under
    fins = np.maximum.reduce(
        [
            (z - 0.25) / 0.02,
            np.where(x < 0.55, (np.abs(y) - 0.215) / 0.02, 0),
            (-0.98 - x) / 0.05,
        ]
    )
    colours = blend(colours, back, fins)
    parts = [finish(body, colours)]
    for way in SIDES:
        mouth = arc(
            [
                (1.128, way * 0.02, -0.048),
                (1.02, way * 0.052, -0.052),
                (0.92, way * 0.074, -0.062),
                (0.84, way * 0.11, -0.056),
                (0.79, way * 0.132, -0.038),
            ],
            7,
        )
        parts.append(tube(mouth, 0.0042, ink("#252d35"), 4))
        parts += eye((0.735, way * 0.141, 0.012), 0.0205, ink("#2a2520"))
    return together("move_dolphin", (0, 0, 0), parts)


WHALE = Trunk(
    top=(
        (-5.2, 0.0),
        (-5.05, 0.15),
        (-4.3, 0.25),
        (-3.1, 0.5),
        (-1.7, 0.86),
        (-0.3, 1.1),
        (1.0, 1.13),
        (2.2, 1.0),
        (3.2, 0.78),
        (4.0, 0.52),
        (4.5, 0.27),
        (4.7, 0.0),
    ),
    bottom=(
        (-5.2, 0.0),
        (-5.05, 0.15),
        (-4.3, 0.27),
        (-3.1, 0.54),
        (-1.7, 0.92),
        (-0.3, 1.16),
        (1.0, 1.28),
        (2.2, 1.3),
        (3.2, 1.12),
        (4.0, 0.78),
        (4.5, 0.4),
        (4.7, 0.0),
    ),
    wide=(
        (-5.2, 0.0),
        (-5.05, 0.1),
        (-4.3, 0.18),
        (-3.1, 0.42),
        (-1.7, 0.8),
        (-0.3, 1.08),
        (1.0, 1.22),
        (2.2, 1.2),
        (3.2, 1.05),
        (4.0, 0.8),
        (4.5, 0.46),
        (4.7, 0.0),
    ),
    middle=((-5.2, 0.12), (-3.1, 0.06), (0, 0.0), (3, -0.05), (4.7, -0.16)),
)
WET, WHITE = ink("#26313b"), ink("#dfe3e2")


def whale() -> bpy.types.Object:
    """A humpback: a small hump, white arms a third of its length, and bumps all over its head."""
    hump = Fin(
        root=(-1.55, 0, 0.78),
        out=(-0.75, 0, 1),
        ahead=(1, 0, 0),
        long=0.52,
        front=((0, 0.75), (0.4, 0.42), (0.75, 0.16), (1, -0.05)),
        back=((0, -0.3), (0.4, -0.16), (0.75, -0.1), (1, -0.09)),
        thick=0.3,
    )
    arm = Fin(
        root=(1.95, 0.95, -0.55),
        out=(-0.62, 1, -0.42),
        ahead=(1, 0.3, 0),
        long=2.9,
        # Its front edge has knuckles, as a hand inside of a glove
        front=(
            (0, 0.3),
            (0.1, 0.36),
            (0.2, 0.3),
            (0.3, 0.35),
            (0.4, 0.27),
            (0.5, 0.31),
            (0.6, 0.21),
            (0.7, 0.24),
            (0.8, 0.12),
            (0.9, 0.1),
            (1, -0.1),
        ),
        back=((0, -0.26), (0.3, -0.34), (0.6, -0.33), (0.85, -0.25), (1, -0.15)),
        thick=0.24,
    )

    def shape(points: Points) -> np.ndarray:
        solid = join(WHALE(points), hump(points), 0.12)
        return join(solid, arm(mirrored(points)), 0.12)

    body = to_mesh("body", shape, (-5.4, -3.5, -2.3), (4.9, 3.5, 1.7), 0.062, 1900)
    points = points_of(body)
    _, y, _ = points
    level = WHALE.level(points) + Noise(5)(points, 0.9, 2) * 0.35
    colours = blend(WET, WHITE, (-level - 0.5) / 0.22)
    colours = blend(colours, WHITE, (np.abs(y) - 1.32) / 0.1)
    parts = [finish(body, colours)]
    for way in SIDES:
        # The folds of its throat, that open when it eats
        for fold in range(6):
            turn = math.radians(-24 - fold * 11)
            line = []
            for x in np.linspace(4.15 - fold * 0.12, 0.7 + fold * 0.1, 7):
                deep, wide = (
                    float(np.interp(x, *zip(*one, strict=True)))
                    for one in (WHALE.bottom, WHALE.wide)
                )
                middle = float(np.interp(x, *zip(*WHALE.middle, strict=True)))
                line.append(
                    (
                        float(x),
                        way * math.cos(turn) * wide * 1.004,
                        middle + math.sin(turn) * deep * 1.004,
                    )
                )
            parts.append(tube(line, 0.022, ink("#7d8a90"), 4))
        mouth = arc(
            [
                (4.68, way * 0.05, -0.2),
                (4.1, way * 0.79, -0.24),
                (3.3, way * 1.05, -0.3),
                (2.75, way * 1.15, -0.52),
            ],
            8,
        )
        parts.append(tube(mouth, 0.03, ink("#141a20"), 4))
        parts += eye((2.62, way * 1.16, -0.3), 0.085, ink("#3a2c22"))
        for x, across, size in ((4.25, 0.24, 0.05), (3.8, 0.36, 0.06), (3.3, 0.44, 0.06)):
            high = float(np.interp(x, *zip(*WHALE.top, strict=True)))
            wide = float(np.interp(x, *zip(*WHALE.wide, strict=True)))
            up = high * math.sqrt(1 - (across / wide) ** 2) - 0.08
            parts.append(bead((x, way * across, up), (size, size, size * 0.8), ink("#36434e"), 4))
    for x in (4.0, 3.5, 3.0):
        high = float(np.interp(x, *zip(*WHALE.top, strict=True))) - 0.08
        parts.append(bead((x, 0, high), (0.065, 0.065, 0.05), ink("#36434e"), 4))
    for way in SIDES:
        parts.append(bead((2.2, way * 0.09, 0.95), (0.14, 0.045, 0.03), BLACK, 5))
    return together("move_whale", (0, 0, 0), parts)


def fluke() -> bpy.types.Object:
    """Its tail, the last thing that is seen of it. White under it, and no two are the same."""
    wing = Fin(
        root=(-0.12, 0, 0),
        out=(-0.34, 1, 0),
        ahead=(1, 0, 0),
        long=1.98,
        front=((0, 0.3), (0.25, 0.28), (0.5, 0.18), (0.75, 0.0), (0.92, -0.2), (1, -0.36)),
        # Notched, as a page that has been turned many times
        back=(
            (0, -0.3),
            (0.08, -0.52),
            (0.2, -0.5),
            (0.28, -0.57),
            (0.4, -0.5),
            (0.48, -0.55),
            (0.6, -0.46),
            (0.68, -0.5),
            (0.8, -0.42),
            (0.88, -0.44),
            (1, -0.4),
        ),
        thick=0.2,
    )

    def shape(points: Points) -> np.ndarray:
        stock = capsule(points, (0.22, 0, 0), (-0.34, 0, 0), 0.13, 0.07)
        return join(stock, wing(mirrored(points)), 0.07)

    tail = to_mesh("tail", shape, (-1.5, -2.1, -0.24), (0.4, 2.1, 0.24), 0.03, 620)
    points = points_of(tail)
    x, y, z = points
    edge = np.clip((np.abs(y) * 0.34 + 0.12 + x + 0.42) / 0.1, 0, 1)
    under = np.clip(-z / 0.015, 0, 1) * edge * np.clip((1.62 - np.abs(y)) / 0.25, 0, 1)
    spots = np.clip((Noise(9)(points, 0.4, 2) + 0.12) / 0.1, 0, 1)
    return together(
        "move_fluke", (0, 0, 0), [finish(tail, blend(WET, WHITE, under * spots * 0.95))]
    )


SKIN, SHADE, PALE = ink("#b8442c"), ink("#7c2318"), ink("#efb79a")


def octopus() -> bpy.types.Object:
    """What is over the water: a bag that leans back, two eyes on their hills, and the siphon."""
    bumps = Noise(21)

    def shape(points: Points) -> np.ndarray:
        x, y, z = points
        both = mirrored(points)
        bag = ellipsoid(points, (-0.75, 0, 2.35), (1.35, 1.32, 1.55))
        bag = join(bag, ellipsoid(points, (-1.25, 0, 3.1), (0.85, 0.9, 0.95)), 0.6)
        head = ellipsoid(points, (0.25, 0, 0.75), (1.15, 1.2, 1.0))
        solid = join(bag, head, 0.55)
        solid = join(solid, ellipsoid(both, (0.72, 0.78, 1.42), (0.46, 0.44, 0.46)), 0.28)
        # Its brow: it is not angry, it is only thinking
        solid = join(solid, capsule(both, (1.0, 0.42, 1.84), (0.35, 1.05, 1.92), 0.13, 0.17), 0.16)
        skirt = ellipsoid(points, (0.1, 0, -0.55), (1.95, 1.95, 0.72))
        solid = join(solid, skirt, 0.5)
        solid = join(
            solid, capsule(points, (0.55, -1.0, 0.75), (0.95, -1.5, 0.95), 0.27, 0.2), 0.16
        )
        return solid - bumps((x, y, z), 0.42, 2) * 0.055

    body = to_mesh("body", shape, (-2.4, -2.2, -1.4), (2.3, 2.2, 4.4), 0.062, 1500)
    points = points_of(body)
    x, _, z = points
    spots = Noise(4)(points, 0.55, 2)
    colours = blend(SKIN, SHADE, (spots - 0.05) / 0.25)
    colours = blend(colours, PALE, (0.35 - z) / 1.2 * np.clip((x + 1.2) / 1.6, 0, 1))
    colours = blend(colours, ink("#d97a55"), (-spots - 0.2) / 0.2)
    parts = [finish(body, colours)]
    for way in SIDES:
        # They look to the front and to both sides, and their pupil is a door that never opens
        parts += [
            bead((1.0, way * 1.02, 1.44), (0.2, 0.22, 0.27), ink("#f0cf6a"), 8),
            bead((1.075, way * 1.12, 1.44), (0.145, 0.145, 0.075), BLACK, 7),
            bead((1.15, way * 1.2, 1.55), (0.035, 0.035, 0.035), GLINT, 4),
        ]
    return together("move_octopus", (0, 0, 0), parts)


def octopus_arm() -> bpy.types.Object:
    """Nine metres, straight. Each ring of its points is a joint: the website makes it curl."""
    works = Works(5)
    rings, sides, long = 26, 9, 9.0

    def thick(t: float) -> float:
        return 0.6 * (1 - t) ** 0.85 + 0.028

    def ring(part: int) -> list[tuple[float, float, float]]:
        t = part / rings
        return [
            (math.cos(a) * thick(t), t * long, math.sin(a) * thick(t))
            for a in (side / sides * math.tau for side in range(sides))
        ]

    works.solid([ring(part) for part in range(rings + 1)], SKIN, "last")
    limb = works.to_object("limb")
    bpy.context.view_layer.objects.active = limb
    limb.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.remove_doubles(threshold=0.0004)
    bpy.ops.object.mode_set(mode="OBJECT")
    limb.data.materials.clear()
    # What it was painted with is not its skin
    for paint in list(limb.data.color_attributes):
        limb.data.color_attributes.remove(paint)
    points = points_of(limb)
    x, y, _ = points
    # The side where its suckers are looks to the inside of the curl
    inside = (-y / np.maximum(np.hypot(x, y), 0.02) + 0.15) / 0.5
    colours = blend(SKIN, SHADE, (Noise(8)(points, 0.7, 2) - 0.02) / 0.25)
    parts = [finish(limb, blend(colours, PALE, inside))]
    for sucker in range(17):
        t = 0.03 + (sucker / 17) ** 0.9 * 0.86
        size, radius = thick(t) * 0.36, thick(t)
        for way in SIDES:
            a = math.radians(24) * way
            place = (
                math.sin(a) * radius,
                -math.cos(a) * radius * 0.98,
                t * long + way * size * 0.5,
            )
            parts.append(bead(place, (size, size * 0.4, size), ink("#f6d9c6"), 3))
            inner = (place[0] * 1.02, place[1] - size * 0.3, place[2])
            if sucker < 8:
                parts.append(bead(inner, (size * 0.5, size * 0.16, size * 0.5), SHADE, 3))
    return together("move_arm", (0, 0, 0), parts)


STEEL, IRON, BRASS = ink("#4a5661"), ink("#2f3942"), ink("#b98a3a")


def nautilus() -> bpy.types.Object:
    """Seventy metres of ship in ten: a spindle of plates, a tower and a saw on its back."""
    works = Works(3)
    sides = 16

    def hull(x: float) -> float:
        # The hoops of brass of the website go round it: they say how wide it is
        return max(0.0, 0.61 + 0.33 * math.sin(((x + 2.6) / 0.86 + 0.6) / 7 * 3.1))

    stations = [
        (-4.35, 0.06),
        (-3.9, 0.3),
        (-3.3, 0.5),
        *((x, hull(x)) for x in (-2.6, -1.7, -0.8, 0.1, 1.0, 1.9, 2.7)),
        (3.3, 0.58),
        (3.9, 0.36),
        (4.35, 0.18),
    ]
    rings = [
        [
            (x, math.sin(a) * wide, math.cos(a) * wide)
            for a in (side / sides * math.tau for side in range(sides))
        ]
        for x, wide in stations
    ]
    for start, (low, high) in enumerate(pairwise(rings)):
        # One plate darker than the next one: that is how it is seen that it is made of plates
        works.solid([low, high], STEEL if start % 2 else ink("#434f5a"), "none")
    works.solid([rings[0], rings[1]], IRON, "first")
    for x, wide in ((4.35, 0.18), (4.9, 0.11), (5.45, 0.06)):
        nose = [
            [
                (x + step * 0.55, math.sin(a) * r, math.cos(a) * r)
                for a in (side / 8 * math.tau for side in range(8))
            ]
            for step, r in ((0, wide), (1, wide * 0.58 if x < 5 else 0.004))
        ]
        works.solid(nose, BRASS, "both")
    # The tower, with its two round eyes: what they shine with is put there by the website
    for low, high, wide, narrow in ((0.8, 1.22, 0.5, 0.4), (1.22, 1.62, 0.4, 0.3)):
        works.solid(
            [
                [
                    (0.7 + math.cos(a) * r * 1.25, y, math.sin(a) * r)
                    for a in (-side / 10 * math.tau for side in range(10))
                ]
                for y, r in ((low, wide), (high, narrow))
            ],
            IRON,
            "last",
        )
    works.ball((0.7, 1.64, 0), (0.2, 0.12, 0.17), BRASS, 6)
    for tooth in range(17):
        x = -3.1 + tooth * 0.36
        if 0.0 < x < 1.4:
            continue
        top = (hull(x) if x < 2.8 else 0.55) - 0.04
        works.solid(
            [
                [
                    (x - 0.17, top, -0.05),
                    (x - 0.17, top, 0.05),
                    (x + 0.17, top, 0.05),
                    (x + 0.17, top, -0.05),
                ],
                [
                    (x + 0.05, top + 0.26, -0.01),
                    (x + 0.05, top + 0.26, 0.01),
                    (x + 0.09, top + 0.26, 0.01),
                    (x + 0.09, top + 0.26, -0.01),
                ],
            ],
            IRON,
            "last",
        )
    # Its rudder, its planes and its screw
    works.box((-3.95, 0, 0), (0.75, 1.7, 0.06), IRON)
    works.box((-3.75, 0, 0), (0.6, 0.06, 2.0), IRON)
    for blade in range(4):
        a = blade / 4 * math.tau
        works.beam((-4.42, 0, 0), (-4.5, math.cos(a) * 0.62, math.sin(a) * 0.62), 0.05, 0.26, BRASS)
    ship = works.to_object("ship")
    parts = [ship]
    for way in SIDES:
        rim = [
            (
                1.7 + math.cos(a) * 0.31,
                -way * (0.905 - abs(math.sin(a)) * 0.02),
                0.28 + math.sin(a) * 0.31,
            )
            for a in np.linspace(0, math.tau, 15)
        ]
        parts.append(tube(rim, 0.045, BRASS, 5))
    return together("move_nautilus", (0, 0, 0), parts)


def bottle() -> bpy.types.Object:
    """Of green glass, with its cork and a paper inside that somebody has rolled."""
    works = Works(2)
    sides = 12
    glass = (
        (-0.19, 0.0),
        (-0.2, 0.1),
        (-0.16, 0.122),
        (0.17, 0.122),
        (0.25, 0.1),
        (0.33, 0.046),
        (0.47, 0.04),
        (0.475, 0.052),
        (0.505, 0.052),
    )
    works.solid(
        [
            [
                (math.cos(a) * max(r, 0.002), y, math.sin(a) * max(r, 0.002))
                for a in (-side / sides * math.tau for side in range(sides))
            ]
            for y, r in glass
        ],
        ink("#1f7a4a"),
        "last",
    )
    works.post((0, 0.5, 0), 0.06, 0.036, ink("#b98a55"), sides=8)
    # The paper is seen through the glass, where the light goes through it
    works.box((0, 0.0, 0.118), (0.1, 0.2, 0.012), ink("#e8dcb8"))
    return works.to_object("move_bottle")


if __name__ == "__main__":
    new_scene()
    export(
        "sea-life",
        [dolphin(), whale(), fluke(), octopus(), octopus_arm(), nautilus(), bottle()],
    )
