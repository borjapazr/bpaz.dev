"""Who works on the open sea and who goes by: a mussel raft, a cruise ship and a freighter.

They look to the east, with their origin on the water. `@bpaz/map-data` says where each one is.

Usage: blender --background --python art/pieces/offshore.py
"""

import sys
from pathlib import Path

import bpy

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import export, new_scene, together
from lib.works import Works, ink

EUCALYPTUS, WET = ink("#8d7f6b"), ink("#5d564c")
FLOAT, HUT, ROOF = ink("#c9c4b6"), ink("#dfe3e2"), ink("#4f7fa3")
WHITE, SHADE, NAVY = ink("#f3f4f1"), ink("#d5dade"), ink("#1b3a72")
RED, ORANGE, POOL = ink("#a33327"), ink("#d9752b"), ink("#4fb3c9")
GLASS = ink("#ffffff")


def raft() -> bpy.types.Object:
    """A batea: a floor of eucalyptus over its floats. The mussels hang under it, on ropes."""
    works = Works(7)
    for x in (-1.45, 0, 1.45):
        for z in (-1.15, 1.15):
            works.box((x, 0.04, z), (0.8, 0.4, 0.44), FLOAT)
    for z in (-1.3, -0.45, 0.45, 1.3):
        works.box((0, 0.3, z), (4.6, 0.13, 0.12), works.uneven(EUCALYPTUS))
    for step in range(12):
        works.box((-2.1 + step * 0.382, 0.4, 0), (0.09, 0.07, 3.3), works.uneven(EUCALYPTUS, 0.2))
    works.box((0.35, 0.72, 0.2), (0.85, 0.58, 0.75), HUT)
    works.box((0.35, 1.04, 0.2), (0.98, 0.07, 0.88), ROOF)
    works.box((-1.2, 0.5, -0.7), (0.5, 0.14, 0.4), WET)
    return works.to_object("raft")


LONG, WIDE = 30.0, 1.9


def width_at(x: float) -> float:
    """Half of it. A ship is as wide as it is almost to its bow, and then it ends at once."""
    ahead = max(0.0, (x - LONG * 0.2) / (LONG * 0.3))
    behind = max(0.0, (-x - LONG * 0.42) / (LONG * 0.08))
    return WIDE * (1 - ahead**2.1) * (1 - 0.16 * behind**2)


def slab(start: float, end: float, low: float, high: float, colour, narrow: float = 1.0) -> list:
    """A deck, from side to side, that follows the shape of the hull."""
    steps = 10
    spots = [start + (end - start) * step / steps for step in range(steps + 1)]
    outline = [(x, width_at(x) * narrow) for x in spots]
    outline += [(x, -width_at(x) * narrow) for x in reversed(spots)]
    return [[(x, level, z) for x, z in outline] for level in (low, high)], colour


def cruise() -> list[bpy.types.Object]:
    ship, windows = Works(11), Works(12)
    half = LONG / 2
    for rings, colour in (
        slab(-half, half * 0.985, -0.2, 0.12, RED, 0.94),
        slab(-half, half * 0.99, 0.12, 1.55, NAVY),
        slab(-half, half * 0.99, 1.55, 1.72, WHITE, 1.01),
        slab(-half * 0.95, half * 0.72, 1.72, 2.42, WHITE, 0.96),
        slab(-half * 0.93, half * 0.68, 2.5, 3.2, WHITE, 0.94),
        slab(-half * 0.9, half * 0.63, 3.28, 3.98, WHITE, 0.92),
        slab(-half * 0.84, half * 0.58, 4.06, 4.7, WHITE, 0.88),
        slab(-half * 0.6, half * 0.5, 4.78, 5.3, SHADE, 0.7),
    ):
        ship.solid(rings, colour)
    # What is between two decks is in the shade
    for start, end, level in (
        (-0.94, 0.7, 2.42),
        (-0.92, 0.65, 3.2),
        (-0.88, 0.6, 3.98),
        (-0.7, 0.55, 4.7),
    ):
        rings, colour = slab(half * start, half * end, level, level + 0.08, NAVY, 0.86)
        ship.solid(rings, colour, "none")
    ship.box((-half * 0.62, 4.74, 0), (2.8, 0.06, 1.7), POOL)
    # Its funnel leans back, as if it were in a hurry
    for x, y, long, tall, colour in ((-3.9, 5.95, 2.1, 1.3, WHITE), (-4.15, 6.75, 2.0, 0.34, RED)):
        ship.box((x, y, 0), (long, tall, 1.0), colour, roll=0.0)
    ship.beam((half * 0.4, 5.3, 0), (half * 0.38, 7.1, 0), 0.09, 0.09, SHADE)
    ship.beam((half * 0.385, 6.5, -0.5), (half * 0.385, 6.5, 0.5), 0.06, 0.06, SHADE)
    ship.box((half * 0.545, 5.02, 0), (0.7, 0.44, WIDE * 2.02), WHITE)
    for side in (1, -1):
        for boat in range(9):
            x = -half * 0.72 + boat * 2.05
            ship.box((x, 2.02, side * width_at(x) * 0.99), (1.2, 0.3, 0.2), ORANGE)
        for deck, (level, first, last, narrow) in enumerate(
            ((2.86, -0.88, 0.6, 0.94), (3.64, -0.85, 0.55, 0.92), (4.4, -0.79, 0.5, 0.88))
        ):
            count = 26 - deck * 2
            for window in range(count):
                x = half * (first + (last - first) * window / (count - 1))
                z = side * (width_at(x) * narrow + 0.012)
                corners = [
                    (x - 0.21, level - 0.18, z),
                    (x + 0.21, level - 0.18, z),
                    (x + 0.21, level + 0.18, z),
                    (x - 0.21, level + 0.18, z),
                ]
                windows.face(corners[::side], GLASS)
        for window in range(20):
            x = -half * 0.86 + window * 1.12
            z = side * (width_at(x) + 0.012)
            corners = [
                (x - 0.09, 0.95, z),
                (x + 0.09, 0.95, z),
                (x + 0.09, 1.12, z),
                (x - 0.09, 1.12, z),
            ]
            windows.face(corners[::side], GLASS)
    # From the bridge everything is seen
    windows.box((half * 0.571, 5.06, 0), (0.05, 0.17, WIDE * 1.9), GLASS)
    return [
        together("move_cruise", (0, 0, 0), [ship.to_object("cruise")]),
        together("move_cruise-windows", (0, 0, 0), [windows.to_object("windows")]),
    ]


def freighter() -> list[bpy.types.Object]:
    """Boxes from everywhere, that nobody has put in order of colour."""
    ship, windows = Works(21), Works(22)
    half = LONG / 2
    for rings, colour in (
        slab(-half, half * 0.985, -0.2, 0.3, RED, 0.94),
        slab(-half, half * 0.99, 0.3, 1.6, ink("#2f4a45")),
        slab(half * 0.62, half * 0.99, 1.6, 2.15, ink("#2f4a45")),
    ):
        ship.solid(rings, colour)
    paints = [
        ink(code) for code in ("#a8432f", "#2f6f9f", "#d0922e", "#6f8f86", "#c9ccc6", "#7a3b2c")
    ]
    for bay in range(9):
        x = -half * 0.52 + bay * 2.06
        for row in range(3):
            z = (row - 1) * 1.16
            if abs(z) + 0.5 > width_at(x + 0.9):
                continue
            for level in range(int(ship.random.integers(2, 5))):
                colour = paints[int(ship.random.integers(len(paints)))]
                ship.box((x, 1.9 + level * 0.62, z), (1.92, 0.58, 1.08), colour)
    ship.box((-half * 0.8, 3.5, 0), (2.4, 3.8, 3.1), WHITE)
    ship.box((-half * 0.79, 5.6, 0), (1.9, 0.5, 3.7), WHITE)
    ship.box((-half * 0.92, 4.4, 0), (1.0, 2.6, 1.0), ink("#c9a13a"))
    ship.beam((-half * 0.79, 5.85, 0), (-half * 0.79, 7.2, 0), 0.09, 0.09, SHADE)
    windows.box((-half * 0.725, 5.62, 0), (0.05, 0.2, 3.4), GLASS)
    for level in (2.6, 3.4, 4.2):
        for spot in range(4):
            z = -1.2 + spot * 0.8
            windows.box((-half * 0.8 + 1.21, level, z), (0.03, 0.24, 0.26), GLASS)
        for side in (1, -1):
            for spot in range(3):
                windows.box(
                    (-half * 0.8 - 0.7 + spot * 0.7, level, side * 1.56), (0.24, 0.24, 0.03), GLASS
                )
    return [
        together("move_freighter", (0, 0, 0), [ship.to_object("freighter")]),
        together("move_freighter-windows", (0, 0, 0), [windows.to_object("lit")]),
    ]


new_scene()
things = [together("move_raft", (0, 0, 0), [raft()]), *cruise(), *freighter()]
bpy.context.view_layer.update()
export("offshore", things)
