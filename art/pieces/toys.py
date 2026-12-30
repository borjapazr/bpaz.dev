"""What the map hides to play with: a bike and who goes in it, a tractor, and a stone that rocks.

All of them look to the east, as everything with wheels on the map. The website moves them: see
`apps/web/src/world/scene/toys`.

Usage: blender --background --python art/pieces/toys.py
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.feathers import magpie
from lib.homestead import RUBBER, tractor
from lib.living import blend
from lib.piece import (
    bead,
    colour_corners,
    export,
    finish,
    new_scene,
    points_of,
    rock_material,
    together,
    tube,
)
from lib.solid import Noise, Points, capsule, ellipsoid, join, to_mesh
from lib.swimmers import arc
from lib.wardrobe import rain_hood
from lib.works import Works, ink

STEEL = ink("#c3cad0")
SEAT = ink("#241d1a")
WICKER = ink("#b98d56")
LINEN = ink("#f1ece0")
# The website paints each frame and each hood with its own colour, so here they are white
PAINT = (1.0, 1.0, 1.0)

AXLE, RADIUS, BASE = 0.3, 0.3, 0.98


def spoked_wheel(works: Works) -> None:
    """Round its axle."""
    count = 20

    def ring(far: float, aside: float) -> list[tuple[float, float, float]]:
        return [
            (math.cos(a) * far, math.sin(a) * far, aside)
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
            (0, 0, 0),
            (math.cos(a) * (RADIUS - 0.03), math.sin(a) * (RADIUS - 0.03), 0),
            0.007,
            0.007,
            STEEL,
        )
    works.box((0, 0, 0), (0.045, 0.045, 0.09), STEEL)


def bike() -> list[bpy.types.Object]:
    """In the parts that move: the frame, that has the colour of each one, a wheel and the crank."""
    frame, rest, wheel, pedals = Works(3), Works(4), Works(5), Works(6)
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
    spoked_wheel(wheel)
    for x in (back, front):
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
    # What is seen at night of who goes behind, and of who comes
    rest.box((-0.27, 0.6, 0), (0.02, 0.035, 0.05), ink("#d8342a"))
    rest.box((0.37, 0.68, 0), (0.05, 0.045, 0.045), ink("#efece2"))
    for side in (-1, 1):
        rest.beam((0.3, 0.77, side * 0.24), (0.2, 0.78, side * 0.26), 0.032, 0.032, SEAT)
        # Pedals: one ahead and one behind, round their axle
        foot = (side * 0.13, 0)
        pedals.beam((0, 0, side * 0.05), (*foot, side * 0.06), 0.02, 0.02, STEEL)
        pedals.box((*foot, side * 0.11), (0.09, 0.02, 0.09), SEAT)
    pedals.post((0, -0.005, 0), 0.01, 0.075, STEEL, sides=10)
    return [
        frame.to_object("move_bike-frame"),
        rest.to_object("move_bike"),
        wheel.to_object("move_bike-wheel"),
        pedals.to_object("move_bike-crank"),
    ]


def basket() -> bpy.types.Object:
    """Only one of the four has it. Its origin is the middle of its bottom."""
    works = Works(7)
    for level in range(5):
        half = 0.105 + level * 0.008
        for side in (-1, 1):
            works.box((0, 0.015 + level * 0.042, side * half), (0.24, 0.032, 0.014), WICKER)
            works.box((side * half * 1.12, 0.015 + level * 0.042, 0), (0.014, 0.032, 0.22), WICKER)
    works.box((0, 0, 0), (0.22, 0.02, 0.2), WICKER)
    return works.to_object("move_basket")


# Who goes in it, from the bottom of the basket and looking ahead, to +X -------------------

BROWN, BELLY = (0.3, 0.155, 0.08), (0.5, 0.27, 0.15)


def _being(points: Points) -> np.ndarray:
    """A pear with a long neck, and over it a head that is wider than high."""
    both = (points[0], np.abs(points[1]), points[2])
    solid = ellipsoid(points, (0, 0, 0.092), (0.062, 0.071, 0.076))
    solid = join(solid, ellipsoid(points, (-0.004, 0, 0.142), (0.046, 0.058, 0.05)), 0.03)
    solid = join(solid, capsule(points, (0.002, 0, 0.16), (0.022, 0, 0.262), 0.0275, 0.0215), 0.018)
    skull = ellipsoid(points, (0.016, 0, 0.322), (0.069, 0.098, 0.05))
    skull = join(skull, ellipsoid(points, (-0.03, 0, 0.338), (0.05, 0.072, 0.046)), 0.03)
    # Under its eyes there is almost nothing: a small mouth, and two holes to smell
    skull = join(skull, ellipsoid(points, (0.066, 0, 0.292), (0.029, 0.043, 0.021)), 0.02)
    solid = join(solid, skull, 0.014)
    # Lids as heavy as the ones of a turtle, over and under
    solid = join(solid, ellipsoid(both, (0.062, 0.047, 0.331), (0.0305, 0.034, 0.029)), 0.01)
    folds = np.sin(points[2] * 230) * 0.0016 * np.clip((0.27 - points[2]) / 0.02, 0, 1)
    folds = folds * np.clip((points[2] - 0.17) / 0.02, 0, 1)
    feet = ellipsoid(both, (0.022, 0.034, 0.012), (0.05, 0.03, 0.014))
    return np.maximum(join(solid + folds, feet, 0.012), -points[2])


def _long_arm(points: Points) -> np.ndarray:
    """Down to its feet, with three fingers. The longest one says where home is."""
    solid = capsule(points, (0, 0, 0), (0.07, 0, -0.022), 0.0145, 0.0115)
    solid = join(
        solid, capsule(points, (0.07, 0, -0.022), (0.138, 0, 0.012), 0.0115, 0.0105), 0.006
    )
    solid = join(solid, ellipsoid(points, (0.147, 0, 0.018), (0.015, 0.014, 0.0095)), 0.006)
    for aside in (-0.012, 0.004):
        finger = capsule(points, (0.15, aside, 0.02), (0.178, aside * 1.6, 0.022), 0.0065, 0.006)
        solid = join(solid, finger, 0.004)
    long = capsule(points, (0.15, 0.012, 0.022), (0.205, 0.014, 0.058), 0.007, 0.0065)
    return join(solid, long, 0.004)


def guest() -> list[bpy.types.Object]:
    """Somebody who has come from very far, and does not know what a basket is."""
    whole = to_mesh("being", _being, (-0.12, -0.14, -0.02), (0.13, 0.14, 0.42), 0.0056, 640)
    points = points_of(whole)
    x, _, z = points
    pale = np.clip((x - 0.018) / 0.04, 0, 1) * np.clip((0.2 - z) / 0.05, 0, 1)
    spots = np.clip((Noise(31)(points, 0.05, 2) - 0.08) / 0.12, 0, 1) * np.clip(
        (0.02 - x) / 0.04, 0, 1
    )
    colours = blend(blend(BROWN, BELLY, pale), ink("#4e3626"), spots * 0.6)
    parts = [finish(whole, colours)]
    for side in (-1, 1):
        parts += [
            bead((0.0745, side * 0.0505, 0.3305), (0.0215, 0.0245, 0.021), ink("#efe9d6"), 8),
            bead((0.0855, side * 0.0515, 0.3305), (0.0125, 0.0155, 0.0155), ink("#3f78a8"), 7),
            bead((0.0925, side * 0.0515, 0.3305), (0.0072, 0.0092, 0.0095), ink("#0d1016"), 6),
            bead((0.0975, side * 0.0515 + 0.0045, 0.336), (0.0024, 0.0031, 0.0031), PAINT, 4),
            bead((0.0945, side * 0.007, 0.3005), (0.0022, 0.0026, 0.0018), ink("#3a2418"), 3),
        ]
    smile = arc(
        [
            (0.078, -0.03, 0.2875),
            (0.0925, -0.014, 0.2825),
            (0.0955, 0, 0.2815),
            (0.0925, 0.014, 0.2825),
            (0.078, 0.03, 0.2885),
        ],
        8,
    )
    parts.append(tube(smile, 0.0019, ink("#3a2016"), 4))
    arms = []
    for side, name in ((-1, "right"), (1, "left")):
        arm = finish(
            to_mesh("arm", _long_arm, (-0.03, -0.05, -0.06), (0.23, 0.05, 0.09), 0.0045, 180), BROWN
        )
        arm.location = (0.01, side * 0.066, 0.155)
        arms.append(together(f"move_guest-arm-{name}", (0.01, side * 0.066, 0.155), [arm]))
    return [together("move_guest", (0, 0, 0), parts), *arms]


def cloth(name: str, is_open: bool) -> bpy.types.Object:
    """A white sheet. Closed, something breathes under it, and open, somebody looks out."""

    def under(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0, 0.19), (0.112, 0.118, 0.14))
        solid = join(solid, ellipsoid(points, (0.004, 0, 0.345), (0.098, 0.114, 0.066)), 0.07)
        return join(solid, ellipsoid(points, (0, 0, 0.225), (0.15, 0.142, 0.022)), 0.05)

    def sheet(points: Points) -> np.ndarray:
        x, y, z = points
        round_it = np.arctan2(y, x)
        falls = np.clip((0.36 - z) / 0.2, 0, 1)
        folds = 0.008 * falls * np.sin(round_it * 9 + z * 14) + 0.005 * np.sin(round_it * 4 + 1.2)
        solid = np.maximum(under(points) - 0.004 - folds * 0.8, 0.185 - z)
        if not is_open:
            return solid
        window = ellipsoid(points, (0.13, 0, 0.35), (0.12, 0.1, 0.066))
        chest = ellipsoid(points, (0.14, 0, 0.25), (0.1, 0.04, 0.11))
        solid = np.maximum(solid, -(under(points) + 0.004))
        return np.maximum(np.maximum(solid, -window), -chest)

    step, triangles = (0.0065, 620) if is_open else (0.008, 340)
    whole = to_mesh(name, sheet, (-0.2, -0.2, 0.16), (0.2, 0.2, 0.46), step, triangles)
    return finish(whole, LINEN)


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

    top = to_mesh("move_stone", slab, (-1.7, -1.2, -0.1), (1.7, 1.2, 0.9), 0.04, 740)
    under = to_mesh("move_stone-bed", bed, (-2.4, -1.6, -0.8), (2.5, 1.6, 0.35), 0.05, 560)
    return [as_rock(top, 0.35), as_rock(under, 0.75)]


def farm_tractor() -> bpy.types.Object:
    works = Works(6)
    tractor(works, works, ink("#2f63a3"), ink("#e6dfcf"))
    return works.to_object("move_tractor")


new_scene()
export(
    "toys",
    [
        *bike(),
        basket(),
        *guest(),
        cloth("move_cloth-closed", False),
        cloth("move_cloth-open", True),
        together("move_hood", (0, 0, 0), rain_hood(PAINT)),
        *magpie(),
        farm_tractor(),
        *rocking_stone(),
    ],
)
