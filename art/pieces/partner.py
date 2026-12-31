"""Who rides with him: very long hair, a black tee, jeans and white sneakers. And the motorbike.

She has the joints of everybody, see `apps/web/src/world/scene/life/figure.ts`. The motorbike looks
to the east, as everything with wheels, and its wheels turn.

Usage: blender --background --python art/pieces/partner.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.garments import short_sleeves, slender
from lib.haircuts import Cut, strands
from lib.heads import Look, head
from lib.piece import export, finish, new_scene, together, tube
from lib.solid import Noise, Points, capsule, ellipsoid, join, to_mesh
from lib.somebody import ELBOW, SHOULDER, SIDES, arm, thread
from lib.wardrobe import jeans, sneakers
from lib.works import Works, ink

BLACK, BLACK_EDGE = ink("#15171c"), ink("#0b0c10")
DENIM, DENIM_INSIDE = ink("#39557e"), ink("#93a5bb")
WHITE, PALE, OFF_WHITE = ink("#f6f5f1"), ink("#c3c8ce"), ink("#d3d3cd")
SILVER = ink("#d9dde2")
FAIR = (0.86, 0.57, 0.46)

FALLS = Noise(31)


def _very_long(points: Points, skull) -> np.ndarray:
    """Straight, parted at one side, over both shoulders and down to the waist."""
    x, y, z = points
    side = (np.abs(x), y, z)
    cap = ellipsoid(points, (0, 0.016, 0.826), (0.0945, 0.101, 0.11))
    # Behind, as wide as her back
    back = ellipsoid(points, (0, 0.086, 0.6), (0.1, 0.034, 0.21))
    down = capsule(side, (0.066, 0.03, 0.8), (0.084, 0.012, 0.655), 0.034, 0.034)
    # And in front of the shoulders, over the tee
    front = capsule(side, (0.083, -0.006, 0.75), (0.082, -0.07, 0.6), 0.03, 0.034)
    front = join(
        front, capsule(side, (0.079, -0.074, 0.6), (0.07, -0.088, 0.45), 0.031, 0.018), 0.02
    )
    solid = join(join(cap, back, 0.045), join(down, front, 0.045), 0.03)
    # A clear forehead: the hair leaves from the parting to both sides
    window = ellipsoid(points, (0.0, -0.114, 0.786), (0.071, 0.106, 0.11))
    peak = ellipsoid(points, (-0.018, -0.1, 0.862), (0.034, 0.08, 0.044))
    window = join(window, peak, 0.02)
    solid = np.maximum(np.maximum(solid, -window), -skull(points) - 0.006)
    neck = capsule(points, (0, -0.03, 0.72), (0, -0.05, 0.6), 0.046, 0.05)
    solid = np.maximum(solid, -neck)
    # The parting, a bit to her right
    parting = np.exp(-(((x + 0.022) / 0.005) ** 2)) * np.clip((z - 0.86) / 0.04, 0, 1) * (y < 0.06)
    locks = (
        np.sin(np.arctan2(y, x) * 30 + z * 9) * 0.0022
        + 0.004 * np.abs(strands(points, 0.009)) ** 0.7
    )
    ends = np.clip((0.5 - z) / 0.1, 0, 1) * np.abs(FALLS((x * 5, y * 5, z), 0.05, 2)) * 0.02
    return np.maximum(solid - locks + parting * 0.004 + ends, 0.425 - z)


def _light(points: Points) -> np.ndarray:
    """Copper where the sun has been: the lower, the lighter."""
    return 0.2 + 1.4 * strands(points) + np.clip((0.72 - points[2]) / 0.3, 0, 1) * 0.42


VERY_LONG = Cut(
    _very_long, _light, shaved=0.0, triangles=5200, room=((-0.15, -0.14, 0.4), (0.15, 0.15, 0.985))
)

LOOK = Look(
    hair=ink("#43291b"),
    hair_light=ink("#9c6a42"),
    skin=FAIR,
    iris=ink("#6fa889"),
    lips=ink("#d0706c"),
    brows=ink("#8a6446"),
    brow_thick=0.72,
    jaw=0.99,
    temples=0.99,
    long=0.97,
    chin=0.88,
    cheeks=1.1,
    nose=0.92,
    eyes=1.0,
    smile=1.16,
    blush=1.15,
    lashes=1.5,
    cut=VERY_LONG,
)


def freckles(face: bpy.types.Object) -> None:
    """On the nose and the cheeks, and only from near."""
    mesh = face.data
    layer = mesh.color_attributes["Color"]
    dice = Noise(77)
    places = np.array([one.co[:] for one in mesh.vertices])
    x, y, z = places.T
    dots = dice((x, y, z), 0.007, 1) > 0.24
    there = (y < -0.055) & (np.abs(z - 0.772) < 0.03) & (np.abs(x) < 0.066)
    skin = np.array(FAIR)
    for loop in mesh.loops:
        index = loop.vertex_index
        colour = np.array(layer.data[loop.index].color[:3])
        if dots[index] and there[index] and np.abs(colour - skin).max() < 0.14:
            layer.data[loop.index].color = (*(colour * (0.83, 0.74, 0.7)), 1)


def ring_of_nose() -> bpy.types.Object:
    spots = [
        (
            0.0165 + math.cos(a) * 0.0048,
            -0.1035 + math.sin(a) * 0.002,
            0.7625 + math.sin(a) * 0.0052,
        )
        for a in np.linspace(-2.4, 2.0, 9)
    ]
    return thread("ring", spots, 0.0011, ink("#5a5c62"), 90)


def tee() -> list[bpy.types.Object]:
    """Black, loose, out of the jeans."""

    def body(points: Points) -> np.ndarray:
        x, y, z = points
        down = np.clip((0.56 - z) / 0.2, 0, 1)
        fall = np.hypot(x / (0.103 + 0.022 * down), y / (0.078 + 0.016 * down)) - 1
        fall = np.maximum(fall * 0.082, z - 0.56)
        folds = np.abs(FALLS((x, y, z * 0.35), 0.05, 2)) * 0.006 * down
        solid = join(slender(points) - 0.0085, fall, 0.02) + folds
        hole = ellipsoid(points, (0, -0.024, 0.674), (0.049, 0.062, 0.048))
        return np.maximum(np.maximum(solid, 0.352 - z), -hole)

    whole = to_mesh("tee", body, (-0.17, -0.14, 0.32), (0.17, 0.13, 0.7), 0.0065, 1700)

    def neck(points: Points) -> np.ndarray:
        return capsule(points, (0, 0.004, 0.7), (0, 0.004, 0.6), 0.0385, 0.05)

    skin = to_mesh("neck", neck, (-0.07, -0.07, 0.58), (0.07, 0.07, 0.72), 0.007, 300)
    chain = [
        (math.sin(a) * 0.045, -0.05 - math.cos(a) * 0.004, 0.655 - math.cos(a) * 0.021)
        for a in np.linspace(-1.35, 1.35, 13)
    ]
    return [finish(whole, BLACK), finish(skin, FAIR), thread("chain", chain, 0.0011, SILVER, 160)]


def _over_the_wheels(works: Works, axle: float, ends: tuple[float, float], red: tuple) -> None:
    """Two mudguards."""
    back, front = ends
    for x, start, end in ((back, 0.35, 2.7), (front, 0.75, 2.4)):
        count = 9
        arc = [start + (end - start) * step / count for step in range(count + 1)]
        for one, other in pairwise(arc):
            a = (one + other) / 2
            works.box(
                (x + math.cos(a) * 0.345, axle + math.sin(a) * 0.345, 0),
                (0.014, 0.345 * (end - start) / count * 1.12, 0.13),
                red,
                roll=a,
            )


def _pipes(axle: float, front: float, chrome: tuple) -> list[bpy.types.Object]:
    """What is round and shines: both exhausts with their silencer, the fork and the handlebar."""

    def at(x: float, y: float, z: float) -> tuple[float, float, float]:
        return (x, -z, y)

    parts = [tube([at(0.42, 0.835, -0.12), at(0.42, 0.835, 0.12)], 0.016, chrome, 8)]
    black = ink("#1b1d21")
    for side in (-1, 1):
        exhaust = (
            # How far ahead, how high, how far from the middle, and how thick
            (0.2, 0.37, 0.105, 0.023),
            (0.252, 0.31, 0.122, 0.024),
            (0.25, 0.245, 0.136, 0.025),
            (0.2, 0.205, 0.143, 0.026),
            (0.08, 0.194, 0.147, 0.026),
            (-0.26, 0.2, 0.148, 0.027),
            (-0.3, 0.203, 0.148, 0.03),
            (-0.35, 0.208, 0.148, 0.043),
            (-0.6, 0.238, 0.148, 0.047),
            (-0.84, 0.268, 0.148, 0.047),
            (-0.87, 0.272, 0.148, 0.038),
        )
        parts += [
            tube([at(x, y, side * z) for x, y, z, _ in exhaust], [r for *_, r in exhaust], chrome),
            tube(
                [at(-0.866, 0.2715, side * 0.148), at(-0.874, 0.2725, side * 0.148)], 0.028, black
            ),
            tube([at(front, axle, side * 0.0875), at(0.45, 0.78, side * 0.0875)], 0.021, chrome, 8),
            tube(
                [
                    at(0.42, 0.835, side * 0.1),
                    at(0.415, 0.86, side * 0.13),
                    at(0.385, 0.915, side * 0.19),
                    at(0.355, 0.928, side * 0.245),
                ],
                0.013,
                chrome,
                8,
            ),
            tube([at(0.36, 0.928, side * 0.24), at(0.25, 0.91, side * 0.34)], 0.018, black, 8),
        ]
    return parts


def _handlebar(works: Works) -> None:
    """Its lamp with a clock over it, the mirrors, and what is red behind."""
    chrome, black = ink("#cfd5da"), ink("#1b1d21")
    for z in (-1, 1):
        works.beam((0.38, 0.93, z * 0.22), (0.37, 1.04, z * 0.27), 0.01, 0.01, chrome)
        works.ball((0.36, 1.05, z * 0.28), (0.012, 0.035, 0.05), chrome, 8)
    works.ball((0.53, 0.77, 0), (0.085, 0.09, 0.09), black, 12)
    works.ball((0.575, 0.77, 0), (0.05, 0.076, 0.076), ink("#fff3cf"), 12)
    works.ball((0.44, 0.88, 0), (0.035, 0.03, 0.04), black, 8)
    works.box((-0.86, 0.62, 0), (0.05, 0.05, 0.1), ink("#d8261e"))
    works.box((-0.88, 0.5, 0), (0.012, 0.1, 0.16), WHITE)


def motorbike() -> list[bpy.types.Object]:
    """A classic one, red, with its round lamp, room for two and a pipe on each side."""
    red, chrome, black, seat = ink("#b3261e"), ink("#cfd5da"), ink("#1b1d21"), ink("#2a211c")
    rubber, engine = ink("#141518"), ink("#8b9198")
    works, wheel = Works(71), Works(72)
    axle, back, front = 0.31, -0.66, 0.68

    def round_of(far: float, aside: float, count: int = 26):
        return [
            (math.cos(a) * far, math.sin(a) * far, aside)
            for a in (index / count * math.tau for index in range(count))
        ]

    wheel.solid(
        [
            round_of(0.225, 0.05),
            round_of(0.3, 0.055),
            round_of(0.312, 0.02),
            round_of(0.312, -0.02),
            round_of(0.3, -0.055),
            round_of(0.225, -0.05),
        ],
        rubber,
        "none",
    )
    wheel.solid([round_of(0.225, -0.05), round_of(0.225, 0.05)], chrome, "none")
    for spoke in range(12):
        a = spoke / 12 * math.tau
        side = 0.028 if spoke % 2 else -0.028
        tip = (math.cos(a) * 0.226, math.sin(a) * 0.226, 0)
        wheel.beam((0, 0, side), tip, 0.009, 0.009, chrome)
    wheel.solid([round_of(0.05, 0.062, 12), round_of(0.05, -0.062, 12)], engine)
    disc = [round_of(0.12, 0.062, 16), round_of(0.12, 0.068, 16)]
    wheel.solid(disc, chrome)

    # The frame, the engine with its fins and both pipes
    for z in (-0.07, 0.07):
        works.beam((back, axle, z * 1.35), (-0.12, 0.3, z), 0.045, 0.035, black)
        works.beam(
            (back + 0.08, axle + 0.06, z * 1.35), (-0.36, 0.6, z * 1.2), 0.035, 0.035, chrome
        )
        works.beam((-0.12, 0.26, z), (0.3, 0.3, z), 0.035, 0.035, black)
        works.beam((0.3, 0.3, z), (0.44, 0.66, z * 0.4), 0.035, 0.035, black)
        works.beam((0.02, 0.235, z * 2.4), (0.02, 0.235, z * 3.4), 0.03, 0.03, black)
        works.beam((-0.3, 0.3, z * 2), (-0.3, 0.3, z * 3), 0.025, 0.025, black)
    works.box((0.06, 0.31, 0), (0.34, 0.17, 0.2), engine)
    for fin in range(5):
        works.box((0.13, 0.42 + fin * 0.032, 0), (0.2, 0.014, 0.21), engine)
    works.box((0.13, 0.49, 0), (0.15, 0.17, 0.15), black)
    works.box((-0.15, 0.44, 0), (0.2, 0.16, 0.17), red)
    _over_the_wheels(works, axle, (back, front), red)
    _handlebar(works)
    machine = works.to_object("machine")

    def tank(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0.17, 0, 0.69), (0.27, 0.125, 0.115))
        solid = join(solid, ellipsoid(points, (0.02, 0, 0.67), (0.16, 0.085, 0.08)), 0.05)
        knees = ellipsoid(
            (points[0], np.abs(points[1]), points[2]), (0.06, 0.155, 0.67), (0.16, 0.055, 0.1)
        )
        return np.maximum(np.maximum(solid, 0.61 - points[2]), -knees)

    def saddle(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (-0.24, 0, 0.665), (0.24, 0.115, 0.055))
        solid = join(solid, ellipsoid(points, (-0.62, 0, 0.7), (0.26, 0.105, 0.05)), 0.05)
        return np.maximum(solid, 0.625 - points[2])

    parts = [
        machine,
        *_pipes(axle, front, chrome),
        finish(to_mesh("tank", tank, (-0.2, -0.17, 0.55), (0.48, 0.17, 0.84), 0.012, 620), red),
        finish(
            to_mesh("saddle", saddle, (-0.95, -0.16, 0.58), (0.05, 0.16, 0.8), 0.012, 420), seat
        ),
    ]
    return [together("move_moto", (0, 0, 0), parts), wheel.to_object("move_moto-wheel")]


if __name__ == "__main__":
    new_scene()
    face = head(LOOK)
    freckles(face)
    face = together("move_head", (0, 0, 0), [face, ring_of_nose()])
    below = [*jeans(DENIM, DENIM_INSIDE), *sneakers(WHITE, PALE, OFF_WHITE)]
    parts = [
        face,
        together("move_shirt", (0, 0, 0), tee()),
        together("move_body", (0, 0, 0), below),
    ]
    sleeves = short_sleeves(BLACK, BLACK_EDGE, FAIR, 0.0)
    for side in SIDES:
        name, x = "left" if side > 0 else "right", side * SHOULDER[0]
        spare = arm(side, lower=FAIR, hand=FAIR)
        for one in spare[:1]:
            bpy.data.objects.remove(one)
        parts += [
            together(f"move_arm-{name}", (x, 0, SHOULDER[2]), sleeves[f"move_arm-{name}"]),
            together(f"move_forearm-{name}", (x, 0, ELBOW[2]), spare[1:]),
        ]
    export("partner", [*parts, *motorbike()])
