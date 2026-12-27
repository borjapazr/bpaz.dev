"""Half a court of cement on the grass, with a hoop made at home."""

import itertools
import math

from lib.homestead import tyre
from lib.works import Works, ink

# Between the square and the river: its sides, its back and its front
COURT = (29.7, 34.4, -9.1, -4.9)
# As high as the hoop has to be for people of a metre and a bit
HOOP = 2.05


LEFT, RIGHT, BACK, FRONT = COURT
MIDDLE = (LEFT + RIGHT) / 2
# Where the board hangs
BOARD = BACK + 0.42


def _paint(w: Works, level: float) -> None:
    """With a roller, one summer: the paint does not reach the cement everywhere."""
    painted = level + 0.006
    white, faded = ink("#e9e6da"), ink("#3f66a8")

    def line(x1: float, z1: float, x2: float, z2: float, colour=white, wide: float = 0.05) -> None:
        along = math.hypot(x2 - x1, z2 - z1)
        a, c = -(z2 - z1) / along * wide / 2, (x2 - x1) / along * wide / 2
        spots = ((x1 + a, z1 + c), (x2 + a, z2 + c), (x2 - a, z2 - c), (x1 - a, z1 - c))
        w.face([(x, painted, z) for x, z in spots], w.uneven(colour, 0.06))

    key, free, aside = 0.62, BACK + 2.15, (RIGHT - LEFT - 0.2) / 2
    for strip in range(9):
        z1, z2 = (BOARD + (free - BOARD) * part / 9 for part in (strip, strip + 1))
        spots = ((MIDDLE - key, z2), (MIDDLE + key, z2), (MIDDLE + key, z1), (MIDDLE - key, z1))
        w.face([(x, painted - 0.003, z) for x, z in spots], w.uneven(faded, 0.14))
    for side in (-1, 1):
        line(MIDDLE + side * key, BOARD, MIDDLE + side * key, free)
        line(MIDDLE + side * aside, BOARD, MIDDLE + side * aside, BACK + 1.1)
    line(MIDDLE - key, free, MIDDLE + key, free)
    line(LEFT + 0.1, BOARD - 0.03, RIGHT - 0.1, BOARD - 0.03)
    for centre, far, start, end, steps in (
        (free, key, math.pi, math.tau, 12),
        (BACK + 1.1, aside, math.pi, math.tau, 22),
    ):
        spots = [
            (MIDDLE + far * math.cos(angle), centre - far * math.sin(angle))
            for angle in (start + (end - start) * step / steps for step in range(steps + 1))
        ]
        for one, other in itertools.pairwise(spots):
            line(*one, *other)


def _post(w: Works, level: float) -> None:
    """A pipe in a tyre full of cement, and a BOARD of planks."""
    pole = BACK + 0.02
    tyre(w, (MIDDLE, level + 0.02, pole), 0)
    w.post((MIDDLE, level, pole), 0.13, 0.2, ink("#8f8d86"), 0.19, 12)
    w.post((MIDDLE, level, pole), HOOP - 0.02, 0.045, ink("#7d8890"), sides=8)
    w.beam(
        (MIDDLE, level + HOOP - 0.3, pole),
        (MIDDLE, level + HOOP + 0.12, BOARD - 0.05),
        0.05,
        0.05,
        ink("#7d8890"),
    )
    w.beam(
        (MIDDLE, level + HOOP - 0.02, pole),
        (MIDDLE, level + HOOP + 0.3, BOARD - 0.05),
        0.05,
        0.05,
        ink("#7d8890"),
    )
    up = level + HOOP + 0.27
    for plank in range(5):
        w.box(
            (MIDDLE, up - 0.3 + plank * 0.15, BOARD - 0.02),
            (1.12, 0.142, 0.03),
            w.uneven(ink("#f0eee6"), 0.05),
        )
    for x, y, wide, tall in (
        (0, 0.36, 1.12, 0.035),
        (0, -0.36, 1.12, 0.035),
        (-0.545, 0, 0.035, 0.75),
        (0.545, 0, 0.035, 0.75),
        (0, 0.12, 0.44, 0.03),
        (0, -0.18, 0.44, 0.03),
        (-0.205, -0.03, 0.03, 0.3),
        (0.205, -0.03, 0.03, 0.3),
    ):
        w.box((MIDDLE + x, up + y, BOARD), (wide, tall, 0.012), ink("#d9a21b"))


def _ring(w: Works, level: float) -> None:
    ring_at, iron = BOARD + 0.27, ink("#d4541f")
    w.box((MIDDLE, level + HOOP, BOARD + 0.04), (0.1, 0.03, 0.09), iron)
    net = ink("#e8e4d8")
    for part in range(16):
        a, b = (value / 16 * math.tau for value in (part, part + 1))

        def spot(angle: float, far: float, down: float) -> tuple[float, float, float]:
            return (
                MIDDLE + far * math.cos(angle),
                level + HOOP - down,
                ring_at + far * math.sin(angle),
            )

        w.beam(spot(a, 0.2, 0), spot(b, 0.2, 0), 0.022, 0.022, iron)
        if part % 2 == 0:
            c = (part + 2) / 16 * math.tau
            for top, bottom, high, low in ((0.195, 0.15, 0.01, 0.13), (0.15, 0.12, 0.13, 0.26)):
                w.beam(spot(a, top, high), spot(c, bottom, low), 0.009, 0.009, net)
                w.beam(spot(c, top, high), spot(a, bottom, low), 0.009, 0.009, net)


def court(w: Works, level: float) -> None:
    # The meadow goes down towards the river, and the cement does not
    middle, wide, deep = (BACK + FRONT) / 2, RIGHT - LEFT, FRONT - BACK
    w.box((MIDDLE, level - 0.25, middle), (wide + 0.08, 0.46, deep + 0.08), ink("#8f8d86"))
    w.paving((LEFT, BACK), (wide, deep), level, ink("#a9a69c"), (1.17, 1.05))
    _paint(w, level)
    _post(w, level)
    _ring(w, level)
