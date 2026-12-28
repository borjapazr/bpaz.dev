"""A galleon that has waited for three hundred years in the cave of As Furnas, and what wakes it up.

It sails to the east, with its origin on the water. It has to go through the mouth of the cave, so
its highest mast is under three metres. Each sail is apart and hangs from its yard: the website
opens them. The doubloon stands on its edge between two stones and looks to the north. Its three
holes are the ones of a skull.

Usage: blender --background --python art/pieces/galleon.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import export, new_scene, together
from lib.works import Works, ink

OAK, DARK, PALE = ink("#6b4a2f"), ink("#3a281b"), ink("#8f6b45")
GILT, WEED = ink("#c79a3a"), ink("#4c5f35")
ROPE, CANVAS = ink("#2c2620"), ink("#cbbd99")
BONE, COAT, BLACK = ink("#e4dcc4"), ink("#6e2230"), ink("#17161a")
GLASS, STONE = ink("#f0b347"), ink("#8d877a")
GOLD, SHADE = ink("#e3ac35"), ink("#a8731d")

works = Works(1702)

# Where, how wide it is at its rail and on the water, how high its rail is and how deep it goes
STATIONS = (
    (-2.25, 0.4, 0.2, 1.42, 0.02),
    (-1.85, 0.5, 0.36, 1.36, -0.2),
    (-1.2, 0.58, 0.5, 1.2, -0.3),
    (-0.95, 0.6, 0.54, 0.84, -0.32),
    (0.0, 0.62, 0.56, 0.76, -0.33),
    (0.9, 0.56, 0.45, 0.82, -0.3),
    (1.1, 0.52, 0.4, 1.02, -0.27),
    (1.65, 0.34, 0.2, 1.1, -0.14),
    (2.05, 0.1, 0.04, 1.2, 0.12),
)


def at(x: float, column: int) -> float:
    """What a station says, for any point of the ship."""
    return float(np.interp(x, [one[0] for one in STATIONS], [one[column] for one in STATIONS]))


def side(x: float, height: float) -> float:
    """How far its skin is from the middle, at so many metres over the water."""
    rail, water, top = at(x, 1), at(x, 2), at(x, 3)
    part = max(0.0, min(1.0, height / top))
    # Fat over the water, and narrower where people walk
    return water + (rail - water) * part + 0.1 * math.sin(part * math.pi) * (water / 0.56)


def hull() -> None:
    levels = (0.0, 0.22, 0.45, 0.7, 1.0)
    xs = np.linspace(-2.25, 2.05, 26)
    rows = [
        [(x, at(x, 3) * level, side(x, at(x, 3) * level)) for level in levels] + [(x, at(x, 4), 0)]
        for x in xs
    ]
    for one, other in pairwise(rows):
        for index in range(len(levels) - 1):
            colour = works.uneven(OAK if index != 2 else PALE, 0.16)
            for way in (1, -1):
                corners = [one[index], other[index], other[index + 1], one[index + 1]]
                works.face([(x, y, z * way) for x, y, z in corners][::way], colour)
        for way in (1, -1):
            corners = [one[-1], other[-1], other[0], one[0]]
            works.face([(x, y, z * way) for x, y, z in corners][::way], works.uneven(WEED, 0.25))
    back = rows[0]
    works.face(
        [(x, y, z) for x, y, z in back[:-1]] + [(x, y, -z) for x, y, z in back[:-1][::-1]], DARK
    )
    # The rails, and two thick planks that go round it
    for level, thick, colour in ((1.0, 0.055, DARK), (0.62, 0.05, DARK), (0.33, 0.04, GILT)):
        for one, other in pairwise(xs):
            for way in (1, -1):
                spots = [
                    (x, at(x, 3) * level, (side(x, at(x, 3) * level) + 0.012) * way)
                    for x in (one, other)
                ]
                works.beam(*spots, thick, thick, colour, is_open=True)
    works.beam((2.02, 0.2, 0), (2.12, 1.24, 0), 0.07, 0.09, DARK)
    works.beam((-2.24, 0.0, 0), (-2.3, 0.95, 0), 0.06, 0.12, DARK)


def decks() -> None:
    for start, end, height in ((-2.2, -1.15, 1.18), (-1.0, 0.98, 0.6), (1.05, 1.95, 0.9)):
        planks = 7
        xs = np.linspace(start, end, 6)
        for plank in range(planks):
            low, high = plank / planks * 2 - 1, (plank + 1) / planks * 2 - 1
            for one, other in pairwise(xs):
                a, b = side(one, height) * 0.97, side(other, height) * 0.97
                works.face(
                    [
                        (one, height, low * a + 0.008),
                        (one, height, high * a - 0.008),
                        (other, height, high * b - 0.008),
                        (other, height, low * b + 0.008),
                    ],
                    works.uneven(PALE, 0.14),
                )
    # Where the high decks end, with a door in each
    for x, low, high, way in ((-1.13, 0.6, 1.18, 1), (1.04, 0.6, 0.9, -1)):
        wide = side(x, low) * 0.95
        corners = [(x, low, wide), (x, low, -wide), (x, high, -wide), (x, high, wide)]
        works.face(corners[::way], OAK)
        works.box((x + 0.012 * way, low + 0.14, 0), (0.02, 0.26, 0.17), DARK)
    works.box((0.42, 0.63, 0), (0.42, 0.05, 0.36), DARK)
    for bar in range(-2, 3):
        works.box((0.42, 0.66, bar * 0.07), (0.42, 0.012, 0.018), PALE)
    # Barrels, and a chest that nobody has closed
    for x, z in ((-0.72, 0.36), (-0.55, 0.42), (-0.68, -0.4)):
        works.post((x, 0.6, z), 0.17, 0.07, OAK, 0.065, 9)
        works.post((x, 0.66, z), 0.02, 0.076, DARK, 0.076, 9)
    works.box((-0.2, 0.68, -0.36), (0.26, 0.15, 0.17), OAK, turn=0.3)
    works.box((-0.24, 0.8, -0.44), (0.26, 0.05, 0.17), OAK, turn=0.3, tilt=-1.1)
    for _ in range(26):
        angle, far = works.random.uniform(0, math.tau), works.random.uniform(0, 0.075)
        spot = (
            -0.2 + math.cos(angle) * far * 1.4,
            0.765 + (0.075 - far) * 0.5,
            -0.36 + math.sin(angle) * far * 0.9,
        )
        works.ball(spot, (0.022, 0.009, 0.022), works.uneven(GOLD, 0.2), 4)


def stern() -> None:
    """Its gallery, with light inside after so many years, and a lantern over it."""
    for row, height in enumerate((0.62, 1.0)):
        wide = side(-2.24, height) * 0.9
        for pane in range(4):
            z = (pane - 1.5) / 4 * wide * 2
            works.box((-2.262, height, z), (0.03, 0.17, wide * 0.36), GLASS)
            works.box((-2.28, height, z), (0.02, 0.17, 0.014), DARK)
        works.box((-2.27, height - 0.12, 0), (0.06, 0.035, wide * 2.1), GILT)
        works.box((-2.27, height + 0.12, 0), (0.06, 0.03, wide * 2.1), GILT if row else DARK)
    works.beam((-2.26, 1.4, -0.4), (-2.26, 1.56, 0), 0.05, 0.05, GILT)
    works.beam((-2.26, 1.4, 0.4), (-2.26, 1.56, 0), 0.05, 0.05, GILT)
    works.beam((-2.24, 1.42, 0.26), (-2.36, 1.72, 0.26), 0.022, 0.022, DARK)
    works.post((-2.36, 1.86, 0.26), 0.05, 0.065, DARK, 0.01, 6)
    works.post((-2.36, 1.71, 0.26), 0.02, 0.05, DARK, 0.05, 6)
    for x in (-0.62, -0.22, 0.2, 0.6, 0.98):
        for way in (1, -1):
            y = at(x, 3) * 0.47
            z = (side(x, y) + 0.01) * way
            works.box((x, y, z), (0.13, 0.12, 0.02), BLACK)
            works.box((x, y + 0.1, z + 0.035 * way), (0.14, 0.02, 0.11), OAK, tilt=-0.5 * way)
            works.beam((x, y - 0.01, z), (x, y - 0.01, z + 0.11 * way), 0.045, 0.045, BLACK)


# Each mast: where it is, how high, and its yards, with how high and how long they are
MASTS = (
    (1.18, 0.9, 2.62, ((2.24, 0.98), (1.52, 1.36))),
    (-0.12, 0.6, 2.92, ((2.5, 1.12), (1.58, 1.66))),
    (-1.3, 1.18, 2.5, ((2.3, 0.86),)),
)


def rigging() -> None:
    for x, deck, high, yards in MASTS:
        works.post((x, deck, 0), high - deck, 0.045, OAK, 0.02, 7)
        for y, long in yards:
            works.beam((x + 0.05, y, -long / 2), (x + 0.05, y, long / 2), 0.04, 0.04, DARK)
        nest = yards[-1][0] + 0.12 if len(yards) > 1 else None
        if nest:
            works.post((x, nest, 0), 0.03, 0.13, OAK, 0.15, 9)
            works.ring((x, nest + 0.03, 0), 0.125, 0.15, DARK, tall=0.06, each=0.09)
        # Ropes, with the steps by which one climbs
        for way in (1, -1):
            foot, top = side(x, at(x, 3)) * way, (nest or high - 0.35)
            for step in (-0.2, -0.06, 0.08):
                works.beam((x + step, at(x, 3), foot), (x, top, 0.05 * way), 0.009, 0.009, ROPE)
            for rung in range(1, 7):
                part = rung / 8
                height, z = (
                    at(x, 3) + (top - at(x, 3)) * part,
                    foot * (1 - part) + 0.05 * way * part,
                )
                works.beam(
                    (x - 0.2 * (1 - part), height, z),
                    (x + 0.08 * (1 - part), height, z),
                    0.007,
                    0.007,
                    ROPE,
                )
    works.beam((1.8, 1.05, 0), (2.86, 1.56, 0), 0.06, 0.06, OAK)
    for start, end in (
        ((2.82, 1.54, 0), (1.18, 2.56, 0)),
        ((2.4, 1.34, 0), (1.18, 2.0, 0)),
        ((1.18, 2.58, 0), (-0.12, 2.86, 0)),
        ((-0.12, 2.86, 0), (-1.3, 2.44, 0)),
        ((-1.3, 2.44, 0), (-2.2, 1.45, 0)),
    ):
        works.beam(start, end, 0.009, 0.009, ROPE)


def flag() -> None:
    """The one that all of them have. It has had three hundred years of moths."""
    x, y = -0.14, 2.88
    waves = [(x - step * 0.09, 0.03 * math.sin(step * 1.5)) for step in range(6)]
    for index, ((x1, z1), (x2, z2)) in enumerate(pairwise(waves)):
        low = y - 0.26 + (0.05 if index == 4 else 0)
        works.face([(x1, y - 0.26, z1), (x2, low, z2), (x2, y, z2), (x1, y, z1)], BLACK)
    for way in (1, -1):
        z = 0.026 * way
        works.ball((x - 0.2, y - 0.11, z), (0.045, 0.045, 0.012), BONE, 6)
        works.box((x - 0.2, y - 0.16, z), (0.045, 0.03, 0.02), BONE)
        for eye in (-0.017, 0.017):
            works.ball((x - 0.2 + eye, y - 0.105, z + 0.011 * way), (0.011, 0.012, 0.006), BLACK, 4)
        for lean in (0.7, -0.7):
            works.box((x - 0.2, y - 0.2, z), (0.17, 0.018, 0.014), BONE, roll=lean)


def captain() -> None:
    """He has never let go of the wheel. He lost an eye before all the rest."""
    x, deck = -1.78, 1.18
    works.box((x + 0.3, deck + 0.13, 0), (0.05, 0.26, 0.06), DARK)
    for spoke in range(8):
        a, b = (value / 8 * math.tau for value in (spoke, spoke + 1))
        hub = (x + 0.26, deck + 0.3, 0)
        rim = [(hub[0], hub[1] + math.sin(turn) * 0.135, math.cos(turn) * 0.135) for turn in (a, b)]
        works.beam(rim[0], rim[1], 0.022, 0.022, OAK)
        out = (hub[0], hub[1] + math.sin(a) * 0.18, math.cos(a) * 0.18)
        works.beam(hub, out, 0.014, 0.014, OAK)
    works.solid(
        [
            [
                (x + math.cos(turn) * deep, height, -math.sin(turn) * wide)
                for turn in (index / 8 * math.tau for index in range(8))
            ]
            for height, wide, deep in (
                (deck, 0.15, 0.13),
                (deck + 0.2, 0.1, 0.085),
                (deck + 0.36, 0.13, 0.085),
                (deck + 0.42, 0.06, 0.05),
            )
        ],
        COAT,
    )
    for button in range(4):
        works.ball((x + 0.092, deck + 0.17 + button * 0.05, 0), (0.01, 0.01, 0.01), GILT, 4)
    for way in (1, -1):
        elbow, hand = (x + 0.12, deck + 0.24, 0.17 * way), (x + 0.25, deck + 0.36, 0.11 * way)
        works.beam((x, deck + 0.37, 0.12 * way), elbow, 0.055, 0.055, COAT)
        works.beam(elbow, hand, 0.024, 0.024, BONE)
        works.ball(hand, (0.026, 0.03, 0.02), BONE, 5)
    head = (x + 0.02, deck + 0.52, 0)
    works.ball(head, (0.078, 0.082, 0.07), BONE, 8)
    works.box((head[0] + 0.035, head[1] - 0.075, 0), (0.07, 0.04, 0.075), BONE)
    for tooth in range(-2, 3):
        works.box((head[0] + 0.072, head[1] - 0.066, tooth * 0.014), (0.004, 0.022, 0.003), BLACK)
    works.ball((head[0] + 0.066, head[1] + 0.008, 0.028), (0.016, 0.02, 0.018), BLACK, 6)
    works.ball((head[0] + 0.068, head[1] + 0.008, -0.028), (0.016, 0.026, 0.026), BLACK, 6)
    works.beam(
        (head[0] + 0.07, head[1] + 0.02, -0.03),
        (head[0] - 0.04, head[1] + 0.05, 0.06),
        0.01,
        0.012,
        BLACK,
    )
    works.ball((head[0] + 0.078, head[1] - 0.026, 0), (0.008, 0.014, 0.008), BLACK, 4)
    # A hat of three corners, and a feather that was red
    works.solid(
        [
            [
                (
                    head[0] + math.cos(turn) * wide * (1 + 0.28 * math.cos(turn * 3)),
                    head[1] + up,
                    -math.sin(turn) * wide * (1 + 0.28 * math.cos(turn * 3)),
                )
                for turn in (index / 12 * math.tau for index in range(12))
            ]
            for up, wide in ((0.05, 0.12), (0.062, 0.125), (0.068, 0.075), (0.13, 0.055))
        ],
        BLACK,
    )
    works.beam(
        (head[0] - 0.03, head[1] + 0.09, 0.08),
        (head[0] - 0.17, head[1] + 0.2, 0.06),
        0.012,
        0.045,
        COAT,
    )


def sail(name: str, long: float, tall: float, low: float, seed: int) -> bpy.types.Object:
    """Canvas full of wind, from its yard down. What is missing of it, the moths have."""
    cloth, random = Works(seed), np.random.default_rng(seed)
    columns, rows = 10, 7
    torn = random.random((rows, columns))

    def spot(column: int, row: int) -> tuple[float, float, float]:
        across, down = column / columns * 2 - 1, row / rows
        wide = (long + (low - long) * down) / 2
        full = 0.24 * tall * math.sin(min(1, down * 0.92 + 0.06) * math.pi) * (1 - 0.45 * across**2)
        ragged = 0.05 * tall * math.sin(column * 2.7 + seed) if row == rows else 0
        return (full, -down * tall + ragged, across * wide)

    for row in range(rows):
        for column in range(columns):
            edge = row == rows - 1 or column in (0, columns - 1)
            if torn[row, column] > (0.68 if row == rows - 1 else 0.88 if edge else 0.972):
                continue
            corners = [
                spot(column, row),
                spot(column + 1, row),
                spot(column + 1, row + 1),
                spot(column, row + 1),
            ]
            stain = 0.72 if (column * 7 + row * 3 + seed) % 11 == 0 else 1
            cloth.face(corners, cloth.uneven(tuple(value * stain for value in CANVAS), 0.09))
    for column in range(1, columns, 2):
        for row in range(rows - 1):
            if torn[row, column] < 0.9:
                one, other = spot(column, row), spot(column, row + 1)
                cloth.beam(
                    (one[0] + 0.006, *one[1:]), (other[0] + 0.006, *other[1:]), 0.012, 0.006, ROPE
                )
    return together(name, (0, 0, 0), [cloth.to_object(name)])


def doubloon() -> bpy.types.Object:
    """As big as a plate, or nobody would find it. Through its lowest hole one sees something."""
    radius, thick = 0.42, 0.05
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=radius, depth=thick)
    coin = bpy.context.object
    for x, z, size in ((-0.13, 0.09, 0.082), (0.13, 0.09, 0.082), (0, -0.1, 0.066)):
        bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=size, depth=1, location=(x, z, 0))
        drill = bpy.context.object
        cut = coin.modifiers.new("hole", "BOOLEAN")
        cut.object, cut.operation, cut.solver = drill, "DIFFERENCE", "EXACT"
        bpy.context.view_layer.objects.active = coin
        bpy.ops.object.modifier_apply(modifier=cut.name)
        bpy.data.objects.remove(drill)
    # From lying to standing: its face to the north
    gold = Works(8)
    mesh = coin.data
    for polygon in mesh.polygons:
        corners = [mesh.vertices[index].co for index in polygon.vertices]
        flat = abs(polygon.normal.z) > 0.9
        gold.face([(c.x, c.y, -c.z) for c in corners], GOLD if flat else SHADE)
    bpy.data.objects.remove(coin)
    for face in (1, -1):
        z = face * (thick / 2 + 0.004)
        steps = 40
        for far, wide, colour in ((0.395, 0.034, SHADE), (0.335, 0.012, SHADE)):
            for step in range(steps):
                a, b = (value / steps * math.tau for value in (step, step + 1))
                gold.beam(
                    (math.cos(a) * far, math.sin(a) * far, z),
                    (math.cos(b) * far, math.sin(b) * far, z),
                    0.014,
                    wide,
                    colour,
                )
        # The teeth of the skull, and letters that nobody can read any more
        for tooth in range(-3, 4):
            gold.box((tooth * 0.036, -0.225, z), (0.022, 0.055, 0.014), SHADE)
        for letter in range(26):
            turn = letter / 26 * math.tau
            gold.box(
                (math.cos(turn) * 0.365, math.sin(turn) * 0.365, z),
                (0.012, 0.03 if letter % 3 else 0.018, 0.01),
                SHADE,
                roll=turn - math.pi / 2,
            )
    return together("move_doubloon", (0, 0, 0), [gold.to_object("doubloon")])


def perch() -> bpy.types.Object:
    stones = Works(31)
    for x, y, z, size, turn in (
        (-0.33, 0.1, 0.02, (0.4, 0.42, 0.44), 0.3),
        (0.34, 0.07, -0.03, (0.44, 0.34, 0.4), -0.4),
        (0.02, -0.02, 0.2, (0.5, 0.2, 0.3), 0.1),
        (0.05, -0.03, -0.24, (0.42, 0.18, 0.26), 0.6),
    ):
        wide, tall, deep = size
        rings = []
        for level, much in ((-0.5, 1.05), (-0.05, 1), (0.32, 0.8), (0.5, 0.42)):
            rings.append(
                [
                    Vector((x, y + level * tall, z))
                    + Vector(
                        (
                            math.cos(turn + a)
                            * wide
                            / 2
                            * much
                            * (1 + 0.12 * math.sin(a * 3 + x * 9)),
                            0,
                            -math.sin(turn + a) * deep / 2 * much,
                        )
                    )
                    for a in (index / 9 * math.tau for index in range(9))
                ]
            )
        stones.solid(rings, stones.uneven(STONE, 0.1))
    return together("move_perch", (0, 0, 0), [stones.to_object("perch")])


new_scene()
for build in (hull, decks, stern, rigging, flag, captain):
    build()
things = [together("move_galleon", (0, 0, 0), [works.to_object("ship")])]
names = iter(("fore-top", "fore", "main-top", "main", "mizzen"))
for index, (_, _, _, yards) in enumerate(MASTS):
    for number, (height, long) in enumerate(yards):
        below = yards[number + 1][0] if number + 1 < len(yards) else at(MASTS[index][0], 3) + 0.22
        lower = yards[number + 1][1] * 0.92 if number + 1 < len(yards) else long * 1.02
        things.append(
            sail(
                f"move_sail-{next(names)}",
                long * 0.94,
                (height - below) * 0.94,
                lower,
                11 + index * 3 + number,
            )
        )
things += [doubloon(), perch()]
export("galleon", things)
