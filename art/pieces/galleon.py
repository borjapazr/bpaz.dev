"""A galleon that has waited for three hundred years in the cave of As Furnas, and what wakes it up.

It sails to the east, with its origin on the water. It has to go through the mouth of the cave, so
its highest mast is under three metres. Each sail is apart and hangs from its yard: the website
opens them. Its gold and its flag are apart too: one shines and the other never stops. On the main
sail there is a cross of Saint James, and over its gallery a scallop: it was from here. The doubloon
stands on its edge between two stones and looks to the north. Its three holes are the ones of a
skull.

Usage: blender --background --python art/pieces/galleon.py
"""

import math
import sys
from collections.abc import Callable
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import export, new_scene, together
from lib.works import Works, ink

OAK, DARK, PALE = ink("#6b4a2f"), ink("#3a281b"), ink("#8f6b45")
GILT, WEED, MOSS = ink("#c79a3a"), ink("#3f5430"), ink("#6b7a3c")
ROPE, CANVAS = ink("#2c2620"), ink("#d8caa4")
BONE, COAT, BLACK = ink("#e4dcc4"), ink("#6e2230"), ink("#17161a")
GLASS, STONE = ink("#f6bd55"), ink("#8d877a")
GOLD, SHADE = ink("#e3ac35"), ink("#a8731d")
OLD_RED, OLD_BLUE = ink("#8a3527"), ink("#2f4f6b")

works = Works(1702)
#: What has light inside, and does not wait for the sun
glow = Works(1703)

# Where, how wide it is at its rail and on the water, how high its rail is and how deep it goes
STATIONS = (
    (-2.25, 0.42, 0.2, 1.46, 0.02),
    (-1.85, 0.51, 0.36, 1.38, -0.2),
    (-1.2, 0.59, 0.5, 1.24, -0.3),
    (-0.98, 0.6, 0.54, 0.86, -0.32),
    (0.0, 0.62, 0.56, 0.76, -0.33),
    (0.9, 0.57, 0.46, 0.82, -0.3),
    (1.08, 0.53, 0.41, 1.04, -0.27),
    (1.65, 0.36, 0.21, 1.12, -0.14),
    (2.05, 0.1, 0.04, 1.22, 0.12),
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
    """Planks one over another, and a band that was red, with its gold."""
    levels = (0.0, 0.1, 0.2, 0.3, 0.42, 0.54, 0.66, 0.84, 1.0)
    paints = (WEED, DARK, OAK, OAK, PALE, OAK, OLD_RED, OAK)
    xs = np.linspace(-2.25, 2.05, 30)
    rows = [
        [(x, at(x, 3) * level, side(x, at(x, 3) * level)) for level in levels] + [(x, at(x, 4), 0)]
        for x in xs
    ]
    for number, (one, other) in enumerate(pairwise(rows)):
        for index, paint in enumerate(paints):
            colour = works.uneven(paint, 0.13)
            if index == 1 and number % 3:
                colour = works.uneven(MOSS if number % 2 else WEED, 0.2)
            for way in (1, -1):
                corners = [one[index], other[index], other[index + 1], one[index + 1]]
                works.face([(x, y, z * way) for x, y, z in corners][::way], colour)
        for way in (1, -1):
            corners = [one[-1], other[-1], other[0], one[0]]
            works.face([(x, y, z * way) for x, y, z in corners][::way], WEED)
            # Lozenges of gold along the red band, one yes and one no
            if number % 2:
                continue
            x = (one[0][0] + other[0][0]) / 2
            low, high = at(x, 3) * 0.68, at(x, 3) * 0.82
            z = side(x, (low + high) / 2) + 0.016
            half = (high - low) / 2
            diamond = [(-0.045, half), (0, 0), (0.045, half), (0, 2 * half)]
            works.face([(x + a, low + b, z * way) for a, b in diamond][::way], GILT)
    back = rows[0]
    works.face(
        [(x, y, z) for x, y, z in back[:-1]] + [(x, y, -z) for x, y, z in back[:-1][::-1]], DARK
    )
    wales(xs)
    moss()


def wales(xs: np.ndarray) -> None:
    """The rails, and the thick planks that go round it."""
    for level, thick, colour in (
        (1.0, 0.06, DARK),
        (0.84, 0.035, GILT),
        (0.66, 0.05, DARK),
        (0.42, 0.045, DARK),
    ):
        for one, other in pairwise(xs):
            for way in (1, -1):
                spots = [
                    (x, at(x, 3) * level, (side(x, at(x, 3) * level) + 0.014) * way)
                    for x in (one, other)
                ]
                works.beam(*spots, thick, thick, colour, is_open=True)
    works.beam((2.02, 0.2, 0), (2.14, 1.26, 0), 0.07, 0.09, DARK)
    works.beam((-2.24, 0.0, 0), (-2.3, 0.95, 0), 0.06, 0.12, DARK)


def moss() -> None:
    """What grows in a cave in three centuries, and hangs from its rail."""
    for number in range(26):
        way = 1 if number % 2 else -1
        x = works.random.uniform(-2.1, 1.7)
        top = at(x, 3) * works.random.choice([1.0, 0.66, 0.42])
        long = works.random.uniform(0.12, 0.34)
        z = side(x, top) + 0.03
        works.beam(
            (x, top, z * way),
            (x + 0.02, top - long, (side(x, max(0, top - long)) + 0.03) * way),
            0.03,
            0.012,
            works.uneven(MOSS if number % 3 else WEED, 0.25),
            is_open=True,
        )


def decks() -> None:
    for start, end, height in ((-2.2, -1.15, 1.18), (-1.0, 0.98, 0.6), (1.05, 1.95, 0.92)):
        planks = 7
        xs = np.linspace(start, end, 5)
        for plank in range(planks):
            low, high = plank / planks * 2 - 1, (plank + 1) / planks * 2 - 1
            colour = works.uneven(PALE, 0.16)
            for one, other in pairwise(xs):
                a, b = side(one, height) * 0.97, side(other, height) * 0.97
                works.face(
                    [
                        (one, height, low * a + 0.008),
                        (one, height, high * a - 0.008),
                        (other, height, high * b - 0.008),
                        (other, height, low * b + 0.008),
                    ],
                    colour,
                )
    stairs()
    balusters()
    gear()


def stairs() -> None:
    """Where the high decks end: a door between two windows with light, and a stair at each side."""
    for x, low, high, way in ((-1.13, 0.6, 1.18, 1), (1.04, 0.6, 0.92, -1)):
        wide = side(x, low) * 0.95
        corners = [(x, low, wide), (x, low, -wide), (x, high, -wide), (x, high, wide)]
        works.face(corners[::way], OAK)
        works.box((x + 0.012 * way, low + 0.14, 0), (0.02, 0.26, 0.17), DARK)
        works.box((x + 0.016 * way, low + 0.285, 0), (0.024, 0.03, 0.21), GILT)
        if way > 0:
            for z in (0.17, -0.17):
                glow.box((x + 0.014, low + 0.36, z), (0.02, 0.13, 0.1), GLASS)
                works.box((x + 0.026, low + 0.36, z), (0.012, 0.13, 0.012), DARK)
    for way in (1, -1):
        for step in range(6):
            works.box(
                (-0.72 - step * 0.075, 0.64 + step * 0.095, 0.36 * way), (0.09, 0.03, 0.2), PALE
            )
        for z in (0.25, 0.47):
            works.beam((-0.68, 0.6, z * way), (-1.12, 1.17, z * way), 0.022, 0.05, DARK)


def gear() -> None:
    """The hatch, the capstan, barrels, balls of iron and a bell."""
    works.box((0.52, 0.63, 0), (0.4, 0.05, 0.36), DARK)
    for bar in range(-2, 3):
        works.box((0.52, 0.66, bar * 0.07), (0.4, 0.012, 0.018), PALE)
    works.post((0.16, 0.6, 0), 0.2, 0.07, OAK, 0.05, 8)
    works.post((0.16, 0.8, 0), 0.05, 0.085, DARK, 0.085, 8)
    for bar in range(3):
        turn = bar / 3 * math.pi
        a, b = math.cos(turn) * 0.24, math.sin(turn) * 0.24
        works.beam((0.16 - a, 0.825, -b), (0.16 + a, 0.825, b), 0.018, 0.018, PALE)
    for x, z in ((0.84, 0.36), (0.7, 0.43), (0.86, -0.34)):
        works.post((x, 0.6, z), 0.17, 0.07, OAK, 0.065, 8)
        works.post((x, 0.66, z), 0.02, 0.076, DARK, 0.076, 8)
    for index in range(6):
        works.ball(
            (0.3 + (index % 3) * 0.055, 0.63 + (index // 3) * 0.045, -0.47), (0.027,) * 3, BLACK, 4
        )
    works.beam((-1.1, 1.42, -0.05), (-1.1, 1.42, 0.05), 0.02, 0.02, DARK)
    works.post((-1.1, 1.33, 0), 0.07, 0.045, GILT, 0.02, 7)
    for z in (-0.05, 0.05):
        works.beam((-1.1, 1.18, z), (-1.1, 1.42, z), 0.016, 0.016, DARK)


def balusters() -> None:
    """Turned posts under a gold rail, round the two high decks."""
    for start, end, count in ((-2.2, -1.18, 10), (1.1, 1.82, 7)):
        xs = np.linspace(start, end, count)
        for one, other in pairwise(xs):
            for way in (1, -1):
                spots = [(x, at(x, 3) + 0.13, (at(x, 1) - 0.01) * way) for x in (one, other)]
                works.beam(*spots, 0.032, 0.026, GILT, is_open=True)
                x, y, z = spots[0]
                works.beam((x, y - 0.13, z), (x, y, z), 0.02, 0.02, PALE, is_open=True)
    for x, height in ((-1.15, 1.18), (1.07, 0.92)):
        wide = side(x, height) * 0.9
        for z in np.linspace(-wide, wide, 9):
            if x < 0 and 0.2 < abs(z) < 0.5:
                continue
            works.beam((x, height, z), (x, height + 0.15, z), 0.02, 0.02, PALE, is_open=True)
        works.beam((x, height + 0.16, -wide), (x, height + 0.16, wide), 0.03, 0.026, GILT)


def prow() -> None:
    """The rails that go out over the sea, and who has been looking at the way all this time."""
    for way in (1, -1):
        for lift, thick in ((0.0, 0.03), (0.13, 0.024)):
            curve = (
                (1.78, 0.74 + lift, 0.27 * way),
                (2.1, 0.76 + lift, 0.15 * way),
                (2.38, 0.88 + lift * 0.8, 0.08 * way),
                (2.56, 1.06 + lift * 0.4, 0.03 * way),
            )
            for one, other in pairwise(curve):
                works.beam(one, other, thick, thick * 1.4, GILT, is_open=True)
        for x, y, z in ((1.94, 0.75, 0.21), (2.12, 0.77, 0.145), (2.3, 0.84, 0.1)):
            works.beam((x, y, z * way), (x, y + 0.13, z * way), 0.018, 0.018, OAK, is_open=True)
    works.beam((2.1, 0.62, 0), (2.56, 1.0, 0), 0.05, 0.08, DARK)
    # A siren: her tail goes along the stem, and one hand shows where to
    tail = ((2.3, 0.62), (2.42, 0.72), (2.5, 0.84), (2.58, 0.96), (2.62, 1.06))
    for index, (one, other) in enumerate(pairwise(tail)):
        wide = 0.05 + index * 0.012
        works.beam((*one, 0), (*other, 0), wide, wide, works.uneven(GILT, 0.12))
    for way in (1, -1):
        works.face([(2.3, 0.63, 0), (2.18, 0.54, 0.09 * way), (2.22, 0.66, 0.03 * way)], GILT)
        works.face([(2.22, 0.66, 0.03 * way), (2.18, 0.54, 0.09 * way), (2.3, 0.63, 0)], GILT)
    works.ball((2.64, 1.12, 0), (0.05, 0.075, 0.055), GILT, 6)
    works.ball((2.67, 1.23, 0), (0.042, 0.05, 0.042), GILT, 6)
    works.ball((2.635, 1.225, 0), (0.05, 0.065, 0.055), SHADE, 5)
    works.beam((2.65, 1.16, 0.04), (2.82, 1.2, 0.05), 0.024, 0.024, GILT)
    works.beam((2.63, 1.16, -0.045), (2.55, 1.05, -0.09), 0.024, 0.024, GILT)


def stern() -> None:
    """Its gallery, with light inside after so many years, a scallop over it and three lanterns."""
    for height, tall in ((0.58, 0.2), (0.96, 0.22)):
        wide = side(-2.24, height) * 0.92
        for pane in range(5):
            z = (pane - 2) / 5 * wide * 2
            glow.box((-2.27, height, z), (0.03, tall, wide * 0.27), GLASS)
            glow.ball((-2.268, height + tall / 2, z), (0.016, wide * 0.13, wide * 0.135), GLASS, 5)
            works.box((-2.29, height + 0.02, z), (0.02, tall + 0.05, 0.012), DARK)
            works.box((-2.29, height, z), (0.02, 0.012, wide * 0.27), DARK)
        for pillar in range(6):
            z = (pillar - 2.5) / 5 * wide * 2
            works.post((-2.29, height - tall / 2 - 0.02, z), tall + 0.12, 0.018, GILT, 0.014, 5)
        works.box((-2.3, height - tall / 2 - 0.05, 0), (0.12, 0.045, wide * 2.2), GILT)
        works.box((-2.29, height + tall / 2 + 0.1, 0), (0.09, 0.035, wide * 2.15), OLD_RED)
        for bulge in range(7):
            z = (bulge - 3) / 7 * wide * 2.1
            works.ball((-2.33, height - tall / 2 - 0.1, z), (0.045, 0.04, 0.045), GILT, 4)
    turrets()
    crest()
    guns()


def turrets() -> None:
    """A small tower with windows on each side, and its dome."""
    for way in (1, -1):
        middle = (-2.02, 0, (side(-2.02, 0.8) + 0.03) * way)
        for low, high, wide, top, colour in (
            (0.42, 0.56, 0.02, 0.12, GILT),
            (0.56, 0.62, 0.13, 0.13, OAK),
            (0.62, 0.84, 0.105, 0.105, GLASS),
            (0.84, 0.9, 0.13, 0.13, GILT),
            (0.9, 1.08, 0.12, 0.03, OLD_BLUE),
        ):
            own = glow if colour is GLASS else works
            own.post((middle[0], low, middle[2]), high - low, wide, colour, top, 8)
        for turn in range(8):
            a = turn / 8 * math.tau
            spot = (middle[0] + math.cos(a) * 0.11, 0.62, middle[2] + math.sin(a) * 0.11)
            works.beam(spot, (spot[0], 0.84, spot[2]), 0.014, 0.014, GILT, is_open=True)
        works.ball((middle[0], 1.1, middle[2]), (0.025, 0.035, 0.025), GILT, 5)


def crest() -> None:
    """What was carved over it: waves that go up to a scallop, where all the roads of here end."""
    for way in (1, -1):
        waves = ((0.43, 1.46), (0.34, 1.56), (0.22, 1.56), (0.14, 1.64), (0.0, 1.66))
        for (z1, y1), (z2, y2) in pairwise(waves):
            works.beam((-2.27, y1, z1 * way), (-2.27, y2, z2 * way), 0.06, 0.05, GILT)
        works.ball((-2.27, 1.5, 0.42 * way), (0.05, 0.06, 0.06), GILT, 6)
    corners = [(-2.262, 1.3, 0.42), (-2.262, 1.54, 0.3), (-2.262, 1.62, 0), (-2.262, 1.54, -0.3)]
    works.face([*corners, (-2.262, 1.3, -0.42)], OLD_BLUE)
    for rib in range(9):
        a = (rib - 4) / 4 * 1.12
        end = (-2.3, 1.36 + math.cos(a) * 0.21, math.sin(a) * 0.2)
        works.beam((-2.29, 1.35, 0), end, 0.05, 0.035, works.uneven(GOLD, 0.1))
    works.box((-2.3, 1.345, 0), (0.05, 0.045, 0.12), GOLD)
    for z, high in ((0.3, 1.72), (0.0, 1.9), (-0.3, 1.72)):
        works.beam((-2.26, high - 0.26, z), (-2.38, high - 0.02, z), 0.024, 0.024, DARK)
        works.post((-2.38, high, z), 0.02, 0.055, GILT, 0.055, 6)
        works.post((-2.38, high + 0.13, z), 0.06, 0.07, GILT, 0.01, 6)
        for turn in range(6):
            a = turn / 6 * math.tau
            x, w = -2.38 + math.cos(a) * 0.048, z + math.sin(a) * 0.048
            works.beam((x, high + 0.02, w), (x, high + 0.13, w), 0.01, 0.01, GILT, is_open=True)


GUNS = (-0.66, -0.26, 0.16, 0.56, 0.94)


def guns() -> None:
    """Five on each side, with their lids open. They still have something to say."""
    for x in GUNS:
        for way in (1, -1):
            y = at(x, 3) * 0.54
            z = side(x, y) + 0.012
            works.box((x, y, z * way), (0.17, 0.16, 0.02), GILT)
            works.box((x, y, (z + 0.006) * way), (0.13, 0.12, 0.02), BLACK)
            works.box(
                (x, y + 0.125, (z + 0.05) * way), (0.15, 0.022, 0.13), OLD_RED, tilt=-0.5 * way
            )
            for near, far, thick in ((-0.02, 0.15, 0.062), (0.13, 0.17, 0.078)):
                works.beam(
                    (x, y - 0.012, (z + near) * way),
                    (x, y - 0.012, (z + far) * way),
                    thick,
                    thick,
                    BLACK,
                )
            works.box((x, y - 0.012, (z + 0.171) * way), (0.036, 0.036, 0.004), SHADE)


# Each mast: where it is, how high, and its yards, with how high and how long they are
MASTS = (
    (1.18, 0.92, 2.66, ((2.26, 0.98), (1.54, 1.36))),
    (-0.12, 0.6, 2.94, ((2.52, 1.14), (1.6, 1.66))),
    (-1.3, 1.18, 2.56, ()),
)
#: The last mast has only one, and it leans: from its foot, low and ahead, to its peak
LATEEN = ((-0.86, 1.72), (-1.98, 2.62))


def rigging() -> None:
    """Masts, yards, and the ropes that hold everything."""
    for x, deck, high, yards in MASTS:
        works.post((x, deck, 0), high - deck, 0.048, OAK, 0.02, 8)
        for band in range(3):
            works.post((x, deck + 0.25 + band * 0.3, 0), 0.03, 0.056, DARK, 0.056, 8)
        for y, long in yards:
            for way in (1, -1):
                works.beam((x + 0.05, y, 0), (x + 0.05, y, way * long / 2), 0.036, 0.036, DARK)
                works.beam(
                    (x, y + 0.24, 0), (x + 0.05, y, way * long * 0.42), 0.007, 0.007, ROPE, True
                )
                works.beam(
                    (x + 0.05, y, way * long / 2),
                    (x - 0.75, y - 0.3, way * 0.3),
                    0.006,
                    0.006,
                    ROPE,
                    True,
                )
        nest = yards[-1][0] + 0.12 if yards else None
        if nest:
            works.post((x, nest, 0), 0.03, 0.14, OAK, 0.17, 10)
            works.ring((x, nest + 0.03, 0), 0.14, 0.17, DARK, tall=0.08, each=0.08)
        ladders(x, nest or high - 0.35)
    stays()


def ladders(x: float, top: float) -> None:
    """Ropes from both rails to a mast, with the steps by which one climbs."""
    for way in (1, -1):
        foot = side(x, at(x, 3)) * way
        low = at(x, 3)
        for step in (-0.24, -0.12, 0.0, 0.12):
            works.beam(
                (x + step, low, foot),
                (x + step * 0.1, top, 0.07 * way),
                0.009,
                0.009,
                ROPE,
                True,
            )
            works.ball((x + step, low + 0.03, foot), (0.018, 0.022, 0.012), DARK, 4)
        for rung in range(1, 9):
            part = rung / 10
            height, z = low + (top - low) * part, foot * (1 - part) + 0.07 * way * part
            works.beam(
                (x - 0.24 * (1 - part * 0.9), height, z),
                (x + 0.12 * (1 - part * 0.9), height, z),
                0.007,
                0.007,
                ROPE,
                True,
            )


def stays() -> None:
    """What goes from one mast to the next, the one that leans over the bow, and the anchors."""
    works.beam((-1.3, 2.18, 0.045), (-1.3, 2.26, 0.045), 0.05, 0.05, ROPE)
    works.beam((*LATEEN[0], 0.05), (*LATEEN[1], 0.05), 0.036, 0.036, DARK)
    works.beam((1.8, 1.07, 0), (2.88, 1.6, 0), 0.062, 0.062, OAK)
    works.beam((2.5, 1.4, -0.34), (2.5, 1.4, 0.34), 0.028, 0.028, DARK)
    works.box((2.5, 1.35, 0), (0.05, 0.05, 0.62), CANVAS)
    for start, end in (
        ((2.84, 1.58, 0), (1.18, 2.6, 0)),
        ((2.4, 1.36, 0), (1.18, 2.02, 0)),
        ((1.18, 2.62, 0), (-0.12, 2.88, 0)),
        ((1.1, 1.0, 0), (-0.12, 2.4, 0)),
        ((-0.12, 2.88, 0), (-1.3, 2.5, 0)),
        ((-0.2, 0.7, 0), (-1.3, 2.1, 0)),
        ((-1.3, 2.5, 0), (-2.24, 1.6, 0)),
    ):
        works.beam(start, end, 0.009, 0.009, ROPE, True)
    # Its anchors, at both sides of the bow
    for way in (1, -1):
        x, y, z = 1.5, 0.62, (side(1.5, 0.62) + 0.05) * way
        works.beam((x, y + 0.2, z), (x, y - 0.14, z), 0.028, 0.028, BLACK)
        works.beam((x, y - 0.14, z), (x + 0.11, y - 0.05, z), 0.03, 0.03, BLACK)
        works.beam((x, y - 0.14, z), (x - 0.11, y - 0.05, z), 0.03, 0.03, BLACK)
        works.beam((x - 0.08, y + 0.15, z), (x + 0.08, y + 0.15, z), 0.03, 0.03, OAK)


def bones(
    place: tuple[float, float, float],
    turn: float,
    hands: tuple[tuple[float, float, float], tuple[float, float, float]],
    cloth: tuple[float, float, float],
    sits: bool = False,
    size: float = 0.92,
) -> None:
    """One of the crew. What is left of him, and of his clothes. `hands` are ahead, up and aside."""
    cos, sin = math.cos(turn), math.sin(turn)

    def spot(ahead: float, up: float, aside: float) -> tuple[float, float, float]:
        return (
            place[0] + (ahead * cos + aside * sin) * size,
            place[1] + up * size,
            place[2] + (-ahead * sin + aside * cos) * size,
        )

    hips, neck = 0.1 if sits else 0.26, 0.29 if sits else 0.45
    works.beam(spot(0, hips, 0), spot(0.01, neck, 0), 0.02, 0.02, BONE, is_open=True)
    works.box(spot(0, hips, 0), (0.07, 0.04, 0.1), cloth, turn=turn)
    for rib in range(3):
        up = neck - 0.03 - rib * 0.045
        wide = 0.068 - rib * 0.006
        ring = [spot(math.cos(a) * 0.045, up, math.sin(a) * wide) for a in (0, 1.2, 2.4, 3.9, 5.1)]
        for one, other in pairwise([*ring, ring[0]]):
            works.beam(one, other, 0.012, 0.016, BONE, is_open=True)
    # What is left of a waistcoat
    works.face(
        [
            spot(-0.052, neck, -0.07),
            spot(-0.052, neck, 0.07),
            spot(-0.05, hips + 0.02, 0.05),
            spot(-0.05, hips, -0.06),
        ],
        cloth,
    )
    for way, hand in zip((1, -1), hands, strict=True):
        shoulder, end = spot(0, neck - 0.01, 0.085 * way), spot(*hand)
        elbow = tuple(
            (a + b) / 2 - (0.03 if axis == 1 else 0)
            for axis, (a, b) in enumerate(zip(shoulder, end, strict=True))
        )
        works.beam(shoulder, elbow, 0.018, 0.018, BONE, is_open=True)
        works.beam(elbow, end, 0.016, 0.016, BONE, is_open=True)
        works.box(end, (0.028, 0.028, 0.028), BONE)
        knee = spot(0.13 if sits else 0.02, 0.1 if sits else 0.135, 0.05 * way)
        foot = spot(0.15 if sits else 0.0, 0.0, 0.05 * way)
        works.beam(spot(0, hips, 0.035 * way), knee, 0.022, 0.022, cloth, is_open=True)
        works.beam(knee, foot, 0.018, 0.018, BONE, is_open=True)
        works.box(
            spot(0.17 if sits else 0.02, 0.008, 0.05 * way), (0.06, 0.016, 0.03), BONE, turn=turn
        )
    head = spot(0.012, neck + 0.075, 0)
    works.ball(head, (0.05 * size, 0.054 * size, 0.048 * size), BONE, 6)
    works.box(spot(0.03, neck + 0.025, 0), (0.045, 0.026, 0.05), BONE, turn=turn)
    for way in (1, -1):
        works.box(spot(0.056, neck + 0.08, 0.019 * way), (0.012, 0.02, 0.018), BLACK, turn=turn)
    works.post(spot(-0.002, neck + 0.1, 0), 0.03 * size, 0.054 * size, cloth, 0.03 * size, 7)
    works.beam(
        spot(-0.05, neck + 0.105, 0),
        spot(-0.12, neck + 0.05, 0.03),
        0.02,
        0.012,
        cloth,
        is_open=True,
    )


def crew() -> None:
    # Who looks from the top, who fires, who pulls, and who has sat down by the gold for good.
    # Behind the mast, or the sail would go through him
    bones((-0.23, 1.75, 0.03), 2.2, ((0.26, 0.47, 0.06), (0.09, 0.53, -0.05)), OLD_RED)
    bones((0.18, 0.6, 0.33), -1.57, ((0.16, 0.42, 0.1), (0.12, 0.3, -0.1)), OLD_BLUE)
    works.beam((0.2, 0.98, 0.5), (0.27, 0.86, 0.62), 0.014, 0.014, OAK)
    works.ball((0.275, 0.85, 0.63), (0.02, 0.02, 0.02), GLASS, 4)
    bones((0.9, 0.6, -0.12), 0.35, ((0.15, 0.5, 0.05), (0.13, 0.4, -0.02)), MOSS)
    works.beam((1.16, 1.5, -0.1), (1.0, 0.92, -0.14), 0.012, 0.012, ROPE)
    bones((-0.62, 0.72, 0.1), 0.3, ((0.12, 0.36, 0.08), (0.03, 0.1, -0.16)), COAT, sits=True)
    works.post((-0.5, 1.03, 0.14), 0.09, 0.022, WEED, 0.012, 6)
    bones((1.72, 0.92, 0.08), 0.0, ((0.2, 0.46, 0.05), (0.17, 0.44, -0.02)), OAK)
    works.beam((1.9, 1.34, 0.02), (2.08, 1.37, 0.02), 0.03, 0.03, GILT)


def treasure() -> bpy.types.Object:
    """What went down in Rande, or a part of it. The website makes it shine."""
    gold, middle = Works(77), (-0.42, 0.6, -0.08)
    for chest, (x, z, turn) in enumerate(((-0.12, -0.32, 0.3), (-0.72, -0.36, -0.4))):
        works.box((x, 0.68, z), (0.28, 0.15, 0.18), OAK, turn=turn)
        works.box((x - 0.02, 0.82, z - 0.1), (0.28, 0.05, 0.18), DARK, turn=turn, tilt=-1.1)
        works.box((x, 0.66, z), (0.29, 0.03, 0.19), GILT, turn=turn)
        gold.ball((x, 0.75, z), (0.12, 0.05, 0.075), GOLD, 5)
        middle = (middle[0], middle[1], middle[2] - 0.01 * chest)
    gold.ball((middle[0], 0.58, middle[2]), (0.34, 0.17, 0.27), SHADE, 7)
    for _ in range(95):
        angle, far = gold.random.uniform(0, math.tau), gold.random.uniform(0, 1) ** 0.6
        x, z = math.cos(angle) * far * 0.42, math.sin(angle) * far * 0.32
        height = 0.6 + max(0.0, 0.155 * (1 - far**1.7)) + gold.random.uniform(0, 0.012)
        gold.post(
            (middle[0] + x, height, middle[2] + z), 0.012, 0.026, gold.uneven(GOLD, 0.22), 0.026, 5
        )
    for x, z in ((0.08, 0.05), (-0.16, -0.08)):
        cup = (middle[0] + x, 0.75, middle[2] + z)
        gold.post(cup, 0.05, 0.03, GOLD, 0.012, 6)
        gold.post((cup[0], 0.8, cup[2]), 0.055, 0.015, GOLD, 0.042, 6)
    for index, colour in enumerate((ink("#b3203a"), ink("#1f8a5a"), ink("#2a5bbf"))):
        gold.ball(
            (middle[0] - 0.05 + index * 0.09, 0.755, middle[2] + 0.1), (0.022,) * 3, colour, 4
        )
    return together("move_gold", (0, 0, 0), [gold.to_object("gold")])


def flag() -> bpy.types.Object:
    """The one that all of them have. It has had three hundred years of moths."""
    cloth, columns, rows = Works(13), 12, 7
    long, tall = 0.62, 0.36
    random = np.random.default_rng(5)

    def spot(column: int, row: int) -> tuple[float, float, float]:
        across, down = column / columns, row / rows
        # Its end is in rags: some long, some short
        ragged = random.uniform(0, 0.19) if column == columns else 0
        return (
            -across * long + ragged,
            -down * tall - across * 0.05,
            0.05 * math.sin(across * 7) * across,
        )

    grid = [[spot(column, row) for column in range(columns + 1)] for row in range(rows + 1)]
    for row in range(rows):
        for column in range(columns):
            corners = [
                grid[row][column],
                grid[row][column + 1],
                grid[row + 1][column + 1],
                grid[row + 1][column],
            ]
            cloth.face(corners, cloth.uneven(BLACK, 0.25))
    for way in (1, -1):
        z = 0.03 * way
        cloth.ball((-0.27, -0.15, z), (0.075, 0.075, 0.014), BONE, 7)
        cloth.box((-0.27, -0.225, z), (0.075, 0.045, 0.024), BONE)
        for eye in (-0.029, 0.029):
            cloth.ball((-0.27 + eye, -0.142, z + 0.013 * way), (0.018, 0.02, 0.006), BLACK, 5)
        for lean in (0.6, -0.6):
            cloth.box((-0.27, -0.285, z), (0.27, 0.026, 0.016), BONE, roll=lean)
    return together("move_flag", (0, 0, 0), [cloth.to_object("flag")])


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


def cross_of_saint_james(across: float, down: float) -> bool:
    """Red, with its point down. From -1 to 1 across the sail, and from 0 to 1 down."""
    x, y = abs(across), down
    # A sword: its blade, that gets thinner, and its hilt
    if 0.14 < y < 0.92 and x < (0.115 if y < 0.6 else 0.15 * (0.95 - y) / 0.35):
        return True
    if abs(y - 0.36) < 0.05 and x < 0.46:
        return True
    # Its arms end in a flower, and its top in a heart
    return (
        math.hypot(x - 0.46, (y - 0.36) * 1.15) < 0.125
        or math.hypot(x - 0.07, (y - 0.14) * 1.15) < 0.105
    )


def moths(seed: int) -> Callable[[float, float], bool]:
    """Where the cloth has gone: some big holes, and many small ones by its edges."""
    random = np.random.default_rng(seed)
    spots = [
        (random.uniform(-0.9, 0.9), random.uniform(0.2, 1), random.uniform(0.05, 0.15))
        for _ in range(6)
    ]
    spots += [
        (random.choice([-1, 1]) * random.uniform(0.75, 1), random.uniform(0.1, 1), 0.1)
        for _ in range(4)
    ]

    def gone(across: float, down: float) -> bool:
        return any(math.hypot(across - x, (down - y) * 1.3) < size for x, y, size in spots)

    return gone


#: Where a point of a sail is: from one side to the other, -1 to 1, and from its yard down, 0 to 1
Spot = Callable[[float, float], tuple[float, float, float]]


def weave(columns: int, rows: int, uneven: float, random: np.random.Generator) -> list:
    """The corners of its squares. None is quite where it should, and its last row is in rags."""
    jitter = random.uniform(-0.3, 0.3, (rows + 1, columns + 1, 2)) * uneven
    # The edges stay where the ropes are
    jitter[0] = jitter[:, 0] = jitter[:, -1] = 0
    rags = random.uniform(0, 0.09, columns + 1)
    grid = []
    for row in range(rows + 1):
        line = []
        for column in range(columns + 1):
            across = (column + jitter[row, column, 0]) / columns * 2 - 1
            down = (row + jitter[row, column, 1] * (row < rows)) / rows
            line.append((across, down - (rags[column] if row == rows else 0)))
        grid.append(line)
    return grid


def cloth_of(seed: int, columns: int, rows: int, spot: Spot, has_cross: bool = False) -> Works:
    """Canvas of several pieces, sewn, with what the moths have left of it."""
    cloth, gone = Works(seed), moths(seed)
    random = np.random.default_rng(seed + 1)
    grid = weave(columns, rows, 0.3 if has_cross else 1.0, random)
    patches = [(random.integers(1, columns - 2), random.integers(1, rows - 2)) for _ in range(3)]
    for row in range(rows):
        for column in range(columns):
            corners = [
                grid[row][column],
                grid[row][column + 1],
                grid[row + 1][column + 1],
                grid[row + 1][column],
            ]
            across, down = (sum(values) / 4 for values in zip(*corners, strict=True))
            is_red = has_cross and cross_of_saint_james(across, down)
            # The dye has kept the moths away
            if gone(across, down) and not is_red:
                continue
            stain = 0.9 + 0.1 * math.sin(across * 5 + seed) * math.sin(down * 7 + seed)
            stain *= 0.8 if down > 0.86 else 1
            colour = tuple(value * stain for value in CANVAS)
            if is_red:
                colour = ink("#9c2f26")
            elif any(c <= column <= c + 1 and r <= row <= r + 1 for c, r in patches):
                colour = tuple(value * 0.72 for value in colour)
            cloth.face([spot(*corner) for corner in corners], cloth.uneven(colour, 0.05))
    sew(cloth, rows, spot, lambda x, y: gone(x, y) or (has_cross and cross_of_saint_james(x, y)))
    return cloth


def sew(cloth: Works, rows: int, spot: Spot, is_free: Callable[[float, float], bool]) -> None:
    """The seams between its pieces, and the rope that goes round it."""
    for seam in (-0.5, 0.0, 0.5):
        for step in range(rows):
            if is_free(seam, (step + 0.5) / rows):
                continue
            one, other = spot(seam, step / rows), spot(seam, (step + 1) / rows)
            cloth.beam(
                (one[0] + 0.006, *one[1:]), (other[0] + 0.006, *other[1:]), 0.009, 0.006, ROPE, True
            )
    for edge in (-1.0, 1.0):
        for step in range(rows):
            cloth.beam(
                spot(edge, step / rows), spot(edge, (step + 1) / rows), 0.014, 0.014, ROPE, True
            )


def square_sail(
    name: str, long: float, tall: float, low: float, seed: int, has_cross: bool = False
) -> bpy.types.Object:
    """Full of wind, from its yard down."""

    def spot(across: float, down: float) -> tuple[float, float, float]:
        wide = (long + (low - long) * down) / 2
        full = 0.3 * tall * math.sin(min(1, down * 0.92 + 0.06) * math.pi) * (1 - 0.5 * across**2)
        return (full, -down * tall - 0.05 * tall * (1 - across**2) * down**4 * -1, across * wide)

    cloth = cloth_of(seed, *((24, 22) if has_cross else (14, 11)), spot, has_cross)
    # Tied to its yard, and to the one below by its corners
    for tie in range(7):
        z = (tie / 3 - 1) * long / 2 * 0.95
        cloth.beam((0.0, 0.03, z), (0.0, -0.03, z), 0.02, 0.02, ROPE, True)
    return together(f"move_sail-{name}", (0, 0, 0), [cloth.to_object(name)])


def leaning_sail(
    name: str, corners: tuple, full: float, seed: int, columns: int = 10
) -> bpy.types.Object:
    """A triangle: where it is tied above, ahead and behind. Its middle goes out with the wind."""
    top, ahead, behind = (Vector(corner) for corner in corners)

    def spot(across: float, down: float) -> tuple[float, float, float]:
        part = (across + 1) / 2
        one, other = top.lerp(ahead, down), top.lerp(behind, down)
        point = one.lerp(other, part)
        belly = full * math.sin(part * math.pi) * math.sin(min(1, down) * math.pi * 0.75)
        return (point.x, point.y, point.z + belly)

    cloth = cloth_of(seed, columns, 9, spot)
    return together(f"move_sail-{name}", (0, 0, 0), [cloth.to_object(name)])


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
for build in (hull, decks, prow, stern, rigging, captain, crew):
    build()
gold = treasure()
things = [
    together("move_galleon", (0, 0, 0), [works.to_object("ship")]),
    together("move_glow", (0, 0, 0), [glow.to_object("glow")]),
    gold,
    flag(),
]
names = iter(("fore-top", "fore", "main-top", "main"))
for index, (_, _, _, yards) in enumerate(MASTS):
    for number, (height, long) in enumerate(yards):
        below = yards[number + 1][0] if number + 1 < len(yards) else at(MASTS[index][0], 3) + 0.24
        lower = yards[number + 1][1] * 0.92 if number + 1 < len(yards) else long * 1.02
        name = next(names)
        things.append(
            square_sail(
                name,
                long * 0.94,
                (height - below) * 0.96,
                lower,
                11 + index * 3 + number,
                name == "main-top",
            )
        )
# From the middle of the yard of the last mast, and from the top of the first one
middle = [(a + b) / 2 for a, b in zip(*LATEEN, strict=True)]
low, peak = ((x - middle[0], y - middle[1], 0.02) for x, y in LATEEN)
things.append(
    leaning_sail("mizzen", (peak, low, (-2.02 - middle[0], 1.66 - middle[1], 0.05)), 0.2, 23)
)
things.append(leaning_sail("jib", ((0.06, 0, 0), (1.5, -0.93, 0), (0.42, -1.16, 0.12)), 0.18, 29))
things += [doubloon(), perch()]
export("galleon", things)
