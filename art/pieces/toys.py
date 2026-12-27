"""What the map hides to play with: a bike, who rides it, a tractor and a stone that rocks.

All of them look to the east, as everything with wheels on the map. The website moves them: see
`apps/web/src/world/scene/toys`.

Usage: blender --background --python art/pieces/toys.py
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix

sys.path.append(str(Path(__file__).parents[1]))
from lib.homestead import RUBBER, tractor
from lib.living import Pose, person
from lib.piece import colour_corners, export, new_scene, points_of, rock_material
from lib.solid import Noise, Points, ellipsoid, join, to_mesh
from lib.works import Works, ink

STEEL = ink("#c3cad0")
SEAT = ink("#241d1a")
WICKER = ink("#b98d56")
LINEN = ink("#f1ece0")
# The website paints each frame and each hood with its own colour, so here they are white
PAINT = (1.0, 1.0, 1.0)
NIGHT_BLUE = (0.05, 0.075, 0.16)

AXLE, RADIUS, BASE = 0.3, 0.3, 0.98


def spoked_wheel(works: Works, x: float) -> None:
    count = 20

    def ring(far: float, aside: float) -> list[tuple[float, float, float]]:
        return [
            (x + math.cos(a) * far, AXLE + math.sin(a) * far, aside)
            for a in (index / count * math.tau for index in range(count))
        ]

    works.solid(
        [ring(RADIUS - 0.035, 0.012), ring(RADIUS, 0.016), ring(RADIUS, -0.016)], RUBBER, "none"
    )
    works.solid([ring(RADIUS, -0.016), ring(RADIUS - 0.035, -0.012)], RUBBER, "none")
    works.solid([ring(RADIUS - 0.035, -0.012), ring(RADIUS - 0.035, 0.012)], STEEL, "none")
    for spoke in range(9):
        a = spoke / 9 * math.tau
        works.beam(
            (x, AXLE, 0),
            (x + math.cos(a) * (RADIUS - 0.03), AXLE + math.sin(a) * (RADIUS - 0.03), 0),
            0.007,
            0.007,
            STEEL,
        )
    works.box((x, AXLE, 0), (0.045, 0.045, 0.09), STEEL)


def bike() -> tuple[bpy.types.Object, bpy.types.Object]:
    """Its frame apart, which has the colour of each one."""
    frame, rest = Works(3), Works(4)
    back, front = -BASE / 2, BASE / 2
    crank, saddle, head = (-0.08, 0.27), (-0.2, 0.64), (0.33, 0.66)
    for (x1, y1), (x2, y2) in (
        (crank, saddle),
        (crank, head),
        ((-0.17, 0.57), head),
        ((back, AXLE), crank),
        ((back, AXLE), (-0.17, 0.57)),
        (head, (front, AXLE)),
        (head, (0.3, 0.76)),
    ):
        frame.beam((x1, y1, 0), (x2, y2, 0), 0.032, 0.036, PAINT)
    for x in (back, front):
        spoked_wheel(rest, x)
        for step in range(5):
            a = math.radians(38 + step * 26)
            rest.box(
                (x + math.cos(a) * 0.33, AXLE + math.sin(a) * 0.33, 0),
                (0.012, 0.155, 0.05),
                STEEL,
                roll=a,
            )
    rest.box((saddle[0] - 0.02, saddle[1] + 0.035, 0), (0.22, 0.045, 0.1), SEAT)
    rest.beam((0.3, 0.77, -0.24), (0.3, 0.77, 0.24), 0.022, 0.022, STEEL)
    for side in (-1, 1):
        rest.beam((0.3, 0.77, side * 0.24), (0.2, 0.78, side * 0.26), 0.032, 0.032, SEAT)
        # Pedals: one ahead and one behind
        foot = (crank[0] + side * 0.13, crank[1] - side * 0.03)
        rest.beam((*crank, side * 0.05), (*foot, side * 0.06), 0.02, 0.02, STEEL)
        rest.box((*foot, side * 0.11), (0.09, 0.02, 0.09), SEAT)
    rest.post((crank[0], crank[1] - 0.005, 0), 0.01, 0.075, STEEL, sides=10)
    # The basket, with somebody under a cloth
    for level in range(5):
        half = 0.105 + level * 0.008
        for side in (-1, 1):
            rest.box((0.45, 0.62 + level * 0.042, side * half), (0.24, 0.032, 0.014), WICKER)
            rest.box(
                (0.45 + side * half * 1.12, 0.62 + level * 0.042, 0), (0.014, 0.032, 0.22), WICKER
            )
    rest.box((0.45, 0.605, 0), (0.22, 0.02, 0.2), WICKER)
    rest.ball((0.45, 0.83, 0), (0.1, 0.09, 0.095), LINEN, 6)
    rest.ball((0.44, 0.92, 0), (0.06, 0.055, 0.06), LINEN, 5)
    return frame.to_object("move_bike-frame"), rest.to_object("move_bike")


def rider() -> bpy.types.Object:
    """Somebody with their hood up: whoever they are, it is nobody's business."""
    pose = Pose(
        arms=(
            ((-0.17, -0.2, 0.55), (-0.2, -0.36, 0.56)),
            ((0.17, -0.2, 0.55), (0.2, -0.36, 0.56)),
        ),
        legs=(
            ((-0.09, -0.24, 0.35), (-0.1, -0.16, 0.12)),
            ((0.09, -0.2, 0.26), (0.1, 0.07, 0.06)),
        ),
        long_hair=True,
    )
    thing = person("move_rider", PAINT, NIGHT_BLUE, PAINT, pose)
    # On the saddle, leaning over the handlebar, and looking to the east as the bike does
    thing.matrix_world = (
        Matrix.Translation((-0.2, 0, 0.2))
        @ Matrix.Rotation(math.pi / 2, 4, "Z")
        @ Matrix.Rotation(0.12, 4, "X")
    )
    return thing


def as_rock(thing: bpy.types.Object, moss: float) -> bpy.types.Object:
    """Granite, with some moss where the rain stays."""
    for polygon in thing.data.polygons:
        polygon.use_smooth = True
    thing.data.calc_loop_triangles()
    x, y, z = points_of(thing)
    grey = np.array((0.36, 0.34, 0.3))
    green = np.array((0.2, 0.26, 0.09))
    spots = Noise(8)((x, y, z), 0.5, 3)
    top = np.clip((z - np.percentile(z, 60)) / 0.2, 0, 1) * np.clip(spots * 3 + moss, 0, 1)
    colours = grey + (green - grey) * top[:, None] * 0.8
    colour_corners(thing.data, [tuple(row) for row in colours])
    thing.data.materials.append(rock_material())
    return thing


def rocking_stone() -> list[bpy.types.Object]:
    """As the one of Muxía: a slab like a loaf, so well settled that a hand moves it."""

    def slab(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0, 0.36), (1.45, 0.92, 0.36))
        solid = join(solid, ellipsoid(points, (0.62, 0.1, 0.42), (0.8, 0.72, 0.3)), 0.25)
        solid = np.maximum(solid, points[2] - 0.66)
        return solid - 0.035 * Noise(5)(points, 0.62, 4)

    def bed(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0.1, 0, -0.3), (1.75, 1.25, 0.36))
        solid = join(solid, ellipsoid(points, (-1.5, 0.75, -0.2), (0.6, 0.5, 0.36)), 0.12)
        solid = join(solid, ellipsoid(points, (1.75, -0.7, -0.24), (0.5, 0.62, 0.3)), 0.12)
        return solid - 0.045 * Noise(6)(points, 0.7, 4)

    top = to_mesh("move_stone", slab, (-1.7, -1.2, -0.1), (1.7, 1.2, 0.9), 0.04, 900)
    under = to_mesh("move_stone-bed", bed, (-2.4, -1.6, -0.8), (2.5, 1.6, 0.35), 0.05, 700)
    return [as_rock(top, 0.35), as_rock(under, 0.75)]


def farm_tractor() -> bpy.types.Object:
    works = Works(6)
    tractor(works, works, ink("#2f63a3"), ink("#e6dfcf"))
    return works.to_object("move_tractor")


new_scene()
export("toys", [*bike(), rider(), farm_tractor(), *rocking_stone()])
