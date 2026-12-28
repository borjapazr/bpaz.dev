"""Everybody else: the neighbours, the students, the pilgrims and the band. And what they carry.

There are few of them here, and many on the map. The website draws all the ones of a kind at once,
puts each one in a pose, and dresses them: what is painted pure red is their top, pure green what
they have on their legs, and pure blue their hair. See `apps/web/src/world/scene/life/crowd.ts`.

They have the joints of everybody, and what somebody carries is modelled round its own joint.

Usage: blender --background --python art/pieces/crowd.py
"""

import math
import sys
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
import itertools

from lib.garments import blouse, cuffed, polo, sleeve_to, slender
from lib.haircuts import brushed_up, bun, cropped, forward, long, receding, tied
from lib.heads import Beard, Look, head
from lib.piece import Colour, export, finish, new_scene, points_of, together
from lib.solid import Points, ellipsoid, join, to_mesh
from lib.somebody import ELBOW, SHOULDER, SIDES, arm, trousers
from lib.wardrobe import sweatshirt
from lib.works import Works, ink

# What the website changes
TOP, TOP_DARK, TOP_LIGHT = (0.5, 0.0, 0.0), (0.34, 0.0, 0.0), (0.62, 0.0, 0.0)
LEGS = (0.0, 0.5, 0.0)
HAIR, HAIR_LIGHT = (0.0, 0.0, 0.4), (0.0, 0.0, 0.8)
WHITE, LEATHER, BLACK = ink("#eeece6"), ink("#4a3323"), ink("#1e2023")
FAR = 0.34


@dataclass(frozen=True)
class Kind:
    name: str
    look: Look
    top: Callable[[Colour], list[bpy.types.Object]]
    below: Callable[[Colour], list[bpy.types.Object]]
    thick: float = 0.041
    loose: float = 0.0
    shoes: Colour = LEATHER


def _look(**features: object) -> Look:
    return Look(hair=HAIR, hair_light=HAIR_LIGHT, detail=FAR, **features)


def _coat(_skin: Colour) -> list[bpy.types.Object]:
    """To the knees and buttoned: it is November for somebody."""

    def body(points: Points) -> np.ndarray:
        x, y, z = points
        falls = np.hypot(x / (0.115 + 0.12 * (0.45 - z)), y / (0.085 + 0.1 * (0.45 - z))) - 1
        solid = join(slender(points) - 0.014, np.maximum(falls * 0.08, z - 0.47), 0.02)
        hole = ellipsoid(points, (0, -0.022, 0.672), (0.05, 0.064, 0.05))
        return np.maximum(np.maximum(solid, 0.225 - z), -hole)

    whole = to_mesh("coat", body, (-0.18, -0.15, 0.2), (0.18, 0.15, 0.7), 0.008, 900)
    x, y, _ = points_of(whole)
    front = np.clip(1 - np.abs(x) / 0.004, 0, 1) * (y < 0)
    shade = np.where(front > 0.3, 0.3, 0.5)
    colours = np.stack([shade, shade * 0, shade * 0], 1)

    def scarf(points: Points) -> np.ndarray:
        ring = np.hypot(np.hypot(points[0] / 1.1, points[1] - 0.002) - 0.05, points[2] - 0.648)
        return ring - 0.021

    wool = to_mesh("scarf", scarf, (-0.1, -0.1, 0.61), (0.1, 0.1, 0.69), 0.007, 260)
    return [finish(whole, colours), finish(wool, WHITE)]


def _narrow(cloth: Colour, shoes: Colour = LEATHER) -> list[bpy.types.Object]:
    return [trousers(cloth, shoes)]


KINDS = (
    Kind(
        "young",
        _look(cut=cropped, jaw=1.0, smile=1.1),
        lambda skin: sweatshirt(TOP, TOP_DARK, WHITE, skin),
        lambda cloth: _narrow(cloth, WHITE),
    ),
    Kind(
        "bearded",
        _look(
            cut=forward, beard=Beard((0.0, 0.0, 0.34), (0.0, 0.0, 0.5), old=0.3, full=0.9), jaw=1.03
        ),
        lambda skin: polo(TOP, TOP_DARK, skin, LEATHER),
        _narrow,
    ),
    Kind(
        "old",
        _look(
            cut=receding,
            years=0.8,
            teeth=False,
            nose=1.12,
            jaw=1.03,
            eyes=0.86,
            skin=(0.68, 0.36, 0.24),
        ),
        lambda skin: sweatshirt(TOP, TOP_DARK, WHITE, skin),
        _narrow,
        0.043,
    ),
    Kind(
        "woman",
        _look(
            cut=long,
            jaw=0.94,
            chin=0.86,
            nose=0.88,
            brow_thick=0.65,
            lips=ink("#c8605c"),
            lashes=1.4,
        ),
        lambda skin: sweatshirt(TOP, TOP_DARK, WHITE, skin),
        _narrow,
        0.037,
    ),
    Kind(
        "sporty",
        _look(
            cut=tied,
            jaw=0.94,
            chin=0.86,
            nose=0.86,
            brow_thick=0.65,
            lips=ink("#c96a63"),
            lashes=1.4,
        ),
        lambda skin: blouse(TOP, TOP_DARK, skin),
        lambda cloth: _narrow(cloth, WHITE),
        0.035,
        0.002,
    ),
    Kind(
        "lady",
        _look(cut=bun, jaw=0.97, chin=0.88, years=0.7, teeth=False, brow_thick=0.6, eyes=0.88),
        _coat,
        _narrow,
        0.039,
    ),
    Kind(
        "gentleman",
        _look(cut=brushed_up, years=0.7, teeth=False, nose=1.1, jaw=1.04, eyes=0.86),
        _coat,
        _narrow,
        0.043,
    ),
)


def person(kind: Kind) -> list[bpy.types.Object]:
    """In seven parts: from the hips up, the legs, both arms with their forearms, and the head."""
    skin = kind.look.skin
    face = head(kind.look)
    face.name = face.data.name = f"move_{kind.name}-head"
    parts = [
        face,
        together(f"move_{kind.name}-chest", (0, 0, 0), kind.top(skin)),
        together(f"move_{kind.name}-legs", (0, 0, 0), kind.below(LEGS)),
    ]
    for side in SIDES:
        name, x = "left" if side > 0 else "right", side * SHOULDER[0]
        spare = arm(side, hand=skin)
        for one in spare[:2]:
            bpy.data.objects.remove(one)
        upper = [sleeve_to(side, TOP, ELBOW[2] - 0.012, kind.thick, kind.loose)]
        lower = [*cuffed(side, TOP, TOP_DARK, kind.thick - 0.003), spare[2]]
        parts += [
            together(f"move_{kind.name}-arm-{name}", (x, 0, SHOULDER[2]), upper),
            together(f"move_{kind.name}-forearm-{name}", (x, 0, ELBOW[2]), lower),
        ]
    return parts


# What they carry. In the coordinates of who stands with their arms down ---------------------

PALM = (0.128, 0.258)  # to the side and up: where the middle of a hand is


def carried(name: str, build: Callable[[Works], None], seed: int) -> bpy.types.Object:
    works = Works(seed)
    build(works)
    return works.to_object(f"move_thing-{name}")


def rucksack(w: Works) -> None:
    canvas, dark = ink("#2f6f8f"), ink("#22505f")
    w.box((0, 0.52, -0.135), (0.17, 0.25, 0.1), canvas)
    w.box((0, 0.64, -0.13), (0.15, 0.05, 0.085), dark)
    w.box((0, 0.46, -0.195), (0.12, 0.11, 0.035), dark)
    w.beam((-0.1, 0.685, -0.135), (0.1, 0.685, -0.135), 0.066, 0.066, ink("#d9b04a"))
    for side in SIDES:
        w.beam((side * 0.062, 0.655, -0.03), (side * 0.07, 0.6, 0.086), 0.02, 0.012, dark)
        w.beam((side * 0.07, 0.6, 0.086), (side * 0.078, 0.45, 0.07), 0.02, 0.012, dark)
    # The shell of who walks to Santiago
    w.ball((0, 0.48, -0.217), (0.026, 0.028, 0.008), WHITE, 5)


def staff(w: Works) -> None:
    x, y = -PALM[0], PALM[1]
    w.beam((x, y - 0.42, 0.0), (x, y + 0.62, 0.0), 0.02, 0.02, ink("#8a6238"))
    w.ball((x, y + 0.5, 0.022), (0.03, 0.044, 0.024), ink("#c9a15c"), 6)


def straw_hat(w: Works) -> None:
    straw, band = ink("#d8bb79"), ink("#7a3b2a")
    w.post((0, 0.876, -0.006), 0.012, 0.168, straw, 0.16, 18)
    w.post((0, 0.888, -0.006), 0.026, 0.103, band, 0.1, 14)
    w.post((0, 0.912, -0.006), 0.062, 0.1, straw, 0.078, 14)


def beret(w: Works) -> None:
    w.post((0, 0.885, -0.02), 0.03, 0.094, BLACK, 0.118, 16)
    w.post((0, 0.915, -0.02), 0.02, 0.118, BLACK, 0.07, 16)
    w.post((0, 0.934, -0.02), 0.014, 0.006, BLACK, 0.004, 5)


def umbrella(w: Works) -> None:
    """Shut, and hanging from the arm of whoever does not trust the sky."""
    x, y = -PALM[0], PALM[1]
    w.beam((x, y + 0.03, 0.0), (x, y - 0.25, 0.05), 0.012, 0.012, BLACK)
    w.post((x, y - 0.24, 0.046), 0.22, 0.006, ink("#22314a"), 0.03, 8)


def open_umbrella(w: Works) -> None:
    """Over the head, with the hand in front of the chest: the forearm is level and looks ahead."""
    x, y = -PALM[0], PALM[1]
    # The forearm is turned a quarter: ahead is down here, and up is behind
    w.beam((x, y, 0.03), (x, y, 0.62), 0.012, 0.012, BLACK)
    ribs = 10
    rim = [
        (x + math.cos(a) * 0.4, y + math.sin(a) * 0.4, 0.5)
        for a in (index / ribs * math.tau for index in range(ribs))
    ]
    for index in range(ribs):
        one, other = rim[index], rim[(index + 1) % ribs]
        shade = TOP if index % 2 else TOP_DARK
        w.face((one, other, (x, y, 0.62)), shade)
        w.face((other, one, (x, y, 0.61)), tuple(v * 0.6 for v in shade))


def basket(w: Works) -> None:
    x, y = PALM[0], PALM[1]
    w.post((x, y - 0.17, 0), 0.1, 0.062, ink("#a8763f"), 0.088, 12)
    w.post((x, y - 0.075, 0), 0.012, 0.08, ink("#d9d2bd"), 0.076, 12)
    for a in range(6):
        one, other = (part / 6 * math.pi for part in (a, a + 1))
        w.beam(
            (x, y - 0.07 + math.sin(one) * 0.085, math.cos(one) * 0.082),
            (x, y - 0.07 + math.sin(other) * 0.085, math.cos(other) * 0.082),
            0.012,
            0.012,
            ink("#7d5a30"),
        )


def cup(w: Works) -> None:
    """White, and with what has to be in it. It is level when the forearm is."""
    x, y = -PALM[0], PALM[1] - 0.02
    w.beam((x, y, 0.012), (x, y, 0.05), 0.05, 0.05, WHITE)
    w.beam((x, y, 0.05), (x, y, 0.052), 0.04, 0.04, ink("#5a1230"))


def phone(w: Works) -> None:
    x, y = -PALM[0], PALM[1] - 0.045
    w.box((x, y, 0.02), (0.035, 0.07, 0.007), BLACK, tilt=0.5)
    w.box((x, y + 0.001, 0.0245), (0.03, 0.062, 0.003), ink("#bfe3ee"), tilt=0.5)


def _guitar(w: Works, body: Colour, long_: float) -> None:
    """On its strap, across the chest: the neck goes to the left hand."""
    across, up = math.cos(0.32), math.sin(0.32)

    def at(along: float, over: float = 0.0, out: float = 0.0) -> tuple[float, float, float]:
        return (-0.05 + along * across - over * up, 0.42 + along * up + over * across, 0.115 + out)

    for middle, wide in ((-0.045, 0.082), (0.05, 0.064)):
        w.beam(at(middle, 0, -0.016), at(middle, 0, 0.016), wide * 2, wide * 1.8, body)
    w.beam(at(0.0, 0, 0.018), at(0.09, 0, 0.018), 0.012, 0.05, BLACK)
    w.beam(at(0.08, 0, 0.012), at(0.08 + long_, 0, 0.012), 0.016, 0.026, ink("#6b4526"))
    w.beam(at(0.08 + long_, 0, 0.01), at(0.15 + long_, 0.01, 0.01), 0.014, 0.044, body)
    w.beam(at(-0.1, 0.03), (-0.07, 0.655, 0.02), 0.022, 0.006, LEATHER)
    w.beam(at(0.13, 0.03), (0.075, 0.655, 0.02), 0.022, 0.006, LEATHER)
    w.beam((-0.07, 0.655, 0.02), (0.05, 0.6, -0.085), 0.022, 0.006, LEATHER)


def trumpet(w: Works) -> None:
    """From the mouth forward, held by both hands. It goes with the head."""
    brass = ink("#e0b23f")
    y = 0.735
    w.beam((0, y, 0.1), (0, y, 0.36), 0.013, 0.013, brass)
    w.beam((0, y - 0.045, 0.16), (0, y - 0.045, 0.32), 0.013, 0.013, brass)
    for z in (0.16, 0.32):
        w.beam((0, y, z), (0, y - 0.045, z), 0.013, 0.013, brass)
    for valve in range(3):
        w.beam(
            (0, y - 0.075, 0.205 + valve * 0.026),
            (0, y + 0.03, 0.205 + valve * 0.026),
            0.016,
            0.016,
            ink("#f0cf74"),
        )
    rings = [
        [(math.cos(a) * r, y + math.sin(a) * r, z) for a in (i / 12 * math.tau for i in range(12))]
        for z, r in ((0.35, 0.008), (0.41, 0.02), (0.44, 0.052))
    ]
    w.solid(rings, brass, "none")
    w.solid([ring[::-1] for ring in rings], tuple(v * 0.6 for v in brass), "none")


def sax(w: Works) -> None:
    brass = ink("#d9a733")
    path = [
        (0, 0.72, 0.1),
        (0, 0.715, 0.15),
        (0.0, 0.66, 0.165),
        (0.0, 0.42, 0.15),
        (0.0, 0.375, 0.185),
        (0.0, 0.41, 0.225),
        (0.0, 0.49, 0.245),
    ]
    thick = [0.008, 0.01, 0.012, 0.024, 0.03, 0.032, 0.055]
    for (one, other), size in zip(itertools.pairwise(path), thick[1:], strict=False):
        w.beam(one, other, size * 1.7, size * 1.7, brass)
    for key in range(5):
        w.ball((0.018, 0.47 + key * 0.036, 0.168), (0.011, 0.011, 0.006), ink("#f3d98c"), 4)


def sticks(w: Works) -> None:
    for side in SIDES:
        x, y = side * PALM[0], PALM[1]
        w.beam((x, y + 0.02, 0), (x, y - 0.2, 0.02), 0.009, 0.009, ink("#dcc391"))


def rod(w: Works) -> None:
    """To fish: long, thin, and with its line."""
    x, y = -PALM[0], PALM[1]
    w.beam((x, y + 0.08, 0), (x, y - 0.5, 0.02), 0.014, 0.014, ink("#6b4a2c"))
    w.beam((x, y - 0.5, 0.02), (x, y - 1.15, 0.1), 0.008, 0.008, ink("#a98a5a"))


def board(w: Works) -> None:
    """Under both feet. Whoever surfs has bent knees, so it is a bit higher than the ground."""
    rings = []
    for part in range(9):
        along = part / 8 * 2 - 1
        wide = 0.125 * math.sqrt(max(0.02, 1 - along**4))
        rise = 0.05 * max(0, along - 0.4) ** 2
        rings.append(
            [
                (along * 0.5, up + rise, z)
                for up, z in ((0.012, -wide), (0.012, wide), (0.044, wide), (0.044, -wide))
            ]
        )
    w.solid(rings, WHITE)


THINGS = {
    "rucksack": rucksack,
    "staff": staff,
    "straw-hat": straw_hat,
    "beret": beret,
    "umbrella": umbrella,
    "open-umbrella": open_umbrella,
    "basket": basket,
    "cup": cup,
    "phone": phone,
    "guitar": lambda w: _guitar(w, ink("#a3321f"), 0.26),
    "bass": lambda w: _guitar(w, ink("#1f4f6b"), 0.34),
    "trumpet": trumpet,
    "sax": sax,
    "sticks": sticks,
    "rod": rod,
    "board": board,
}


if __name__ == "__main__":
    new_scene()
    everybody = [part for kind in KINDS for part in person(kind)]
    things = [carried(name, build, 40 + seed) for seed, (name, build) in enumerate(THINGS.items())]
    export("crowd", [*everybody, *things])
