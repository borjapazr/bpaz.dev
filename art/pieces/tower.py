"""The Tower of Hercules, in A Coruña, and the rose of the winds next to it.

The tower that is seen is of 1791: four façades of granite over the Roman walls. A band climbs round
them, where the ramp of the Romans was, and over the cornice there are two bodies of eight sides and
the lantern. At its foot, the little house that covers what the architect left written on a rock.

In the coordinates of the map. `tools/world` puts it inside A Coruña, where the sketch had its own.

Usage: blender --background --python art/pieces/tower.py
"""

import math
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import export, new_scene, paint_material
from lib.works import Works, ink, lamp_material

# Where it stands: the same place as always, on the top of its hill
X, Z, GROUND = 47.4, -88.7, 6.39
STONE, PALE, SHADE = (0.52, 0.47, 0.37), (0.6, 0.55, 0.44), (0.38, 0.34, 0.27)
DARK, IRON, COPPER = ink("#15171a"), ink("#2a3034"), ink("#4b6a5c")
GLASS = ink("#9fb9bf")
# Half of its width at the foot and at the top, and between which heights its façades are
FOOT, TOP, LOW, HIGH = 1.36, 1.29, GROUND + 0.62, GROUND + 7.25
ROSE = (43.3, 6.41, -88.7)


def side(turn: int, across: float, up: float, out: float) -> tuple[float, float, float]:
    """A point of a façade: how far from its middle, how high and how far out. `turn` says which."""
    angle = turn * math.pi / 2
    return (
        X + across * math.cos(angle) + out * math.sin(angle),
        up,
        Z - across * math.sin(angle) + out * math.cos(angle),
    )


def half(up: float) -> float:
    """It is a bit narrower the higher it goes."""
    return FOOT + (TOP - FOOT) * (up - LOW) / (HIGH - LOW)


def block(
    w: Works, turn: int, across: float, up: float, size: tuple, colour, out: float = 0.0
) -> None:
    """A box on a façade, half inside of it."""
    wide, tall, deep = size
    w.box(side(turn, across, up, half(up) + out), (wide, tall, deep), colour, turn * math.pi / 2)


def steps(w: Works) -> None:
    for level, wide in enumerate((4.1, 3.62, 3.18)):
        w.box((X, GROUND + 0.09 + level * 0.15 - 0.1, Z), (wide, 0.35, wide), STONE)
    # The hill goes down to the sea on two sides, and there the first step was in the air
    w.box((X, GROUND - 0.72, Z), (4.1, 1.12, 4.1), STONE, ends="none")
    w.box((X, GROUND + 0.5, Z), (FOOT * 2 + 0.2, 0.26, FOOT * 2 + 0.2), PALE)


def band(turn: int, lap: int) -> float:
    """How high the ramp begins on a façade. Each one takes it where the last one left it."""
    return LOW + 1.2 + lap * 1.32 + turn * 0.33


def shaft(w: Works) -> None:
    rings = [
        [(X + a * half(up), up, Z + b * half(up)) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        for up in (LOW, HIGH)
    ]
    w.solid(rings, STONE, "none")
    for turn in range(4):
        # The corners are of larger stones, long and short
        for row in range(23):
            up = LOW + 0.145 + row * 0.288
            for end in (-1, 1):
                long = 0.34 if (row + (end > 0)) % 2 else 0.22
                block(
                    w,
                    turn,
                    end * (half(up) - long / 2 + 0.014),
                    up,
                    (long, 0.262, 0.05),
                    w.uneven(PALE, 0.08),
                    0.0,
                )
        # The band: where one façade ends the next one begins, and it goes round the tower
        for lap in range(5):
            start = band(turn, lap)
            end = start + 0.33
            if end > HIGH - 0.05:
                continue
            reach_ = half(start) + 0.03
            w.beam(
                side(turn, -reach_, start, reach_ + 0.02),
                side(turn, reach_, end, reach_ + 0.02),
                0.1,
                0.15,
                PALE,
            )
            w.beam(
                side(turn, -reach_, start + 0.1, reach_ + 0.035),
                side(turn, reach_, end + 0.1, reach_ + 0.035),
                0.14,
                0.05,
                w.uneven(PALE, 0.05),
            )


def opening(w: Works, turn: int, across: float, up: float, is_real: bool) -> None:
    """A window with its frame, its sill and a small roof over it. Some of them are only drawn."""
    wide, tall = 0.27, 0.46
    block(w, turn, across, up, (wide, tall, 0.03), DARK if is_real else SHADE, 0.006)
    for end in (-1, 1):
        block(
            w, turn, across + end * (wide / 2 + 0.035), up, (0.07, tall + 0.04, 0.08), PALE, 0.012
        )
    block(w, turn, across, up + tall / 2 + 0.05, (wide + 0.2, 0.09, 0.1), PALE, 0.014)
    block(w, turn, across, up - tall / 2 - 0.035, (wide + 0.22, 0.06, 0.14), PALE, 0.02)
    top = up + tall / 2 + 0.095
    out = half(top) + 0.05
    w.face(
        [
            side(turn, across - 0.24, top, out),
            side(turn, across + 0.24, top, out),
            side(turn, across, top + 0.13, out),
        ],
        PALE,
    )
    for end in (-1, 1):
        w.face(
            [
                side(turn, across + end * 0.26, top, out + 0.02),
                side(turn, across, top + 0.155, out + 0.02),
                side(turn, across, top + 0.155, half(top) - 0.02),
                side(turn, across + end * 0.26, top, half(top) - 0.02),
            ][::-end],
            w.uneven(PALE, 0.05),
        )


def windows(w: Works) -> None:
    for turn in range(4):
        for lap in range(-1, 4):
            for across in (-0.56, 0.56):
                # Half way between one turn of the ramp and the next, and as steep as it is
                up = band(turn, lap) + 0.8 + across * 0.12
                if up < LOW + (1.4 if turn == 0 else 0.4) or up > HIGH - 0.52:
                    continue
                opening(w, turn, across, up, (lap + turn + (across > 0)) % 3 != 0)
    # The door looks to the square with the rose, and there are some steps up to it
    door, up = 0, LOW + 0.42
    block(w, door, 0, up, (0.46, 0.84, 0.05), ink("#2b2017"), 0.012)
    for end in (-1, 1):
        block(w, door, end * 0.29, up, (0.12, 0.9, 0.12), PALE, 0.02)
    block(w, door, 0, up + 0.5, (0.82, 0.14, 0.16), PALE, 0.025)
    block(w, door, 0, up + 0.62, (0.6, 0.1, 0.1), PALE, 0.015)
    for step in range(3):
        w.box(
            side(door, 0, GROUND + 0.42 - step * 0.14, FOOT + 0.36 + step * 0.17),
            (0.86, 0.16, 0.34),
            STONE,
        )


def cornice(w: Works) -> float:
    """Three mouldings, each one farther out, a terrace and a pinnacle in each corner of it."""
    up = HIGH
    for tall, out in ((0.12, 0.05), (0.1, 0.13), (0.09, 0.22)):
        wide = (TOP + out) * 2
        w.box((X, up + tall / 2, Z), (wide, tall, wide), PALE if out != 0.13 else STONE)
        up += tall
    # Under it, small brackets
    for turn in range(4):
        for index in range(9):
            across = (index - 4) * 0.3
            w.box(
                side(turn, across, HIGH + 0.06, TOP + 0.11),
                (0.07, 0.1, 0.14),
                SHADE,
                turn * math.pi / 2,
            )
    edge = TOP + 0.12
    for turn in range(4):
        for index in range(10):
            across = -edge + 0.2 + index * (edge * 2 - 0.4) / 9
            w.post(side(turn, across, up, edge), 0.26, 0.036, PALE, 0.028, 5)
        angle = turn * math.pi / 2
        for level, tall in ((0.02, 0.05), (0.285, 0.06)):
            w.box(side(turn, 0, up + level, edge), (edge * 2, tall, 0.11), PALE, angle)
        corner = side(turn, edge, up, edge)
        w.box((corner[0], up + 0.17, corner[2]), (0.2, 0.36, 0.2), PALE)
        w.post((corner[0], up + 0.35, corner[2]), 0.3, 0.085, STONE, 0.02, 6)
        w.ball((corner[0], up + 0.67, corner[2]), (0.045, 0.045, 0.045), PALE, 4)
    return up


def eight(w: Works, up: float, tall: float, wide: float, top: float, colour) -> None:
    """A body of eight sides, with one of them to each façade."""
    rings = [
        [
            (X + r * math.cos(a), level, Z - r * math.sin(a))
            for a in ((index + 0.5) * math.tau / 8 for index in range(8))
        ]
        for level, r in ((up, wide), (up + tall, top))
    ]
    w.solid(rings, colour, "last")


def lantern(w: Works, glow: Works, up: float) -> None:
    # The first body, with a window to each wind and scrolls that hold it
    eight(w, up, 0.14, 1.12, 1.12, PALE)
    eight(w, up + 0.14, 1.0, 0.98, 0.94, STONE)
    for index in range(8):
        turn = index * math.tau / 8
        out = 0.98 * math.cos(math.pi / 8)
        east, south = math.sin(turn), math.cos(turn)
        spot = (X + east * out, up + 0.62, Z + south * out)
        w.box(spot, (0.3, 0.52, 0.05), DARK if index % 2 == 0 else SHADE, turn)
        w.box((spot[0], up + 0.93, spot[2]), (0.46, 0.08, 0.12), PALE, turn)
        w.box((spot[0], up + 0.33, spot[2]), (0.44, 0.06, 0.12), PALE, turn)
        for end in (-1, 1):
            w.box(
                (spot[0] + end * 0.19 * south, up + 0.62, spot[2] - end * 0.19 * east),
                (0.07, 0.56, 0.09),
                PALE,
                turn,
            )
    eight(w, up + 1.14, 0.09, 1.08, 1.12, PALE)
    eight(w, up + 1.23, 0.07, 1.0, 0.78, STONE)
    # The second one is the base of the light, with its iron railing
    second = up + 1.3
    eight(w, second, 0.74, 0.68, 0.64, STONE)
    for index in range(0, 8, 2):
        turn = index * math.tau / 8
        out = 0.67 * math.cos(math.pi / 8)
        w.box(
            (X + math.sin(turn) * out, second + 0.4, Z + math.cos(turn) * out),
            (0.2, 0.34, 0.05),
            DARK,
            turn,
        )
        w.box(
            (X + math.sin(turn) * out, second + 0.6, Z + math.cos(turn) * out),
            (0.32, 0.06, 0.1),
            PALE,
            turn,
        )
    eight(w, second + 0.74, 0.1, 0.8, 0.84, PALE)
    floor = second + 0.84
    for index in range(16):
        turn = index * math.tau / 16
        w.post(
            (X + 0.77 * math.cos(turn), floor, Z - 0.77 * math.sin(turn)),
            0.24,
            0.011,
            IRON,
            sides=4,
        )
    for level in (0.12, 0.24):
        w.ring((X, floor + level, Z), 0.76, 0.785, IRON, 0.018, each=0.24)
    # The glass, its frames, what shines inside and a roof of copper
    w.post((X, floor, Z), 0.16, 0.44, STONE, sides=12)
    glow.post((X, floor + 0.16, Z), 0.46, 0.27, GLASS, sides=12)
    for index in range(12):
        turn = index * math.tau / 12
        w.beam(
            (X + 0.37 * math.cos(turn), floor + 0.16, Z - 0.37 * math.sin(turn)),
            (X + 0.37 * math.cos(turn), floor + 0.62, Z - 0.37 * math.sin(turn)),
            0.022,
            0.022,
            IRON,
        )
    for level in (0.16, 0.39, 0.62):
        w.ring((X, floor + level, Z), 0.355, 0.39, IRON, 0.02, each=0.2)
    dome = floor + 0.64
    rings = [
        [
            (X + r * math.cos(a), dome + h, Z - r * math.sin(a))
            for a in (index * math.tau / 12 for index in range(12))
        ]
        for h, r in ((0, 0.44), (0.05, 0.43), (0.17, 0.34), (0.26, 0.2), (0.31, 0.07))
    ]
    w.solid(rings, COPPER, "last")
    w.ball((X, dome + 0.35, Z), (0.055, 0.055, 0.055), COPPER, 5)
    w.post((X, dome + 0.38, Z), 0.62, 0.012, IRON, 0.006, 5)
    w.box((X + 0.07, dome + 0.62, Z), (0.18, 0.035, 0.012), IRON)


def hut(w: Works) -> None:
    """What keeps the rain off a rock with a name on it, from the years of the Romans."""
    x, z, up = X - 2.55, Z + 2.55, GROUND - 0.52
    w.box((x, up + 0.45, z), (0.95, 0.9, 0.8), STONE)
    w.box((x, up + 0.93, z), (1.1, 0.08, 0.95), PALE)
    rings = [
        [(x + a * r, up + h, z + b * s) for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))]
        for h, r, s in ((0.97, 0.52, 0.44), (1.24, 0.12, 0.06))
    ]
    w.solid(rings, SHADE, "last")
    w.box((x - 0.48, up + 0.58, z), (0.03, 0.5, 0.3), IRON)
    for bar in range(3):
        w.box((x - 0.5, up + 0.58, z - 0.1 + bar * 0.1), (0.02, 0.5, 0.02), PALE)


def rose(w: Works) -> None:
    """The winds, in the colours of the Celtic lands that are looked at from here."""
    x, y, z = ROSE
    w.ring((x, y - 0.12, z), 0, 1.62, ink("#b9b2a3"), 0.14, each=0.3)
    w.ring((x, y + 0.024, z), 0, 1.5, ink("#dcd6c8"), each=0.3)
    w.ring((x, y + 0.03, z), 1.34, 1.42, ink("#8b8577"), each=0.24)
    w.ring((x, y + 0.03, z), 0.62, 0.66, ink("#8b8577"), each=0.16)
    long = [ink(code) for code in ("#1f5d8c", "#b23a2c", "#2f7a4a", "#d99a27")]
    short = [ink(code) for code in ("#5b3f7a", "#2b8a8f", "#c4623a", "#3b4a8c")]

    def ray(turn: float, far: float, wide: float, colour, level: float) -> None:
        tip = (x + math.sin(turn) * far, y + level, z - math.cos(turn) * far)
        for end in (-1, 1):
            a = turn + end * wide
            hip = (x + math.sin(a) * far * 0.24, y + level, z - math.cos(a) * far * 0.24)
            light = tuple(min(1, value * (1.35 if end > 0 else 0.8)) for value in colour)
            corners = [(x, y + level, z), hip, tip]
            w.face(corners[:: 1 if end > 0 else -1], light)

    for index in range(8):
        ray((index + 0.5) * math.tau / 8, 0.95, 0.36, ink("#8b8577"), 0.036)
    for index, colour in enumerate(short):
        ray((index + 0.5) * math.tau / 4, 1.2, 0.5, colour, 0.044)
    for index, colour in enumerate(long):
        ray(index * math.tau / 4, 1.42, 0.55, colour, 0.052)
    w.ring((x, y + 0.06, z), 0, 0.13, ink("#efe9db"), each=0.08)


if __name__ == "__main__":
    new_scene()
    stone, light, winds = Works(91), Works(92), Works(93)
    steps(stone)
    shaft(stone)
    windows(stone)
    lantern(stone, light, cornice(stone))
    hut(stone)
    rose(winds)
    export(
        "tower",
        [
            stone.to_object("tower", paint_material("old-stone")),
            light.to_object("tower-light", lamp_material()),
            winds.to_object("rose"),
        ],
    )
