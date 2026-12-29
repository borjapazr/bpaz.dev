"""Who fishes in the rías: a trawler, a seiner, a potter, a mussel boat, a dorna and a launch.

Each one has its trade written on it, so that from far away nobody takes one for another: a gantry,
a net under its crane, a wall of pots, sacks on a deck that is all deck, a brown sail. They look to
the east, with their origin on the water, and somebody works on every one of them.

Usage: blender --background --python art/pieces/boats.py
"""

import math
import sys
from collections.abc import Callable
from dataclasses import dataclass
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import Colour, export, new_scene, together
from lib.works import Works, ink

WHITE, CREAM, STEEL = ink("#eef0ec"), ink("#dcd8c8"), ink("#a9b1b4")
BLACK, RUST, GLASS = ink("#1b1d20"), ink("#8c3a24"), ink("#1c3c54")
WOOD, DARK_WOOD, PALE_WOOD = ink("#96683f"), ink("#5a3d26"), ink("#c09a68")
ORANGE, YELLOW, RED = ink("#dd6a22"), ink("#e6b32c"), ink("#b7322a")
ROPE, NET, CORK = ink("#cdbb8c"), ink("#2f6b58"), ink("#e0a53a")
SKIN, HAIR = ink("#c98f6b"), ink("#33261c")


@dataclass(frozen=True)
class Hull:
    """The body of a boat. Heights are over the water, and each colour is one of its bands."""

    length: float
    beam: float
    bow: float
    waist: float
    stern: float
    paint: Colour
    band: Colour
    rail: Colour
    deck: Colour
    bottom: Colour = RUST
    #: How far its bow leans over the water.
    rake: float = 0.3
    #: How high its sides are over the deck.
    sides: float = 0.17
    #: How much of its beam is left at the stern.
    square: float = 0.86
    #: Boards one over another, as the old ones have them.
    planks: bool = False

    def at(self, x: float) -> float:
        """From 0, at the stern, to 1, at the bow."""
        return (x + self.length / 2) / self.length

    def rail_at(self, x: float) -> float:
        t = self.at(x)
        ahead, behind = max(0.0, (t - 0.42) / 0.58), max(0.0, (0.3 - t) / 0.3)
        up = (self.bow - self.waist) * ahead**1.9 + (self.stern - self.waist) * behind**1.5
        return self.waist + up

    def deck_at(self, x: float) -> float:
        return self.rail_at(x) - self.sides

    def half_at(self, x: float, part: float = 1.0) -> float:
        """Half of its width, from the water, 0, to its rail, 1."""
        t = self.at(x)
        ahead, behind = max(0.0, (t - 0.5) / 0.5), max(0.0, (0.22 - t) / 0.22)
        top = (1 - ahead**2.3) * (1 - (1 - self.square) * behind**1.6)
        water = (1 - ahead**1.5) * (1 - (1 - self.square) * 1.5 * behind**1.4)
        return max(0.012, self.beam / 2 * (water * 0.9 * (1 - part) + top * part))

    def spot(self, x: float, part: float) -> tuple[float, float, float]:
        lean = self.rake * max(0.0, self.at(x) - 0.62) / 0.38 * (part - 0.5)
        return (x + lean, self.rail_at(x) * part, self.half_at(x, part))


def build(works: Works, hull: Hull) -> None:
    xs = np.linspace(-hull.length / 2, hull.length / 2, 15)
    # The bottom, three bands of paint and the band under the rail
    parts = (0.0, 0.12, 0.42, 0.7, 0.8, 1.0)
    paints = (hull.bottom, hull.paint, hull.paint, hull.band, hull.paint)
    if hull.planks:
        parts = (0.0, 0.14, 0.3, 0.46, 0.62, 0.8, 1.0)
        paints = (hull.bottom, *([hull.paint] * 4), hull.band)
    for one, other in pairwise(xs):
        for (low, high), paint in zip(pairwise(parts), paints, strict=True):
            for side in (1, -1):
                lip = 0.014 if hull.planks else 0.0
                corners = [
                    hull.spot(one, low),
                    hull.spot(other, low),
                    hull.spot(other, high),
                    hull.spot(one, high),
                ]
                out = [0.0, 0.0, lip, lip]
                works.face(
                    [(x, y, (z + o) * side) for (x, y, z), o in zip(corners, out, strict=True)][
                        ::side
                    ],
                    works.uneven(paint, 0.05) if hull.planks else paint,
                )
        for side in (1, -1):
            under = [
                (one, -0.22 * min(1, 1.6 - hull.at(one)), 0.0),
                (other, -0.22 * min(1, 1.6 - hull.at(other)), 0.0),
                hull.spot(other, 0),
                hull.spot(one, 0),
            ]
            works.face([(x, y, z * side) for x, y, z in under][::side], hull.bottom)
            # The inside of its sides, that is seen from above, and the deck
            top, low = 1.0, 1 - hull.sides / hull.rail_at(one)
            inner = [hull.spot(x, part) for x, part in ((one, low), (other, low), (other, top))]
            inner.append(hull.spot(one, top))
            works.face(
                [(x, y, max(0.0, z - 0.03) * side) for x, y, z in inner][::-side],
                hull.paint if hull.planks else CREAM,
            )
            rails = [hull.spot(x, 1.0) for x in (one, other)]
            works.beam(
                *[(x, y + 0.012, max(0.0, z - 0.012) * side) for x, y, z in rails],
                0.055,
                0.035,
                hull.rail,
                is_open=True,
            )
        a, b = hull.half_at(one) - 0.03, hull.half_at(other) - 0.03
        lean = [hull.spot(x, 1 - hull.sides / hull.rail_at(x))[0] for x in (one, other)]
        for lane in range(2):
            low, high = lane - 1.0, float(lane)
            works.face(
                [
                    (lean[0], hull.deck_at(one), low * a),
                    (lean[0], hull.deck_at(one), high * a),
                    (lean[1], hull.deck_at(other), high * b),
                    (lean[1], hull.deck_at(other), low * b),
                ],
                hull.deck,
            )
    back = [hull.spot(xs[0], part) for part in parts]
    works.face([*back, *[(x, y, -z) for x, y, z in back[::-1]]], hull.paint)
    works.box((xs[0] - 0.012, back[-1][1] * 0.75, 0), (0.02, 0.05, back[-1][2] * 1.3), hull.band)
    # Its stem, and an anchor at its side
    nose = hull.spot(xs[-1], 1.0)
    works.beam(hull.spot(xs[-1], 0.0), (nose[0], nose[1] + 0.05, 0), 0.05, 0.05, hull.rail)
    x = hull.length * 0.36
    y, z = hull.rail_at(x) * 0.72, hull.half_at(x, 0.72) + 0.03
    works.beam((x, y + 0.08, z), (x, y - 0.06, z), 0.018, 0.018, BLACK)
    works.beam((x - 0.05, y - 0.04, z), (x + 0.05, y - 0.04, z), 0.018, 0.018, BLACK)


def wheelhouse(
    works: Works,
    place: tuple[float, float],
    size: tuple[float, float, float],
    wall: Colour,
    roof: Colour,
    floors: int = 1,
) -> float:
    """White walls, a window in every direction and a roof with a brim. Returns how high it ends."""
    x, y = place
    long, tall, wide = size
    for floor in range(floors):
        less = 1 - floor * 0.2
        low = y + floor * tall
        deep, w = long * less, wide * less
        lean = 0.07
        rings = [
            [(x - deep / 2, low, w / 2), (x + deep / 2, low, w / 2)],
            [(x - deep / 2, low + tall, w / 2), (x + deep / 2 + lean, low + tall, w / 2)],
        ]
        works.solid([[*ring, *[(a, b, -c) for a, b, c in ring[::-1]]] for ring in rings], wall)
        mid, high = low + tall * 0.64, tall * 0.36
        for pane in range(3):
            z = (pane - 1) * w * 0.31
            works.box(
                (x + deep / 2 + lean * 0.66 + 0.012, mid, z),
                (0.02, high, w * 0.26),
                GLASS,
                roll=-0.17,
            )
        for side in (1, -1):
            for pane in range(2):
                works.box(
                    (x - deep * 0.2 + pane * deep * 0.42, mid, side * (w / 2 + 0.008)),
                    (deep * 0.32, high * 0.9, 0.02),
                    GLASS,
                )
        works.box(
            (x - deep / 2 - 0.01, low + tall * 0.4, w * 0.18), (0.02, tall * 0.72, w * 0.3), roof
        )
        works.box((x + 0.03, low + tall + 0.018, 0), (deep + 0.18, 0.04, w + 0.12), roof)
    top = y + floors * tall + 0.04
    # A life ring, and what is always on a roof: a radar and an antenna
    small = 1 - (floors - 1) * 0.2
    for turn in range(10):
        a, b = turn / 10 * math.tau, (turn + 1) / 10 * math.tau
        z = wide / 2 + 0.03
        ring = [
            (x - long * 0.02 + math.cos(v) * 0.075, y + tall * 0.3 + math.sin(v) * 0.075, z)
            for v in (a, b)
        ]
        works.beam(*ring, 0.03, 0.03, ORANGE if turn % 5 < 3 else WHITE, is_open=True)
    works.post((x - long * 0.1 * small, top, 0), 0.12, 0.02, STEEL)
    works.box((x - long * 0.1 * small, top + 0.14, 0), (0.05, 0.04, 0.34 * small), WHITE, turn=0.5)
    works.beam(
        (x - long * 0.3 * small, top, wide * 0.3 * small),
        (x - long * 0.36 * small, top + 0.6, wide * 0.32 * small),
        0.01,
        0.01,
        WHITE,
    )
    return top


def mast(works: Works, x: float, foot: float, top: float, colour: Colour = WHITE) -> None:
    works.post((x, foot, 0), top - foot, 0.032, colour, 0.018, 6)
    works.beam((x, top - 0.22, -0.17), (x, top - 0.22, 0.17), 0.018, 0.018, colour)


def boom(works: Works, foot: tuple, end: tuple, colour: Colour, thick: float = 0.045) -> None:
    works.beam(foot, end, thick, thick, colour)


def rope(works: Works, start: tuple, end: tuple, falls: float = 0.0) -> None:
    """A line of four stretches. The looser it is, the more it hangs."""
    spots = []
    for step in range(5):
        part = step / 4
        x, y, z = (a + (b - a) * part for a, b in zip(start, end, strict=True))
        spots.append((x, y - falls * math.sin(part * math.pi), z))
    for one, other in pairwise(spots):
        works.beam(one, other, 0.009, 0.009, BLACK, is_open=True)


def sailor(
    works: Works,
    place: tuple[float, float, float],
    turn: float,
    coat: Colour,
    hands: tuple[float, float] = (0.35, 0.35),
    leans: float = 0.0,
    sits: bool = False,
) -> None:
    """Somebody in oilskins, of a metre as everybody here. `hands` says how high each one is."""
    cos, sin = math.cos(turn), math.sin(turn)

    def at(ahead: float, up: float, aside: float) -> tuple[float, float, float]:
        ahead += up * leans
        return (
            place[0] + ahead * cos + aside * sin,
            place[1] + up - (0.2 if sits else 0),
            place[2] - ahead * sin + aside * cos,
        )

    for side in (1, -1):
        knee = at(0.2 if sits else 0.02, 0.44 if sits else 0.25, side * 0.07)
        foot = at(0.22 if sits else 0.0, 0.22 if sits else 0.0, side * 0.07)
        works.beam(at(0, 0.47, side * 0.055), knee, 0.09, 0.09, coat, is_open=True)
        works.beam(knee, foot, 0.085, 0.085, YELLOW if coat is ORANGE else BLACK, is_open=True)
        up = hands[0 if side > 0 else 1]
        elbow, hand = at(0.06, 0.55, side * 0.17), at(0.24, 0.45 + up * 0.5, side * 0.1)
        works.beam(at(0, 0.72, side * 0.11), elbow, 0.065, 0.065, coat, is_open=True)
        works.beam(elbow, hand, 0.055, 0.055, coat, is_open=True)
        works.box(hand, (0.055, 0.055, 0.055), SKIN)
    works.solid(
        [
            [
                at(math.cos(a) * deep, up, math.sin(a) * wide)
                for a in (index / 6 * math.tau for index in range(6))
            ]
            for up, wide, deep in (
                (0.42, 0.1, 0.08),
                (0.6, 0.12, 0.09),
                (0.74, 0.12, 0.08),
                (0.8, 0.05, 0.05),
            )
        ][::-1],
        coat,
    )
    works.ball(at(0.01, 0.89, 0), (0.075, 0.088, 0.075), SKIN, 5)
    works.ball(at(-0.012, 0.935, 0), (0.083, 0.06, 0.083), HAIR if coat is not ORANGE else coat, 4)


def crate(works: Works, place: tuple[float, float, float], fish: Colour, turn: float = 0) -> None:
    works.box(place, (0.24, 0.1, 0.17), ink("#3f74a8"), turn=turn)
    works.box((place[0], place[1] + 0.045, place[2]), (0.2, 0.03, 0.13), fish, turn=turn)


def heap(works: Works, middle: tuple, size: tuple, colour: Colour, seed: int) -> None:
    """A net that somebody has let fall: folds over folds, and its floats round it."""
    random = np.random.default_rng(seed)
    x, y, z = middle
    long, tall, wide = size
    for _ in range(9):
        a, b = random.uniform(-0.33, 0.33, 2)
        works.ball(
            (x + a * long, y + tall * 0.24, z + b * wide),
            (long * 0.24, tall * random.uniform(0.45, 0.8), wide * 0.27),
            works.uneven(colour, 0.22),
            4,
        )
    for index in range(9):
        angle = index / 9 * math.tau
        works.ball(
            (
                x + math.cos(angle) * long * 0.47,
                y + 0.05 + 0.03 * math.sin(index * 2.3),
                z + math.sin(angle) * wide * 0.47,
            ),
            (0.036, 0.03, 0.036),
            CORK if index % 4 else ORANGE,
            4,
        )


def trawler(works: Works) -> None:
    """Blue steel, a house near the bow and a gantry at the stern with a green net on its drum."""
    hull = Hull(5.0, 1.56, 1.16, 0.62, 0.74, ink("#1d4a86"), WHITE, WHITE, ink("#3d7a63"))
    build(works, hull)
    top = wheelhouse(works, (0.95, hull.deck_at(0.95)), (0.95, 0.6, 0.92), WHITE, ink("#1d4a86"), 2)
    mast(works, 0.62, top, top + 0.62)
    works.box((-0.02, hull.deck_at(0) + 0.24, 0.34), (0.3, 0.48, 0.24), YELLOW)
    works.box((-0.02, hull.deck_at(0) + 0.5, 0.34), (0.32, 0.07, 0.26), BLACK)
    # The gantry, with the two doors that open the net under the water
    for side in (1, -1):
        works.beam((-2.1, 0.5, side * 0.6), (-2.24, 1.86, side * 0.5), 0.07, 0.07, YELLOW)
        works.beam((-1.7, 0.5, side * 0.6), (-2.2, 1.6, side * 0.5), 0.05, 0.05, YELLOW)
        works.box((-2.42, 1.16, side * 0.46), (0.06, 0.5, 0.3), RUST, roll=0.1)
        rope(works, (-2.24, 1.84, side * 0.46), (-2.42, 1.4, side * 0.46))
        rope(works, (-2.24, 1.84, side * 0.3), (0.62, top + 0.4, 0), 0.08)
    works.beam((-2.24, 1.86, -0.56), (-2.24, 1.86, 0.56), 0.09, 0.09, YELLOW)
    drum = [
        [
            (-1.5 + math.cos(a) * r, 0.78 + math.sin(a) * r, z)
            for a in (index / 10 * math.tau for index in range(10))
        ]
        for z, r in (
            (-0.42, 0.3),
            (-0.36, 0.3),
            (-0.35, 0.21),
            (0.35, 0.21),
            (0.36, 0.3),
            (0.42, 0.3),
        )
    ]
    works.solid(drum, NET)
    for index in range(5):
        works.ball((-1.5, 1.0, -0.28 + index * 0.14), (0.05, 0.045, 0.05), ORANGE, 4)
    crate(works, (-0.62, 0.52, -0.42), STEEL)
    crate(works, (-0.62, 0.62, -0.42), STEEL, 0.1)
    crate(works, (-0.92, 0.52, -0.44), STEEL, -0.1)
    sailor(works, (-0.86, 0.45, 0.16), 2.7, ORANGE, (0.5, 0.2))
    sailor(works, (-1.95, 0.52, -0.2), 0.3, YELLOW, (0.7, 0.7), 0.1)


def seiner(works: Works) -> None:
    """White and green, with a brown net as big as its stern, that a pulley lifts from the sea."""
    hull = Hull(5.6, 1.7, 1.3, 0.66, 0.7, WHITE, ink("#1f7a4d"), ink("#1f7a4d"), ink("#8a5a3c"))
    build(works, hull)
    top = wheelhouse(works, (0.75, hull.deck_at(0.75)), (1.15, 0.62, 1.0), WHITE, ink("#1f7a4d"), 2)
    mast(works, 0.35, top, top + 0.8)
    for side in (1, -1):
        for lamp in range(3):
            works.ball(
                (0.35, top + 0.58, side * (0.07 + lamp * 0.05)), (0.03, 0.03, 0.02), YELLOW, 4
            )
    # Its crane and the pulley, with the net that comes in through it
    works.post((-0.5, 0.5, 0.5), 1.35, 0.06, ORANGE, 0.05)
    boom(works, (-0.5, 1.82, 0.5), (-1.55, 2.3, 0.05), ORANGE, 0.075)
    works.beam((-0.5, 1.2, 0.5), (-1.05, 2.05, 0.28), 0.04, 0.04, STEEL)
    works.ball((-1.55, 2.12, 0.05), (0.15, 0.15, 0.07), BLACK, 7)
    for index in range(7):
        part = index / 6
        works.ball(
            (-1.56 - 0.04 * math.sin(part * 5), 2.0 - part * 1.2, 0.05 + 0.05 * math.sin(part * 7)),
            (0.09 + part * 0.13, 0.12, 0.08 + part * 0.13),
            works.uneven(ink("#5a3a2c"), 0.2),
            4,
        )
    heap(works, (-1.62, 0.5, 0), (1.5, 0.52, 1.2), ink("#5a3a2c"), 5)
    # The small boat that takes the end of the net goes on its stern
    for ring in range(3):
        works.box(
            (-2.62 + ring * 0.05, 0.86 + ring * 0.07, 0), (0.36, 0.08, 0.78 + ring * 0.08), RED
        )
    crate(works, (-0.2, 0.55, -0.55), STEEL)
    crate(works, (-0.2, 0.65, -0.55), STEEL)
    sailor(works, (-0.72, 0.49, -0.35), 3.3, ORANGE, (0.6, 0.9))
    sailor(works, (-1.2, 0.5, 0.62), 2.2, ink("#2d5b3f"), (0.5, 0.5), 0.12)
    sailor(works, (2.05, 0.85, 0), 0.0, YELLOW, (0.2, 0.2))


def potter(works: Works) -> None:
    """Wood, red and white, with a small house behind and a wall of pots for the octopus."""
    hull = Hull(4.2, 1.36, 1.0, 0.56, 0.62, RED, WHITE, ink("#2a5d8f"), PALE_WOOD, ink("#22414f"))
    build(works, hull)
    top = wheelhouse(works, (-0.95, hull.deck_at(-0.95)), (0.72, 0.78, 0.72), WHITE, ink("#2a5d8f"))
    mast(works, -0.45, hull.deck_at(-0.45), 2.2, PALE_WOOD)
    # A small sail to keep it still, as red as its hull
    works.face([(-1.42, top + 0.06, 0), (-0.5, top + 0.1, 0), (-0.47, 2.12, 0)], ORANGE)
    works.face([(-0.47, 2.12, 0), (-0.5, top + 0.1, 0), (-1.42, top + 0.06, 0)], ORANGE)
    for level in range(3):
        for row in range(3 if level < 2 else 2):
            for column in range(3 - (level == 2)):
                x, z = 0.12 + row * 0.3, (column - (2 - (level == 2)) / 2) * 0.31
                y = hull.deck_at(x) + 0.09 + level * 0.17
                works.box((x, y, z), (0.26, 0.14, 0.26), works.uneven(ink("#2b5f73"), 0.25))
                works.box((x, y + 0.075, z), (0.28, 0.016, 0.28), BLACK)
                works.box((x, y + 0.085, z), (0.09, 0.02, 0.09), ORANGE if row % 2 else CORK)
    for index, x in enumerate((1.12, 1.26, 1.4)):
        works.ball((x, hull.deck_at(x) + 0.12, 0.12 - index * 0.13), (0.085, 0.1, 0.085), ORANGE, 6)
    works.beam((1.3, hull.deck_at(1.3), -0.1), (1.42, 1.72, -0.12), 0.014, 0.014, BLACK)
    works.box((1.46, 1.62, -0.12), (0.16, 0.12, 0.012), ORANGE)
    # The hauler at its side, and who takes the pots out
    works.post((-0.18, hull.deck_at(-0.2), 0.52), 0.34, 0.035, STEEL)
    works.ball((-0.18, 0.78, 0.6), (0.1, 0.1, 0.04), STEEL, 7)
    sailor(works, (-0.3, hull.deck_at(-0.3), 0.22), -1.5, ORANGE, (0.4, 0.4), 0.12)


def mussel(works: Works) -> None:
    """All of it is deck: a crane, sacks full of mussels and a rope of them just out of the sea."""
    hull = Hull(
        5.4, 1.84, 0.86, 0.56, 0.58, ink("#2f7d74"), YELLOW, WHITE, ink("#7f8a88"), sides=0.1
    )
    build(works, hull)
    wheelhouse(works, (1.42, hull.deck_at(1.42)), (0.78, 0.76, 0.84), WHITE, ink("#d9892b"))
    works.post((0.5, 0.46, 0.0), 1.5, 0.08, YELLOW, 0.06, 8)
    boom(works, (0.5, 1.92, 0), (-0.75, 2.32, 0.5), YELLOW, 0.085)
    boom(works, (-0.75, 2.32, 0.5), (-1.36, 2.02, 0.74), YELLOW, 0.06)
    works.beam((0.42, 1.25, 0.04), (-0.35, 2.14, 0.35), 0.045, 0.045, STEEL)
    rope(works, (-1.36, 2.02, 0.74), (-1.36, 1.7, 0.74))
    random = np.random.default_rng(3)
    for index in range(8):
        works.ball(
            (-1.36 + random.uniform(-0.02, 0.02), 1.64 - index * 0.14, 0.74),
            (0.09, 0.1, 0.09),
            works.uneven(ink("#20222e") if index % 3 else ink("#4b3a2c"), 0.3),
            4,
        )
    for row in range(4):
        for column in range(3):
            x, z = -2.1 + row * 0.44, (column - 1) * 0.46
            if row == 1 and column == 2:
                continue
            works.ball(
                (x, 0.58 + (0.02 if column % 2 else 0), z),
                (0.2, 0.17, 0.2),
                works.uneven(
                    (ink("#2a2d3d"), ink("#c9552a"), ink("#3a3344"))[(row + column) % 3], 0.2
                ),
                5,
            )
            works.box((x, 0.77, z), (0.07, 0.07, 0.07), ROPE, turn=0.6)
    sailor(works, (-0.4, 0.46, 0.45), 2.4, ORANGE, (0.8, 0.8))
    sailor(works, (-0.3, 0.46, -0.5), 2.9, ink("#2d5b8f"), (0.4, 0.3), 0.1)


def dorna(works: Works) -> None:
    """The one that has been here for a thousand years: boards, a brown sail and who steers it."""
    hull = Hull(
        3.7,
        1.16,
        0.92,
        0.4,
        0.62,
        ink("#2b2622"),
        ink("#3f8f5a"),
        ink("#c8402c"),
        PALE_WOOD,
        ink("#2b2622"),
        rake=0.42,
        sides=0.26,
        square=0.56,
        planks=True,
    )
    build(works, hull)
    for x in (-0.8, 0.05, 0.85):
        works.box((x, hull.rail_at(x) - 0.08, 0), (0.17, 0.035, hull.half_at(x) * 1.86), WOOD)
    foot, top = (0.72, hull.deck_at(0.7), 0.0), (0.5, 2.72, 0.0)
    works.beam(foot, top, 0.06, 0.06, WOOD)
    # A sail with four corners that hangs from its yard, full of wind
    low, high = (-1.18, 0.86, 0.1), (0.98, 0.94, 0.0)
    peak, throat = (-0.72, 3.16, 0.14), (0.86, 2.2, 0.0)
    columns, rows = 8, 7

    def spot(column: int, row: int) -> tuple[float, float, float]:
        across, up = column / columns, row / rows
        one = [a + (b - a) * across for a, b in zip(low, high, strict=True)]
        other = [a + (b - a) * across for a, b in zip(peak, throat, strict=True)]
        x, y, z = (a + (b - a) * up for a, b in zip(one, other, strict=True))
        full = 0.34 * math.sin(across * math.pi) ** 0.8 * math.sin(min(1, 0.2 + up) * math.pi * 0.8)
        return (x, y, z + full)

    for row in range(rows):
        for column in range(columns):
            corners = [
                spot(column, row),
                spot(column + 1, row),
                spot(column + 1, row + 1),
                spot(column, row + 1),
            ]
            light = 1.12 if column % 2 else 0.94
            works.face(corners, works.uneven(tuple(v * light for v in ink("#9a4227")), 0.05))
    works.beam(peak, (1.02, 2.1, 0.0), 0.045, 0.045, PALE_WOOD)
    rope(works, low, (-1.3, 0.62, 0.2))
    rope(works, high, (1.62, 0.86, 0))
    # Its rudder, its oars and what there is to eat today
    works.box((-1.92, 0.24, 0), (0.12, 0.7, 0.035), WOOD)
    works.beam((-1.9, 0.68, 0), (-1.3, 0.72, 0.06), 0.035, 0.035, WOOD)
    for side in (1, -1):
        works.beam((-0.9, 0.44, side * 0.3), (1.0, 0.56, side * 0.26), 0.028, 0.028, PALE_WOOD)
    works.ball((0.3, 0.3, 0.12), (0.15, 0.1, 0.13), ROPE, 5)
    works.ball((0.3, 0.38, 0.12), (0.12, 0.05, 0.1), STEEL, 5)
    sailor(works, (-1.12, 0.4, 0.12), 0.1, ink("#2d4a6b"), (0.35, 0.15), sits=True)


def launch(works: Works) -> None:
    """An open boat with an engine at its stern: two that go for shellfish, and a rake each."""
    hull = Hull(
        3.0,
        1.02,
        0.66,
        0.4,
        0.42,
        ink("#e9e4d4"),
        ink("#2a6fa8"),
        ink("#2a6fa8"),
        PALE_WOOD,
        ink("#2a6fa8"),
        rake=0.36,
        sides=0.26,
        square=0.94,
    )
    build(works, hull)
    for x in (-0.62, 0.42):
        works.box((x, hull.rail_at(x) - 0.07, 0), (0.18, 0.035, hull.half_at(x) * 1.88), WOOD)
    works.box((-1.58, 0.5, 0), (0.2, 0.26, 0.2), BLACK)
    works.box((-1.58, 0.65, 0), (0.22, 0.06, 0.22), RED)
    works.beam((-1.62, 0.4, 0), (-1.64, -0.1, 0), 0.07, 0.07, BLACK)
    works.beam((-1.48, 0.56, 0), (-1.12, 0.62, 0.1), 0.03, 0.03, BLACK)
    for side in (1, -1):
        works.beam((-0.5, 0.42, side * 0.3), (1.3, 0.74, side * 0.12), 0.022, 0.022, PALE_WOOD)
        works.box((1.32, 0.75, side * 0.12), (0.05, 0.1, 0.2), STEEL)
    works.ball((0.86, 0.3, 0), (0.17, 0.12, 0.15), ROPE, 6)
    works.ball((0.86, 0.39, 0), (0.13, 0.05, 0.11), ink("#6b5f56"), 5)
    works.box((0.05, 0.24, -0.2), (0.24, 0.16, 0.18), ORANGE)
    sailor(works, (-0.98, 0.38, 0.12), 0.0, ink("#2d5b3f"), (0.25, 0.2), sits=True)
    sailor(works, (0.3, 0.17, 0.05), 0.5, YELLOW, (0.55, 0.75), 0.05)


FLEET: dict[str, Callable[[Works], None]] = {
    "trawler": trawler,
    "seiner": seiner,
    "potter": potter,
    "mussel": mussel,
    "dorna": dorna,
    "launch": launch,
}

new_scene()
boats: list[bpy.types.Object] = []
for number, (name, model) in enumerate(FLEET.items()):
    paint = Works(100 + number)
    model(paint)
    boats.append(together(f"move_{name}", (0, 0, 0), [paint.to_object(name)]))
export("boats", boats)
