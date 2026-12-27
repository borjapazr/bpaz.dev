"""The red house: two reds, white stone, a roof of slate and a street wall of white lattice."""

import math

from lib.frades.walls import RUBBLE, gutter, lantern, plaster, side_window
from lib.homestead import CLAY, GRANITE, pot, slate_roof, window
from lib.works import Works, ink

GARNET, ROSE = ink("#a03a44"), ink("#d07f7c")
STONE = ink("#dcdad3")
PINE, PINE_LIGHT = ink("#36413e"), ink("#4a5653")
WHITE = ink("#fafaf7")

WIDE, DEEP, FIRST, EAVES, RISE = 6.6, 2.9, 1.26, 2.52, 0.86
X, FRONT = WIDE / 2, DEEP / 2
# The part on its right, of one floor: its middle and its size
ANNEX, ANNEX_WIDE, ANNEX_DEEP = 4.45, 2.2, 2.5
# Six of each on the front, one over another. On the ground floor, two of them are doors
AXES = tuple((one - 2.5) * 1.07 for one in range(6))
DOORS = (AXES[1], AXES[4])
STREET = 2.18


def _opening(w: Works, lit: Works, x: float, y: float, z: float, tall: float, blind: float) -> None:
    """Dark green wood, and white stone only over it, with its two ears."""
    is_lit = blind < 0.4
    window(w, lit, x, y, z, 0.34, tall, blind, None, is_lit, PINE_LIGHT, PINE)
    w.box((x, y + tall / 2 + 0.075, z + 0.02), (0.6, 0.15, 0.07), w.uneven(STONE, 0.05))
    for side in (-1, 1):
        w.box(
            (x + side * 0.24, y + tall / 2 - 0.09, z + 0.02),
            (0.12, 0.2, 0.07),
            w.uneven(STONE, 0.05),
        )
    w.box((x, y - tall / 2 - 0.025, z + 0.035), (0.42, 0.05, 0.1), STONE)


def _walls(w: Works) -> None:
    plaster(w, WIDE, DEEP, -0.4, FIRST, 0, GARNET)
    plaster(w, WIDE, DEEP, FIRST, EAVES, RISE, ROSE)
    w.box((0, FIRST, 0), (WIDE + 0.07, 0.13, DEEP + 0.07), STONE)
    w.box((0, 0.03, 0), (WIDE + 0.06, 0.2, DEEP + 0.06), ink("#b9bab4"))
    for side in (-1, 1):
        for face in (-1, 1):
            w.box((side * (X - 0.05), EAVES / 2, face * (FRONT + 0.01)), (0.13, EAVES, 0.06), STONE)
    # The gable that looks to the east was never painted: it is of stone
    w.masonry((X + 0.02, FRONT - 0.12), (X + 0.02, -FRONT + 0.12), 1.5, EAVES, RUBBLE, (0.3, 0.13))


def _roof(w: Works) -> None:
    slate_roof(w, WIDE, DEEP, EAVES, RISE)
    # Its eaves are painted red under the slate, and the gutter is green
    for side in (-1, 1):
        w.box((0, EAVES - 0.055, side * (FRONT + 0.1)), (WIDE + 0.3, 0.04, 0.24), ink("#9c3a3e"))
    gutter(w, WIDE, DEEP, EAVES, 0.22, ink("#55605e"))
    at, top = -WIDE * 0.32, EAVES + RISE
    w.box((at, top + 0.05, -0.2), (0.5, 0.74, 0.5), ROSE)
    for side in (-1, 1):
        for face in (-1, 1):
            w.box((at + side * 0.2, top + 0.47, -0.2 + face * 0.2), (0.05, 0.12, 0.05), PINE_LIGHT)
    w.box((at, top + 0.55, -0.2), (0.62, 0.05, 0.62), ink("#5d6462"))


def _doors(w: Works, glow: Works) -> None:
    for x in DOORS:
        w.box((x, 1.08, FRONT + 0.015), (0.74, 0.16, 0.08), STONE)
        for side in (-1, 1):
            w.box((x + side * 0.3, 0.88, FRONT + 0.015), (0.13, 0.26, 0.08), STONE)
        w.box((x, 0.5, FRONT + 0.015), (0.48, 1.0, 0.05), ink("#3f4b48"))
        for low, tall in ((0.27, 0.32), (0.72, 0.4)):
            w.box((x, low, FRONT + 0.045), (0.34, tall, 0.016), PINE)
            w.box((x, low, FRONT + 0.053), (0.25, tall - 0.09, 0.012), PINE_LIGHT)
        w.ball((x + 0.18, 0.5, FRONT + 0.065), (0.02, 0.02, 0.02), ink("#c9a24a"), 4)
        w.box((x, 0.02, FRONT + 0.16), (0.84, 0.09, 0.32), ink("#b9bab4"))
        lantern(w, glow, x, FIRST + 0.2, FRONT + 0.17)
    for x, size in ((-1.12, 1.0), (1.12, 0.9), (2.12, 1.1)):
        pot(w, x, 0.0, FRONT + 0.27, size, ink("#d8463a") if size > 0.95 else None)


def _windows(w: Works, glow: Works) -> None:
    for x, blind in zip(AXES, (0.6, 0.2, 0.6, 0.6, 0.2, 0.6), strict=True):
        _opening(w, glow, x, FIRST + 0.68, FRONT + 0.02, 0.56, blind)
    for x, blind in ((AXES[0], 0.6), (AXES[2], 0.15), (AXES[3], 0.5), (AXES[5], 0.2)):
        _opening(w, glow, x, 0.71, FRONT + 0.02, 0.6, blind)
    side_window(w, glow, X + 0.03, EAVES + 0.3, 0, 0.24, 0.3, 0.3, False)
    side_window(w, glow, -X - 0.02, FIRST + 0.62, 0.3, 0.34, 0.5, 0.4)


def _annex(w: Works, glow: Works) -> None:
    x, z, side = ANNEX, ANNEX_DEEP / 2, ANNEX_WIDE / 2
    front, back = 1.3, 1.62
    corners = [(x - side, z), (x + side, z), (x + side, -z), (x - side, -z)]
    for one in range(4):
        (x1, z1), (x2, z2) = corners[one], corners[(one + 1) % 4]
        high1, high2 = (front if at > 0 else back for at in (z1, z2))
        w.face([(x1, -0.4, z1), (x2, -0.4, z2), (x2, high2, z2), (x1, high1, z1)], GARNET)
    w.box((x, 0.03, 0), (ANNEX_WIDE + 0.05, 0.2, ANNEX_DEEP + 0.05), ink("#b9bab4"))
    # One slope of clay, from the back to the street
    columns, rows = 13, 9
    wide, long = ANNEX_WIDE + 0.24, ANNEX_DEEP + 0.36
    drop = (back - front) / ANNEX_DEEP

    def spot(east: float, along: float, up: float) -> tuple[float, float, float]:
        south = -long / 2 - 0.02 + along * long
        return (x + east, (front + back) / 2 + 0.05 - south * drop + up, south)

    w.face(
        [spot(-wide / 2, 1, 0), spot(wide / 2, 1, 0), spot(wide / 2, 0, 0), spot(-wide / 2, 0, 0)],
        tuple(v * 0.45 for v in CLAY[1]),
    )
    warm = (ink("#b8633f"), ink("#a4553a"), ink("#c27048"))
    for column in range(columns):
        middle, half = (column + 0.5) * wide / columns - wide / 2, wide / columns * 0.44
        for row in range(rows):
            near, far = row / rows, (row + 1) / rows + 0.012
            shade = w.uneven(warm[int(w.random.integers(3))], 0.14)
            upper, lower = (
                [
                    spot(middle + across * half, at, lift + bulge * 0.055)
                    for across, bulge in ((-1, 0), (-0.55, 0.8), (0.55, 0.8), (1, 0))
                ]
                for at, lift in ((near, 0.012), (far, 0.032))
            )
            for part in range(3):
                w.face([lower[part], lower[part + 1], upper[part + 1], upper[part]], shade)
            w.face(lower, tuple(value * 0.5 for value in shade))
    w.box((x, front + 0.0, z + 0.2), (ANNEX_WIDE + 0.26, 0.06, 0.075), ink("#55605e"))
    _opening(w, glow, x - 0.1, 0.74, z + 0.02, 0.66, 0.1)


def _lattice(w: Works, start: tuple[float, float], end: tuple[float, float]) -> None:
    """A stretch of the wall of the street: a garnet base, white blocks with holes and pillars."""
    (x1, z1), (x2, z2) = start, end
    length = math.hypot(x2 - x1, z2 - z1)
    east, south = (x2 - x1) / length, (z2 - z1) / length

    def at(far: float, level: float, out: float = 0) -> tuple[float, float, float]:
        return (x1 + east * far - south * out, level, z1 + south * far + east * out)

    w.beam(at(0, 0.1), at(length, 0.1), 0.14, 0.34, ink("#8e3038"))
    w.beam(at(0, 0.29), at(length, 0.29), 0.16, 0.045, WHITE)
    w.beam(at(0, 0.7), at(length, 0.7), 0.18, 0.05, WHITE)
    low, high = 0.31, 0.68
    blocks = max(1, round(length / 0.37))
    step = length / blocks
    for block in range(blocks):
        left = block * step
        # Each block is a cross with a ring in its middle
        for start_, end_ in (
            ((left, low), (left + step, high)),
            ((left, high), (left + step, low)),
        ):
            w.beam(at(*start_), at(*end_), 0.05, 0.028, w.uneven(WHITE, 0.04), is_open=True)
        w.beam(at(left, low), at(left, high), 0.06, 0.03, WHITE, is_open=True)
        for part in range(8):
            a, b = (value / 8 * math.tau for value in (part, part + 1))
            one, other = (
                (left + step / 2 + math.cos(v) * 0.1, (low + high) / 2 + math.sin(v) * 0.1)
                for v in (a, b)
            )
            w.beam(at(*one), at(*other), 0.055, 0.026, WHITE, is_open=True)
    pillars = max(1, round(length / 1.5))
    for pillar in range(pillars + 1):
        x, _, z = at(length * pillar / pillars, 0)
        w.box((x, 0.32, z), (0.17, 0.86, 0.17), WHITE)
        w.box((x, 0.77, z), (0.23, 0.05, 0.23), WHITE)
        w.box((x, 0.81, z), (0.15, 0.04, 0.15), GRANITE)


def red_house() -> tuple[Works, Works]:
    w, glow = Works(81), Works(82)
    _walls(w)
    _roof(w)
    _doors(w, glow)
    _windows(w, glow)
    _annex(w, glow)
    left, right = -X - 0.05, ANNEX + 1.35
    for start, end in (
        ((left, STREET), (DOORS[0] - 0.4, STREET)),
        ((DOORS[0] + 0.4, STREET), (DOORS[1] - 0.4, STREET)),
        ((DOORS[1] + 0.4, STREET), (right - 0.3, STREET - 0.1)),
        ((right - 0.3, STREET - 0.1), (right + 0.1, STREET - 1.2)),
        ((right + 0.1, STREET - 1.2), (right + 0.1, -1.1)),
    ):
        _lattice(w, start, end)
    # From each gate to its door
    for x in DOORS:
        w.paving((x - 0.36, FRONT + 0.3), (0.72, 0.6), 0.02, ink("#c9c3b4"), (0.36, 0.3))
    return w, glow
