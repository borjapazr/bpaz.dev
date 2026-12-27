"""One of the women who sell grelos by the road, on her stool. Nobody in particular.

Usage: blender --background --python art/pieces/seller.py
"""

import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import bead, export, finish, new_scene, points_of, together
from lib.solid import Noise, Points, capsule, carve, ellipsoid, join, to_mesh

SKIN = np.array((0.8, 0.47, 0.33))
CHEEK = np.array((0.78, 0.27, 0.2))
WOOL = np.array((0.23, 0.05, 0.11))
SKIRT = np.array((0.035, 0.045, 0.075))
SCARF = np.array((0.03, 0.1, 0.3))
FLOWER = np.array((0.75, 0.68, 0.5))
BLUE, PALE = np.array((0.07, 0.15, 0.36)), np.array((0.42, 0.48, 0.58))
GREY = (0.42, 0.41, 0.4)
STOCKING, SHOE = (0.14, 0.09, 0.07), (0.02, 0.016, 0.016)
DARK, LIPS, BUTTON = (0.012, 0.01, 0.01), (0.4, 0.09, 0.07), (0.6, 0.5, 0.35)

# Next to her wheelbarrow, in the coordinates of Three.js, and where she looks
PLACE = (17.65, 4.378, 1.735)
TURN = 4.97
SIDES = (-1, 1)


def mix(first: np.ndarray, second: np.ndarray, part: np.ndarray) -> np.ndarray:
    return first + (second - first) * np.clip(part, 0, 1)[:, None]


def skirt(points: Points) -> np.ndarray:
    x, _, z = points
    solid = ellipsoid(points, (0, 0.03, 0.43), (0.145, 0.125, 0.095))
    for side in SIDES:
        thigh = capsule(points, (side * 0.055, 0, 0.425), (side * 0.06, -0.225, 0.42), 0.074, 0.066)
        fall = capsule(
            points, (side * 0.06, -0.23, 0.41), (side * 0.066, -0.225, 0.15), 0.066, 0.07
        )
        solid = join(join(solid, thigh, 0.05), fall, 0.05)
    # It hangs in folds from the knees down, and it is open at the bottom
    folds = np.sin(x * 95) * np.clip((0.36 - z) / 0.2, 0, 1)
    return np.maximum(solid - 0.006 * folds, 0.125 - z)


def apron(points: Points) -> np.ndarray:
    x, y, z = points
    cloth = np.maximum(skirt(points) - 0.009, np.abs(x) - 0.098)
    # Over the lap and in front of the legs, but not under them
    cloth = np.maximum(cloth, np.minimum(0.415 - z, y + 0.215))
    return np.maximum(np.maximum(cloth, 0.2 - z), y - 0.03)


def torso(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, 0.035, 0.635), (0.112, 0.088, 0.15))
    solid = join(solid, ellipsoid(points, (0, 0.01, 0.53), (0.12, 0.105, 0.09)), 0.06)
    shoulders = capsule(points, (-0.095, 0.035, 0.75), (0.095, 0.035, 0.75), 0.046)
    solid = join(solid, shoulders, 0.05)
    for side in SIDES:
        upper = capsule(
            points, (side * 0.125, 0.03, 0.745), (side * 0.168, -0.005, 0.585), 0.042, 0.038
        )
        lower = capsule(
            points, (side * 0.168, -0.005, 0.585), (side * 0.07, -0.145, 0.515), 0.038, 0.03
        )
        solid = join(join(solid, upper, 0.03), lower, 0.015)
    # Knitted: soft creases where the arms bend
    return solid - 0.004 * Noise(4)(points, 0.06, 2)


def hands(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (-0.028, -0.172, 0.505), (0.034, 0.03, 0.021))
    solid = np.minimum(solid, ellipsoid(points, (0.026, -0.178, 0.522), (0.036, 0.03, 0.02)))
    for side in SIDES:
        wrist = capsule(points, (side * 0.072, -0.142, 0.514), (side * 0.03, -0.17, 0.512), 0.022)
        solid = join(solid, wrist, 0.012)
    return solid


def face(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, -0.01, 0.955), (0.076, 0.082, 0.09))
    solid = join(solid, ellipsoid(points, (0, -0.036, 0.918), (0.058, 0.054, 0.05)), 0.03)
    solid = join(solid, ellipsoid(points, (0, -0.066, 0.888), (0.024, 0.022, 0.018)), 0.02)
    for side in SIDES:
        solid = join(
            solid, ellipsoid(points, (side * 0.036, -0.066, 0.926), (0.022, 0.018, 0.018)), 0.016
        )
    solid = join(solid, ellipsoid(points, (0, -0.096, 0.941), (0.0135, 0.018, 0.017)), 0.014)
    return join(solid, capsule(points, (0, 0, 0.87), (0, 0.02, 0.79), 0.036), 0.02)


def scarf(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, 0.006, 0.966), (0.094, 0.1, 0.106))
    solid = join(solid, ellipsoid(points, (0, 0.062, 0.86), (0.066, 0.034, 0.066)), 0.04)
    jaw = capsule(points, (-0.05, -0.01, 0.885), (0.05, -0.01, 0.885), 0.05)
    solid = join(solid, jaw, 0.04)
    window = ellipsoid(points, (0, -0.115, 0.945), (0.064, 0.085, 0.079))
    solid = carve(solid, window, 0.012)
    solid = join(solid, ellipsoid(points, (0, -0.058, 0.852), (0.022, 0.018, 0.015)), 0.01)
    for side in SIDES:
        end = capsule(points, (0, -0.06, 0.85), (side * 0.036, -0.082, 0.79), 0.009, 0.017)
        solid = join(solid, end, 0.008)
    return solid - 0.003 * np.sin(points[0] * 70 + points[2] * 40)


def checks(points: Points) -> np.ndarray:
    x, y, z = points
    square = 0.034
    # Along the cloth: over the lap first, and then down from the knees
    along = np.where(z > 0.43, y, z)
    odd = (np.floor(x / square + 0.5) + np.floor(along / square)) % 2
    return mix(np.broadcast_to(PALE, (len(x), 3)), BLUE, odd)


def seller() -> list[bpy.types.Object]:
    low, high = (-0.24, -0.36, 0.1), (0.24, 0.2, 1.1)

    def shape(name, distance, triangles, colour, step=0.0085, box=(low, high)):
        thing = to_mesh(name, distance, *box, step, triangles)
        points = points_of(thing)
        return finish(thing, colour(points) if callable(colour) else colour)

    def blush(points: Points) -> np.ndarray:
        x, y, z = points
        near = np.hypot((np.abs(x) - 0.043) / 0.02, (z - 0.924) / 0.018)
        return mix(np.broadcast_to(SKIN, (len(x), 3)), CHEEK, (1.3 - near) * (y < -0.04) * 0.8)

    def flowers(points: Points) -> np.ndarray:
        spots = Noise(31)(points, 0.021, 1)
        return mix(np.broadcast_to(SCARF, (len(spots), 3)), FLOWER, (spots - 0.42) / 0.08)

    def wool(points: Points) -> np.ndarray:
        rows = 0.86 + 0.14 * np.sin(points[2] * 420)
        return WOOL * rows[:, None]

    head = ((-0.12, -0.14, 0.76), (0.12, 0.12, 1.09))
    parts = [
        shape("skirt", skirt, 900, tuple(SKIRT)),
        shape("apron", apron, 2200, checks),
        shape("torso", torso, 1300, wool),
        shape("hands", hands, 420, tuple(SKIN), 0.006, ((-0.12, -0.23, 0.46), (0.12, -0.1, 0.56))),
        shape("face", face, 900, blush, 0.0055, head),
        shape("scarf", scarf, 1900, flowers, 0.0055, head),
        bead((0, -0.055, 1.004), (0.05, 0.03, 0.02), GREY, 6),
        bead((0, -0.0935, 0.912), (0.019, 0.005, 0.0035), LIPS, 6),
    ]
    for side in SIDES:
        parts += [
            bead((side * 0.029, -0.0855, 0.962), (0.0085, 0.006, 0.0095), DARK),
            bead((side * 0.03, -0.0865, 0.98), (0.015, 0.005, 0.0035), GREY, 6),
            bead((side * 0.06, -0.262, 0.028), (0.034, 0.062, 0.028), SHOE),
        ]
        leg = f"leg-{side}"
        parts.append(
            shape(
                leg,
                lambda points, x=side * 0.06: capsule(
                    points, (x, -0.225, 0.2), (x, -0.235, 0.03), 0.031, 0.026
                ),
                90,
                STOCKING,
                0.0085,
                ((side * 0.06 - 0.05, -0.29, 0), (side * 0.06 + 0.05, -0.17, 0.24)),
            )
        )
    parts += [
        bead((0, -0.066 - 0.012 * i, 0.72 - 0.045 * i), (0.009, 0.006, 0.009), BUTTON, 6)
        for i in range(4)
    ]
    thing = together("seller", (0, 0, 0), parts)
    x, y, z = PLACE
    # Blender looks along -Y and Three.js along Z: the same turn does for both
    thing.matrix_world = (
        Matrix.Translation((x, -z, y)) @ Matrix.Rotation(TURN, 4, "Z") @ Matrix.Scale(1.04, 4)
    )
    return [thing]


new_scene()
export("seller", seller())
