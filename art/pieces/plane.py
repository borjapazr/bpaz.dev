"""The plane that goes to Lavacolla now and then: small, white, and of no company.

It looks to -Y as everybody, with its origin in the middle of the fuselage.

Usage: blender --background --python art/pieces/plane.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import export, new_scene
from lib.works import Works, ink

WHITE, GREY, BLUE = ink("#f2f4f4"), ink("#b9c1c6"), ink("#1f5aa6")
GLASS, DARK = ink("#22333f"), ink("#3a4148")


def fuselage(w: Works) -> None:
    """Rings from the tail to the nose: a grey belly, and a blue line along the windows."""
    ribs = [
        (-1.9, 0.03, 0.16),
        (-1.6, 0.09, 0.12),
        (-1.1, 0.165, 0.05),
        (-0.6, 0.2, 0),
        (0.9, 0.2, 0),
        (1.25, 0.18, -0.01),
        (1.5, 0.12, -0.03),
        (1.66, 0.03, -0.05),
    ]
    sides = 12
    rings = [
        [
            (math.cos(a) * wide, up + math.sin(a) * wide, z)
            for a in (step / sides * math.tau for step in range(sides))
        ]
        for z, wide, up in ribs
    ]
    for low, high in pairwise(rings):
        for step in range(sides):
            after = (step + 1) % sides
            turn = (step + 0.5) / sides * math.tau
            colour = GREY if math.sin(turn) < -0.55 else WHITE
            if 0 <= math.sin(turn) < 0.3:
                colour = BLUE
            w.face((low[step], low[after], high[after], high[step]), colour)
    for window in range(9):
        z = -0.85 + window * 0.2
        for side in (-1, 1):
            x, low, high = side * 0.203, 0.044, 0.08
            pane = [(x, low, z), (x, high, z), (x, high, z + 0.03), (x, low, z + 0.03)]
            w.face(pane if side < 0 else pane[::-1], GLASS)
    for side in (-1, 0, 1):
        w.box((side * 0.062, 0.075, 1.415), (0.055, 0.045, 0.06), GLASS, side * 0.5, tilt=-0.6)


def blade(w: Works, root, tip, chords: tuple[float, float], thick: float, colour) -> None:
    """A wing: from its root to its tip, with the depth that it has at each end."""
    rings = []
    for (x, y, z), chord in zip((root, tip), chords, strict=True):
        rings.append(
            [
                (x, y - thick / 2, z - chord / 2),
                (x, y - thick / 2, z + chord / 2),
                (x, y + thick / 2, z + chord * 0.36),
                (x, y + thick / 2, z - chord / 2),
            ]
        )
    w.solid(rings if tip[0] < root[0] else [ring[::-1] for ring in rings], colour)


def wings(w: Works) -> None:
    for side in (-1, 1):
        blade(w, (side * 0.14, -0.08, 0.1), (side * 1.75, 0.06, -0.55), (0.62, 0.2), 0.045, WHITE)
        w.beam((side * 1.75, 0.05, -0.55), (side * 1.8, 0.24, -0.66), 0.14, 0.02, BLUE)
        blade(w, (side * 0.05, 0.14, -1.6), (side * 0.62, 0.18, -1.82), (0.34, 0.16), 0.03, WHITE)
        # An engine under each wing
        x = side * 0.62
        rings = [
            [
                (x + math.cos(a) * wide, -0.17 + math.sin(a) * wide, z)
                for a in (step / 8 * math.tau for step in range(8))
            ]
            for z, wide in ((-0.12, 0.06), (0.05, 0.1), (0.38, 0.095))
        ]
        w.solid(rings[::-1], GREY)
        w.solid(
            [[(px, py, 0.386) for px, py, _ in rings[-1]], [(x, -0.17, 0.36)] * 8], DARK, "none"
        )
        w.box((x, -0.08, 0.04), (0.03, 0.12, 0.26), GREY)
    fin = [
        [(-0.02, 0.12, -1.25), (0.02, 0.12, -1.25), (0.02, 0.12, -1.85), (-0.02, 0.12, -1.85)],
        [(-0.012, 0.72, -1.72), (0.012, 0.72, -1.72), (0.012, 0.72, -1.98), (-0.012, 0.72, -1.98)],
    ]
    w.solid(fin, BLUE)


if __name__ == "__main__":
    new_scene()
    plane = Works(121)
    fuselage(plane)
    wings(plane)
    export("plane", [plane.to_object("move_plane")])
