"""Mauro, the brother, in a hoodie and jeans. And what they need to play: a ball and two goalposts.

He has the joints of Borja, in the same places: the website moves both with the same code, see
`apps/web/src/world/scene/figure.ts`. He is modelled standing, with his arms down.

Usage: blender --background --python art/pieces/mauro.py
"""

import itertools
import math
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import (
    Colour,
    Place,
    colour_corners,
    export,
    finish,
    new_scene,
    paint_material,
    points_of,
    together,
)
from lib.solid import Noise, Points, capsule, ellipsoid, join, to_mesh
from lib.somebody import (
    NECK,
    SHOULDER,
    SIDES,
    SKIN,
    WHITE,
    arm,
    eyes,
    mix,
    short_hair,
    skin_of_face,
    smile,
    thread,
)
from lib.wardrobe import RUBBER, hoodie, jeans, sneakers
from lib.works import Works, ink

BRICK, BRICK_DARK = ink("#b8402f"), ink("#8f2f22")
DENIM, DENIM_INSIDE = ink("#5f7fa3"), ink("#a9bdd0")
GRASS, NAVY = ink("#5d7d36"), ink("#23395f")
HAIR = ink("#3a2318")
# Where the ball touches the ground, from its middle. `domain/life/game.ts` has the same number
BALL = 0.085


def tousled(points: Points) -> np.ndarray:
    """Short, and nobody has combed it since the morning."""
    solid = short_hair(points)
    locks = (
        ((-0.05, -0.05, 0.876), (-0.03, -0.098, 0.852)),
        ((-0.012, -0.05, 0.89), (0.012, -0.108, 0.866)),
        ((0.03, -0.045, 0.884), (0.056, -0.092, 0.852)),
        ((-0.03, 0.01, 0.9), (-0.045, -0.02, 0.928)),
        ((0.02, 0.02, 0.902), (0.034, -0.008, 0.932)),
        ((0.0, 0.05, 0.895), (-0.01, 0.075, 0.918)),
    )
    for root, tip in locks:
        solid = join(solid, capsule(points, root, tip, 0.02, 0.006), 0.012)
    return solid


def head() -> bpy.types.Object:
    low, high = (-0.13, -0.14, 0.68), (0.13, 0.14, 0.96)
    parts = [
        skin_of_face(),
        finish(to_mesh("hair", tousled, low, high, 0.0055, 1100), HAIR),
        smile(),
        # One eyebrow up: he has just had an idea
        *eyes(HAIR, (0.824, 0.8315)),
    ]
    return together("move_head", NECK, parts)


def sleeves() -> list[bpy.types.Object]:
    """Long, with the cuffs of the hoodie at the wrists."""
    parts = []
    for side in SIDES:
        upper, lower, hand = arm(side, BRICK, BRICK, 0.0085)
        x = side * SHOULDER[0]
        cuff = thread("cuff", [(x, 0, 0.308), (x, 0, 0.33)], 0.0325, BRICK_DARK, 180)
        name, pivot = lower.name, tuple(lower.location)
        parts += [upper, together(name, pivot, [lower, cuff]), hand]
    return parts


def ball() -> bpy.types.Object:
    """Twelve black pentagons and twenty white hexagons, as the balls of every playground."""
    golden = (1 + math.sqrt(5)) / 2
    points = {
        tuple(sign * axis for sign, axis in zip(signs, place, strict=True))
        for whole in ((0, 1, 3 * golden), (1, 2 + golden, 2 * golden), (golden, 2, golden**3))
        for place in (whole, whole[1:] + whole[:1], whole[2:] + whole[:2])
        for signs in itertools.product((1, -1), repeat=3)
    }
    corners = np.array(sorted({tuple(round(axis, 6) + 0.0 for axis in one) for one in points}))
    corners /= np.linalg.norm(corners[0])
    fives = [
        np.roll((0, one, other * golden), turn)
        for turn in range(3)
        for one in (1, -1)
        for other in (1, -1)
    ]
    sixes = [
        *(np.array(signs) for signs in itertools.product((1, -1), repeat=3)),
        *(
            np.roll((0, one * golden, other / golden), turn)
            for turn in range(3)
            for one in (1, -1)
            for other in (1, -1)
        ),
    ]
    places, colours, faces = [], [], []
    seam, black, white = ink("#8d8c86"), ink("#1d1e22"), ink("#f4f3ee")

    def add(spot: np.ndarray, colour) -> int:
        places.append(tuple(spot / np.linalg.norm(spot) * BALL))
        colours.append(colour)
        return len(places) - 1

    for middle, count, colour in (
        *((one, 5, black) for one in fives),
        *((one, 6, white) for one in sixes),
    ):
        way = middle / np.linalg.norm(middle)
        near = corners[np.argsort(-(corners @ way))[:count]]
        side = np.cross(way, near[0])
        ring = sorted(near, key=lambda at: math.atan2(at @ side, at @ np.cross(side, way)))
        centre = add(way, colour)
        inner = [add(at + (way - at) * 0.13, colour) for at in ring]
        rim = [add(at + (way - at) * 0.1, seam) for at in ring]
        outer = [add(at, seam) for at in ring]
        for index in range(count):
            after = (index + 1) % count
            for loop in (
                (centre, inner[index], inner[after]),
                (inner[index], rim[index], rim[after], inner[after]),
                (rim[index], outer[index], outer[after], rim[after]),
            ):
                a, b, c = (np.array(places[at]) for at in loop[:3])
                outwards = np.cross(b - a, c - a) @ a > 0
                faces.append(loop if outwards else loop[::-1])
    mesh = bpy.data.meshes.new("ball")
    mesh.from_pydata(places, [], faces)
    colour_corners(mesh, colours)
    mesh.materials.append(paint_material())
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    thing = bpy.data.objects.new("ball", mesh)
    bpy.context.scene.collection.objects.link(thing)
    return together("move_ball", (0, 0, 0), [thing])


def slab(points: Points, half: Place, soft: float) -> np.ndarray:
    """A box with its edges worn off, round the origin."""
    over = [np.abs(axis) - (size - soft) for axis, size in zip(points, half, strict=True)]
    outside = np.sqrt(sum(np.maximum(axis, 0) ** 2 for axis in over))
    return outside + np.minimum(np.maximum.reduce(over), 0) - soft


def jumper(name: str, cloth: Colour, ribs: Colour, seed: int) -> bpy.types.Object:
    """A goalpost: somebody was hot, and dropped it on the grass."""
    noise = Noise(seed)
    sleeves = (
        ((0.1, -0.09, 0.05), (0.2, -0.05, 0.034), (0.225, 0.075, 0.026)),
        ((-0.1, -0.09, 0.05), (-0.2, -0.12, 0.034), (-0.15, -0.225, 0.026)),
    )

    def dropped(points: Points) -> np.ndarray:
        x, y, z = points
        waves = noise((x, y, z * 0), 0.09, 2) * 0.02 + 0.007 * np.sin(x * 60 + y * 34)
        solid = slab((x, y, z - 0.036 - waves), (0.125, 0.15, 0.03), 0.024)
        # The bottom fell folded over the rest
        turn, height = 0.42, z - 0.078 - waves
        along, across = x * np.cos(turn) + y * np.sin(turn), y * np.cos(turn) - x * np.sin(turn)
        solid = join(
            solid, slab((along, across - 0.05, height), (0.115, 0.07, 0.026), 0.022), 0.012
        )
        for one, elbow, end in sleeves:
            limb = np.minimum(
                capsule(points, one, elbow, 0.042, 0.034), capsule(points, elbow, end, 0.034, 0.03)
            )
            solid = join(solid, limb + 0.004 * np.sin(x * 130 + y * 90), 0.02)
        hole = ellipsoid(points, (0, -0.125, 0.07), (0.046, 0.034, 0.04))
        return np.maximum(np.maximum(solid, -hole), 0.003 - z)

    low, high = (-0.26, -0.28, -0.01), (0.28, 0.19, 0.16)
    thing = to_mesh("dropped", dropped, low, high, 0.006, 1300)
    x, y, z = points_of(thing)
    ends = [
        np.sqrt(sum((a - b) ** 2 for a, b in zip((x, y, z), way[2], strict=True)))
        for way in sleeves
    ]
    cuffs = np.clip((0.042 - np.minimum(*ends)) / 0.006, 0, 1)
    collar = [
        (0.05 * math.cos(a), -0.125 + 0.038 * math.sin(a), 0.066 + 0.008 * math.sin(a * 2))
        for a in np.linspace(0, math.tau, 15)
    ]
    parts = [finish(thing, mix(cloth, ribs, cuffs)), thread("collar", collar, 0.0095, ribs, 180)]
    return together(name, (0, 0, 0), parts)


def horns() -> bpy.types.Object:
    """Two fingers in the air. They go behind the head of whoever is not looking."""

    def two(points: Points) -> np.ndarray:
        fist = ellipsoid(points, (0, 0, -0.012), (0.03, 0.021, 0.026))
        for side in SIDES:
            finger = capsule(points, (side * 0.011, 0, 0), (side * 0.026, 0, 0.062), 0.0088, 0.0075)
            fist = join(fist, finger, 0.005)
        return fist

    hand = to_mesh("two", two, (-0.05, -0.04, -0.05), (0.05, 0.04, 0.08), 0.004, 420)
    return together("move_horns", (0, 0, 0), [finish(hand, SKIN)])


def hilt() -> bpy.types.Object:
    """A piece of pipe from the shed, with some tape. What comes out of it is light."""
    works = Works(3)
    works.post((0, -0.055, 0), 0.11, 0.0135, ink("#aeb6bb"), sides=10)
    for up in range(4):
        works.post((0, -0.048 + up * 0.014, 0), 0.007, 0.0155, ink("#23262a"), sides=10)
    works.post((0, 0.046, 0), 0.012, 0.0175, ink("#8a9298"), sides=10)
    works.box((0, 0.022, 0.015), (0.008, 0.014, 0.008), ink("#d8463a"))
    return works.to_object("move_hilt")


if __name__ == "__main__":
    new_scene()
    clothes = hoodie(BRICK, BRICK_DARK, WHITE, SKIN)
    below = [*jeans(DENIM, DENIM_INSIDE, GRASS), *sneakers(RUBBER, NAVY, RUBBER)]
    everything = [
        head(),
        together("move_shirt", (0, 0, 0), clothes),
        together("move_body", (0, 0, 0), below),
        *sleeves(),
        ball(),
        jumper("move_jumper-one", NAVY, ink("#152440"), 4),
        jumper("move_jumper-other", ink("#dba93a"), ink("#b07f22"), 9),
        horns(),
        hilt(),
    ]
    export("mauro", everything)
