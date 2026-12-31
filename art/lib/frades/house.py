"""The house of the palm tree, with its garden."""

import math

from lib.frades.walls import (
    BLUE,
    PINK,
    RED,
    RUBBLE,
    SALMON,
    gutter,
    lantern,
    plaster,
    rubble,
    side_window,
)
from lib.homestead import (
    CLAY,
    GLASS,
    GRANITE,
    WHITE,
    bush,
    pot,
    quoins,
    railing,
    tiled_roof,
    window,
)
from lib.works import STICKS_OUT, Works, ink

# In front of the house, on the left of its door. `domain/life/neighbours.ts` knows who sits there
BENCH, SEAT = (-1.15, 1.56), 0.24


def house() -> tuple[Works, Works]:
    w, glow = Works(21), Works(22)
    wide, deep, first, eaves, rise = 4.0, 2.7, 1.26, 2.5, 0.98
    front = deep / 2
    rubble(w, wide, deep, -0.4, first, RUBBLE, (0.24, 0.115))
    plaster(w, wide - 0.05, deep - 0.05, first, eaves, rise, SALMON)
    quoins(w, wide, deep, 0.02, first - 0.05)
    w.box((0, first, 0), (wide + 0.1, 0.09, deep + 0.1), GRANITE)
    tiled_roof(w, wide, deep, eaves, rise, CLAY, 0.17, (0.15, 0.27))
    gutter(w, wide, deep, eaves, 0.17, ink("#e9ebec"))
    # The chimney, with its year on a red plate
    w.box((wide / 2 - 0.42, eaves + 0.65, front - 0.12), (0.62, 1.5, 0.36), ink("#b7b2a6"))
    for up in (0.25, 0.65, 1.05):
        w.box((wide / 2 - 0.42, eaves + up, front - 0.12), (0.64, 0.014, 0.38), ink("#9b5a4a"))
    w.box((wide / 2 - 0.42, eaves + 1.43, front - 0.12), (0.72, 0.07, 0.46), ink("#a5a196"))
    for side in (-1, 1):
        w.box(
            (wide / 2 - 0.42 + side * 0.2, eaves + 1.51, front - 0.12),
            (0.08, 0.1, 0.3),
            ink("#a5a196"),
        )
    w.box((wide / 2 - 0.42, eaves + 1.59, front - 0.12), (0.62, 0.05, 0.42), ink("#8c8a83"))
    w.box((wide / 2 - 0.42, eaves + 0.88, front + 0.068), (0.34, 0.27, 0.014), ink("#a33a2c"))
    for x, blind in ((-1.22, 0.9), (0, 0.55), (1.22, 0.9)):
        window(w, glow, x, first + 0.64, front - 0.01, 0.42, 0.56, blind, is_lit=blind < 0.8)
    # Among stones: with the glass behind them, some come out through it
    among = STICKS_OUT + 0.008
    for x, blind in ((-1.14, 0.35), (1.1, 0.15)):
        window(w, glow, x, 0.72, front + among, 0.44, 0.6, blind)
    for side in (-1, 1):
        side_window(w, glow, side * (wide / 2 - 0.01), first + 0.62, 0.3, 0.36, 0.5, 0.4)
        side_window(w, glow, side * (wide / 2 - 0.01), eaves + 0.4, 0, 0.24, 0.32, 0.2, False)
    side_window(w, glow, -wide / 2 - among, 0.72, -0.25, 0.36, 0.54, 0.3)
    # The door: white, with its fixed leaf of glass, granite round it and a step
    w.box((0, 1.12, front + 0.03), (0.98, 0.16, 0.13), GRANITE)
    for side in (-1, 1):
        w.box((side * 0.43, 0.52, front + 0.03), (0.14, 1.05, 0.13), GRANITE)
    # Its frame, from stone to stone: without it the wall is seen round the door
    w.box((0, 0.52, front + 0.02), (0.74, 1.04, 0.05), ink("#dfe3e4"))
    w.box((0.08, 0.5, front + 0.035), (0.48, 1.0, 0.05), ink("#f6f7f7"))
    for low, tall in ((0.24, 0.3), (0.72, 0.42)):
        w.box((0.08, low, front + 0.066), (0.34, tall, 0.016), ink("#e2e6e7"))
        w.box((0.08, low, front + 0.072), (0.28, tall - 0.06, 0.014), GLASS if low > 0.5 else WHITE)
    w.box((-0.27, 0.5, front + 0.035), (0.15, 1.0, 0.04), GLASS)
    w.ball((-0.1, 0.48, front + 0.09), (0.02, 0.02, 0.02), ink("#c9a24a"), 4)
    for step, out in enumerate((0.36, 0.2)):
        w.box(
            (0, -0.02 + step * 0.06, front + 0.1 + out / 2),
            (1.05 - step * 0.12, 0.1, out + 0.14),
            ink("#aca79b"),
        )
    lantern(w, glow, 0, first + 0.17, front + 0.17)
    # A flue of steel, and the pots in a row along the wall
    w.post((0.62, first + 0.06, front + 0.1), 0.75, 0.03, ink("#c3c9cc"))
    w.post((0.62, first + 0.81, front + 0.1), 0.05, 0.05, ink("#aeb5b8"), 0.02)
    blooms = (PINK, None, RED, PINK, None, ink("#f0e6d8"), RED, None)
    for index, bloom in enumerate(blooms):
        pot(w, 0.72 + index * 0.17, 0.0, front + 0.27, 0.72 + 0.2 * ((index * 7) % 3) / 2, bloom)
    # A gas bottle in the corner of the stable
    w.post((wide / 2 + 0.16, 0, front + 0.12), 0.25, 0.09, ink("#e8641f"), 0.085, 10)
    w.post((wide / 2 + 0.16, 0.25, front + 0.12), 0.07, 0.05, ink("#e8641f"), 0.045, 8)
    return w, glow


def bench(w: Works) -> None:
    """Of granite, against the wall and next to the door: from here one sees who goes by."""
    x, z = BENCH
    for side in (-1, 1):
        w.box((x + side * 0.4, 0.08, z), (0.2, 0.2, 0.27), w.uneven(GRANITE, 0.12))
    for slab, wide in ((-0.29, 0.6), (0.3, 0.58)):
        w.box((x + slab, SEAT - 0.035, z), (wide, 0.07, 0.36), w.uneven(GRANITE, 0.1))


def garden(w: Works) -> None:
    """In front of the house, round the palm tree: iron, hydrangeas, a path and the old plough."""
    left, right, south, wall = -4.35, 1.95, 3.0, 0.15
    railing(w, [(-2.05, wall), (left, wall), (left, south), (-0.36, south)])
    railing(w, [(0.36, south), (right, south), (right, 1.62)])
    # The gate, ajar
    railing(w, [(-0.36, south), (-0.02, south + 0.44)], base=False)
    for slab in range(5):
        w.box(
            (w.random.uniform(-0.02, 0.02), 0.01, 1.78 + slab * 0.27),
            (0.46, 0.035, 0.23),
            w.uneven(ink("#b9b2a4"), 0.1),
        )
    for x, z, size, bloom in (
        (-2.15, 1.72, 0.26, BLUE),
        (-4.0, 0.55, 0.3, BLUE),
        (1.6, 2.6, 0.24, PINK),
        (-3.95, 2.6, 0.28, PINK),
        (-1.0, 2.68, 0.22, BLUE),
    ):
        bush(w, x, 0.12, z, size, bloom)
    iron = ink("#54585b")
    w.beam((-3.35, 0.26, 2.35), (-2.1, 0.36, 2.2), 0.045, 0.05, iron)
    for z in (-0.14, 0.14):
        w.beam((-2.15, 0.36, 2.2), (-1.73, 0.66, 2.2 + z), 0.03, 0.035, ink("#7b5f45"))
    w.box((-2.65, 0.16, 2.3), (0.3, 0.2, 0.035), iron, 0.3, tilt=0.35, roll=-0.4)
    for spoke in range(12):
        a, b = spoke / 12 * math.tau, (spoke + 1) / 12 * math.tau
        w.beam(
            (-3.3 + 0.16 * math.cos(a), 0.17 + 0.16 * math.sin(a), 2.36),
            (-3.3 + 0.16 * math.cos(b), 0.17 + 0.16 * math.sin(b), 2.36),
            0.03,
            0.025,
            iron,
        )
    # The letter box and the meter, in their little house of brick
    w.box((right - 0.22, 0.2, south), (0.28, 0.42, 0.24), ink("#c26a4c"))
    w.box((right - 0.22, 0.44, south), (0.36, 0.05, 0.32), ink("#a4553a"))
    w.box((right - 0.27, 0.22, south + 0.125), (0.1, 0.17, 0.015), WHITE)
    w.box((right - 0.14, 0.26, south + 0.125), (0.08, 0.1, 0.015), WHITE)
