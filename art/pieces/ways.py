"""Ways that lead somewhere: what is at the end of each road, and how one gets to each quay.

Before, roads ended in a bare circle of asphalt, the gangways of the marina went against a railing
with no gate, and the kerb of the old quay was a wall between the lane, the ramp and the steps.
What was in the way is taken out by `tools/world/src/amend.ts`; here is what comes instead.

Usage: blender --background --python art/pieces/ways.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

import bpy

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import export, new_scene, rock_material, together
from lib.works import Ground, Point, Works, ink, lamp_material

GROUND = Path(__file__).parents[1] / "build/raw/ground.glb"

GRANITE = ink("#b7b0a0")
CONCRETE = ink("#a9a699")
OLD_GRANITE = ink("#99958a")
SLAB = ink("#c9c3b4")
DARK_SLAB = ink("#8f8c84")
KERB = ink("#d2ccbd")
TURF = ink("#6f9a48")
LEAF = ink("#3f6b36")
WOOD = ink("#9a7a55")
GREY_WOOD = ink("#a69a86")
DARK_WOOD = ink("#6b5138")
IRON = ink("#2a3237")
STEEL = ink("#aeb6bb")
WHITE = ink("#f3f3ec")
BLUE = ink("#2f6fa8")
RED = ink("#c4392c")
ORANGE = ink("#e2662c")
YELLOW = ink("#e8b93a")
TEAL = ink("#3f6f6a")
WATER = ink("#5f97a6")

works, stone, lamps = Works(5), Works(9), Works(3)
# The fountain has its own, so that the stones of everybody else stay as they were
alameda = Works(12)


def lamp(x: float, y: float, z: float, tall: float = 1.6) -> None:
    works.post((x, y, z), tall, 0.05, IRON, 0.035)
    works.post((x, y + tall, z), 0.03, 0.09, IRON)
    lamps.ball((x, y + tall + 0.13, z), (0.1, 0.11, 0.1), ink("#ffe9c2"), 5)


def bench(x: float, y: float, z: float, turn: float, colour=WOOD) -> None:
    """Whoever sits looks to where `turn` says: to the south with none."""
    cos, sin = math.cos(turn), math.sin(turn)

    def at(east: float, up: float, south: float):
        return (x + east * cos + south * sin, y + up, z - east * sin + south * cos)

    for south in (-0.08, 0.06):
        works.box(at(0, 0.27, south), (1.0, 0.04, 0.12), colour, turn)
    works.box(at(0, 0.45, -0.18), (1.0, 0.14, 0.035), colour, turn, tilt=-0.2)
    for east in (-0.4, 0.4):
        works.box(at(east, 0.13, 0), (0.06, 0.26, 0.28), IRON, turn)
        works.box(at(east, 0.36, -0.17), (0.05, 0.3, 0.04), IRON, turn, tilt=-0.2)


def board(x: float, y: float, z: float, turn: float, colour=BLUE) -> None:
    """A panel to read, on two posts."""
    cos, sin = math.cos(turn), math.sin(turn)
    for east in (-0.3, 0.3):
        works.post((x + east * cos, y, z - east * sin), 0.62, 0.025, DARK_WOOD, sides=5)
    works.box((x, y + 0.66, z), (0.8, 0.04, 0.5), DARK_WOOD, turn, tilt=0.9)
    front = (x + 0.02 * sin, y + 0.685, z + 0.02 * cos)
    works.box(front, (0.72, 0.02, 0.42), WHITE, turn, tilt=0.9)
    works.box((front[0], front[1] + 0.012, front[2]), (0.3, 0.02, 0.36), colour, turn, tilt=0.9)


def rail_fence(posts: list[tuple[float, float, float]], tall: float = 0.55, colour=WOOD) -> None:
    for x, y, z in posts:
        works.box((x, y + tall / 2, z), (0.08, tall, 0.08), colour, ends="last")
    for (x1, y1, z1), (x2, y2, z2) in pairwise(posts):
        for level in (0.92, 0.5):
            works.beam((x1, y1 + tall * level, z1), (x2, y2 + tall * level, z2), 0.04, 0.05, colour)


def life_ring(x: float, y: float, z: float, turn: float) -> None:
    """On its stand, where somebody may fall."""
    works.post((x, y, z), 0.7, 0.03, WHITE, sides=5)
    for part in range(8):
        angle = part / 8 * math.tau
        works.box(
            (
                x + math.cos(angle) * 0.16 * math.cos(turn) + 0.05 * math.sin(turn),
                y + 0.72 + math.sin(angle) * 0.16,
                z - math.cos(angle) * 0.16 * math.sin(turn) + 0.05 * math.cos(turn),
            ),
            (0.07, 0.13, 0.06),
            RED if part % 2 else WHITE,
            turn,
            roll=angle,
        )


def quay() -> None:
    """The quay by the lighthouse: from the roundabout to the boats without jumping anything."""
    west, east, north, south, top = -42.2, -37.0, 4.95, 8.4, 1.32
    works.masonry((west, south), (east, south), -1.3, top - 0.02, OLD_GRANITE)
    works.masonry((east, south), (east, north), -1.3, top - 0.02, OLD_GRANITE)
    works.masonry((west, north), (west, south), -1.3, top - 0.02, OLD_GRANITE)
    works.paving((west, north), (east - west, south - north), top, DARK_SLAB)
    # A kerb for the wheels, open where the steps and the ramp are
    edges = [
        ((-41.4, south - 0.13), (-39.86, south - 0.13)),
        ((-38.34, south - 0.13), (east, south - 0.13)),
        ((east - 0.13, south - 0.3), (east - 0.13, 6.2)),
        ((west + 0.13, 6.2), (west + 0.13, south - 0.75)),
    ]
    for (x1, z1), (x2, z2) in edges:
        length = math.hypot(x2 - x1, z2 - z1)
        count = max(1, round(length / 0.75))
        for step in range(count):
            part = (step + 0.5) / count
            works.box(
                (x1 + (x2 - x1) * part, top + 0.06, z1 + (z2 - z1) * part),
                (length / count - 0.02, 0.15, 0.26),
                works.uneven(SLAB),
                math.atan2(-(z2 - z1), x2 - x1),
                ends="last",
            )
    # From the roundabout: a landing over the end of its pavement, and a ramp down to the quay
    works.paving((-41.2, 4.5), (2.4, 0.8), 1.79, SLAB)
    works.paving((-41.2, 5.3), (2.4, 1.4), (1.79, 1.34), SLAB)
    for x in (-41.26, -38.74):
        works.beam((x, 1.8, 4.5), (x, 1.8, 5.3), 0.13, 0.16, KERB)
        works.beam((x, 1.8, 5.3), (x, 1.36, 6.7), 0.13, 0.16, KERB)
        # What holds it: without this, one saw the air under the slabs
        side = [(x, 1.25, 4.5), (x, 1.25, 6.7), (x, 1.34, 6.7), (x, 1.78, 5.3), (x, 1.78, 4.5)]
        works.face(side if x > -40 else side[::-1], OLD_GRANITE)
    for step in range(6):
        height = top - 0.23 * (step + 1)
        works.box(
            (-41.8, height - 0.25, south + 0.13 + step * 0.26),
            (0.74, 0.5, 0.27),
            works.uneven(SLAB, 0.08),
        )
    ramp()
    jetty()
    for x in (-41.0, -40.1, -38.0):
        works.post((x, top, south - 0.42), 0.2, 0.1, IRON, 0.08, sides=9)
        works.post((x, top + 0.2, south - 0.42), 0.06, 0.13, IRON, 0.12, sides=9)
    # A hand crane, to take the fish out
    works.post((-37.5, top, 7.5), 1.75, 0.08, BLUE, 0.06, sides=8)
    works.beam((-37.5, 2.95, 7.5), (-36.7, 3.2, 8.75), 0.07, 0.09, BLUE)
    works.beam((-37.5, 2.2, 7.5), (-37.0, 3.02, 8.3), 0.05, 0.06, BLUE)
    works.beam((-36.72, 3.16, 8.72), (-36.72, 1.9, 8.72), 0.015, 0.015, IRON)
    works.box((-36.72, 1.85, 8.72), (0.08, 0.12, 0.08), YELLOW)
    fishing_tackle(top)
    lamp(-41.95, top, 6.3)
    life_ring(-39.9, top, 7.55, 0.2)
    bench(-41.7, top, 7.0, math.pi / 2)


def ramp() -> None:
    """From the quay to the jetty, with a rope at each side."""
    middle, length = -39.1, math.hypot(2.1, 0.66)
    slope = math.atan2(0.66, 2.1)
    for plank in range(11):
        part = (plank + 0.5) / 11
        place = (middle, 1.35 - 0.66 * part, 8.34 + 2.1 * part)
        works.box(place, (1.2, 0.05, length / 11 - 0.025), works.uneven(WOOD), tilt=slope)
        if plank % 2:
            works.box(
                (place[0], place[1] + 0.035, place[2]), (1.1, 0.025, 0.04), DARK_WOOD, tilt=slope
            )
    for side in (-0.6, 0.6):
        spots = [(8.55, 1.29), (9.5, 0.99), (10.5, 0.7)]
        for z, y in spots:
            works.post((middle + side, y, z), 0.5, 0.022, IRON, sides=5)
        for (z1, y1), (z2, y2) in pairwise(spots):
            works.beam(
                (middle + side, y1 + 0.47, z1), (middle + side, y2 + 0.47, z2), 0.03, 0.03, SLAB
            )


def jetty() -> None:
    middle = -39.1
    for plank in range(21):
        works.box((middle, 0.67, 10.54 + plank * 0.2), (1.2, 0.05, 0.175), works.uneven(WOOD))
    for side in (-0.5, 0.5):
        works.beam((middle + side, 1.25, 8.4), (middle + side, 0.6, 10.45), 0.09, 0.12, DARK_WOOD)
        works.beam((middle + side, 0.58, 10.4), (middle + side, 0.58, 14.65), 0.09, 0.12, DARK_WOOD)
    for z in (10.5, 11.85, 13.2, 14.5):
        for side in (-0.66, 0.66):
            works.post((middle + side, -1.5, z), 2.52, 0.075, DARK_WOOD, 0.065)
    for side in (-0.14, 0.14):
        works.beam((middle + side, 0.95, 14.68), (middle + side, -0.5, 14.68), 0.03, 0.03, STEEL)
    for rung in range(4):
        works.box((middle, 0.62 - rung * 0.28, 14.68), (0.28, 0.025, 0.03), STEEL)
    lamp(-38.62, 0.69, 14.35, 1.35)


def fishing_tackle(top: float) -> None:
    for x, z, level in ((-41.86, 5.2, 0), (-41.86, 5.71, 0), (-41.86, 5.46, 1)):
        y = top + level * 0.25
        works.post((x, y, z), 0.22, 0.23, TEAL, sides=10)
        works.ring((x, y + 0.2, z), 0.2, 0.25, ORANGE, tall=0.04, each=0.16)
    crates = [
        (-37.5, 0, 6.3, BLUE),
        (-37.5, 1, 6.3, WHITE),
        (-37.5, 0, 6.75, ORANGE),
        (-38, 0, 6.35, WHITE),
        (-37.48, 2, 6.32, BLUE),
    ]
    for x, level, z, colour in crates:
        works.box((x, top + 0.09 + level * 0.17, z), (0.44, 0.16, 0.32), colour, 0.06 * level)
    works.ball((-38.2, top + 0.02, 5.75), (0.55, 0.22, 0.36), ink("#2f7f6f"), 5)
    for x, z, colour in ((-37.6, 5.6, ORANGE), (-37.35, 5.85, YELLOW), (-37.75, 5.9, RED)):
        works.ball((x, top + 0.14, z), (0.15, 0.15, 0.15), colour, 5)


def footbridge_gate() -> None:
    """Two pillars where the footbridge of the lighthouse starts."""
    for x, z in ((-42.6, 2.81), (-41.85, 4.37)):
        stone.box((x, 1.95, z), (0.28, 0.95, 0.28), GRANITE, 0.45)
        stone.box((x, 2.46, z), (0.38, 0.08, 0.38), SLAB, 0.45)
        stone.ball((x, 2.62, z), (0.13, 0.13, 0.13), GRANITE, 5)


def gangway(z: float, gate: tuple[float, float], ends: tuple[tuple[float, float], ...]) -> None:
    """From the promenade of A Coruña down to the boats, with its gate in the railing."""
    top, low, start, end = 2.43, 0.45, 42.18, 44.9
    slope = math.atan2(low - top, end - start)
    works.box((42.12, top + 0.012, z), (0.42, 0.03, 0.74), STEEL, ends="last")
    works.beam((start, top, z), (end, low, z), 0.56, 0.05, STEEL)
    for step in range(9):
        part = (step + 0.6) / 9.4
        works.box(
            (start + (end - start) * part, top + (low - top) * part + 0.035, z),
            (0.03, 0.02, 0.5),
            WHITE,
            roll=slope,
        )
    for side in (-0.29, 0.29):
        works.beam((start, top + 0.4, z + side), (end, low + 0.4, z + side), 0.03, 0.035, WHITE)
        for step in range(5):
            part = step / 4
            works.box(
                (start + (end - start) * part, top + (low - top) * part + 0.2, z + side),
                (0.03, 0.42, 0.03),
                WHITE,
                ends="last",
            )
    for side in gate:
        works.box((42.08, top + 0.29, side), (0.07, 0.58, 0.07), WHITE, ends="last")
        # Open, and out of the way of whoever walks along the promenade
        leaf = side - 0.03 if side < z else side + 0.03
        works.box((41.86, top + 0.27, leaf), (0.36, 0.34, 0.025), WHITE)
    for (x, end_of_rail), side in zip(ends, gate, strict=True):
        for level, thick in ((0.4, 0.045), (0.17, 0.028)):
            works.beam(
                (x, top + level, end_of_rail), (42.08, top + level, side), 0.045, thick, WHITE
            )
    life_ring(41.7, top, gate[1] + 0.35, math.pi / 2)
    works.box((42.02, top + 0.72, gate[0]), (0.03, 0.26, 0.34), BLUE)


def castle_bridge() -> None:
    """San Antón was an island for centuries. Now it has a bridge of one arch from the promenade."""
    start, end = (48.36, 2.43, -57.6), (50.88, 1.42, -59.76)
    along = (end[0] - start[0], end[2] - start[2])
    length = math.hypot(*along)
    ahead = (along[0] / length, along[1] / length)
    aside = (-ahead[1], ahead[0])
    half, radius = 0.6, 0.85

    def spot(far: float, level: float, side: float):
        return (
            start[0] + ahead[0] * far + aside[0] * side,
            level,
            start[2] + ahead[1] * far + aside[1] * side,
        )

    def deck(far: float) -> float:
        return start[1] + (end[1] - start[1]) * min(1, max(0, far / length))

    middle = length * 0.47
    arch = [
        (
            middle - radius * math.cos(step / 10 * math.pi),
            0.1 + radius * math.sin(step / 10 * math.pi),
        )
        for step in range(11)
    ]
    outline = [(-0.35, -1.6), (arch[0][0], -1.6), *arch, (arch[-1][0], -1.6), (length + 0.2, -1.6)]
    outline += [(length + 0.2, deck(length)), (-0.35, deck(0))]
    stone.face([spot(far, level, half) for far, level in outline], GRANITE)
    stone.face([spot(far, level, -half) for far, level in outline][::-1], GRANITE)
    for (far1, level1), (far2, level2) in pairwise(arch):
        stone.face(
            [
                spot(far1, level1, -half),
                spot(far1, level1, half),
                spot(far2, level2, half),
                spot(far2, level2, -half),
            ],
            OLD_GRANITE,
        )
    turn = math.atan2(ahead[0], ahead[1])
    corner = spot(-0.35, 0, half)
    works.paving(
        (corner[0], corner[2]),
        (2 * half, length + 0.55),
        (deck(0) + 0.02, deck(length) + 0.02),
        SLAB,
        turn=turn,
    )
    for side in (-half + 0.07, half - 0.07):
        stone.beam(
            spot(0.15, deck(0.15) + 0.17, side),
            spot(length, deck(length) + 0.17, side),
            0.14,
            0.32,
            GRANITE,
        )
        for far in (0.12, length + 0.02):
            x, _, z = spot(far, 0, side)
            stone.box((x, deck(far) + 0.3, z), (0.22, 0.62, 0.22), GRANITE, turn)
            stone.box((x, deck(far) + 0.63, z), (0.28, 0.06, 0.28), SLAB, turn)
    castle_gate(spot, length, deck(length) + 0.02, turn)


def castle_gate(spot, far: float, floor: float, turn: float) -> None:
    """There was no way in, and a bridge to a wall is not a bridge."""
    sandstone = ink("#b39f78")
    x, _, z = spot(far + 0.48, 0, 0)
    works.box((x, floor + 0.3, z), (0.94, 0.94, 0.6), sandstone, turn)
    works.box((x, floor + 0.8, z), (1.04, 0.07, 0.7), works.uneven(SLAB, 0.05), turn)
    for side in (-0.4, 0, 0.4):
        x, _, z = spot(far + 0.32, 0, side)
        works.box((x, floor + 0.9, z), (0.2, 0.14, 0.2), sandstone, turn)
    front = far + 0.176
    wide, tall = 0.24, 0.32
    curve = [
        (-wide * math.cos(step / 8 * math.pi), tall + wide * math.sin(step / 8 * math.pi))
        for step in range(9)
    ]
    inside = [(-wide, 0), *curve, (wide, 0)]
    # It is always open: you look in, and it is dark
    works.face([spot(front, floor + up, side) for side, up in inside[::-1]], ink("#17130f"))
    for (side1, up1), (side2, up2) in pairwise(inside):
        out1, out2 = (
            (side * 1.34, tall + (up - tall) * 1.34 if up > tall else up)
            for side, up in ((side1, up1), (side2, up2))
        )
        works.face(
            [
                spot(front - 0.012, floor + up, side)
                for side, up in ((side1, up1), (side2, up2), out2, out1)
            ],
            works.uneven(SLAB, 0.12),
        )


def spa_square() -> None:
    """The avenue of the spa ends in a small square that goes round its spring.

    Its asphalt is of the roads, as in every other place: `tools/world/src/amend/turning-circle.ts`.
    """
    middle, x, z = (-26.7, 3.58, -0.7), -26.7, -0.7
    works.ring((x, 3.62, z), 0.76, 0.88, KERB, tall=0.13, uneven=0.08, gap=0.006)
    for low, high, wide, narrow in ((0.12, 0.2, 0.77, 0.6), (0.2, 0.24, 0.6, 0.3)):
        steps = 18
        for step in range(steps):
            one, other = (value / steps * math.tau for value in (step, step + 1))
            works.face(
                [
                    (x + math.cos(angle) * far, 3.62 + level, z - math.sin(angle) * far)
                    for angle, far, level in (
                        (one, wide, low),
                        (other, wide, low),
                        (other, narrow, high),
                        (one, narrow, high),
                    )
                ],
                TURF,
            )
    # The spring: warm water has come out of here since the eighteenth century
    works.post((x, 3.78, z), 0.28, 0.36, SLAB, 0.4, sides=10)
    works.ring((x, 4.04, z), 0, 0.31, WATER, each=0.25)
    stone.box((x, 4.3, z), (0.2, 0.7, 0.2), GRANITE, 0.4)
    stone.box((x, 4.67, z), (0.28, 0.06, 0.28), SLAB, 0.4)
    flowers = (ink("#6f86d6"), ink("#d883b4"), ink("#f2f0ea"))
    for index in range(9):
        angle = index / 9 * math.tau + 0.2
        place = (x + math.cos(angle) * 0.6, 3.84, z - math.sin(angle) * 0.6)
        works.ball(place, (0.13, 0.12, 0.13), flowers[index % 3] if index % 2 else LEAF, 4)
    # The road comes in from the north, and there the pavement goes down to it
    from_, to = 2.42, 0.84 + math.tau
    works.ring(middle, 1.96, 2.05, KERB, tall=0.17, start=from_, end=to, uneven=0.08, gap=0.006)
    works.ring(
        middle, 2.05, 2.62, SLAB, tall=0.16, start=from_, end=to, each=0.42, uneven=0.12, gap=0.008
    )
    # The hill, held by a wall
    works.ring(
        (x, 3.45, z),
        2.64,
        2.86,
        OLD_GRANITE,
        tall=0.62,
        start=-1.25,
        end=0.95,
        each=0.4,
        uneven=0.2,
        gap=0.01,
    )
    works.ring(
        (x, 4.07, z),
        2.62,
        2.9,
        SLAB,
        tall=0.08,
        start=-1.25,
        end=0.95,
        each=0.6,
        uneven=0.1,
        gap=0.006,
    )
    for angle, turn in ((-0.55, -math.pi / 2 - 0.55), (0.45, -math.pi / 2 + 0.45)):
        bench(x + math.cos(angle) * 2.4, 3.74, z - math.sin(angle) * 2.4, turn)
    for angle in (-2.1, 3.3):
        lamp(x + math.cos(angle) * 2.3, 3.74, z - math.sin(angle) * 2.3)
    # Both ends of the wall
    for angle in (-1.27, 0.97):
        far = (x + math.cos(angle) * 2.76, z - math.sin(angle) * 2.76)
        stone.box((far[0], 3.86, far[1]), (0.36, 0.86, 0.36), GRANITE, angle)
        stone.box((far[0], 4.32, far[1]), (0.44, 0.07, 0.44), SLAB, angle)
    # The ground went down when the square was made, and the post of the line goes down with it
    works.post((-26.4, 3.6, 1.6), 0.9, 0.062, ink("#b99a7c"), 0.058)


def turn_by_the_tower() -> None:
    """In the middle of the circle where the street ends, a kerb and a stone with an arrow."""
    x, y, z = 47.2, 5.92, -84.96
    works.ring((x, y, z), 0.24, 0.34, KERB, tall=0.11, uneven=0.08, gap=0.006)
    works.post((x, y, z), 0.1, 0.25, ink("#6f8f3f"), sides=14)
    works.post((x, y + 0.08, z), 0.3, 0.09, SLAB, 0.05, 7)


# The stone of the fountain: as it is, with rain on it and in the shade of each moulding
FOUNTAIN, WET, WORN = ink("#9a9080"), ink("#7f7668"), ink("#b3a996")
# What the square is paved with, and the walls that were already round it
PAVING, WALL, JOINT = ink("#c2b8a6"), ink("#a89d8a"), ink("#5d564b")


def basin_of_the_fountain(x: float, z: float, low: float, rim: float) -> bpy.types.Object:
    """Round, with the moulding of the real one: a straight foot, a band, a hollow and a thick edge.

    Its points are shared, so that it is seen round and not with as many sides as it has. And no
    face has the colour of the next one: who makes the map light joins what looks the same, and it
    was left with fourteen sides.
    """
    sides, block = 24, 4
    profile = (
        (0.93, low - rim, FOUNTAIN),
        (0.93, -0.275, WET),
        (0.9, -0.255, FOUNTAIN),
        (0.917, -0.225, WORN),
        (0.86, -0.17, WET),
        (0.852, -0.1, FOUNTAIN),
        (0.91, -0.07, WORN),
        (0.925, -0.038, WORN),
        (0.897, -0.007, WORN),
        (0.84, 0.0, WORN),
        (0.79, -0.022, WET),
        (0.775, -0.1, WET),
    )
    points = [
        (x + math.cos(turn) * far, -(z + math.sin(turn) * far), rim + level)
        for far, level, _ in profile
        for turn in (index / sides * math.tau for index in range(sides))
    ]
    faces, colours = [], []
    shades = [alameda.uneven((1, 1, 1), 0.1) for _ in range(sides // block)]
    for row, (_, _, colour) in enumerate(profile[:-1]):
        for index in range(sides):
            after = (index + 1) % sides
            here, above = row * sides, (row + 1) * sides
            faces.append((here + after, here + index, above + index, above + after))
            # Each stone has its own shade, and that is how the joints are seen
            shade = alameda.uneven(shades[index // block], 0.035)
            colours.append(tuple(min(1, a * b) for a, b in zip(colour, shade, strict=True)))
    mesh = bpy.data.meshes.new("basin")
    mesh.from_pydata(points, [], faces)
    layer = mesh.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
    for polygon, colour in zip(mesh.polygons, colours, strict=True):
        for loop in polygon.loop_indices:
            layer.data[loop].color = (*colour, 1)
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=math.radians(50))
    mesh.materials.append(rock_material())
    mesh.validate()
    thing = bpy.data.objects.new("basin", mesh)
    bpy.context.collection.objects.link(thing)
    return thing


def terrace_by_the_river(x: float, z: float, floor: float, turn: float) -> None:
    """The ground falls to the river a step away: paving round the basin, and a wall that holds it.

    It is as level as the square, so it comes out of the ground and nobody sees where it begins.
    """
    stones, half = 11, 1.62
    far, edge = 1.6, 1.64

    def at(part: float, out: float, up: float) -> Point:
        angle = turn + (part / stones * 2 - 1) * half
        return (x + math.sin(angle) * out, floor + up, z + math.cos(angle) * out)

    for index in range(stones):
        one, other = index, index + 1
        slab = alameda.uneven(PAVING, 0.08)
        top = ((one, edge), (other, edge), (other, 0.86), (one, 0.86))
        alameda.face([at(part, out, 0) for part, out in top], slab)
        front = ((one, -0.05), (other, -0.05), (other, 0), (one, 0))
        alameda.face([at(part, edge, up) for part, up in front], slab)
    # The joints of each row are in the middle of the stones of the other one
    for low, moved in ((-0.235, 0), (-0.425, 0.5)):
        for index in range(-1, stones):
            colour = alameda.uneven(WALL, 0.16)
            first, last = max(0, index + moved), min(stones, index + 1 + moved)
            # A stone that goes round a corner has two faces
            for a, b in pairwise(sorted({first, math.ceil(first), math.floor(last), last})):
                if first < last:
                    left, right = a + 0.03 * (a == first), b - 0.03 * (b == last)
                    corners = ((left, low), (right, low), (right, low + 0.175), (left, low + 0.175))
                    alameda.face([at(part, far, up) for part, up in corners], colour)
    for index in range(stones):
        behind = ((index, -0.9), (index + 1, -0.9), (index + 1, -0.05), (index, -0.05))
        alameda.face([at(part, far - 0.012, up) for part, up in behind], JOINT)


def water_of_the_fountain(x: float, z: float, level: float, jet: tuple[float, float]) -> None:
    """Each bit of it has its own blue, and they go away from the jet in rings.

    In one piece it took its light from its edge, in the shade of the stone, and it was ink.
    """
    sides, rings = 18, (0.19, 0.33, 0.47, 0.6, 0.7, 0.782)
    deep, clear, shine = ink("#2f9fd6"), ink("#63c3ea"), ink("#a9e2f5")
    for near, far in pairwise(rings):
        for index in range(sides):
            one, other = index / sides * math.tau, (index + 1) / sides * math.tau
            corners = [
                (x + math.cos(a) * out, level, z - math.sin(a) * out)
                for a, out in ((one, near), (one, far), (other, far), (other, near))
            ]
            middle = [sum(corner[axis] for corner in corners) / 4 for axis in (0, 2)]
            away = math.dist(middle, jet)
            wave = 0.5 + 0.5 * math.cos(away * 17) * math.exp(-away * 1.6)
            lit = min(1, max(0, wave + alameda.random.uniform(-0.28, 0.28)))
            colour = [a + (b - a) * lit for a, b in zip(deep, clear, strict=True)]
            if lit > 0.93:
                colour = shine
            alameda.face(corners, tuple(colour))


def fountain_of_ordes() -> bpy.types.Object:
    """The one of the Alameda, as it is: a round basin, and a pillar in it with one thin jet."""
    x, z, rim, turn = 12.06, -11.67, 4.88, -0.2
    water = rim - 0.075
    cos, sin = math.cos(turn), math.sin(turn)

    def at(east: float, up: float, out: float) -> tuple[float, float, float]:
        """From the middle of the water. `out` is towards whoever comes to drink."""
        return (x + east * cos + out * sin, water + up, z - east * sin + out * cos)

    def shaft(levels: tuple[tuple[float, float], ...], colour) -> None:
        rings = [
            [at(a * half, up, b * half) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
            for half, up in levels
        ]
        stone.solid(rings, colour, "last")

    shaft(((0.215, -0.05), (0.215, 0.03), (0.2, 0.05), (0.2, 0.6)), FOUNTAIN)
    shaft(((0.2, 0.6), (0.228, 0.625), (0.228, 0.655), (0.14, 0.75), (0.14, 0.775)), WORN)
    shaft(((0.112, 0.775), (0.104, 1.22)), FOUNTAIN)
    shaft(((0.104, 1.22), (0.126, 1.25), (0.126, 1.275), (0.09, 1.29), (0.086, 1.35)), WORN)
    shaft(((0.086, 1.35), (0.05, 1.385), (0.05, 1.415), (0.072, 1.435), (0.004, 1.69)), FOUNTAIN)

    # The rosette where the water comes from, and the stone with who gave it to the town
    for far, half, colour in ((0.2, 0.088, WORN), (0.212, 0.045, WET)):
        ring = [(math.cos(a), math.sin(a)) for a in (index / 8 * math.tau for index in range(8))]
        near = [at(east * half, 0.39 + up * half, far - 0.01) for east, up in ring]
        stone.solid(
            [near, [at(e * half * 0.72, 0.39 + u * half * 0.72, far + 0.014) for e, u in ring]],
            colour,
            "last",
        )
    marble, letters = ink("#d3cfc6"), ink("#8b8a86")
    works.box(at(0, 1.0, 0.107), (0.138, 0.34, 0.012), marble, turn, ends="last")
    for up, wide in ((1.105, 0.075), (1.0, 0.09), (0.965, 0.09), (0.93, 0.05)):
        works.face(
            [
                at(e * wide / 2, up + u * 0.007, 0.1145)
                for e, u in ((-1, -1), (1, -1), (1, 1), (-1, 1))
            ],
            letters,
        )

    # Where it falls, and two steps to get to it
    stone.box(at(0, 0.035, 0.275), (0.2, 0.05, 0.15), WET, turn, ends="last")
    floor = 4.29 - water
    for near, deep, wide, up in ((1.0, 0.36, 0.9, 0.27), (1.18, 0.38, 1.02, 0.135)):
        place = at(0, floor + up / 2 - 0.01, near)
        stone.box(place, (wide, up + 0.02, deep), FOUNTAIN, turn, ends="last")
    terrace_by_the_river(x, z, 4.29, turn)
    falls = at(0, 0, 0.36)
    water_of_the_fountain(x, z, water, (falls[0], falls[2]))

    light_blue, foam = ink("#c9eef8"), ink("#f6fcfd")
    # The jet is born thin, falls by its own weight and opens when it breaks
    fall = (
        (0.215, 0.375, 0.012),
        (0.245, 0.368, 0.013),
        (0.268, 0.335, 0.0125),
        (0.283, 0.25, 0.012),
    )
    jet = [*fall, (0.29, 0.14, 0.014), (0.293, 0.065, 0.022)]
    works.solid(
        [
            [
                at(math.cos(a) * wide, up + math.sin(a) * wide * 0.3, out + math.sin(a) * wide)
                for a in (index / 5 * math.tau for index in range(5))
            ]
            for out, up, wide in jet
        ][::-1],
        foam,
        "last",
    )
    works.post(at(0, 0.061, 0.293), 0.012, 0.045, foam, 0.026, 7)
    # Two waves. Thinner or lower, and the points of the map, a centimetre apart, lose them
    for radius, wide, bits in ((0.15, 0.03, 7), (0.27, 0.026, 9)):
        arc = [-1.2 + step / bits * 2.4 for step in range(bits + 1)]
        edge = [
            [at(math.sin(a) * far, 0.018, 0.34 + math.cos(a) * far) for a in arc]
            for far in (radius, radius + wide)
        ]
        for step in range(bits):
            works.face(
                (edge[0][step], edge[1][step], edge[1][step + 1], edge[0][step + 1]),
                alameda.uneven(light_blue, 0.05),
            )
    return basin_of_the_fountain(x, z, 4.24, rim)


def hillfort_stop(ground: Ground) -> None:
    middle, z0 = -24.9, 19.6
    for index in range(8):
        angle = -2.35 + index * 0.42
        x, z = middle + math.cos(angle) * 1.95, z0 - math.sin(angle) * 1.95
        works.box((x, ground.at(x, z) + 0.17, z), (0.13, 0.42, 0.13), GREY_WOOD, angle, ends="last")
    board(-26.35, ground.at(-26.35, 17.95), 17.95, 0.7, ORANGE)


def furancho_wall(ground: Ground) -> None:
    """A low wall of loose stones, where the land ends."""
    edge = (
        (-11.6, 32.6),
        (-10.95, 32.3),
        (-10.45, 31.93),
        (-9.9, 31.82),
        (-7.05, 31.82),
        (-6.55, 32.2),
        (-6.3, 32.65),
        (-5.1, 32.55),
        (-4.55, 32.15),
        (-4.15, 31.45),
    )
    works.dry_wall([(x, ground.at(x, z), z) for x, z in edge], OLD_GRANITE)
    # And under it, the one that holds the car park over the rocks
    top = ground.at(-8.6, 31.4)
    works.masonry((-10.35, 32.06), (-6.72, 32.06), -0.7, top + 0.03, OLD_GRANITE)
    works.box((-8.53, top + 0.05, 31.99), (3.7, 0.08, 0.3), SLAB)
    for x, turn in ((-10.35, -1), (-6.72, 1)):
        works.masonry(*((x, z) for z in (31.5, 32.06)[::turn]), -0.7, top, OLD_GRANITE)


def footings() -> None:
    """What is level where the ground is not hung in the air from one side. This holds it."""
    for (x, z), radius, top, low, colour in (
        ((77.0, 42.4), 2.46, 14.24, 12.2, CONCRETE),
        ((-54.6, 8.9), 1.7, 3.82, 3.2, OLD_GRANITE),
        ((-37.4, 51.4), 0.5, 3.48, 2.6, OLD_GRANITE),
    ):
        works.post((x, low, z), top - low, radius, colour, sides=28)
    for corners, top, low, colour, ends in (
        # A stone cross, and the steps of the lighthouse
        (
            ((70.16, -20.14), (70.16, -21.26), (69.04, -21.26), (69.04, -20.14)),
            *(4.95, 4.4, GRANITE, "last"),
        ),
        (
            ((-52.73, 10.28), (-52.93, 10.05), (-53.68, 10.71), (-53.48, 10.94)),
            *(3.96, 3.6, SLAB, "last"),
        ),
        # The steps of the terrace of the school, and its floor, that was a sheet in the air
        (
            ((3.22, 61.19), (5.37, 62.16), (5.15, 62.66), (2.98, 61.7)),
            *(10.1, 9.2, GRANITE, "last"),
        ),
        (
            ((2.56, 61.5), (5.57, 62.84), (4.14, 66.04), (1.13, 64.69)),
            *(10.27, 9.8, SLAB, "none"),
        ),
    ):
        middle = [sum(values) / len(corners) for values in zip(*corners, strict=True)]
        rings = [
            [(x + (middle[0] - x) * 0.02, level, z + (middle[1] - z) * 0.02) for x, z in corners]
            for level in (low, top)
        ]
        # Seen from above, each one has to go against the clock
        area = sum(a[0] * b[1] - b[0] * a[1] for a, b in pairwise([*corners, corners[0]]))
        works.solid([ring[:: -1 if area > 0 else 1] for ring in rings], colour, ends)
    # The house of the furancho has the river under two of its walls
    south_west, south_east, north_east, north_west = (
        (-10.8, 27.39),
        (-6.88, 28.6),
        (-6.2, 26.41),
        (-10.12, 25.2),
    )
    for start, end in pairwise((south_east, north_east, north_west, south_west)):
        works.masonry(start, end, -0.4, 1.36, ink("#7d7c78"), depth=0.42)


def school_wall() -> None:
    """The campus is two metres over the road. From the wall of its car park to the stairs."""
    edge = (
        (6.6, 73.4),
        (7.45, 73.78),
        (8.07, 73.37),
        (8.55, 73.03),
        (9.1, 72.76),
        (9.7, 72.54),
        (10.2, 72.42),
        (10.2, 71.55),
    )
    for start, end in pairwise(edge):
        works.masonry(start, end, 7.6, 10.2, OLD_GRANITE, depth=0.42)
        (x1, z1), (x2, z2) = start, end
        length = math.hypot(x2 - x1, z2 - z1)
        turn = math.atan2(z1 - z2, x2 - x1)
        middle = ((x1 + x2) / 2, 10.27, (z1 + z2) / 2)
        works.box(middle, (length + 0.1, 0.1, 0.24), SLAB, turn)
    # Up to where the ground is
    back = ((9.9, 71.7), (9.0, 71.8), (8.3, 72.2), (7.9, 72.8), (7.0, 72.7), (6.6, 72.8))
    outline = (*edge, *back)[::-1]
    works.solid([[(x, level, z) for x, z in outline] for level in (9.9, 10.22)], CONCRETE, "last")


def rails_of_the_terrace() -> None:
    """Each handrail of the school had six posts as thin as a hair, and nobody saw them."""
    for start, end in (((4.75, 63.68), (5.4, 62.22)), ((2.48, 62.67), (3.14, 61.21))):
        for step in range(4):
            part = 0.04 + step * 0.3
            x, z = (a + (b - a) * part for a, b in zip(start, end, strict=True))
            works.box((x, 10.45, z), (0.035, 0.44, 0.035), IRON, ends="last")


def rails_of_the_stairs() -> None:
    """Up to the school they were a wire in the air: seven metres and four posts like a hair."""
    ends = (((12.91, 73.22), (16.65, 67.53)), ((11.61, 72.36), (15.35, 66.67)))
    for (x1, z1), (x2, z2) in ends:
        low, high = (x1, 8.9, z1), (x2, 11.42, z2)
        works.beam(low, high, 0.032, 0.032, IRON)
        for step in range(8):
            x, y, z = (a + (b - a) * step / 7 for a, b in zip(low, high, strict=True))
            works.box((x, y - 0.22, z), (0.035, 0.44, 0.035), IRON, ends="last")


def observatory(ground: Ground) -> None:
    """A fence round the dish where the hill ends, and what it listens to, explained."""
    x0, z0, radius = 77.0, 42.4, 3.12
    count = 11
    posts = []
    for index in range(count + 1):
        # Open to the south, where the road and the hut are
        angle = 0.02 + (math.pi + 0.1) * index / count
        x, z = x0 + math.cos(angle) * radius, z0 - math.sin(angle) * radius
        posts.append((x, ground.at(x, z), z))
    for x, y, z in posts:
        works.box((x, y + 0.42, z), (0.05, 0.9, 0.05), STEEL, ends="last")
    for (x1, y1, z1), (x2, y2, z2) in pairwise(posts):
        for level in (0.84, 0.46, 0.12):
            works.beam((x1, y1 + level, z1), (x2, y2 + level, z2), 0.018, 0.022, STEEL)
    board(78.55, ground.at(78.55, 45.35), 45.35, -0.5)


def letters_viewpoint(ground: Ground) -> None:
    x0, z0 = -7.2, -52.9
    posts = []
    for index in range(8):
        angle = math.pi + 0.35 + index * 0.35
        x, z = x0 + math.cos(angle) * 1.65, z0 - math.sin(angle) * 1.65
        posts.append((x, ground.at(x, z) - 0.02, z))
    rail_fence(posts)
    bench(-7.5, ground.at(-7.5, -53.7), -53.7, 0.15)
    board(-6.0, ground.at(-6.0, -53.35), -53.35, -0.9)
    # Somebody has to look at the sea with it
    y = ground.at(-7.3, -51.75)
    works.post((-7.3, y, -51.75), 0.62, 0.06, IRON, 0.04)
    works.box((-7.3, y + 0.72, -51.75), (0.24, 0.17, 0.34), BLUE, tilt=0.12)


def campus_landing(ground: Ground) -> None:
    """The stairs of the campus end in a few slabs, and from there one walks to the square."""
    ahead = (0.548, -0.836)
    corner = (16.02 - ahead[1] * 0.95, 67.08 + ahead[0] * 0.95)
    far = (16.02 + ahead[0] * 1.3, 67.08 + ahead[1] * 1.3)
    works.paving(
        corner,
        (1.9, 1.3),
        (10.93, ground.at(*far) + 0.03),
        SLAB,
        slab=(0.95, 0.43),
        turn=math.atan2(ahead[0], ahead[1]),
    )


def beach_boardwalk(ground: Ground) -> None:
    """From the roundabout to the walkway that was already on the dune."""
    start, end = (-33.86, -43.3), (-34.38, -47.55)
    turn = math.atan2(end[0] - start[0], end[1] - start[1])
    planks = 21
    for plank in range(planks + 1):
        part = plank / planks
        x, z = start[0] + (end[0] - start[0]) * part, start[1] + (end[1] - start[1]) * part
        y = ground.at(x, z)
        works.box((x, y + 0.09, z), (0.78, 0.04, 0.175), works.uneven(WOOD), turn)
        if plank % 5 == 0:
            for side in (-0.42, 0.42):
                works.post((x + side, y - 0.05, z), 0.52, 0.028, DARK_WOOD, sides=5)
    x, z = -33.05, -44.6
    y = ground.at(x, z)
    works.post((x, y, z), 2.3, 0.035, WHITE, 0.022)
    works.box((x + 0.3, y + 2.1, z), (0.56, 0.34, 0.012), BLUE, 0.2)
    board(-32.9, ground.at(-32.9, -43.9), -43.9, 0.1)


def fiesta_field(ground: Ground) -> None:
    """Where to leave the car: two ropes on some posts, and somebody will tell you to go on."""
    for z in (-15.5, -11.7):
        spots = [(74.6 + step * 1.62, z) for step in range(7)]
        posts = [(x, ground.at(x, z), z) for x, z in spots]
        for x, y, post_z in posts:
            works.box((x, y + 0.24, post_z), (0.06, 0.5, 0.06), GREY_WOOD, ends="last")
        for (x1, y1, z1), (x2, y2, z2) in pairwise(posts):
            works.beam((x1, y1 + 0.42, z1), (x2, y2 + 0.42, z2), 0.02, 0.02, SLAB)


new_scene()
land = Ground(GROUND)
quay()
footbridge_gate()
gangway(-66.0, (-66.42, -65.58), ((42.07, -67.04), (42.02, -65.3)))
gangway(-71.75, (-72.15, -71.35), ((42.34, -72.25), (41.98, -70.87)))
castle_bridge()
spa_square()
turn_by_the_tower()
basin = fountain_of_ordes()
hillfort_stop(land)
furancho_wall(land)
footings()
school_wall()
rails_of_the_terrace()
rails_of_the_stairs()
observatory(land)
letters_viewpoint(land)
campus_landing(land)
beach_boardwalk(land)
fiesta_field(land)
export(
    "ways",
    [
        together("ways", (0, 0, 0), [works.to_object("ways"), alameda.to_object("alameda")]),
        together("ways-stone", (0, 0, 0), [stone.to_object("ways-stone", rock_material()), basin]),
        lamps.to_object("ways-lamps", lamp_material()),
    ],
)
