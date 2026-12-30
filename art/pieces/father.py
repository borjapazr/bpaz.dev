"""Who works in the shed of the farm: his polo, his leather apron, and what he has in his hands.

He has the joints of everybody, see `apps/web/src/world/scene/life/figure.ts`. What he puts on and
takes off is on its own: the mask, the torch, the bucket and the broom.

Usage: blender --background --python art/pieces/father.py
"""

import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.garments import bare_forearm, leather_apron, polo, short_sleeves
from lib.heads import head
from lib.looks import FATHER
from lib.piece import export, finish, new_scene, together
from lib.solid import Points, capsule, ellipsoid, join, to_mesh
from lib.somebody import ELBOW, SHOULDER, SIDES
from lib.wardrobe import jeans
from lib.works import Works, ink

POLO, POLO_DARK = ink("#a9bcae"), ink("#8fa496")
DENIM, DENIM_INSIDE = ink("#27304a"), ink("#5a6785")
BELT, LEATHER, STRAP = ink("#4a2f1f"), ink("#a3703f"), ink("#5d3b22")
BOOT, SOLE = ink("#6f4426"), ink("#2a2320")
GLOVE = ink("#b98a4d")
# What so many years of work leave on an arm
STRONG = 0.0065


def boots() -> list[bpy.types.Object]:
    """High ones, of leather, with a sole that has walked."""
    parts = []
    for side in SIDES:
        x = side * 0.058

        def boot(points: Points, x=x) -> np.ndarray:
            solid = capsule(points, (x, 0.004, 0.05), (x, 0.004, 0.09), 0.039, 0.038)
            solid = join(solid, ellipsoid(points, (x, -0.04, 0.036), (0.042, 0.064, 0.031)), 0.024)
            solid = solid - 0.0012 * np.sin(points[2] * 260)
            return np.maximum(np.maximum(solid, 0.012 - points[2]), points[2] - 0.088)

        def flat(points: Points, x=x) -> np.ndarray:
            solid = ellipsoid(points, (x, -0.022, 0.016), (0.046, 0.086, 0.05))
            return np.maximum(np.maximum(solid, points[2] - 0.02), 0.002 - points[2])

        low, high = (min(x, 0) - 0.06, -0.14, 0.0), (max(x, 0) + 0.06, 0.1, 0.13)
        leather = to_mesh("boot", boot, low, high, 0.0045, 620)
        parts.append(finish(leather, BOOT))
        parts.append(finish(to_mesh("sole", flat, low, high, 0.0045, 240), SOLE))
    return parts


def mask() -> bpy.types.Object:
    """It hangs from a band round the head, and goes up when there is something to look at."""

    def shield(points: Points) -> np.ndarray:
        outside = ellipsoid(points, (0, -0.014, 0.79), (0.121, 0.15, 0.166))
        shell = np.maximum(outside, -outside - 0.007)
        shell = np.maximum(shell, points[1] + 0.012)
        hole = np.maximum(np.abs(points[0]) - 0.05, np.abs(points[2] - 0.806) - 0.023)
        return np.maximum(np.maximum(shell, 0.668 - points[2]), -hole)

    low, high = (-0.14, -0.19, 0.65), (0.14, 0.02, 0.97)
    dark = finish(to_mesh("shield", shield, low, high, 0.0055, 1300), ink("#23272d"))
    works = Works(5)
    works.box((0, 0.806, 0.161), (0.106, 0.05, 0.004), ink("#2f7a58"))
    glass = works.to_object("glass")

    def band(points: Points) -> np.ndarray:
        ring = np.hypot(points[0] / 1.0, (points[1] - 0.012) / 1.06) - 0.103
        return np.hypot(ring, points[2] - 0.868) - 0.006

    round_ = to_mesh("band", band, (-0.13, -0.13, 0.84), (0.13, 0.15, 0.9), 0.004, 420)
    return together("move_mask", (0, 0.0, 0.842), [dark, glass, finish(round_, ink("#3a3f47"))])


def torch() -> bpy.types.Object:
    """The handle and its rod. It goes on from the palm, as the forearm does."""
    works = Works(6)
    works.beam((0, 0.03, 0.0), (0, -0.055, 0.0), 0.022, 0.026, ink("#1f2226"))
    works.beam((0, -0.05, 0.0), (0, -0.095, 0.006), 0.013, 0.013, ink("#b7793a"))
    works.beam((0, -0.09, 0.006), (0, -0.2, 0.0), 0.0055, 0.0055, ink("#9aa0a6"))
    return works.to_object("move_torch")


def bucket() -> bpy.types.Object:
    works = Works(8)
    works.post((0, -0.2, 0), 0.13, 0.062, ink("#9fb0b8"), 0.082, 14)
    works.ring((0, -0.07, 0), 0, 0.078, ink("#d8b45c"), each=0.04)
    for side in SIDES:
        works.beam((side * 0.08, -0.075, 0), (side * 0.03, 0.0, 0), 0.006, 0.006, ink("#5f686e"))
    works.beam((-0.034, 0, 0), (0.034, 0, 0), 0.012, 0.012, ink("#8a5a34"))
    return works.to_object("move_bucket")


def broom() -> bpy.types.Object:
    """Of twigs, for the yard: the one that sweeps for real."""
    works = Works(9)
    works.beam((0, 0.3, 0), (0, -0.36, 0), 0.016, 0.016, ink("#a87f4f"))
    for index in range(11):
        a = index * 2.4
        far = 0.018 + 0.052 * (index % 4) / 3
        works.beam(
            (np.cos(a) * 0.008, -0.33, np.sin(a) * 0.008),
            (np.cos(a) * far, -0.55, np.sin(a) * far * 0.6),
            0.011,
            0.005,
            ink("#7c6238"),
        )
    return works.to_object("move_broom")


if __name__ == "__main__":
    new_scene()
    below = [*jeans(DENIM, DENIM_INSIDE), *boots()]
    everything = [
        head(FATHER),
        together("move_shirt", (0, 0, 0), polo(POLO, POLO_DARK, FATHER.skin, BELT)),
        together("move_apron", (0, 0, 0), leather_apron(LEATHER, STRAP)),
        together("move_body", (0, 0, 0), below),
        mask(),
        torch(),
        bucket(),
        broom(),
    ]
    upper = short_sleeves(POLO, POLO_DARK, FATHER.skin, STRONG)
    for side in SIDES:
        name, x = "left" if side > 0 else "right", side * SHOULDER[0]
        everything.append(
            together(f"move_arm-{name}", (x, 0, SHOULDER[2]), upper[f"move_arm-{name}"])
        )
        lower = bare_forearm(side, FATHER.skin, STRONG, FATHER.skin)
        everything.append(together(f"move_forearm-{name}", (x, 0, ELBOW[2]), lower))
    export("father", everything)
