"""The granite of the coast: the cave of As Furnas and the boulders of every shore.

Usage: blender --background --python art/pieces/coast.py
"""

import math
import sys
from collections.abc import Callable
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import colour_corners, export, new_scene, rock_material
from lib.solid import Noise, Points, carve, ellipsoid, join, to_mesh

GRANITE = np.array((0.29, 0.275, 0.24))
PALE = np.array((0.42, 0.395, 0.34))
WET = np.array((0.09, 0.09, 0.08))
MOSS = np.array((0.24, 0.33, 0.1))

# Where the cave is on the map, in the coordinates of Three.js, and where its mouth looks
CAVE = (-32.0, 26.6, -1.3)


def smooth(value: np.ndarray, low: float, high: float) -> np.ndarray:
    part = np.clip((value - low) / (high - low), 0, 1)
    return part * part * (3 - 2 * part)


def headland(points: Points) -> np.ndarray:
    """`x` goes along the shore, `y` out to sea and `z` up."""
    x, y, z = points
    broad, fine = Noise(3), Noise(8)
    # Everything is pushed around first, so nothing looks like a ball
    bent = (x + 0.9 * broad(points, 4.5), y + 0.9 * broad((y, z, x), 4.5), z)
    solid = ellipsoid(bent, (-4.2, -1.6, 1.4), (2.6, 3.8, 5.2))
    solid = join(solid, ellipsoid(bent, (4.4, -1.8, 1.5), (2.8, 3.9, 5.3)), 0.8)
    solid = join(solid, ellipsoid(bent, (0.1, -2.6, 5.2), (5.0, 3.5, 1.9)), 1.2)
    solid = join(solid, ellipsoid(bent, (0.3, -6.2, 3.0), (6.4, 3.0, 4.6)), 1.4)
    solid = join(solid, ellipsoid(bent, (-6.4, -0.2, 0.2), (1.8, 2.4, 2.9)), 0.4)
    solid = join(solid, ellipsoid(bent, (6.5, -0.8, 0.4), (1.7, 2.4, 2.8)), 0.4)
    # Beds of stone, and blocks that broke off
    beds = np.sin(z * 2.6 + 2.2 * broad(points, 6) + 0.25 * x)
    solid += 0.13 * beds + 0.34 * broad(points, 2.6) + 0.12 * fine(points, 0.9, 3)
    blocks = np.abs(fine((x * 0.7, y * 0.7, z), 2.4, 1))
    solid += 0.2 * (1 - smooth(blocks, 0.0, 0.16))

    depth = np.clip((2.5 - y) / 8.5, 0, 1)
    middle = 0.35 * np.sin(y * 0.7)
    wide = 2.3 - 1.0 * depth
    tall = 3.1 - 1.2 * depth
    tunnel = np.hypot((x - middle) / wide, (z - 0.6) / tall)
    tunnel = (tunnel - 1) * 1.6 + 0.3 * broad(points, 1.8)
    tunnel = np.maximum(tunnel, -6.4 - y)
    solid = carve(solid, tunnel, 0.35)
    # The roof fell in at the back, as in As Furnas, and light comes through
    well = np.hypot(x + 0.2, (y + 4.6) * 0.8) - 0.95 + 0.2 * broad(points, 1.2)
    solid = carve(solid, np.maximum(well, 0.4 - z), 0.3)
    # The hillfort is next door, on its own terrace
    terrace = np.hypot(x + 7.2, y + 4.7) - 5.9 + 0.3 * broad(points, 2)
    return carve(solid, np.maximum(terrace, 4.0 - z), 0.5)


def boulder(seed: int) -> Callable[[Points], np.ndarray]:
    """A ball cut by a few planes and worn by the sea."""
    random = np.random.default_rng(seed)
    cuts = random.normal(size=(9, 3))
    cuts /= np.linalg.norm(cuts, axis=1)[:, None]
    depths = random.uniform(0.62, 0.88, len(cuts))
    worn = Noise(seed)

    def distance(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0, 0), (1, 1, 1))
        for (a, b, c), depth in zip(cuts, depths, strict=True):
            plane = points[0] * a + points[1] * b + points[2] * c - depth
            solid = -join(-solid, -plane, 0.1)
        return solid + 0.07 * worn(points, 0.8, 3)

    return distance


def paint(thing: bpy.types.Object, sea: float | None, moss: float, light: float = 1) -> None:
    mesh = thing.data
    count = len(mesh.vertices)
    places, normals = np.empty(count * 3), np.empty(count * 3)
    mesh.vertices.foreach_get("co", places)
    mesh.vertices.foreach_get("normal", normals)
    places, normals = places.reshape(-1, 3), normals.reshape(-1, 3)
    spots = Noise(21)(tuple(places.T.astype(np.float32)), 1.7, 3)[:, None]
    colour = GRANITE + (PALE - GRANITE) * smooth(spots, -0.35, 0.45)
    grown = smooth(normals[:, 2], 0.62, 0.86) * smooth(spots[:, 0], -0.45, 0.1) * moss
    if sea is not None:
        grown *= smooth(places[:, 2], sea + 1.6, sea + 3)
        colour = (
            WET
            + (colour - WET)
            * smooth(places[:, 2] + 0.3 * spots[:, 0], sea + 0.15, sea + 1.1)[:, None]
        )
    colour = colour + (MOSS - colour) * grown[:, None]
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.set_sharp_from_angle(angle=math.radians(38))
    colour_corners(mesh, [tuple(row) for row in np.clip(colour * light, 0, 1)])
    mesh.materials.append(rock_material())


def cave() -> bpy.types.Object:
    piece = to_mesh("cave", headland, (-10, -10.5, -2.4), (10.4, 4, 8.6), 0.13, triangles=11000)
    paint(piece, sea=0.05, moss=0.9)
    x, z, turn = CAVE
    piece.matrix_world = Matrix.Translation((x, -z, 0)) @ Matrix.Rotation(turn, 4, "Z")
    # `y` grows out to sea here, and Three.js has `z` in that direction
    piece.data.transform(Matrix.Diagonal((1, -1, 1, 1)))
    piece.data.flip_normals()
    return piece


def boulders() -> list[bpy.types.Object]:
    stones = []
    for index, seed in enumerate((4, 11, 23)):
        stone = to_mesh(f"boulder-{index}", boulder(seed), (-1.3,) * 3, (1.3,) * 3, 0.07, 110)
        # Each one gets its colour on the map, so here it is only light and dark
        paint(stone, sea=None, moss=0, light=2.6)
        stones.append(stone)
    return stones


new_scene()
export("cave", [cave()])
export("boulders", boulders())
