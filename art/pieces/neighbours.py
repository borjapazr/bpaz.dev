"""Who was in the sketch and had not arrived yet: Mr. Mars, and people and things that are busy.

`neighbours.glb` is for the ones who do one thing: the customers of the furancho, who fishes from
the jetty, the scarecrow, the wheel of the mill, the boat of the Sil and the surfers of the Orzán.

Usage: blender --background --python art/pieces/neighbours.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix

sys.path.append(str(Path(__file__).parents[1]))
from lib.frades.walls import writing
from lib.homestead import put
from lib.living import Pose, person
from lib.piece import bead, export, finish, new_scene, together
from lib.solid import Points, ellipsoid, join, to_mesh
from lib.somebody import (
    NECK,
    SKIN,
    arm,
    chest,
    eyes,
    face,
    hem,
    neck,
    skin_of_face,
    smile,
    thread,
    trousers,
)
from lib.works import Works, ink

WHITE, GREY = ink("#eceae3"), ink("#c9c6bc")
MARS, RUST = ink("#d9582f"), ink("#b03f20")
BEARD = ink("#4a3224")
WOOD, OLD_WOOD = ink("#8a6a48"), ink("#5b4530")
STRAW = ink("#d8b765")


# Mr. Mars -----------------------------------------------------------------


def suit(points: Points) -> np.ndarray:
    solid = chest(points) - 0.02
    solid = join(solid, ellipsoid(points, (0, 0.002, 0.4), (0.138, 0.1, 0.06)), 0.03)
    # It is full of air: it folds where it bends
    return np.maximum(solid - 0.003 * np.sin(points[2] * 150), 0.36 - points[2])


def beard(points: Points) -> np.ndarray:
    solid = face(points) - 0.008
    mouth = ellipsoid(points, (0, -0.1, 0.738), (0.036, 0.04, 0.013))
    ears = np.abs(points[0]) - 0.083
    solid = np.maximum(np.maximum(np.maximum(solid, -mouth), ears), points[1] - 0.03)
    edge = 0.752 + np.clip(np.abs(points[0]) - 0.03, 0, 1) * 0.75
    return np.maximum(solid, points[2] - edge) - 0.0016 * np.sin(points[0] * 260)


def short_hair(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, 0.012, 0.802), (0.0955, 0.1, 0.108))
    window = ellipsoid(points, (0, -0.11, 0.77), (0.08, 0.1, 0.088))
    solid = np.maximum(np.maximum(solid, -window), 0.72 - points[2])
    return solid - 0.003 * np.sin(points[0] * 170 + points[1] * 60)


def backpack() -> bpy.types.Object:
    works = Works(3)
    works.box((0, 0.53, -0.145), (0.2, 0.24, 0.1), GREY)
    works.box((0, 0.66, -0.145), (0.17, 0.03, 0.085), WHITE)
    works.box((-0.045, 0.56, -0.2), (0.07, 0.06, 0.02), ink("#3f97a8"))
    for tube in (0.03, 0.07):
        works.post((tube, 0.43, -0.2), 0.16, 0.017, WHITE, sides=7)
    works.beam((0.07, 0.66, -0.15), (0.075, 0.86, -0.15), 0.008, 0.008, GREY)
    works.ball((0.075, 0.87, -0.15), (0.017, 0.017, 0.017), MARS, 6)
    return works.to_object("backpack")


def mr_mars() -> list[bpy.types.Object]:
    """White, with an orange planet on the chest and a beard that needs some room in the helmet."""
    low, high = (-0.2, -0.16, 0.33), (0.2, 0.16, 0.7)

    def ring(shape, middle: tuple[float, float], height: float, thick: float) -> bpy.types.Object:
        return thread("ring", hem(shape, middle, height, 20), thick, MARS, 260)

    torso = [
        finish(to_mesh("suit", suit, low, high, 0.007, 1500), WHITE),
        finish(to_mesh("neck", neck, (-0.12, -0.07, 0.55), (0.12, 0.07, 0.68), 0.009, 160), SKIN),
        thread(
            "collar",
            [
                (0.092 * math.cos(a), 0.092 * math.sin(a), 0.655)
                for a in np.linspace(0, math.tau, 25)
            ],
            0.016,
            GREY,
            420,
        ),
        bead((0, -0.102, 0.545), (0.036, 0.012, 0.036), MARS, 10),
        bead((-0.012, -0.112, 0.555), (0.01, 0.004, 0.01), RUST, 6),
        bead((0.013, -0.112, 0.536), (0.007, 0.004, 0.007), RUST, 6),
        ring(suit, (0, 0), 0.415, 0.009),
        backpack(),
    ]
    head = [
        skin_of_face(),
        finish(
            to_mesh("hair", short_hair, (-0.13, -0.14, 0.68), (0.13, 0.14, 0.95), 0.006, 800),
            BEARD,
        ),
        finish(
            to_mesh("beard", beard, (-0.12, -0.13, 0.66), (0.12, 0.05, 0.82), 0.0055, 700), BEARD
        ),
        smile(1.2),
        *eyes(BEARD),
    ]
    # The glass goes with the head. The website makes it transparent
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=14, radius=1)
    glass = bpy.context.object
    glass.scale, glass.location = (0.142, 0.148, 0.152), (0, 0.004, 0.79)
    bpy.ops.object.transform_apply()
    glass = together("move_glass", NECK, [finish(glass, (1, 1, 1))])

    def cuff(side: int) -> bpy.types.Object:
        x = side * 0.128
        return thread("cuff", [(x, 0, 0.318), (x, 0, 0.33)], 0.034, MARS, 160)

    def knee(side: int) -> bpy.types.Object:
        x = side * 0.056
        spots = [
            (x + 0.047 * math.cos(a), 0.047 * math.sin(a), 0.17) for a in np.linspace(0, 6.28, 15)
        ]
        return thread("knee", spots, 0.008, MARS, 180)

    legs = trousers(WHITE, GREY, MARS)
    legs = together("move_body", (0, 0, 0), [legs, knee(-1), knee(1)])
    arms = []
    for side in (-1, 1):
        upper, lower, hand = arm(side, WHITE, WHITE, 0.012)
        name, pivot = lower.name, lower.matrix_world.translation.copy()
        lower = together(name, (pivot.x, pivot.y, pivot.z), [lower, cuff(side)])
        finish_glove(hand)
        arms += [upper, lower, hand]
    return [
        together("move_head", NECK, head),
        glass,
        together("move_shirt", (0, 0, 0), torso),
        legs,
        *arms,
    ]


def finish_glove(hand: bpy.types.Object) -> None:
    """The same fingers, inside a glove."""
    layer = hand.data.color_attributes["Color"]
    for corner in layer.data:
        corner.color = (*GREY, 1)


# People who are busy --------------------------------------------------------


class Busy:
    """What does not move is only one mesh."""

    def __init__(self) -> None:
        self.works = Works(31)
        self.things: list[bpy.types.Object] = []

    def stand(self, thing, place: tuple[float, float, float], turn: float, size=1.0) -> None:
        x, y, z = place
        thing.matrix_world = (
            Matrix.Translation((x, -z, y)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(size, 4)
        )
        # Here and not later: what makes a piece light measures it whole, and this one is the map
        bpy.context.view_layer.objects.active = thing
        lighter = thing.modifiers.new("lighter", "DECIMATE")
        lighter.ratio = 0.24
        bpy.ops.object.modifier_apply(modifier=lighter.name)
        self.things.append(thing)

    def whole(self) -> bpy.types.Object:
        self.things.append(self.works.to_object("busy"))
        bpy.context.view_layer.update()
        return together("move_busy", (0, 0, 0), self.things)


# The floor of the furancho, and how it is turned
FURANCHO, FLOOR, FURANCHO_TURN = (-8.5, 26.9), 1.89, -0.3
SEAT = 0.345


def at_furancho(east: float, up: float, south: float) -> tuple[float, float, float]:
    cos, sin = math.cos(FURANCHO_TURN), math.sin(FURANCHO_TURN)
    x, z = FURANCHO
    return (x + east * cos + south * sin, FLOOR + up, z - east * sin + south * cos)


def sitting(
    name: str, top, trousers_, hair, toasts: bool, long_hair: bool = False
) -> tuple[bpy.types.Object, tuple[float, float, float]]:
    """At a table. Who toasts has the cup in the air, and the others have it in front."""
    right = (
        ((0.17, -0.12, 0.66), (0.1, -0.3, 0.86))
        if toasts
        else ((0.17, -0.1, 0.6), (0.09, -0.27, 0.68))
    )
    pose = Pose(
        (((-0.17, -0.1, 0.6), (-0.07, -0.27, 0.68)), right),
        legs=(
            ((-0.065, -0.2, 0.47), (-0.065, -0.2, 0.17)),
            ((0.065, -0.2, 0.47), (0.065, -0.2, 0.17)),
        ),
        long_hair=long_hair,
    )
    return person(name, top, trousers_, hair, pose), right[1]


def customers(busy: Busy) -> None:
    grey, dark = (0.55, 0.53, 0.5), (0.05, 0.035, 0.025)
    navy, brown, denim = (0.03, 0.05, 0.12), (0.12, 0.06, 0.03), (0.06, 0.1, 0.2)
    size = 1.04
    for name, top, hair, table, is_north, toasts, long_hair in (
        ("one", (0.36, 0.05, 0.05), dark, -1.72, False, True, False),
        ("two", (0.75, 0.72, 0.64), grey, -1.42, True, True, False),
        ("three", (0.1, 0.22, 0.14), (0.3, 0.14, 0.05), -0.38, False, False, True),
        ("four", (0.08, 0.16, 0.36), grey, -0.1, True, False, False),
    ):
        who, hand = sitting(name, top, (navy, brown, denim)[len(name) % 3], hair, toasts, long_hair)
        south, turn = (2.19, 0.0) if is_north else (3.31, math.pi)
        x, y, z = at_furancho(table, SEAT - 0.425 * size, south)
        busy.stand(who, (x, y, z), FURANCHO_TURN + turn, size)
        # A white bowl for the wine, as it has to be
        cup = Works(32)
        cup.post((0, -0.02, 0), 0.05, 0.026, ink("#f4f1e8"), 0.046, 10)
        cup.ring((0, 0.022, 0), 0, 0.04, ink("#5a1230"), each=0.03)
        east, back, up = hand
        place = Works(33)
        put(place, cup, (east * size - 0.02, up * size + 0.03, -back * size + 0.02))
        put(busy.works, place, (x, y, z), FURANCHO_TURN + turn)


def menu(busy: Busy) -> None:
    """Four things, and none of them has a photo. It leans on the board that was already there."""
    x, y, z = at_furancho(0.99, 0.44, 2.36)
    turn, tilt = FURANCHO_TURN + 0.12, -0.12
    busy.works.box((x, y, z), (0.62, 0.76, 0.05), ink("#3a2b20"), turn, tilt=tilt)
    front = Works(34)
    front.box((0, 0, 0.022), (0.54, 0.68, 0.02), ink("#22302c"), tilt=tilt)
    put(busy.works, front, (x, y, z), turn)
    for line, dish in enumerate(("Tortilla", "Raxo", "Zorza", "Empanada")):
        # What is higher is farther: the board leans on the door
        up = 0.225 - line * 0.15
        out = 0.036 + tilt * up
        place = (x + out * math.sin(turn), y + up, z + out * math.cos(turn))
        busy.things.append(writing(dish, 0.105, ink("#f3eedd"), place, turn))


def who_fishes(busy: Busy) -> None:
    """On the jetty, with his feet over the water and no hurry. He looks to the east."""
    level, x, z = 0.665, -38.72, 12.9
    pose = Pose(
        (
            ((-0.16, -0.1, 0.6), (-0.03, -0.25, 0.6)),
            ((0.16, -0.12, 0.6), (0.03, -0.2, 0.55)),
        ),
        legs=(
            ((-0.065, -0.2, 0.46), (-0.07, -0.2, 0.14)),
            ((0.065, -0.2, 0.46), (0.07, -0.17, 0.13)),
        ),
    )
    yellow, navy, grey = (0.62, 0.42, 0.06), (0.05, 0.07, 0.12), (0.5, 0.48, 0.45)
    who = person("who-fishes", yellow, navy, grey, pose)
    busy.stand(who, (x, level - 0.4, z), math.pi / 2 + 0.1, 1.06)
    works, wool = busy.works, ink("#27405c")
    works.ball((x, level + 0.625, z), (0.102, 0.082, 0.099), wool, 9)
    works.post((x, level + 0.59, z), 0.05, 0.106, ink("#1d3148"), 0.104, 14)
    hands, tip = (x + 0.24, level + 0.21, z), (x + 2.1, level + 1.3, z - 0.25)
    works.beam(hands, tip, 0.014, 0.014, ink("#7a5a34"))
    float_ = (tip[0] + 0.12, 0.0, tip[2] - 0.03)
    works.beam(tip, float_, 0.0045, 0.0045, ink("#e9efef"))
    works.ball(float_, (0.03, 0.04, 0.03), ink("#d8463a"), 6)
    works.post((x - 0.14, level, z + 0.42), 0.2, 0.085, ink("#2f6fa8"), 0.11, 12)
    works.ring((x - 0.14, level + 0.17, z + 0.42), 0, 0.1, ink("#5f97a6"), each=0.06)


def scarecrow(busy: Busy) -> None:
    """In the orchard, with a jacket that somebody wore to a wedding."""
    works, x, y, z = busy.works, 46.02, 4.62, -3.33
    works.post((x, y, z), 1.12, 0.03, WOOD, 0.025)
    works.beam((x - 0.52, y + 0.86, z), (x + 0.52, y + 0.92, z), 0.035, 0.035, WOOD)
    jacket = ink("#6a3f54")
    rings = [
        [
            (x + math.cos(a) * wide, y + up, z + math.sin(a) * deep)
            for a in (step / 10 * math.tau for step in range(10))
        ]
        for up, wide, deep in (
            (0.36, 0.23, 0.15),
            (0.6, 0.17, 0.11),
            (0.9, 0.16, 0.09),
            (0.96, 0.06, 0.05),
        )
    ]
    works.solid(rings[::-1], jacket)
    for side, low in ((-1, 0.8), (1, 0.86)):
        works.beam(
            (x + side * 0.1, y + 0.89, z), (x + side * 0.44, y + low + 0.02, z), 0.12, 0.13, jacket
        )
        for blade in range(7):
            spread = (blade - 3) * 0.035
            works.beam(
                (x + side * 0.43, y + low + 0.03, z),
                (x + side * 0.57, y + low - 0.02 + spread, z + spread * 0.7),
                0.012,
                0.012,
                works.uneven(STRAW, 0.2),
            )
    works.box((x, y + 0.7, z + 0.105), (0.03, 0.3, 0.02), ink("#c9a24a"), tilt=-0.12)
    works.ball((x, y + 1.08, z), (0.12, 0.13, 0.12), ink("#d9c39a"), 8)
    for side in (-1, 1):
        works.ball((x + side * 0.042, y + 1.1, z + 0.108), (0.013, 0.015, 0.008), ink("#1c1714"), 5)
    for part in range(5):
        a, b = (-0.05 + value * 0.02 for value in (part, part + 1))
        works.beam(
            (x + a, y + 1.03 + a * a * 6, z + 0.114),
            (x + b, y + 1.03 + b * b * 6, z + 0.114),
            0.007,
            0.007,
            ink("#5a2a1c"),
        )
    works.post((x, y + 1.155, z), 0.018, 0.25, STRAW, 0.235, 14)
    works.post((x, y + 1.17, z), 0.12, 0.125, STRAW, 0.1, 12)
    works.post((x, y + 1.175, z), 0.03, 0.128, ink("#8a2f2a"), 0.124, 12)


# The wheel of the mill turns round this point
WHEEL = (52.2, 5.0, 9.3)


def wheel_of_the_mill() -> bpy.types.Object:
    works, far = Works(41), 0.92
    for side in (-0.17, 0.17):
        spots = [
            (math.cos(a) * far, math.sin(a) * far, side)
            for a in (step / 24 * math.tau for step in range(25))
        ]
        for one, other in pairwise(spots):
            works.beam(one, other, 0.05, 0.1, works.uneven(OLD_WOOD, 0.1))
        for spoke in range(4):
            a = spoke / 4 * math.pi
            x, y = math.cos(a) * far, math.sin(a) * far
            works.beam((-x, -y, side), (x, y, side), 0.045, 0.06, works.uneven(OLD_WOOD, 0.1))
    for paddle in range(12):
        a = paddle / 12 * math.tau
        middle = (math.cos(a) * far, math.sin(a) * far, 0)
        works.box(middle, (0.3, 0.035, 0.42), works.uneven(ink("#6d5238"), 0.12), roll=a)
    axle = [
        [(math.cos(a) * 0.06, math.sin(a) * 0.06, z) for a in (s / 8 * math.tau for s in range(8))]
        for z in (0.46, -1.9)
    ]
    works.solid(axle, ink("#4a3826"))
    return works.to_object("move_wheel")


def bed_of_the_wheel(busy: Busy) -> None:
    """Two stone piers that hold the axle, one on the bank and the other in the river."""
    x, y, z = WHEEL
    for south, wide in ((z - 0.42, 0.42), (z + 0.4, 0.36)):
        busy.works.box((x, y - 0.58, south), (wide, 1.0, 0.24), ink("#a39b89"))
        busy.works.box((x, y - 0.05, south), (wide + 0.06, 0.1, 0.28), ink("#b9b2a1"))


def boat_of_the_sil() -> bpy.types.Object:
    """Two hulls, a cabin of glass and six people on the roof. It sails to the east."""
    works = Works(42)
    white, blue = ink("#f4f6f5"), ink("#1f5f9a")
    for side in (-0.34, 0.34):
        for colour, low, high, half in ((blue, -0.12, 0.05, 0.13), (white, 0.05, 0.2, 0.15)):
            outline = [
                (-0.95, -half),
                (-0.95, half),
                (0.55, half),
                (0.84, half * 0.55),
                (1.02, 0),
                (0.84, -half * 0.55),
                (0.55, -half),
            ]
            works.solid(
                [
                    [(x * (0.96 if level == low else 1), level, side + z) for x, z in outline]
                    for level in (low, high)
                ],
                colour,
            )
    works.box((-0.06, 0.215, 0), (1.62, 0.05, 0.98), ink("#d9d2c0"))
    works.box((-0.12, 0.39, 0), (1.2, 0.3, 0.84), ink("#2a4a58"))
    for post in range(6):
        for side in (-0.425, 0.425):
            works.box((-0.7 + post * 0.232, 0.39, side), (0.035, 0.3, 0.02), white)
    works.box((-0.14, 0.56, 0), (1.34, 0.045, 0.96), white)
    works.box((0.5, 0.36, 0), (0.05, 0.3, 0.8), ink("#3d6474"), roll=0.4)
    for side in (-0.45, 0.45):
        works.beam((-0.78, 0.74, side), (0.48, 0.74, side), 0.016, 0.016, ink("#c3cacf"))
        for post in range(6):
            works.beam(
                (-0.76 + post * 0.24, 0.58, side),
                (-0.76 + post * 0.24, 0.74, side),
                0.012,
                0.012,
                ink("#c3cacf"),
            )
    shirts = (ink("#b5493a"), ink("#3f6f8f"), ink("#d9b04a"), ink("#5f7f4a"))
    for seat in range(6):
        x, z = -0.62 + seat * 0.19, 0.22 if seat % 2 else -0.22
        works.post((x, 0.58, z), 0.12, 0.05, shirts[seat % 4], 0.04, 7)
        works.ball((x, 0.755, z), (0.036, 0.042, 0.036), ink("#d9a98a"), 6)
        works.ball((x - 0.008, 0.772, z), (0.038, 0.034, 0.039), ink("#3a2a20"), 6)
    works.beam((-0.92, 0.24, 0), (-0.94, 0.62, 0), 0.014, 0.014, ink("#c3cacf"))
    works.box((-1.02, 0.55, 0), (0.17, 0.11, 0.008), ink("#3f8fd0"))
    works.box((-1.02, 0.55, 0), (0.172, 0.035, 0.012), white, roll=0.55)
    return works.to_object("move_sil")


def surfer() -> bpy.types.Object:
    """On a wave of the Orzán, with his arms wide open. He goes to the east."""
    pose = Pose(
        (((-0.23, 0.02, 0.72), (-0.37, 0.0, 0.78)), ((0.23, -0.06, 0.7), (0.36, -0.12, 0.76))),
        legs=(((-0.15, -0.1, 0.27), (-0.2, 0.0, 0.09)), ((0.15, -0.1, 0.27), (0.21, 0.0, 0.09))),
    )
    black = (0.018, 0.022, 0.03)
    who = person("who-surfs", black, black, (0.32, 0.2, 0.08), pose)
    board = Works(43)
    outline = [
        (math.cos(a) * 0.62, math.sin(a) * 0.155 * (1 - 0.25 * math.cos(a)))
        for a in (step / 20 * math.tau for step in range(20))
    ]
    white, stripe = ink("#f4f1e6"), ink("#f2c230")
    board.solid(
        [
            [(x * wide, up + max(0, x) ** 3 * 0.35, z * wide) for x, z in outline]
            for up, wide in ((0.055, 0.96), (0.03, 1), (0.0, 0.9))
        ],
        white,
    )
    board.beam((-0.55, 0.06, 0), (0.42, 0.075, 0), 0.05, 0.008, stripe)
    deck = board.to_object("board")
    return together("move_surfer", (0, 0, 0), [who, deck])


new_scene()
export("mr-mars", mr_mars())
new_scene()
crowd = Busy()
customers(crowd)
menu(crowd)
who_fishes(crowd)
scarecrow(crowd)
bed_of_the_wheel(crowd)
export("neighbours", [crowd.whole(), wheel_of_the_mill(), boat_of_the_sil(), surfer()])
