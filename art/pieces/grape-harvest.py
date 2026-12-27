"""Who picks the grapes of the Ribeira Sacra: somebody in a straw hat, a basket and a box.

There is one person, and the website dresses them in several colours: what is white here is tinted
there. They have the joints of Borja, in the same places. See `scene/festivals/harvest.ts`.

Usage: blender --background --python art/pieces/grape-harvest.py
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import export, finish, new_scene, together
from lib.solid import Points, ellipsoid, to_mesh
from lib.somebody import (
    NECK,
    SKIN,
    arm,
    chest,
    eyes,
    neck,
    short_hair,
    skin_of_face,
    smile,
    thread,
    trousers,
)
from lib.works import Works, ink

WHITE, HAIR = ink("#f4f4f2"), ink("#5a4a3e")
DENIM, BOOTS = ink("#3d4f63"), ink("#4c3a2a")
STRAW, STRAW_DARK, BAND = ink("#dcbc72"), ink("#a98744"), ink("#8a3a2c")
WICKER, WICKER_DARK = ink("#a9783f"), ink("#77512a")
GRAPES = (ink("#3c1f52"), ink("#552c6b"), ink("#2a1a44"))


def hat() -> bpy.types.Object:
    """Straw, with its brim a bit down at the front and at the back."""

    def shape(points: Points) -> np.ndarray:
        x, y, z = points
        far = np.hypot(x, y - 0.008)
        droop = 0.852 - 0.09 * far - 0.75 * np.maximum(0, np.abs(y) - 0.09) ** 2
        brim = np.maximum(np.abs(z - droop) - 0.0065, far - 0.205)
        crown = ellipsoid(points, (0, 0.008, 0.85), (0.108, 0.115, 0.108))
        return np.minimum(brim, np.maximum(crown, 0.848 - z))

    straw = to_mesh("hat", shape, (-0.22, -0.22, 0.79), (0.22, 0.24, 0.98), 0.0072, 900)
    turns = np.linspace(0, math.tau, 21)
    band = [(0.107 * math.cos(a), 0.008 + 0.114 * math.sin(a), 0.868) for a in turns]
    return together("hat", NECK, [finish(straw, STRAW), thread("band", band, 0.0085, BAND, 160)])


def head() -> bpy.types.Object:
    low, high = (-0.13, -0.14, 0.68), (0.13, 0.14, 0.95)
    hair = finish(to_mesh("hair", short_hair, low, high, 0.007, 420), HAIR)
    return together("move_head", NECK, [skin_of_face(), hair, smile(0.8), *eyes(HAIR), hat()])


def shirt() -> bpy.types.Object:
    def body(points: Points) -> np.ndarray:
        solid = np.maximum(chest(points) - 0.004, 0.37 - points[2])
        return np.maximum(solid, -ellipsoid(points, (0, -0.03, 0.672), (0.046, 0.064, 0.05)))

    low, high = (-0.18, -0.13, 0.34), (0.18, 0.13, 0.68)
    return together(
        "move_shirt",
        (0, 0, 0),
        [
            finish(to_mesh("shirt", body, low, high, 0.0085, 900), WHITE),
            finish(
                to_mesh("neck", neck, (-0.12, -0.07, 0.55), (0.12, 0.07, 0.68), 0.01, 160), SKIN
            ),
        ],
    )


def grapes(works: Works, middle: tuple, size: tuple, count: int, big: float) -> None:
    """A heap of them. The ones that are under the others are not there."""
    dice = np.random.default_rng(count)
    for _ in range(count):
        turn, far = dice.uniform(0, math.tau), math.sqrt(dice.uniform(0, 1))
        x, z = size[0] * far * math.cos(turn), size[2] * far * math.sin(turn)
        up = size[1] * math.sqrt(max(0, 1 - far * far)) + dice.uniform(-0.008, 0.008)
        spot = (middle[0] + x, middle[1] + up, middle[2] + z)
        works.ball(spot, (big, big, big), GRAPES[int(dice.integers(3))], 4)


def bunch() -> bpy.types.Object:
    """It hangs from the vine: its origin is where it is cut."""
    works = Works(5)
    dice = np.random.default_rng(3)
    for level, wide, count in (
        (0.03, 0.026, 4),
        (0.055, 0.032, 5),
        (0.085, 0.024, 4),
        (0.112, 0.01, 2),
    ):
        for index in range(count):
            turn = index / count * math.tau + level * 40
            spot = (wide * math.cos(turn), -level, wide * math.sin(turn))
            works.ball(spot, (0.0225, 0.0225, 0.0225), GRAPES[int(dice.integers(3))], 3)
    works.post((0, -0.03, 0), 0.045, 0.004, ink("#6b7a35"), sides=3)
    return works.to_object("move_bunch")


def basket() -> bpy.types.Object:
    """Of wicker, with what has been cut until now. Its origin is the handle, in a hand."""
    works = Works(7)
    rings = [
        [
            (r * math.cos(a), up, r * 0.8 * math.sin(a))
            for a in (index / 12 * math.tau for index in range(12))
        ]
        for up, r in ((-0.27, 0.095), (-0.2, 0.125), (-0.13, 0.14))
    ]
    works.solid(rings, WICKER)
    for up, r in ((-0.245, 0.107), (-0.19, 0.129), (-0.135, 0.146)):
        works.ring((0, up, 0), r - 0.012, r, WICKER_DARK, 0.016, each=0.07)
    for step in range(8):
        a, b = (index / 8 * math.pi for index in (step, step + 1))
        one = (0.138 * math.cos(a), -0.13 + 0.135 * math.sin(a), 0)
        other = (0.138 * math.cos(b), -0.13 + 0.135 * math.sin(b), 0)
        works.beam(one, other, 0.016, 0.014, WICKER_DARK, is_open=True)
    grapes(works, (0, -0.14, 0), (0.105, 0.04, 0.08), 16, 0.026)
    return works.to_object("move_basket")


def box() -> bpy.types.Object:
    """The ones that go down to the river: white here, and of any colour there."""
    works = Works(9)
    wide, tall, deep = 0.4, 0.2, 0.28
    works.box((0, 0.012, 0), (wide, 0.024, deep), WHITE)
    for side in (-1, 1):
        for level in (0.05, 0.12, 0.18):
            works.box((0, level, side * deep / 2), (wide, 0.045, 0.016), WHITE)
            works.box((side * wide / 2, level, 0), (0.016, 0.045, deep), WHITE)
        for end in (-1, 1):
            works.box((side * wide / 2, tall / 2, end * deep / 2), (0.03, tall, 0.03), WHITE)
    return works.to_object("move_box")


def load() -> bpy.types.Object:
    """What is in a box. Apart, because a box is of any colour, and this is not."""
    works = Works(11)
    works.box((0, 0.09, 0), (0.37, 0.14, 0.25), GRAPES[2])
    grapes(works, (0, 0.145, 0), (0.18, 0.06, 0.12), 26, 0.03)
    return works.to_object("move_load")


if __name__ == "__main__":
    new_scene()
    limbs = [part for side in (-1, 1) for part in arm(side, WHITE, WHITE, 0.006)]
    pieces = [head(), shirt(), trousers(DENIM, BOOTS), *limbs, bunch(), basket(), box(), load()]
    export("grape-harvest", pieces)
