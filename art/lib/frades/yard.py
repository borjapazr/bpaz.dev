"""Behind and beside the house: the barn, its silos and the roof under which iron becomes a bird."""

import itertools
import math

from lib.frades.farm import sheet_leaf
from lib.frades.walls import BLOCK
from lib.homestead import FIBRE, SHEET, put, ribbed_roof, round_bale, tractor, tyre
from lib.works import Works, ink

RUST, RUST2 = ink("#7a5038"), ink("#96623f")
TIMBER = ink("#7d5f43")
# Sheet after the fire: blue, green, and with nothing
BLUED, GREENED, BRIGHT = ink("#2b3a52"), ink("#25504f"), ink("#cfd3d2")
OLD_RED = (ink("#b08a80"), ink("#a87f74"))
CUT_GRASS, DARK_GRASS = ink("#a08a42"), ink("#7d6a2e")

WIDE, DEEP, EAVES, RISE = 4.5, 4.4, 1.5, 0.72
X, FRONT = WIDE / 2, DEEP / 2
# The big door is open, and the small one is not: left, right and top of each
BIG, SMALL = (0.2, 1.95, 1.34), (-2.02, -1.52, 1.0)


def _barn_walls(w: Works) -> None:
    block = (0.4, 0.2)
    for start, end in (((X, FRONT), (X, -FRONT)), ((X, -FRONT), (-X, -FRONT))):
        w.masonry(start, end, -0.4, EAVES, BLOCK, block, 0.55)
    w.masonry((-X, -FRONT), (-X, FRONT), -0.4, EAVES, BLOCK, block, 0.55)
    left, right, top = BIG
    w.masonry((-X, FRONT), (left, FRONT), -0.4, EAVES, BLOCK, block, 0.55)
    w.masonry((right, FRONT), (X, FRONT), -0.4, EAVES, BLOCK, block, 0.55)
    w.masonry((left, FRONT), (right, FRONT), top, EAVES, BLOCK, block, 0.55)
    for side in (-1, 1):
        gable = [(-side * X, EAVES, side * FRONT), (side * X, EAVES, side * FRONT)]
        w.face([*gable, (0, EAVES + RISE, side * FRONT)], ink("#a8776c"))


def _barn_inside(w: Works, glow: Works) -> None:
    """Dark, with the tractor looking out and some bales behind it."""
    left, right, _ = BIG
    back = FRONT - 3.3
    dark, floor = tuple(v * 0.3 for v in BLOCK), ink("#8b8478")
    w.face(
        [(left, 0.02, FRONT), (right, 0.02, FRONT), (right, 0.02, back), (left, 0.02, back)], floor
    )
    w.face([(left, 0, back), (right, 0, back), (right, EAVES, back), (left, EAVES, back)], dark)
    w.face([(left, 0, FRONT), (left, 0, back), (left, EAVES, back), (left, EAVES, FRONT)], dark)
    w.face([(right, 0, back), (right, 0, FRONT), (right, EAVES, FRONT), (right, EAVES, back)], dark)
    machine, lights = Works(43), Works(44)
    tractor(machine, lights, ink("#b3392c"), ink("#d9d5c8"))
    for whole, part in ((w, machine), (glow, lights)):
        put(whole, part, ((left + right) / 2, 0.02, FRONT - 1.15), -math.pi / 2)
    for x, y in ((left + 0.5, 0.02), (right - 0.5, 0.02), ((left + right) / 2, 0.54)):
        round_bale(w, (x, y, back + 0.36), 0.0, ink("#c9b777"))


def barn() -> tuple[Works, Works]:
    """Blocks, an old red roof and two doors of sheet: one of them has not been shut for years."""
    w, glow = Works(41), Works(42)
    _barn_walls(w)
    _barn_inside(w, glow)
    ribbed_roof(w, WIDE, DEEP, EAVES, RISE, OLD_RED, 0.22)
    for beam in range(8):
        at = -X + 0.25 + beam * (WIDE - 0.5) / 7
        w.box(
            (at, EAVES + RISE - abs(at) * RISE / X - 0.02, FRONT + 0.07),
            (0.055, 0.1, 0.2),
            ink("#5b4a3a"),
        )
    left, right, top = BIG
    w.box(
        ((left + right) / 2 - 0.5, top + 0.06, FRONT + 0.06),
        (right - left + 1.3, 0.05, 0.05),
        SHEET,
    )
    # The leaf that slides is to the left of the hole, and the other one is ajar
    sheet_leaf(w, (left - 0.5, 0.02, FRONT + 0.07), (0.95, top), SHEET)
    sheet_leaf(w, (right + 0.2, 0.02, FRONT + 0.34), (0.66, top), ink("#9fb0bb"), -1.1)
    one, other, high = SMALL
    w.box(
        ((one + other) / 2, high / 2, FRONT + 0.025), (other - one + 0.1, high + 0.06, 0.03), TIMBER
    )
    sheet_leaf(w, ((one + other) / 2, 0.02, FRONT + 0.05), (other - one, high), SHEET)
    return w, glow


BAY, LONG, TALL, THICK = 1.22, 3.5, 0.6, 0.13


def _heap(across: float, along: float, is_open: bool) -> float:
    """How high the grass is: a loaf, and only the shut one comes down to the ground in front."""
    top = TALL - 0.05 + 0.28 * (1 - across**2) * (1 - 0.12 * along)
    if is_open or along < 0.76:
        return top
    falls = min(1, (along - 0.76) / 0.24)
    falls = falls * falls * (3 - 2 * falls)
    return top + (0.04 - top) * falls


def _open_end(w: Works, middle: float, front: float) -> None:
    """Where it is cut every day: layers of grass, the plastic turned back and what falls."""
    layers, columns = 6, 6
    for layer in range(layers):
        low, high = layer / layers, (layer + 1) / layers
        for column in range(columns):
            a, b = (value / columns * 2 - 1 for value in (column, column + 1))
            (xa, ya), (xb, yb) = (
                (middle + across * BAY / 2, _heap(across, 1, is_open=True)) for across in (a, b)
            )
            w.face(
                [
                    (xa, ya * low, front),
                    (xb, yb * low, front),
                    (xb, yb * high, front),
                    (xa, ya * high, front),
                ],
                w.uneven(DARK_GRASS if layer % 2 else CUT_GRASS, 0.12),
            )
    w.beam(
        (middle - 0.55, 0.8, front - 0.02),
        (middle + 0.55, 0.8, front - 0.02),
        0.11,
        0.09,
        ink("#2a2e33"),
    )
    for _ in range(9):
        w.ball(
            (
                middle + w.random.uniform(-0.45, 0.45),
                0.05,
                front + 0.12 + w.random.uniform(0, 0.42),
            ),
            (0.13, 0.07, 0.12),
            w.uneven(CUT_GRASS, 0.18),
            4,
        )
    x, z = middle + BAY / 2 - 0.05, front + 0.5
    w.beam((x - 0.1, 0.06, z), (x + 0.02, 1.1, z), 0.026, 0.026, ink("#a07a4a"))
    w.box((x - 0.1, 0.18, z), (0.022, 0.022, 0.15), ink("#8d979c"))
    for prong in (-0.06, 0, 0.06):
        w.beam(
            (x - 0.1, 0.18, z + prong), (x - 0.13, 0.01, z + prong), 0.012, 0.012, ink("#8d979c")
        )


def _bay(w: Works, middle: float, is_open: bool) -> None:
    back, front = -LONG / 2 + 0.01, LONG / 2 - (1.25 if is_open else 0.02)
    rows, columns = 14, 6

    def spot(across: float, along: float, up: float = 0) -> tuple[float, float, float]:
        return (
            middle + across * BAY / 2,
            _heap(across, along, is_open) + up,
            back + (front - back) * along,
        )

    for row in range(rows):
        for column in range(columns):
            corners = [
                spot(c / columns * 2 - 1, r / rows)
                for r, c in (
                    (row + 1, column),
                    (row + 1, column + 1),
                    (row, column + 1),
                    (row, column),
                )
            ]
            w.face(corners, w.uneven(ink("#202428"), 0.25))
    lines = int((front - back - (0.12 if is_open else 0.5)) / 0.375)
    for line in range(lines):
        for column in (-1, 0, 1):
            across, along = column * 0.6, (0.2 + line * 0.375) / (front - back)
            x, y, z = spot(across, along, 0.01)
            tyre(w, (x + (line % 2 - 0.5) * 0.03, y, z), -0.3 * column)
    if is_open:
        _open_end(w, middle, front)
    else:
        for bag in range(5):
            w.ball(
                (middle - 0.48 + bag * 0.24, 0.07, front + 0.05),
                (0.12, 0.055, 0.07),
                w.uneven(ink("#c1b592"), 0.1),
                5,
            )


def silos(w: Works) -> None:
    """Two trenches with the grass of the year. One is shut, and the other is eaten every day."""
    whole = 2 * BAY + 3 * THICK

    def wall(start: tuple[float, float], end: tuple[float, float]) -> None:
        (x1, z1), (x2, z2) = start, end
        length = math.hypot(x2 - x1, z2 - z1)
        aside = ((z2 - z1) / length * THICK / 2, -(x2 - x1) / length * THICK / 2)
        for side in (1, -1):
            one, other = (
                (x - side * aside[0], z - side * aside[1]) for x, z in ((x1, z1), (x2, z2))
            )
            if side < 0:
                one, other = other, one
            w.masonry(one, other, -0.3, TALL, BLOCK, (0.4, 0.2), 0.55)
        w.beam((x1, TALL + 0.02, z1), (x2, TALL + 0.02, z2), THICK + 0.03, 0.05, ink("#a3a49e"))

    for column in (-1, 0, 1):
        x = column * (BAY + THICK)
        wall((x, -LONG / 2), (x, LONG / 2))
        w.face(
            [
                (x - THICK / 2, -0.3, LONG / 2),
                (x + THICK / 2, -0.3, LONG / 2),
                (x + THICK / 2, TALL, LONG / 2),
                (x - THICK / 2, TALL, LONG / 2),
            ],
            BLOCK,
        )
    wall((-whole / 2, -LONG / 2), (whole / 2, -LONG / 2))
    w.paving(
        (-whole / 2 - 0.1, -LONG / 2), (whole + 0.2, LONG + 1.35), 0.03, ink("#aaa79e"), (1.4, 1.2)
    )
    _bay(w, -(BAY + THICK) / 2, is_open=False)
    _bay(w, (BAY + THICK) / 2, is_open=True)


def lean_to() -> tuple[Works, Works]:
    """Four posts and some sheets: it does not rain on who works."""
    w, glow = Works(45), Works(46)
    wide, deep, back, front = 2.9, 2.6, 2.05, 1.72
    x, z = wide / 2 - 0.12, deep / 2 - 0.1
    for side in (-1, 1):
        for south, tall in ((-z, back), (z, front)):
            w.box((side * x, tall / 2, south), (0.1, tall, 0.1), w.uneven(TIMBER, 0.08))
            w.beam(
                (side * x, tall - 0.4, south),
                (side * (x - 0.34), tall - 0.05, south),
                0.06,
                0.06,
                TIMBER,
            )
        w.beam((side * x, back, -z - 0.1), (side * x, front, z + 0.12), 0.08, 0.1, TIMBER)
    for south, tall in ((-z, back), (0, (back + front) / 2), (z, front)):
        w.box((0, tall + 0.06, south), (wide, 0.08, 0.08), ink("#6f543b"))
    # The sheets, with the wave of each one, lying on the beams
    folds, long, slope = round(wide / 0.075), deep + 0.3, (back - front) / (2 * z)
    level = (back + front) / 2 + 0.13
    for fold in range(folds):
        a, b = (value * (wide + 0.24) / folds - wide / 2 - 0.12 for value in (fold, fold + 1))
        up_a, up_b = (0.022 * (value % 2) for value in (fold, fold + 1))
        colour = FIBRE if (fold // 12) % 2 else SHEET
        for south, north in ((long / 2, 0), (0, -long / 2)):
            stain = (0.9 if fold % 2 else 1) * (1 - 0.16 * w.random.random() ** 3)
            shade = tuple(v * stain for v in w.uneven(colour, 0.05))
            skin = [
                (a, level - south * slope + up_a, south),
                (b, level - south * slope + up_b, south),
                (b, level - north * slope + up_b, north),
                (a, level - north * slope + up_a, north),
            ]
            w.face(skin, shade)
            w.face(
                [(px, py - 0.012, pz) for px, py, pz in skin[::-1]], tuple(v * 0.5 for v in shade)
            )
    # A bench at the back with its vice, and two bottles of gas
    w.box((-0.35, 0.56, -z + 0.22), (1.5, 0.07, 0.42), w.uneven(ink("#8a6a49"), 0.08))
    for side in (-1.0, 0.3):
        w.box((side, 0.27, -z + 0.22), (0.07, 0.54, 0.36), TIMBER)
    w.box((0.1, 0.65, -z + 0.36), (0.12, 0.12, 0.2), ink("#3f5f78"))
    w.beam((-0.02, 0.66, -z + 0.5), (0.22, 0.66, -z + 0.5), 0.02, 0.02, SHEET)
    for sheet, shade in enumerate((RUST, RUST2, ink("#8b9196"))):
        w.box(
            (-0.75 + sheet * 0.22, 0.62 + sheet * 0.02, -z + 0.2), (0.34, 0.03, 0.3), shade, sheet
        )
    for at, shade in ((0.74, ink("#a33a2c")), (0.96, ink("#4d6f8a"))):
        w.post((at, 0.02, -z + 0.2), 0.72, 0.085, shade, sides=10)
        w.post((at, 0.74, -z + 0.2), 0.08, 0.085, shade, 0.03, 10)
        w.post((at, 0.82, -z + 0.2), 0.07, 0.03, ink("#c9a24a"), sides=6)
    for at, south in ((-0.55, -0.35), (0.65, -0.35), (0.05, 0.75)):
        high = (back + front) / 2 - 0.02 - south * slope
        w.box((at, high + 0.03, south), (0.74, 0.03, 0.12), ink("#d8dbdd"))
        glow.box((at, high, south), (0.68, 0.036, 0.07), ink("#fff1d2"))
    # And one with its hood on the post of the corner, for what happens outside
    w.beam((x, front - 0.12, z), (x, front - 0.04, z + 0.26), 0.022, 0.022, ink("#4a4f54"))
    w.post((x, front - 0.12, z + 0.28), 0.09, 0.1, ink("#3b5f4f"), 0.03, 10)
    glow.ball((x, front - 0.12, z + 0.28), (0.045, 0.045, 0.045), ink("#fff1d2"), 6)
    return w, glow


# How the magpie is, looking to +x: where each thing is from the plate that it stands on
PERCH, BREAST, HEAD_AT = 0.42, (0.16, 0.84, 0.0), (0.3, 1.13, 0.0)


def _feather(w: Works, root, tip, wide: float, colour) -> None:
    """A strip of sheet with its rib. Two of them never weigh the same."""
    w.beam(root, tip, wide, 0.012, w.uneven(colour, 0.14))
    lifted = [
        tuple(v + up for v, up in zip(end, (0, 0.012, 0), strict=True)) for end in (root, tip)
    ]
    w.beam(*lifted, 0.012, 0.012, RUST2)


def _wing(w: Works, side: int, is_done: bool) -> None:
    """Half open. One has its feathers, and the other one is still only its bones."""
    shoulder = (0.06, 0.96, side * 0.15)
    elbow, hand = (-0.06, 1.2, side * 0.4), (-0.3, 1.36, side * 0.62)
    w.beam(shoulder, elbow, 0.045, 0.045, RUST)
    w.beam(elbow, hand, 0.036, 0.036, RUST)
    count = 9
    for index in range(count):
        part = index / (count - 1)
        one, other = (shoulder, elbow) if part < 0.5 else (elbow, hand)
        along = part * 2 if part < 0.5 else part * 2 - 1
        root = tuple(a + (b - a) * along for a, b in zip(one, other, strict=True))
        long = 0.34 + 0.2 * part
        tip = (
            root[0] - long * (0.94 - 0.1 * part),
            root[1] - 0.16 + 0.1 * part,
            root[2] + side * 0.12 * part,
        )
        if is_done or index in (1, 2):
            # The white of its shoulders is sheet with no paint
            _feather(w, root, tip, 0.072, BRIGHT if part < 0.35 else BLUED)
        elif index % 2 == 0:
            w.beam(root, tip, 0.018, 0.018, RUST2)


def _body(w: Works) -> None:
    # Its body: hoops from the tail to the neck, and the breast already has its sheet
    spine = [
        (-0.3, 0.7, 0.06),
        (-0.17, 0.75, 0.135),
        (-0.03, 0.81, 0.175),
        (0.1, 0.89, 0.165),
        (0.2, 0.99, 0.115),
        (0.26, 1.07, 0.08),
    ]
    sides = 12
    hoops = []
    for index, (x, y, wide) in enumerate(spine):
        lean = -0.55 - index * 0.06
        hoop = []
        for step in range(sides):
            a = step / sides * math.tau
            up, across = math.cos(a) * wide * 1.08, math.sin(a) * wide * 0.9
            hoop.append((x + up * math.sin(lean), y + up * math.cos(lean), across))
        hoops.append(hoop)
        for step in range(sides):
            w.beam(hoop[step], hoop[(step + 1) % sides], 0.018, 0.018, RUST if index % 2 else RUST2)
    for low, high in itertools.pairwise(hoops):
        for step in range(sides):
            after = (step + 1) % sides
            # Under it, white; over it, dark; and by the wing that is not done there is a hole
            under = 4 <= step <= 7
            if step in (2, 3) and low is not hoops[0]:
                continue
            colour = BRIGHT if under else BLUED
            w.face((low[step], low[after], high[after], high[step]), w.uneven(colour, 0.1))
            w.face(
                (high[step], high[after], low[after], low[step]), tuple(v * 0.35 for v in colour)
            )


def _head(w: Works) -> None:
    w.ball(HEAD_AT, (0.105, 0.092, 0.088), BLUED, 8)
    x, y, _ = HEAD_AT
    w.solid(
        [
            [
                (x + 0.08, y + 0.03, 0.035),
                (x + 0.08, y + 0.03, -0.035),
                (x + 0.08, y - 0.035, -0.03),
                (x + 0.08, y - 0.035, 0.03),
            ],
            [
                (x + 0.25, y - 0.012, 0.006),
                (x + 0.25, y - 0.012, -0.006),
                (x + 0.25, y - 0.024, -0.006),
                (x + 0.25, y - 0.024, 0.006),
            ],
        ],
        ink("#2b2d31"),
    )
    # An eye is a nut
    for side in (-1, 1):
        w.box((x + 0.045, y + 0.022, side * 0.08), (0.03, 0.03, 0.014), ink("#d9b04a"), 0.0)
        w.box((x + 0.045, y + 0.022, side * 0.087), (0.013, 0.013, 0.01), ink("#16171a"))


def magpie(w: Works) -> None:
    """Of iron, as tall as a child: sheet, rods and what was left from a harrow."""
    w.post((0, 0, 0), 0.03, 0.34, ink("#5d6165"), sides=14)
    w.post((0, 0.03, 0), PERCH - 0.03, 0.05, RUST, 0.04, 8)
    w.beam((-0.2, PERCH, 0.05), (0.22, PERCH + 0.02, -0.04), 0.07, 0.07, RUST2)
    for side in (-1, 1):
        hip = (-0.02, 0.68, side * 0.08)
        w.beam(hip, (0.03, PERCH + 0.05, side * 0.07), 0.028, 0.028, RUST)
        for toe in (-0.05, 0, 0.05):
            w.beam(
                (0.03, PERCH + 0.06, side * 0.07),
                (0.1, PERCH + 0.03, side * 0.07 + toe),
                0.016,
                0.016,
                RUST2,
            )
    _body(w)
    _head(w)
    for index, (across, long) in enumerate(
        ((-0.07, 0.5), (0.07, 0.52), (-0.04, 0.62), (0.04, 0.64), (0.0, 0.72))
    ):
        root = (-0.27, 0.7 + index * 0.012, across * 0.5)
        _feather(w, root, (-0.27 - long, 0.5 + index * 0.014, across), 0.075, GREENED)
    _wing(w, -1, True)
    _wing(w, 1, False)


def forge(w: Works) -> None:
    """A magpie of iron, half way, with the welding set next to it."""
    magpie(w)
    # The set, its cables and some sheet waiting for its turn
    w.box((-0.55, 0.2, 0.72), (0.44, 0.34, 0.28), ink("#c2382c"))
    w.box((-0.55, 0.39, 0.72), (0.38, 0.045, 0.22), ink("#22262b"))
    w.box((-0.55, 0.24, 0.865), (0.16, 0.1, 0.012), ink("#e9e5da"))
    for one, other in (
        ((-0.33, 0.2, 0.8), (-0.08, 0.03, 0.9)),
        ((-0.08, 0.03, 0.9), (0.4, 0.03, 0.82)),
        ((0.4, 0.03, 0.82), (0.72, 0.03, 0.5)),
    ):
        w.beam(one, other, 0.022, 0.022, ink("#2a2a2a"))
    for sheet in range(3):
        w.box(
            (-1.16 + sheet * 0.05, 0.36, 0.3 + sheet * 0.03),
            (0.03, 0.7, 0.55),
            (RUST, RUST2, ink("#8b9196"))[sheet],
            roll=0.2,
        )
