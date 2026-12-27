"""What a house of the countryside is made of: tiles, windows, quoins, railings, sheds and pots.

Each piece is built round its own origin and looks to the south. `put` takes it to its place.
"""

import math
from collections.abc import Sequence
from itertools import pairwise

from lib.piece import Colour
from lib.works import Works, ink

GRANITE = ink("#bcb6ab")
WHITE = ink("#f1f3f2")
GLASS = ink("#33454e")
SLATS = ink("#e6e9e8")
CLAY = (ink("#7c463a"), ink("#6e3d33"), ink("#88503f"), ink("#935c46"))
SHEET = ink("#aab4bb")
FIBRE = ink("#c2c0b8")
IRON = ink("#23282b")
POT = ink("#b5603c")
LEAF = ink("#4f7d3a")
RUBBER = ink("#22252a")


def put(works: Works, piece: Works, place: Sequence[float], turn: float = 0) -> None:
    """Takes everything of a piece to its place, turned round its own origin."""
    x, y, z = place
    cos, sin = math.cos(turn), math.sin(turn)
    first = len(works.points)
    works.points.extend(
        (x + east * cos + south * sin, y + up, z - east * sin + south * cos)
        for east, up, south in piece.points
    )
    works.faces.extend([[first + corner for corner in face] for face in piece.faces])
    works.colours.extend(piece.colours)


def quoins(works: Works, wide: float, deep: float, low: float, high: float, colour=GRANITE) -> None:
    """The big stones of the corners, long and short by turns."""
    tall = 0.2
    for row in range(int((high - low) / tall)):
        level = low + (row + 0.5) * tall
        long, short = (0.3, 0.18) if row % 2 else (0.18, 0.3)
        for east in (-1, 1):
            for south in (-1, 1):
                shade = works.uneven(colour, 0.09)
                works.box(
                    (east * (wide / 2 - long / 2 + 0.025), level, south * (deep / 2 + 0.005)),
                    (long, tall - 0.014, 0.05),
                    shade,
                )
                works.box(
                    (east * (wide / 2 + 0.005), level, south * (deep / 2 - short / 2 + 0.03)),
                    (0.05, tall - 0.014, short),
                    shade,
                )


def tiled_roof(
    works: Works,
    wide: float,
    deep: float,
    eaves: float,
    rise: float,
    colours: Sequence[Colour] = CLAY,
    out: float = 0.2,
    tile: tuple[float, float] = (0.17, 0.3),
) -> None:
    """Curved tiles, one over another, down both sides of a ridge that goes from east to west."""
    run = deep / 2 + out
    drop = rise * run / (deep / 2)
    slope = math.hypot(run, drop)
    columns = round((wide + out * 1.4) / tile[0])
    rows = round(slope / tile[1])
    left = -columns * tile[0] / 2
    top = eaves + rise + 0.05
    arc = [(-1, 0), (-0.55, 0.8), (0.55, 0.8), (1, 0)]
    for side in (-1, 1):

        def spot(
            east: float, far: float, up: float, side: int = side
        ) -> tuple[float, float, float]:
            down = far / slope
            return (
                east,
                top - drop * down + up * run / slope,
                side * (run * down + up * drop / slope),
            )

        # The channels, under the tiles that are seen
        channel = [
            spot(left, slope, 0.0),
            spot(-left, slope, 0.0),
            spot(-left, 0, 0.0),
            spot(left, 0, 0.0),
        ]
        works.face(channel if side > 0 else channel[::-1], tuple(v * 0.45 for v in colours[1]))
        under = [
            spot(left, 0, -0.05),
            spot(-left, 0, -0.05),
            spot(-left, slope, -0.05),
            spot(left, slope, -0.05),
        ]
        works.face(under if side > 0 else under[::-1], WHITE)
        for column in range(columns):
            middle = left + (column + 0.5) * tile[0]
            for row in range(rows):
                near, far = row * slope / rows, (row + 1) * slope / rows + 0.035
                shade = works.uneven(colours[works.random.integers(len(colours))], 0.14)
                half = tile[0] * 0.44
                high = 0.028 + works.random.uniform(0, 0.008)
                upper = [spot(middle + x * half * 0.86, near, 0.012 + y * 0.05) for x, y in arc]
                lower = [spot(middle + x * half, far, high + y * 0.058) for x, y in arc]
                for one in range(3):
                    skin = [lower[one], lower[one + 1], upper[one + 1], upper[one]]
                    works.face(skin if side > 0 else skin[::-1], shade)
                works.face(
                    lower[::-1] if side > 0 else lower, tuple(value * 0.5 for value in shade)
                )
    for column in range(round(-2 * left / 0.32)):
        works.beam(
            (left + column * 0.32, top + 0.06, 0),
            (left + column * 0.32 + 0.345, top + 0.075, 0),
            0.2,
            0.09,
            works.uneven(colours[column % len(colours)], 0.12),
        )


def slate_roof(
    works: Works,
    wide: float,
    deep: float,
    eaves: float,
    rise: float,
    out: float = 0.2,
    slate: tuple[float, float] = (0.24, 0.17),
) -> None:
    """Flat slates, each one half over the one below, with the ridge from east to west."""
    run = deep / 2 + out
    drop = rise * run / (deep / 2)
    slope = math.hypot(run, drop)
    rows, left, top = round(slope / slate[1]), -(wide / 2 + out * 0.7), eaves + rise + 0.05
    greys = (ink("#6f777d"), ink("#7f878c"), ink("#656c73"), ink("#8b9296"))
    for side in (-1, 1):

        def spot(east: float, far: float, up: float, side: int = side):
            down = far / slope
            return (
                east,
                top - drop * down + up * run / slope,
                side * (run * down + up * drop / slope),
            )

        def skin(corners: list, colour: Colour, side: int = side) -> None:
            works.face(corners if side > 0 else corners[::-1], colour)

        skin(
            [
                spot(at, far, -0.05)
                for at, far in ((left, 0), (-left, 0), (-left, slope), (left, slope))
            ],
            WHITE,
        )
        for row in range(rows):
            near, far = row * slope / rows, (row + 1) * slope / rows + 0.03
            east = left - (slate[0] / 2 if row % 2 else 0)
            while east < -left - 0.02:
                start, end = max(left, east) + 0.004, min(-left, east + slate[0]) - 0.004
                east += slate[0]
                if end - start < 0.03:
                    continue
                shade = works.uneven(greys[works.random.integers(len(greys))], 0.12)
                high = 0.026 + works.random.uniform(0, 0.006)
                low = [spot(start, far, high), spot(end, far, high)]
                skin([*low, spot(end, near, 0.008), spot(start, near, 0.008)], shade)
                edge = [spot(start, far, 0), spot(end, far, 0)]
                skin([*edge, *low[::-1]], tuple(value * 0.6 for value in shade))
        for end in (-1, 1):
            verge = [
                spot(end * -left, 0, 0.03),
                spot(end * -left, 0, -0.05),
                spot(end * -left, slope, -0.05),
                spot(end * -left, slope, 0.03),
            ]
            skin(verge if end < 0 else verge[::-1], greys[2])
    works.box((0, top + 0.03, 0), (-2 * left, 0.05, 0.2), greys[2])


def ribbed_roof(
    works: Works,
    wide: float,
    deep: float,
    eaves: float,
    rise: float,
    colours: tuple[Colour, Colour],
    out: float = 0.18,
    wave: float = 0.15,
) -> None:
    """Old corrugated sheets, with the ridge from north to south, stained by the years."""
    run = wide / 2 + out
    drop = rise * run / (wide / 2)
    folds = round((deep + out * 2) / wave)
    start = -(deep / 2 + out)
    for side, colour in zip((-1, 1), colours, strict=True):
        for sheet, (near, far) in enumerate(((0, 0.52), (0.5, 1))):
            for fold in range(folds):
                shade = works.uneven(colour, 0.07)
                stain = 1 - 0.1 * (works.random.random() ** 3)
                for part, (one, other) in enumerate(((0.0, 0.017), (0.017, 0.0))):
                    z1 = start + (fold + part / 2) * wave
                    z2 = z1 + wave / 2
                    lift = 0.012 * (1 - sheet)

                    def spot(
                        far_: float, z: float, up: float, side: int = side, lift: float = lift
                    ):
                        return (side * run * far_, eaves + rise + 0.07 - drop * far_ + up + lift, z)

                    skin = [
                        spot(near, z1, one),
                        spot(near, z2, other),
                        spot(far, z2, other),
                        spot(far, z1, one),
                    ]
                    works.face(
                        skin if side > 0 else skin[::-1],
                        tuple(value * stain * (0.93 if part else 1) for value in shade),
                    )
        under = [
            (0, eaves + rise + 0.05, start),
            (0, eaves + rise + 0.05, -start),
            (side * run, eaves + rise + 0.05 - drop, -start),
            (side * run, eaves + rise + 0.05 - drop, start),
        ]
        works.face(under if side < 0 else under[::-1], tuple(value * 0.4 for value in colour))
    works.box(
        (0, eaves + rise + 0.1, 0),
        (0.26, 0.06, deep + out * 2 + 0.03),
        tuple(v * 0.9 for v in colours[0]),
    )


def window(
    works: Works,
    lit: Works,
    x: float,
    y: float,
    z: float,
    wide: float = 0.42,
    tall: float = 0.56,
    blind: float = 0.4,
    stone: Colour | None = GRANITE,
    is_lit: bool = True,
    slats_of: Colour = SLATS,
    wood: Colour = WHITE,
) -> None:
    """Glass, a frame, a rolling blind half way and granite all round. `y` is its middle."""
    # Dark glass by day. What is lit adds its light at night
    (lit if is_lit else works).box((x, y, z - 0.015), (wide, tall, 0.03), GLASS)
    for side in (-1, 0, 1):
        works.box((x + side * (wide / 2 - 0.018), y, z + 0.012), (0.036, tall, 0.035), wood)
    for level in (-1, 1):
        works.box((x, y + level * (tall / 2 - 0.018), z + 0.012), (wide, 0.036, 0.035), wood)
    if blind > 0:
        slats = max(2, round(tall * blind / 0.05))
        for slat in range(slats):
            works.box(
                (x, y + tall / 2 - (slat + 0.5) * tall * blind / slats, z + 0.022),
                (wide - 0.05, tall * blind / slats - 0.008, 0.022),
                works.uneven(slats_of, 0.02),
            )
    if stone is None:
        return
    for side in (-1, 1):
        works.box(
            (x + side * (wide / 2 + 0.05), y, z + 0.018),
            (0.1, tall, 0.07),
            works.uneven(stone, 0.06),
        )
    works.box(
        (x, y + tall / 2 + 0.06, z + 0.02), (wide + 0.28, 0.12, 0.075), works.uneven(stone, 0.06)
    )
    works.box(
        (x, y - tall / 2 - 0.035, z + 0.045), (wide + 0.3, 0.07, 0.13), works.uneven(stone, 0.06)
    )


def railing(
    works: Works,
    way: Sequence[tuple[float, float]],
    level: float = 0,
    tall: float = 0.46,
    base: bool = True,
) -> None:
    """Wrought iron with its spears, on a kerb of granite."""
    for (x1, z1), (x2, z2) in pairwise(way):
        length = math.hypot(x2 - x1, z2 - z1)
        if base:
            works.beam((x1, level + 0.05, z1), (x2, level + 0.05, z2), 0.1, 0.12, GRANITE)
        for up in (0.17, tall - 0.08):
            works.beam((x1, level + up, z1), (x2, level + up, z2), 0.016, 0.02, IRON)
        bars = max(2, round(length / 0.115))
        for bar in range(bars + 1):
            x, z = x1 + (x2 - x1) * bar / bars, z1 + (z2 - z1) * bar / bars
            is_post = bar in (0, bars) or bar % 8 == 0
            works.box(
                (x, level + 0.1 + tall / 2 - 0.03, z),
                (0.034 if is_post else 0.012, tall - 0.06, 0.034 if is_post else 0.012),
                IRON,
                ends="none",
            )
            if is_post:
                works.ball((x, level + tall + 0.07, z), (0.028, 0.032, 0.028), IRON, 4)
            else:
                works.post((x, level + tall + 0.03, z), 0.055, 0.015, IRON, 0.001, 4)


def pot(
    works: Works, x: float, y: float, z: float, size: float, bloom: Colour | None = None
) -> None:
    """A clay pot, its leaves and, if it is in bloom, its flowers."""
    works.post((x, y, z), 0.17 * size, 0.075 * size, works.uneven(POT, 0.1), 0.105 * size, 9)
    works.post(
        (x, y + 0.15 * size, z),
        0.035 * size,
        0.118 * size,
        works.uneven(POT, 0.08),
        0.118 * size,
        9,
    )
    bush(works, x, y + 0.27 * size, z, 0.15 * size, bloom)


def bush(
    works: Works, x: float, y: float, z: float, size: float, bloom: Colour | None = None
) -> None:
    for leaf in range(7):
        angle, far = leaf * 2.4, size * 0.55 * math.sqrt(leaf / 7)
        works.ball(
            (
                x + math.cos(angle) * far,
                y + size * 0.25 * math.sin(leaf * 1.7),
                z + math.sin(angle) * far,
            ),
            (size * 0.62, size * 0.55, size * 0.62),
            works.uneven(LEAF, 0.22),
            4,
        )
    if bloom is None:
        return
    for flower in range(9):
        angle = flower * 2.4
        far = size * 0.95 * math.sqrt((flower + 0.4) / 9)
        works.ball(
            (
                x + math.cos(angle) * far,
                y + size * (0.75 - 0.5 * (far / size) ** 2),
                z + math.sin(angle) * far,
            ),
            (size * 0.26, size * 0.22, size * 0.26),
            works.uneven(bloom, 0.12),
            4,
        )


def wheel(
    works: Works, place: Sequence[float], radius: float, wide: float, hub: Colour, lugs: int = 0
) -> None:
    """A tyre that rolls along `x`, with its hub, and lugs if it is of a tractor."""
    x, y, z = place
    count = 18

    def ring(far: float, aside: float):
        return [
            (x + math.cos(a) * far, y + math.sin(a) * far, z + aside)
            for a in (index / count * math.tau for index in range(count))
        ]

    half = wide / 2
    rings = [ring(radius * 0.6, half * 0.9), ring(radius * 0.93, half), ring(radius, half * 0.6)]
    rings += [
        ring(radius, -half * 0.6),
        ring(radius * 0.93, -half),
        ring(radius * 0.6, -half * 0.9),
    ]
    works.solid(rings[::-1], RUBBER, "none")
    for side in (-1, 1):
        works.solid(
            [
                ring(radius * 0.6, side * half * 0.8),
                ring(radius * 0.3, side * half * 0.55),
                ring(radius * 0.14, side * half * 1.02),
            ][::-side],
            hub,
            "last" if side < 0 else "first",
        )
    for lug in range(lugs):
        angle = lug / lugs * math.tau
        side = 1 if lug % 2 else -1
        works.box(
            (
                x + math.cos(angle) * radius * 1.005,
                y + math.sin(angle) * radius * 1.005,
                z + side * half * 0.45,
            ),
            (radius * 0.07, radius * 0.16, half * 0.95),
            ink("#2b2f34"),
            tilt=side * 0.45,
            roll=angle,
        )


def tractor(works: Works, lit: Works, paint: Colour, rims: Colour) -> None:
    """A small one, with years of work: it looks to the east."""
    dark = ink("#3a4046")
    for side in (-1, 1):
        wheel(works, (-0.52, 0.42, side * 0.43), 0.42, 0.24, rims, 22)
        wheel(works, (0.68, 0.25, side * 0.36), 0.25, 0.15, rims, 0)
        # Mudguards: an arch over each back wheel
        for step in range(6):
            angle = math.radians(20 + step * 26)
            works.box(
                (-0.52 + math.cos(angle) * 0.49, 0.42 + math.sin(angle) * 0.49, side * 0.42),
                (0.035, 0.24, 0.27),
                paint,
                roll=angle,
            )
        works.box((0.965, 0.63, side * 0.13), (0.03, 0.09, 0.1), ink("#d8dcdc"))
        lit.box((0.983, 0.63, side * 0.13), (0.012, 0.07, 0.08), ink("#fff0cf"))
    works.box((-0.35, 0.42, 0), (0.6, 0.26, 0.34), dark)
    works.box((0.35, 0.4, 0), (0.95, 0.2, 0.24), dark)
    works.box((0.68, 0.25, 0), (0.08, 0.08, 0.62), dark)
    # The bonnet, a bit lower ahead
    works.solid(
        [
            [(0.96, 0.46, 0.17), (0.96, 0.46, -0.17), (0.96, 0.74, -0.15), (0.96, 0.74, 0.15)],
            [(0.05, 0.46, 0.18), (0.05, 0.46, -0.18), (0.05, 0.84, -0.17), (0.05, 0.84, 0.17)],
        ],
        paint,
    )
    for bar in range(5):
        works.box((0.966, 0.5 + bar * 0.024, 0), (0.012, 0.012, 0.2), ink("#1d2023"))
    works.post((0.42, 0.79, 0.09), 0.34, 0.022, ink("#5c6166"), 0.022, 7)
    works.box((-0.02, 0.8, 0), (0.05, 0.22, 0.3), dark)
    works.beam((-0.02, 0.88, 0), (-0.16, 1.0, 0), 0.02, 0.02, dark)
    for spoke in range(10):
        angle = spoke / 10 * math.tau
        works.beam(
            (-0.165 + 0.05 * math.sin(angle), 1.0 + 0.1 * math.sin(angle), 0.11 * math.cos(angle)),
            (
                -0.165 + 0.05 * math.sin(angle + 0.63),
                1.0 + 0.1 * math.sin(angle + 0.63),
                0.11 * math.cos(angle + 0.63),
            ),
            0.018,
            0.018,
            RUBBER,
        )
    works.box((-0.48, 0.72, 0), (0.28, 0.06, 0.32), RUBBER)
    works.box((-0.64, 0.86, 0), (0.05, 0.26, 0.32), RUBBER, roll=0.16)
    # The arch that saves lives
    for side in (-1, 1):
        works.beam((-0.76, 0.55, side * 0.24), (-0.8, 1.42, side * 0.22), 0.045, 0.045, dark)
    works.beam((-0.8, 1.42, -0.24), (-0.8, 1.42, 0.24), 0.045, 0.045, dark)
    works.box((-0.86, 0.36, 0), (0.18, 0.05, 0.3), dark)


def round_bale(works: Works, place: Sequence[float], turn: float, colour: Colour) -> None:
    """Grass in its plastic, as they wait all over Galicia."""
    piece = Works(3)
    count = 14
    rings = [
        [
            (x, 0.3 + math.sin(a) * far, math.cos(a) * far)
            for a in (i / count * math.tau for i in range(count))
        ]
        for x, far in ((-0.29, 0.24), (-0.25, 0.3), (0.25, 0.3), (0.29, 0.24))
    ]
    piece.solid(rings, colour)
    for band in (-0.15, 0.0, 0.15):
        for one in range(count):
            a, b = one / count * math.tau, (one + 1) / count * math.tau
            piece.face(
                [
                    (band - 0.008, 0.3 + math.sin(a) * 0.303, math.cos(a) * 0.303),
                    (band - 0.008, 0.3 + math.sin(b) * 0.303, math.cos(b) * 0.303),
                    (band + 0.008, 0.3 + math.sin(b) * 0.303, math.cos(b) * 0.303),
                    (band + 0.008, 0.3 + math.sin(a) * 0.303, math.cos(a) * 0.303),
                ],
                tuple(value * 0.86 for value in colour),
            )
    put(works, piece, place, turn)


def tyre(works: Works, place: Sequence[float], lean: float = 0) -> None:
    """Flat on the ground, or leaning a bit on what it holds down."""
    x, y, z = place
    count = 11
    rings = [
        [
            (x + math.cos(a) * far, y + up + math.cos(a) * far * lean, z - math.sin(a) * far)
            for a in (i / count * math.tau for i in range(count))
        ]
        for far, up in ((0.075, 0.03), (0.09, 0.07), (0.15, 0.075), (0.175, 0.035), (0.15, 0.0))
    ]
    works.solid(rings[::-1], works.uneven(ink("#3f4348"), 0.15), "none")
