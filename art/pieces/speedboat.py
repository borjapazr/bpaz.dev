"""The fastest boat of the ría, and what it is in such a hurry with: an empanada, still warm.

It sails to the east, with its origin on the water. The website moves it.

Usage: blender --background --python art/pieces/speedboat.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

sys.path.append(str(Path(__file__).parents[1]))
from lib.frades.walls import writing
from lib.living import Pose, person
from lib.piece import export, new_scene, together
from lib.works import Works, ink

RUBBER, SEAM = ink("#262a2f"), ink("#3b4148")
HULL, KEEL = ink("#d9dde0"), ink("#a33327")
DECK, STEEL = ink("#7d868c"), ink("#c3cacf")
GLASS, WHITE = ink("#22343f"), ink("#f1f3f2")
CRUST, EDGE = ink("#c98a3c"), ink("#a86a28")

works = Works(51)


def tube(spots: list[tuple[float, float, float]], radius: float, colour) -> None:
    """Rubber full of air, that goes through some points."""
    rings = []
    for index, spot in enumerate(spots):
        before, after = spots[max(0, index - 1)], spots[min(len(spots) - 1, index + 1)]
        way = (Vector(after) - Vector(before)).normalized()
        aside = way.cross(Vector((0, 1, 0))).normalized()
        up = aside.cross(way)
        thick = radius * (0.55 if index in (0, len(spots) - 1) else 1)
        rings.append(
            [
                Vector(spot) + (aside * math.cos(a) + up * math.sin(a)) * thick
                for a in (step / 12 * math.tau for step in range(12))
            ]
        )
    works.solid([ring[::-1] for ring in rings], colour)


def hull() -> None:
    stations = (
        # Where, how wide it is at the deck and at the water, and how deep its keel goes
        (-1.7, 0.4, 0.34, -0.14),
        (-0.5, 0.42, 0.34, -0.17),
        (0.6, 0.4, 0.28, -0.15),
        (1.25, 0.28, 0.16, -0.04),
        (1.7, 0.12, 0.05, 0.12),
        (1.9, 0.03, 0.02, 0.24),
    )
    rings = [
        [(x, 0.3, wide), (x, 0.08, low), (x, keel, 0), (x, 0.08, -low), (x, 0.3, -wide)]
        for x, wide, low, keel in stations
    ]
    works.solid(rings, HULL)
    for (x1, *_, keel1), (x2, *_, keel2) in pairwise(stations):
        works.beam((x1, keel1, 0), (x2, keel2, 0), 0.05, 0.05, KEEL)
    works.face(
        [
            (x, 0.235, side * wide)
            for side in (1, -1)
            for x, wide in ((-1.7, 0.4), (0.6, 0.38), (1.4, 0.2))[::side]
        ],
        DECK,
    )
    side = [
        (-1.95, 0.3, 0.43),
        (-1.7, 0.29, 0.45),
        (-0.6, 0.29, 0.47),
        (0.5, 0.31, 0.45),
        (1.15, 0.36, 0.33),
        (1.62, 0.43, 0.16),
        (1.93, 0.48, 0.0),
    ]
    for way in (1, -1):
        tube([(x, y, z * way) for x, y, z in side], 0.145, RUBBER)
        # What it is held by when somebody jumps on it
        for x in (-1.3, -0.75, -0.2, 0.35):
            works.beam((x, 0.44, 0.47 * way), (x + 0.28, 0.44, 0.47 * way), 0.03, 0.02, SEAM)


def console() -> None:
    works.box((-0.18, 0.46, 0), (0.42, 0.46, 0.42), WHITE)
    works.box((0.07, 0.6, 0), (0.05, 0.2, 0.44), WHITE, roll=0.35)
    works.box((0.02, 0.83, 0), (0.025, 0.24, 0.44), GLASS, roll=0.42)
    for side in (-0.225, 0.225):
        works.beam((0.06, 0.7, side), (-0.04, 0.94, side), 0.022, 0.022, STEEL)
    works.box((-0.3, 0.7, 0), (0.14, 0.05, 0.36), GLASS, roll=-0.5)
    for step in range(10):
        a, b = (value / 10 * math.tau for value in (step, step + 1))
        works.beam(
            (-0.42, 0.66 + 0.085 * math.sin(a), 0.085 * math.cos(a)),
            (-0.42, 0.66 + 0.085 * math.sin(b), 0.085 * math.cos(b)),
            0.02,
            0.02,
            RUBBER,
        )
    for x in (-0.72, -1.1):
        works.box((x, 0.37, 0), (0.3, 0.27, 0.2), WHITE)
        works.box((x, 0.53, 0), (0.34, 0.08, 0.24), RUBBER)
        works.box((x - 0.17, 0.65, 0), (0.05, 0.2, 0.24), RUBBER, roll=0.15)


def stern() -> None:
    """The arch with its light and its flag, and four engines. They are heard from Fisterra."""
    for side in (-0.4, 0.4):
        works.beam((-1.52, 0.4, side), (-1.62, 1.12, side * 0.85), 0.045, 0.045, STEEL)
    works.beam((-1.62, 1.12, -0.34), (-1.62, 1.12, 0.34), 0.05, 0.05, STEEL)
    works.post((-1.62, 1.13, 0.2), 0.07, 0.035, ink("#e8a62a"), 0.03, 8)
    works.beam((-1.62, 1.12, -0.2), (-1.78, 1.62, -0.2), 0.012, 0.012, STEEL)
    works.box((-1.83, 1.45, -0.2), (0.26, 0.17, 0.008), WHITE)
    works.box((-1.83, 1.45, -0.2), (0.3, 0.045, 0.012), ink("#3f8fd0"), roll=0.55)
    works.box((-1.76, 0.3, 0), (0.12, 0.3, 0.8), HULL)
    for engine in (-0.33, -0.11, 0.11, 0.33):
        works.solid(
            [
                [
                    (-1.84, y1, engine + z),
                    (-1.84, y2, engine + z * 0.9),
                    (-2.16, y2 - 0.02, engine + z * 0.8),
                    (-2.2, y1, engine + z * 0.9),
                ]
                for z, y1, y2 in ((-0.085, 0.42, 0.72), (0.085, 0.42, 0.72))
            ],
            RUBBER,
        )
        works.box((-2.01, 0.55, engine), (0.37, 0.05, 0.176), KEEL)
        works.box((-2.0, 0.2, engine), (0.16, 0.5, 0.07), SEAM)
        works.box((-2.03, -0.09, engine), (0.24, 0.07, 0.07), SEAM)
        works.ball((-2.17, -0.09, engine), (0.03, 0.075, 0.075), STEEL, 6)


def empanada() -> None:
    """It takes the whole bow. On a cloth of squares, and with its edge folded by hand."""
    x, y = 0.84, 0.37
    works.post((x, 0.23, 0), 0.13, 0.2, ink("#b58a4a"), 0.225, 16)
    for column in range(6):
        for row in range(6):
            works.box(
                (x - 0.2 + column * 0.08, y - 0.012, -0.2 + row * 0.08),
                (0.08, 0.02, 0.08),
                ink("#c23b3b") if (column + row) % 2 else WHITE,
            )
    works.post((x, y, 0), 0.055, 0.2, CRUST, 0.19, 22)
    for fold in range(22):
        a = fold / 22 * math.tau
        works.ball(
            (x + math.cos(a) * 0.194, y + 0.05, math.sin(a) * 0.194), (0.034, 0.025, 0.034), EDGE, 5
        )
    for strip in range(-2, 3):
        long = math.sqrt(max(0, 0.17**2 - (strip * 0.07) ** 2)) * 2
        works.box((x, y + 0.06, strip * 0.07), (long, 0.016, 0.022), EDGE)
        works.box((x + strip * 0.07, y + 0.062, 0), (0.022, 0.016, long), EDGE)
    works.ball((x, y + 0.068, 0), (0.03, 0.02, 0.03), EDGE, 6)


def crew() -> list[bpy.types.Object]:
    """Who steers, who holds on, and who takes care of the only thing that matters."""
    orange, navy = (0.72, 0.17, 0.02), (0.03, 0.045, 0.09)
    steering = Pose(
        (
            ((-0.18, -0.13, 0.62), (-0.08, -0.27, 0.62)),
            ((0.18, -0.13, 0.62), (0.08, -0.27, 0.62)),
        ),
        legs=(
            ((-0.09, -0.12, 0.29), (-0.1, 0.02, 0.06)),
            ((0.09, -0.12, 0.29), (0.1, 0.02, 0.06)),
        ),
    )
    holding = Pose(
        (
            ((-0.18, -0.14, 0.6), (-0.13, -0.29, 0.56)),
            ((0.18, -0.14, 0.6), (0.13, -0.29, 0.56)),
        ),
        legs=(
            ((-0.1, -0.12, 0.29), (-0.12, 0.02, 0.06)),
            ((0.1, -0.12, 0.29), (0.12, 0.02, 0.06)),
        ),
        long_hair=True,
    )
    careful = Pose(
        (
            ((-0.2, -0.13, 0.58), (-0.15, -0.31, 0.42)),
            ((0.2, -0.13, 0.58), (0.15, -0.31, 0.42)),
        ),
        kneels=True,
    )
    people = []
    for name, hair, pose, x, up in (
        ("pilot", (0.05, 0.035, 0.03), steering, -0.71, 0.2),
        ("friend", (0.3, 0.12, 0.04), holding, -1.12, 0.2),
        ("guardian", (0.5, 0.48, 0.45), careful, 0.5, 0.21),
    ):
        thing = person(name, orange, navy, hair, pose)
        thing.matrix_world = (
            Matrix.Translation((x, 0, up))
            @ Matrix.Rotation(math.pi / 2, 4, "Z")
            @ Matrix.Scale(1.02, 4)
        )
        people.append(thing)
    return people


new_scene()
hull()
console()
stern()
empanada()
things = [*crew(), works.to_object("boat")]
# Its name, that is a joke of whoever painted it: "no hurry", in Galician
for side, turn in ((1, 0.0), (-1, math.pi)):
    things.append(writing("SEN PRÉSA", 0.15, WHITE, (-0.35, 0.29, side * 0.614), turn))
bpy.context.view_layer.update()
export("speedboat", [together("move_speedboat", (0, 0, 0), things)])
