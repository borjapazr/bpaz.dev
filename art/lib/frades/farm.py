"""The stable, the shed where everything is mended, and what a farm has around."""

import itertools
import math

from lib.frades.walls import BLOCK, lantern
from lib.homestead import FIBRE, SHEET, put, ribbed_roof, round_bale, tractor, tyre
from lib.works import Works, ink

STRAW = ink("#c9a957")
RUST, RUST2 = ink("#7a5038"), ink("#96623f")


def _stable_walls(w: Works, x: float, z: float, eaves: float, rise: float) -> None:
    block = (0.4, 0.2)
    for start, end in (((x, z), (x, -z)), ((x, -z), (-x, -z)), ((-x, -z), (-x, z))):
        w.masonry(start, end, -0.4, eaves, BLOCK, block, 0.55)
    # The front, round the way in: from the left end to the gate, over it, and the rest
    door_left, door_right, door_top = -1.55, -0.02, 1.24
    w.masonry((-x, z), (door_left, z), -0.4, door_top, BLOCK, block, 0.55)
    w.masonry((door_right, z), (x, z), -0.4, door_top, BLOCK, block, 0.55)
    w.masonry((-x, z), (x, z), door_top, eaves, BLOCK, block, 0.55)
    for side in (-1, 1):
        w.face(
            [
                (-side * x, eaves, side * (z - 0.005)),
                (side * x, eaves, side * (z - 0.005)),
                (0, eaves + rise, side * (z - 0.005)),
            ],
            tuple(v * 0.93 for v in BLOCK),
        )


def _straw(w: Works, x: float, z: float, eaves: float) -> None:
    """Inside there is straw, and it is dark at the back."""
    w.face([(-x, 0.03, z), (x, 0.03, z), (x, 0.03, z - 2.2), (-x, 0.03, z - 2.2)], ink("#8d7443"))
    w.face(
        [(-x, 0, z - 2.2), (x, 0, z - 2.2), (x, eaves, z - 2.2), (-x, eaves, z - 2.2)],
        ink("#1b1712"),
    )
    for side, face in ((-1.7, 1), (0.13, -1)):
        w.face(
            [
                (side, 0, z - 0.02 if face > 0 else z - 2.2),
                (side, 0, z - 2.2 if face > 0 else z - 0.02),
                (side, eaves, z - 2.2 if face > 0 else z - 0.02),
                (side, eaves, z - 0.02 if face > 0 else z - 2.2),
            ],
            ink("#4d463b"),
        )
    for _straw in range(46):
        a = w.random.uniform(0, math.tau)
        w.box(
            (w.random.uniform(-1.5, 0), 0.045, z - w.random.uniform(0.0, 1.9)),
            (0.17, 0.012, 0.02),
            w.uneven(STRAW, 0.25),
            a,
        )


def _gate(w: Works, z: float) -> None:
    """Two leaves of sheet hanging from their rail."""
    for at, out, colour in ((-1.94, 0.09, ink("#8fa0ad")), (-1.2, 0.045, SHEET)):
        for fold in range(9):
            shade = w.uneven(colour, 0.05)
            w.box(
                (at - 0.32 + fold * 0.08, 0.62, z + out + 0.008 * (fold % 2)),
                (0.082, 1.2, 0.02),
                tuple(v * (0.9 if fold % 2 else 1) for v in shade),
            )
        for up in (0.1, 0.62, 1.14):
            w.box((at, up, z + out + 0.03), (0.72, 0.035, 0.018), ink("#6b757c"))
    w.box((-1.15, 1.3, z + 0.07), (2.55, 0.05, 0.05), ink("#6b757c"))


def _milk_room(w: Works, z: float) -> None:
    """The room of the milk tank, white, with the grille of its cooler."""
    tx, tz, tw, td, th = 1.22, z + 0.52, 1.6, 1.04, 1.08
    w.box((tx, th / 2 - 0.15, tz), (tw, th + 0.3, td), ink("#dfe5e7"))
    for seam in (-0.4, 0.0, 0.4):
        w.box((tx + seam, th / 2, tz + td / 2), (0.012, th, 0.012), ink("#b4bdc1"))
    for step in range(12):
        w.box(
            (tx - tw / 2 - 0.1 + step * (tw + 0.2) / 11, th + 0.09, tz + 0.05),
            (0.168, 0.03, td + 0.3),
            tuple(v * (0.88 if step % 2 else 1) for v in w.uneven(FIBRE, 0.06)),
            tilt=0.13,
        )
    w.box((tx + 0.1, 0.42, tz + td / 2 + 0.05), (0.76, 0.46, 0.12), ink("#c6cdd0"))
    for bar in range(9):
        w.box(
            (tx + 0.1, 0.25 + bar * 0.042, tz + td / 2 + 0.115),
            (0.64, 0.02, 0.02),
            ink("#22262a"),
            tilt=0.5,
        )


def stable() -> tuple[Works, Works]:
    """Bare blocks, old sheets on top and a sliding gate that is never shut."""
    w, glow = Works(31), Works(32)
    wide, deep, eaves, rise = 4.9, 5.0, 1.45, 0.64
    x, z = wide / 2, deep / 2
    _stable_walls(w, x, z, eaves, rise)
    _straw(w, x, z, eaves)
    ribbed_roof(w, wide, deep, eaves, rise, (FIBRE, ink("#b08a80")), 0.2)
    for beam in range(8):
        at = -x + 0.3 + beam * (wide - 0.6) / 7
        w.box(
            (at, eaves + rise - abs(at) * rise / x - 0.03, z + 0.08),
            (0.055, 0.1, 0.2),
            ink("#5b4a3a"),
        )
    _gate(w, z)
    _milk_room(w, z)
    lantern(w, glow, -0.78, eaves + 0.12, z + 0.2)
    # The yellow hose, where somebody left it
    hose = [
        (2.0, 0.05, z + 1.05),
        (2.25, 0.03, z + 1.35),
        (1.9, 0.03, z + 1.6),
        (1.45, 0.03, z + 1.45),
        (1.7, 0.03, z + 1.2),
        (2.2, 0.03, z + 1.5),
        (2.5, 0.03, z + 1.25),
    ]
    for one, other in itertools.pairwise(hose):
        w.beam(one, other, 0.032, 0.032, ink("#e8c22a"))
    return w, glow


def shed() -> tuple[Works, Works]:
    """Where everything is kept and mended: the tractor, the bales and the forge."""
    w, glow = Works(41), Works(42)
    wide, deep, eaves, rise = 4.3, 4.2, 1.62, 0.62
    x, z = wide / 2, deep / 2
    for start, end in (((x, z), (x, -z)), ((x, -z), (-x, -z)), ((-x, -z), (-x, z))):
        w.masonry(start, end, -0.4, eaves, BLOCK, (0.4, 0.2), 0.55)
    inner = tuple(v * 0.55 for v in BLOCK)
    for corners in (
        [(-x, 0, -z + 0.06), (x, 0, -z + 0.06), (x, eaves, -z + 0.06), (-x, eaves, -z + 0.06)],
        [(-x + 0.06, 0, z), (-x + 0.06, 0, -z), (-x + 0.06, eaves, -z), (-x + 0.06, eaves, z)],
        [(x - 0.06, 0, -z), (x - 0.06, 0, z), (x - 0.06, eaves, z), (x - 0.06, eaves, -z)],
    ):
        w.face(corners, inner)
    for end in (x, -x):
        w.box((end, eaves / 2 - 0.2, z), (0.13, eaves + 0.4, 0.05), BLOCK)
    w.face([(x, eaves, -z), (-x, eaves, -z), (0, eaves + rise, -z)], BLOCK)
    for post in (-x + 0.08, 0.2, x - 0.08):
        w.box((post, eaves / 2, z - 0.05), (0.11, eaves, 0.11), ink("#7d5f43"))
        w.beam(
            (post, eaves - 0.35, z - 0.05),
            (post + (0.3 if post < 1 else -0.3), eaves - 0.02, z - 0.05),
            0.07,
            0.07,
            ink("#7d5f43"),
        )
    w.box((0, eaves + 0.02, z - 0.05), (wide, 0.13, 0.12), ink("#6f543b"))
    for truss in (-1, 1):
        w.beam(
            (truss * x, eaves + 0.05, z - 0.05),
            (0, eaves + rise, z - 0.05),
            0.08,
            0.1,
            ink("#6f543b"),
        )
    ribbed_roof(w, wide, deep, eaves, rise, (ink("#b08a80"), FIBRE), 0.24)
    w.face([(-x, 0.02, z), (x, 0.02, z), (x, 0.02, -z), (-x, 0.02, -z)], ink("#8b8478"))
    machine, lights = Works(43), Works(44)
    tractor(machine, lights, ink("#b3392c"), ink("#d9d5c8"))
    put(w, machine, (-1.0, 0.02, 0.6), -math.pi / 2 + 0.12)
    put(glow, lights, (-1.0, 0.02, 0.6), -math.pi / 2 + 0.12)
    for bx, by, bz, turn in (
        (1.55, 0, -1.6, 0.0),
        (0.93, 0, -1.6, 0.05),
        (1.26, 0.52, -1.6, 0.0),
        (1.6, 0, -0.95, 0.06),
    ):
        round_bale(w, (bx, by + 0.02, bz), turn, ink("#dfe6e2") if by == 0 else ink("#9db4a4"))
    # Tools against the wall: a fork, a hoe and a shovel
    for _index, (at, size) in enumerate(((-0.12, 0.16), (0.12, 0.1), (0.36, 0.22))):
        w.beam((1.8, 0.05, 0.5 + at), (2.04, 1.15, 0.5 + at), 0.026, 0.026, ink("#a07a4a"))
        w.box((1.8, 0.1, 0.5 + at), (0.03, 0.2, size), ink("#8d979c"), roll=-0.2)
    glow.box((0.2, eaves - 0.08, 0.4), (0.7, 0.045, 0.07), ink("#fff1d2"))
    return w, glow


def forge(w: Works) -> None:
    """A cow made of iron, half way, with the welding set at its feet."""

    def rod(start, end, thick=0.034, colour=RUST):
        w.beam(start, end, thick, thick, colour)

    for side in (-0.15, 0.15):
        rod((-0.6, 0.98, side * 0.8), (0.42, 1.02, side * 0.8))
        rod((-0.58, 0.6, side), (0.4, 0.58, side))
        for foot in (-0.5, 0.34):
            rod((foot, 0.62, side), (foot + 0.03, 0.04, side), 0.045)
            w.box((foot + 0.03, 0.03, side), (0.11, 0.05, 0.09), RUST2)
    for rib in range(6):
        x = -0.54 + rib * 0.185
        for part in range(10):
            a, b = part / 10 * math.tau, (part + 1) / 10 * math.tau
            rod(
                (x, 0.79 + 0.23 * math.sin(a), 0.19 * math.cos(a)),
                (x, 0.79 + 0.23 * math.sin(b), 0.19 * math.cos(b)),
                0.026,
                RUST2 if rib % 2 else RUST,
            )
    rod((0.42, 1.0, 0), (0.72, 1.16, 0), 0.05)
    rod((0.42, 0.72, 0), (0.7, 0.98, 0), 0.045)
    w.box((0.85, 1.06, 0), (0.3, 0.16, 0.15), RUST2, roll=-0.38)
    for side in (-1, 1):
        rod((0.75, 1.16, side * 0.06), (0.71, 1.35, side * 0.16), 0.024)
    rod((-0.6, 0.98, 0), (-0.74, 0.5, 0.05), 0.022)
    # The set, its cables and some sheet waiting for its turn
    w.box((-0.35, 0.2, 0.62), (0.44, 0.34, 0.28), ink("#c2382c"))
    w.box((-0.35, 0.39, 0.62), (0.38, 0.045, 0.22), ink("#22262b"))
    w.box((-0.35, 0.24, 0.765), (0.16, 0.1, 0.012), ink("#e9e5da"))
    for one, other in (
        ((-0.13, 0.2, 0.7), (0.08, 0.03, 0.8)),
        ((0.08, 0.03, 0.8), (0.34, 0.03, 0.72)),
        ((0.34, 0.03, 0.72), (0.5, 0.2, 0.55)),
    ):
        w.beam(one, other, 0.022, 0.022, ink("#2a2a2a"))
    for sheet in range(3):
        w.box(
            (-1.05 + sheet * 0.05, 0.36, -0.1 + sheet * 0.03),
            (0.03, 0.7, 0.8),
            (RUST, RUST2, ink("#8b9196"))[sheet],
            roll=0.2,
        )


def silo(w: Works) -> None:
    """Grass under its black plastic, and old tyres on top to hold it down."""
    wide, long = 1.7, 2.6
    for x in (-wide / 2 - 0.07, wide / 2 + 0.07):
        w.masonry((x + 0.07, long / 2), (x + 0.07, -long / 2), -0.2, 0.55, BLOCK, (0.4, 0.2), 0.55)
        w.masonry((x - 0.07, -long / 2), (x - 0.07, long / 2), -0.2, 0.55, BLOCK, (0.4, 0.2), 0.55)
        w.box((x, 0.56, 0), (0.17, 0.05, long + 0.04), ink("#a3a49e"))
    rows, columns = 9, 6

    def top(across: float, along: float) -> float:
        return 0.48 + 0.26 * (1 - across**2) * min(1, (1 - abs(along)) * 3.2 + 0.1)

    for row in range(rows):
        for column in range(columns):
            corners = []
            for r, c in (
                (row + 1, column),
                (row + 1, column + 1),
                (row, column + 1),
                (row, column),
            ):
                across, along = c / columns * 2 - 1, r / rows * 2 - 1
                corners.append((across * wide / 2, top(across, along), along * long / 2))
            w.face(corners, w.uneven(ink("#202428"), 0.2))
    w.face(
        [
            (-wide / 2, 0, long / 2),
            (wide / 2, 0, long / 2),
            (wide / 2, 0.5, long / 2),
            (0, 0.56, long / 2),
            (-wide / 2, 0.5, long / 2),
        ],
        ink("#202428"),
    )
    for row in range(6):
        for column in range(4):
            across, along = (column - 1.5) / 2.1, (row - 2.5) / 3.1
            tyre(
                w,
                (across * wide / 2, top(across, along) + 0.01, along * long / 2),
                0.0 if abs(across) < 0.3 else -0.3 * across,
            )
