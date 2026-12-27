"""The hairdresser's: its shop window has a salon behind."""

import itertools
import math
from dataclasses import dataclass

from lib.frades.walls import BLUE, PINK, RUBBLE, SALMON, WINE, gutter, lantern
from lib.homestead import CLAY, GRANITE, IRON, WHITE, pot, quoins, tiled_roof
from lib.works import Works, ink


@dataclass(frozen=True)
class Board:
    x: float
    y: float
    wide: float
    tall: float


SIGN = Board(x=-0.4, y=1.555, wide=2.5, tall=0.34)


def scissors(w: Works, x: float, y: float, z: float) -> None:
    """Open, as they are drawn on every door like this one."""
    steel, pivot = ink("#7f8a92"), (x + 0.015, y)
    for side in (-1, 1):
        tip = (x + 0.17, y + side * 0.085, z + side * 0.004)
        eye = (x - 0.115, y - side * 0.075, z + side * 0.004)
        w.beam((*pivot, tip[2]), tip, 0.014, 0.03, steel)
        w.beam((*pivot, eye[2]), eye, 0.014, 0.024, WINE)
        for part in range(10):
            a, b = (value / 10 * math.tau for value in (part, part + 1))
            one, other = (
                (eye[0] - 0.03 + 0.05 * math.cos(at), eye[1] + 0.04 * math.sin(at), eye[2])
                for at in (a, b)
            )
            w.beam(one, other, 0.016, 0.018, WINE)
    w.box((*pivot, z + 0.01), (0.026, 0.026, 0.012), ink("#c9a24a"))


def comb(w: Works, x: float, y: float, z: float) -> None:
    w.box((x, y + 0.055, z), (0.27, 0.04, 0.016), WINE)
    for tooth in range(13):
        w.box((x - 0.126 + tooth * 0.021, y - 0.01, z), (0.01, 0.1, 0.012), WINE)
    for end in (-0.129, 0.129):
        w.box((x + end, y - 0.005, z), (0.016, 0.115, 0.016), WINE)


WIDE, DEEP, DADO, EAVES, RISE = 5.0, 3.3, 0.64, 1.9, 0.74
X, Z = WIDE / 2, DEEP / 2
# The shop window, the door and a window: their middle, how high they start and their size
HOLES = ((-1.12, 0.42, 2.02, 0.82), (0.72, 0.0, 0.62, 1.24), (1.8, 0.56, 0.6, 0.62))
BACK, CREAM = -0.62, ink("#f1e6d2")
BOTTLES = (ink("#9b3355"), ink("#2f7f8f"), ink("#e9b44c"), ink("#f1efe9"), ink("#5a4a8a"))


def _three_walls(w: Works) -> None:
    for start, end in (((X, Z), (X, -Z)), ((X, -Z), (-X, -Z)), ((-X, -Z), (-X, Z))):
        w.masonry(start, end, -0.4, DADO, RUBBLE, (0.24, 0.115), 0.62)
    for (x1, z1), (x2, z2) in (((X, Z), (X, -Z)), ((X, -Z), (-X, -Z)), ((-X, -Z), (-X, Z))):
        w.face([(x1, DADO, z1), (x2, DADO, z2), (x2, EAVES, z2), (x1, EAVES, z1)], SALMON)
    for side in (-1, 1):
        w.face(
            [
                (side * X, EAVES, side * Z),
                (side * X, EAVES, -side * Z),
                (side * X, EAVES + RISE, 0),
            ],
            SALMON,
        )


def _jambs(w: Works, left: float, right: float, low: float, high: float) -> None:
    """How thick the wall is, seen through a hole."""
    for at, turn in ((left, 1), (right, -1)):
        jamb = [(at, low, Z), (at, low, Z - 0.14), (at, high, Z - 0.14), (at, high, Z)]
        w.face(jamb if turn > 0 else jamb[::-1], GRANITE)
    for level, outer, inner in ((low, Z, Z - 0.14), (high, Z - 0.14, Z)):
        sill = [
            (left, level, outer),
            (right, level, outer),
            (right, level, inner),
            (left, level, inner),
        ]
        w.face(sill, GRANITE)


def _front(w: Works) -> None:
    """With real HOLES: behind the glass there is a salon."""

    def wall(left: float, right: float, low: float, high: float) -> None:
        if low < DADO:
            w.masonry((left, Z), (right, Z), low, min(high, DADO), RUBBLE, (0.24, 0.115), 0.62)
        if high > DADO:
            low = max(low, DADO)
            w.face([(left, low, Z), (right, low, Z), (right, high, Z), (left, high, Z)], SALMON)

    edges = sorted({-X, X, *(at + side * size / 2 for at, _, size, _ in HOLES for side in (-1, 1))})
    for left, right in itertools.pairwise(edges):
        middle = (left + right) / 2
        hole = next((h for h in HOLES if abs(middle - h[0]) < h[2] / 2), None)
        if hole is None:
            wall(left, right, -0.4, EAVES)
            continue
        _, low, _, tall = hole
        if low > -0.38:
            wall(left, right, -0.4, low)
        wall(left, right, low + tall, EAVES)
        _jambs(w, left, right, low, low + tall)


def _stone_and_roof(w: Works) -> None:
    quoins(w, WIDE, DEEP, 0.0, DADO)
    for left, right in ((-X - 0.03, -2.24), (0.0, 0.3), (1.14, 1.39), (2.21, X + 0.03)):
        w.box(((left + right) / 2, DADO, Z + 0.015), (right - left, 0.065, 0.06), GRANITE)
    w.box((0, DADO, -Z - 0.01), (WIDE + 0.06, 0.065, 0.06), GRANITE)
    for side in (-1, 1):
        w.box((side * (X + 0.01), DADO, 0), (0.06, 0.065, DEEP), GRANITE)
    tiled_roof(w, WIDE, DEEP, EAVES, RISE, CLAY, 0.13, (0.15, 0.27))
    gutter(w, WIDE, DEEP, EAVES, 0.13, ink("#e9ebec"))


def _frames(w: Works) -> None:
    """Of white wood, with granite round them."""
    for at, low, size, tall in HOLES:
        w.box((at, low + tall + 0.06, Z + 0.02), (size + 0.28, 0.12, 0.09), GRANITE)
        for side in (-1, 1):
            w.box(
                (at + side * (size / 2 + 0.05), low + tall / 2, Z + 0.02),
                (0.1, tall, 0.085),
                GRANITE,
            )
            w.box(
                (at + side * (size / 2 - 0.025), low + tall / 2, Z - 0.04),
                (0.05, tall, 0.05),
                WHITE,
            )
        for up in (0.025, tall - 0.025):
            w.box((at, low + up, Z - 0.04), (size, 0.05, 0.05), WHITE)
        if low > 0.1:
            w.box((at, low - 0.04, Z + 0.045), (size + 0.3, 0.08, 0.14), GRANITE)
        if size > 1:
            w.box((at, low + tall / 2, Z - 0.04), (0.045, tall, 0.045), WHITE)
    w.box((0.95, 0.62, Z - 0.0), (0.03, 0.26, 0.04), ink("#c9a24a"))


def _inside(w: Works, room: Works) -> None:
    """A wooden floor and light walls."""
    room.face(
        [
            (-X + 0.15, 0.02, BACK),
            (X - 0.15, 0.02, BACK),
            (X - 0.15, EAVES - 0.04, BACK),
            (-X + 0.15, EAVES - 0.04, BACK),
        ],
        tuple(v * 0.9 for v in CREAM),
    )
    for side in (-1, 1):
        wall = [
            (side * (X - 0.15), 0, BACK),
            (side * (X - 0.15), 0, Z - 0.14),
            (side * (X - 0.15), EAVES, Z - 0.14),
            (side * (X - 0.15), EAVES, BACK),
        ]
        room.face(wall if side > 0 else wall[::-1], tuple(v * 0.75 for v in CREAM))
    for plank in range(16):
        left = -X + 0.15 + plank * (WIDE - 0.3) / 16
        room.face(
            [
                (left, 0.025, Z - 0.14),
                (left + (WIDE - 0.3) / 16 - 0.008, 0.025, Z - 0.14),
                (left + (WIDE - 0.3) / 16 - 0.008, 0.025, BACK),
                (left, 0.025, BACK),
            ],
            w.uneven(ink("#b08c62"), 0.12),
        )
    w.face(
        [
            (-X + 0.15, EAVES - 0.03, BACK),
            (X - 0.15, EAVES - 0.03, BACK),
            (X - 0.15, EAVES - 0.03, Z - 0.14),
            (-X + 0.15, EAVES - 0.03, Z - 0.14),
        ],
        CREAM,
    )


def _mirrors(w: Works, glow: Works) -> None:
    """Two, with their lamps, their BOTTLES and their chairs."""
    for at in (-1.68, -0.7):
        w.box((at, 0.96, BACK + 0.03), (0.52, 0.66, 0.03), ink("#a9bcc4"))
        w.box((at - 0.08, 1.02, BACK + 0.047), (0.1, 0.5, 0.004), ink("#cfdde2"), roll=-0.25)
        for side in (-1, 1):
            glow.box((at + side * 0.29, 0.96, BACK + 0.04), (0.035, 0.68, 0.04), ink("#fff3dc"))
        w.box((at, 0.56, BACK + 0.15), (0.66, 0.05, 0.26), ink("#e9e2d4"))
        for side in (-1, 1):
            w.box((at + side * 0.29, 0.28, BACK + 0.13), (0.05, 0.52, 0.2), ink("#d8d0c0"))
        for bottle in range(5):
            w.post(
                (at - 0.22 + bottle * 0.07, 0.585, BACK + 0.12),
                0.08 + 0.02 * (bottle % 3),
                0.02,
                BOTTLES[bottle],
                0.012,
                6,
            )
        chair = BACK + 0.74
        w.post((at, 0.03, chair), 0.03, 0.17, ink("#bfc6ca"), 0.15, 12)
        w.post((at, 0.05, chair), 0.2, 0.032, ink("#bfc6ca"))
        seat = ink("#7a2136")
        w.box((at, 0.29, chair), (0.34, 0.1, 0.34), seat)
        w.box((at, 0.5, chair + 0.17), (0.34, 0.36, 0.08), seat, tilt=0.12)
        for side in (-1, 1):
            w.box((at + side * 0.19, 0.42, chair + 0.02), (0.05, 0.05, 0.3), IRON)


def _shelves(w: Works) -> None:
    for shelf in range(3):
        w.box((1.15, 0.72 + shelf * 0.23, BACK + 0.09), (0.95, 0.025, 0.15), ink("#e9e2d4"))
        for bottle in range(9):
            w.post(
                (0.76 + bottle * 0.098, 0.735 + shelf * 0.23, BACK + 0.09),
                0.09 + 0.02 * ((bottle + shelf) % 3),
                0.024,
                BOTTLES[(bottle + shelf * 2) % 5],
                0.014,
                6,
            )
    w.box((1.75, 0.22, 0.42), (0.62, 0.2, 0.32), ink("#6f8f86"))
    w.box((1.75, 0.42, 0.55), (0.62, 0.26, 0.09), ink("#6f8f86"))


def _sign(w: Works, glow: Works) -> None:
    """Its board, the pole of stripes and two lamps."""
    w.box((SIGN.x, SIGN.y, Z + 0.03), (SIGN.wide + 0.07, SIGN.tall + 0.07, 0.03), WINE)
    w.box((SIGN.x, SIGN.y, Z + 0.04), (SIGN.wide, SIGN.tall, 0.045), ink("#f7f6f1"))
    scissors(w, SIGN.x - SIGN.wide / 2 + 0.24, SIGN.y, Z + 0.072)
    comb(w, SIGN.x + SIGN.wide / 2 - 0.22, SIGN.y, Z + 0.072)
    for turn in range(9):
        for part in range(8):
            a, b = part / 8 * math.tau, (part + 1) / 8 * math.tau
            low = 0.8 + turn * 0.042
            colour = (ink("#c23b2e"), WHITE, ink("#1b3fa8"), WHITE)[(turn + part // 2) % 4]
            glow.face(
                [
                    (1.27 + 0.05 * math.cos(a), low, Z + 0.12 - 0.05 * math.sin(a)),
                    (1.27 + 0.05 * math.cos(b), low, Z + 0.12 - 0.05 * math.sin(b)),
                    (1.27 + 0.05 * math.cos(b), low + 0.042, Z + 0.12 - 0.05 * math.sin(b)),
                    (1.27 + 0.05 * math.cos(a), low + 0.042, Z + 0.12 - 0.05 * math.sin(a)),
                ],
                colour,
            )
    for up in (0.77, 1.2):
        w.ball((1.27, up, Z + 0.12), (0.062, 0.05, 0.062), ink("#c9cdd0"), 5)
        w.box((1.27, up, Z + 0.05), (0.03, 0.03, 0.13), ink("#c9cdd0"))
    for at in (0.17, 2.32):
        lantern(w, glow, at, 1.2, Z + 0.17)


def _patio(w: Works) -> None:
    """With its bench and its pots."""
    w.paving((-X - 0.1, Z + 0.02), (WIDE + 0.2, 1.7), 0.02, ink("#b9b2a4"), (0.5, 0.4))
    for at, out, size, bloom in (
        (-2.28, 0.34, 1.5, BLUE),
        (0.1, 0.3, 1.2, PINK),
        (1.42, 0.3, 1.1, BLUE),
        (2.32, 0.36, 1.45, PINK),
    ):
        pot(w, at, 0.03, Z + out, size, bloom)
    wood = ink("#9a7a56")
    for slat in range(3):
        w.box((-1.08, 0.33, Z + 0.36 + slat * 0.11), (1.1, 0.035, 0.09), w.uneven(wood, 0.1))
    for slat in range(2):
        w.box(
            (-1.08, 0.46 + slat * 0.12, Z + 0.27),
            (1.1, 0.09, 0.035),
            w.uneven(wood, 0.1),
            tilt=-0.14,
        )
    for side in (-0.45, 0.45):
        w.box((-1.08 + side, 0.17, Z + 0.46), (0.05, 0.33, 0.3), IRON)


def salon() -> tuple[Works, Works, Works]:
    """The stone and the colour of the house. What it is made of, its lamps and its lit room."""
    w, glow, room = Works(51), Works(52), Works(53)
    _three_walls(w)
    _front(w)
    _stone_and_roof(w)
    _frames(w)
    _inside(w, room)
    _mirrors(w, glow)
    _shelves(w)
    _sign(w, glow)
    _patio(w)
    return w, glow, room


def clothes_line(w: Works) -> None:
    """The towels of the day, drying."""
    for end in (-1.15, 1.15):
        w.post((0, 0, end), 1.22, 0.032, ink("#8d979c"), 0.026)
        w.box((0, 1.2, end), (0.5, 0.032, 0.032), ink("#8d979c"))
    colours = (ink("#f4f1ea"), ink("#8fc0b8"), ink("#f4f1ea"), ink("#b5607a"), ink("#8fc0b8"))
    for line in (-0.2, 0.0, 0.2):
        w.beam((line, 1.19, -1.15), (line, 1.19, 1.15), 0.01, 0.01, ink("#dedede"))
        for towel in range(4):
            at = -0.86 + towel * 0.5 + line * 0.4
            shade = w.uneven(colours[(towel + round(line * 5)) % 5], 0.05)
            sway = w.random.uniform(-0.04, 0.04)
            for face in (1, -1):
                cloth = [
                    (line + sway, 0.66, at + 0.19),
                    (line + sway, 0.66, at - 0.19),
                    (line, 1.19, at - 0.19),
                    (line, 1.19, at + 0.19),
                ]
                w.face(cloth if face > 0 else cloth[::-1], shade)
