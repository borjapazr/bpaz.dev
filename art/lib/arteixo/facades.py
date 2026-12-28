"""What the buildings of the headquarters are made of: glass by panes, bands, grids and louvres.

Everything is in metres of the map and round the origin of each building. The road is to the south.
What is lit at night is on its own, so each function takes both.
"""

import itertools
import math
from collections.abc import Sequence

from lib.piece import Colour
from lib.works import Works, ink

WHITE, PALE, SHADE = ink("#f3f4f2"), ink("#dfe3e2"), ink("#c3c9ca")
STEEL, DARK = ink("#8f989c"), ink("#20272c")
# Three moods of the same glass: the sky is not in all of the panes
GLASS = (ink("#5b8299"), ink("#7098ad"), ink("#4a6e84"))
WARM = ink("#5d6b6c")
Spot = tuple[float, float]


def rounded(wide: float, deep: float, radius: float, steps: int = 6) -> list[Spot]:
    """A rectangle with round corners, seen from above: from the south to the east."""
    x, z = wide / 2 - radius, deep / 2 - radius
    loop = []
    for east, south, start in ((x, z, 0), (x, -z, 1), (-x, -z, 2), (-x, z, 3)):
        for step in range(steps + 1):
            a = math.pi / 2 - (start + step / steps) * math.pi / 2
            loop.append((east + radius * math.cos(a), south + radius * math.sin(a)))
    return loop


def pane(works: Works, lit: Works, corners: Sequence, chance: float = 0.5) -> None:
    """Glass. At night there is somebody behind some of them."""
    colour = GLASS[int(works.random.integers(0, 3))]
    into = lit if works.random.random() < chance else works
    into.face(corners, works.uneven(colour, 0.07))


def split(loop: list[Spot], each: float) -> list[tuple[Spot, Spot]]:
    """The way round, in pieces more or less as long as a window."""
    pieces = []
    for index, one in enumerate(loop):
        other = loop[(index + 1) % len(loop)]
        long = math.dist(one, other)
        count = max(1, round(long / each))
        for part in range(count):
            a, b = part / count, (part + 1) / count
            pieces.append(
                tuple(
                    (one[0] + (other[0] - one[0]) * t, one[1] + (other[1] - one[1]) * t)
                    for t in (a, b)
                )
            )
    return pieces


def curtain(
    works: Works, lit: Works, loop: list[Spot], low: float, high: float, each: float, gaps=()
) -> None:
    """A wall of glass that goes round, but for the `gaps`: from west to east, on the south side."""
    south = max(z for _, z in loop) - 0.05
    for one, other in split(loop, each):
        x = (one[0] + other[0]) / 2
        if min(one[1], other[1]) > south and any(start < x < end for start, end in gaps):
            continue
        pane(
            works,
            lit,
            [
                (one[0], low, one[1]),
                (other[0], low, other[1]),
                (other[0], high, other[1]),
                (one[0], high, one[1]),
            ],
        )


def band(works: Works, loop: list[Spot], outer: list[Spot], low: float, high: float) -> None:
    """A floor that comes out of the glass, with its edge rounded off."""
    soft = (high - low) * 0.22
    count = len(loop)
    middle = [
        ((a + c * 3) / 4, (b + d * 3) / 4) for (a, b), (c, d) in zip(loop, outer, strict=True)
    ]
    rings = [
        (loop, low),
        (middle, low),
        (outer, low + soft),
        (outer, high - soft),
        (middle, high),
        (loop, high),
    ]
    for (one, up), (other, over) in itertools.pairwise(rings):
        for index in range(count):
            after = (index + 1) % count
            colour = SHADE if over <= low + 1e-6 else WHITE
            works.face(
                [
                    (one[index][0], up, one[index][1]),
                    (one[after][0], up, one[after][1]),
                    (other[after][0], over, other[after][1]),
                    (other[index][0], over, other[index][1]),
                ],
                colour,
            )


def lid(works: Works, loop: list[Spot], height: float, colour: Colour, holes=()) -> None:
    """A flat roof. The holes are boxes in a row, from west to east: `x, wide, deep`."""
    if not holes:
        works.face([(x, height, z) for x, z in loop], colour)
        return
    for side in (1, -1):
        half = [(x, z) for x, z in loop if z * side > 0]
        half.sort(key=lambda spot: spot[0])
        edge = [(half[-1][0], 0.0)]
        for x, wide, deep in sorted(holes, reverse=True):
            edge += [
                (x + wide / 2, 0.0),
                (x + wide / 2, side * deep / 2),
                (x - wide / 2, side * deep / 2),
                (x - wide / 2, 0.0),
            ]
        edge.append((half[0][0], 0.0))
        corners = half + edge
        area = sum(
            a[0] * b[1] - b[0] * a[1]
            for a, b in zip(corners, corners[1:] + corners[:1], strict=True)
        )
        if area > 0:
            corners = corners[::-1]
        works.face([(x, height, z) for x, z in corners], colour)


def courtyard(
    works: Works, lit: Works, x: float, wide: float, deep: float, top: float, floors: int
) -> None:
    """Glass on its four sides, and grass at the bottom."""
    each = top / floors
    sides = [
        ((x - wide / 2, deep / 2), (x + wide / 2, deep / 2)),
        ((x + wide / 2, deep / 2), (x + wide / 2, -deep / 2)),
        ((x + wide / 2, -deep / 2), (x - wide / 2, -deep / 2)),
        ((x - wide / 2, -deep / 2), (x - wide / 2, deep / 2)),
    ]
    works.face(
        [
            (x - wide / 2, 0.03, deep / 2),
            (x + wide / 2, 0.03, deep / 2),
            (x + wide / 2, 0.03, -deep / 2),
            (x - wide / 2, 0.03, -deep / 2),
        ],
        ink("#6f9a46"),
    )
    for one, other in sides:
        count = max(2, round(math.dist(one, other) / 0.34))
        for floor in range(floors):
            low, high = floor * each, (floor + 1) * each
            for part in range(count):
                a, b = (
                    (one[0] + (other[0] - one[0]) * t, one[1] + (other[1] - one[1]) * t)
                    for t in (part / count, (part + 1) / count)
                )
                pane(
                    works,
                    lit,
                    [
                        (b[0], low, b[1]),
                        (a[0], low, a[1]),
                        (a[0], high - 0.1, a[1]),
                        (b[0], high - 0.1, b[1]),
                    ],
                    0.4,
                )
                works.face(
                    [
                        (b[0], high - 0.1, b[1]),
                        (a[0], high - 0.1, a[1]),
                        (a[0], high, a[1]),
                        (b[0], high, b[1]),
                    ],
                    WHITE,
                )


def machines(
    works: Works, x: float, z: float, y: float, columns: int, rows: int, each: float = 0.36
) -> None:
    """What cools a building, behind louvres so that nobody sees it from the street."""
    wide, deep = columns * each + 0.3, rows * each + 0.3
    for column in range(columns):
        for row in range(rows):
            a, b = x + (column - (columns - 1) / 2) * each, z + (row - (rows - 1) / 2) * each
            works.box((a, y + 0.09, b), (each * 0.86, 0.18, each * 0.82), works.uneven(SHADE, 0.05))
            works.post((a, y + 0.18, b), 0.02, each * 0.3, DARK, sides=8)
    louvres(works, x, z, y, wide, deep, 0.27)


def louvres(
    works: Works, x: float, z: float, y: float, wide: float, deep: float, tall: float
) -> None:
    """Blades all round, a bit apart: from the side they are a wall, and from the front, air."""
    for south in (-1, 1):
        count = round(wide / 0.11)
        for blade in range(count + 1):
            at = x - wide / 2 + blade * wide / count
            works.box(
                (at, y + tall / 2, z + south * deep / 2), (0.026, tall, 0.06), PALE, ends="last"
            )
        works.box((x, y + tall, z + south * deep / 2), (wide + 0.05, 0.026, 0.07), WHITE)
    for east in (-1, 1):
        count = round(deep / 0.11)
        for blade in range(1, count):
            at = z - deep / 2 + blade * deep / count
            works.box(
                (x + east * wide / 2, y + tall / 2, at), (0.06, tall, 0.026), PALE, ends="last"
            )
        works.box((x + east * wide / 2, y + tall, z), (0.07, 0.026, deep + 0.05), WHITE)


def panels(works: Works, x: float, z: float, y: float, columns: int, rows: int) -> None:
    """To the sun. Each one has its frame and its cells."""
    wide, deep, rises = 0.42, 0.26, 0.09
    for column in range(columns):
        for row in range(rows):
            a, b = (
                x + (column - (columns - 1) / 2) * (wide + 0.03),
                z + (row - (rows - 1) / 2) * 0.42,
            )
            works.box((a, y + 0.07, b), (wide, 0.018, deep), ink("#b9c4cc"), tilt=0.32)
            for cell in range(3):
                works.box(
                    (a + (cell - 1) * wide / 3.15, y + 0.08, b),
                    (wide / 3.4, 0.014, deep * 0.9),
                    works.uneven(ink("#1f3a63"), 0.12),
                    tilt=0.32,
                )
            works.box((a, y + rises / 3, b - deep * 0.36), (wide * 0.8, rises, 0.016), STEEL)


# Inside -----------------------------------------------------------------------------------------


def lobby(
    works: Works, lit: Works, x: float, front: float, wide: float, deep: float, tall: float
) -> None:
    """A hall open to the street: its floor, a wall of oak, a desk and where to wait."""
    left, right, back = x - wide / 2, x + wide / 2, front - deep
    works.paving((left, back), (wide, deep), 0.035, ink("#d6d2c8"), (0.42, 0.42))
    oak, linen = ink("#b98d5c"), ink("#efe9dd")
    lit.face(
        [(left, 0.03, back), (right, 0.03, back), (right, tall, back), (left, tall, back)], linen
    )
    for slat in range(round(wide / 0.09)):
        at = left + 0.045 + slat * wide / round(wide / 0.09)
        if abs(at - x) > wide * 0.24:
            works.box(
                (at, tall / 2, back + 0.02),
                (0.04, tall, 0.03),
                works.uneven(oak, 0.08),
                ends="last",
            )
    works.face(
        [(left, 0.03, front), (left, 0.03, back), (left, tall, back), (left, tall, front)], linen
    )
    works.face(
        [(right, 0.03, back), (right, 0.03, front), (right, tall, front), (right, tall, back)],
        linen,
    )
    works.face(
        [(left, tall, front), (left, tall, back), (right, tall, back), (right, tall, front)], WHITE
    )
    for row in range(3):
        lit.box(
            (x, tall - 0.012, back + (row + 0.7) * deep / 3.4),
            (wide * 0.8, 0.016, 0.035),
            ink("#fff3da"),
        )
    # The desk, a sofa on each side and something green
    works.box((x, 0.15, back + 0.34), (wide * 0.34, 0.24, 0.14), WHITE)
    works.box((x, 0.275, back + 0.34), (wide * 0.36, 0.02, 0.17), oak)
    works.box((x + 0.12, 0.34, back + 0.33), (0.13, 0.09, 0.012), DARK)
    for side in (-1, 1):
        works.box((x + side * wide * 0.36, 0.11, back + 0.52), (0.36, 0.09, 0.17), ink("#4a5560"))
        works.box((x + side * wide * 0.36, 0.19, back + 0.45), (0.36, 0.13, 0.05), ink("#4a5560"))
        works.post((x + side * (wide / 2 - 0.13), 0.03, front - 0.2), 0.12, 0.055, WHITE, 0.07, 9)
        for leaf in range(5):
            a = leaf * 1.26
            works.beam(
                (x + side * (wide / 2 - 0.13), 0.14, front - 0.2),
                (
                    x + side * (wide / 2 - 0.13) + math.cos(a) * 0.09,
                    0.4,
                    front - 0.2 + math.sin(a) * 0.09,
                ),
                0.05,
                0.008,
                works.uneven(ink("#4f7f45"), 0.15),
            )


def doors(works: Works, x: float, front: float, wide: float, tall: float) -> None:
    """Two leaves of glass that are open: whoever is inside can go home."""
    for side in (-1, 1):
        works.box((x + side * wide / 2, tall / 2, front), (0.035, tall, 0.05), DARK)
        works.box(
            (x + side * (wide / 2 + 0.02), tall * 0.45, front + 0.12),
            (0.02, tall * 0.88, 0.24),
            ink("#7fa0ae"),
        )
    works.box((x, tall, front), (wide + 0.04, 0.035, 0.05), DARK)


def canopy(
    works: Works, lit: Works, x: float, front: float, wide: float, height: float, deep: float = 0.8
) -> None:
    works.box((x, height, front + deep / 2), (wide, 0.055, deep), WHITE)
    lit.box((x, height - 0.032, front + deep / 2), (wide * 0.86, 0.01, 0.05), ink("#fff3da"))
    for side in (-1, 1):
        works.post(
            (x + side * (wide / 2 - 0.1), 0, front + deep - 0.1), height, 0.022, STEEL, sides=8
        )
