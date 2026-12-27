"""What some films left on the map: people in a hurry, on one leg, and a dinosaur made of box.

Nobody here has a name. Who has seen the films will know, and who has not will see somebody with
a hat who runs. `explorer.glb` and `fighter.glb` are people with joints, as in `mauro.py`. The rest
moves in whole pieces: `castro.glb`, `granary.glb` and `dinoseto.glb`.

Usage: blender --background --python art/pieces/winks.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.homestead import CLAY, GRANITE, put, tiled_roof
from lib.piece import bead, export, finish, new_scene, points_of, rock_material, together
from lib.solid import Noise, Points, capsule, carve, ellipsoid, join, to_mesh
from lib.somebody import (
    NECK,
    SIDES,
    SKIN,
    WHITE,
    arm,
    back_of_hair,
    chest,
    eyes,
    face,
    hem,
    mix,
    neck,
    on_front,
    skin_of_face,
    smile,
    thread,
    trousers,
)
from lib.works import Works, ink, lamp_material

LEATHER, OLD_LEATHER = ink("#6a4526"), ink("#8a6038")
KHAKI, LINEN = ink("#8d7c58"), ink("#cfc09a")
FELT, RIBBON = ink("#6b5238"), ink("#33261a")
BROWN = ink("#4a2f1c")
GOLD = ink("#e8b32a")
BLACK, RED = ink("#1a1a1e"), ink("#c22f26")
BOX = ink("#4f8f3a")


def explorer() -> list[bpy.types.Object]:
    """He never asks how old it is before he takes it."""

    def beard(colours: np.ndarray, places: Points) -> np.ndarray:
        """Of three days."""
        x, y, z = places
        low = np.clip((0.757 - z) / 0.012, 0, 1) * (y < 0.05) * (z > 0.672)
        mouth = np.exp(-((x / 0.03) ** 2) - ((z - 0.736) / 0.012) ** 2)
        return mix(colours, (0.3, 0.17, 0.11), low * (1 - 0.7 * mouth) * 0.8)

    def crown(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0.006, 0.862), (0.086, 0.098, 0.082))
        solid = join(solid, ellipsoid(points, (0, 0.006, 0.84), (0.094, 0.106, 0.03)), 0.02)
        # The dent of who has always had it on
        solid = carve(solid, ellipsoid(points, (0, 0.0, 0.952), (0.02, 0.07, 0.026)), 0.02)
        for side in SIDES:
            solid = carve(
                solid, ellipsoid(points, (side * 0.062, -0.075, 0.93), (0.024, 0.03, 0.03)), 0.02
            )
        return np.maximum(solid, 0.822 - points[2])

    def brim(points: Points) -> np.ndarray:
        x, y, z = points
        # It goes down in front and up at the sides
        bent = (x, y, z - (x / 0.15) ** 2 * 0.02 + (np.clip(-y, 0, 1) / 0.15) ** 2 * 0.02)
        return ellipsoid(bent, (0, 0.0, 0.827), (0.15, 0.168, 0.0105))

    hat = [
        finish(to_mesh("crown", crown, (-0.12, -0.12, 0.8), (0.12, 0.13, 0.96), 0.0055, 700), FELT),
        finish(to_mesh("brim", brim, (-0.17, -0.19, 0.79), (0.17, 0.19, 0.87), 0.0035, 900), FELT),
        thread("ribbon", hem(crown, (0, 0.006), 0.8355, 22), 0.0062, RIBBON, 240),
    ]
    head = [skin_of_face(beard), back_of_hair(BROWN), smile(0.35), *eyes(BROWN, (0.823, 0.823))]

    def shirt(points: Points) -> np.ndarray:
        return np.maximum(chest(points), 0.38 - points[2])

    def jacket(points: Points) -> np.ndarray:
        """Open in front, and shorter than it should be."""
        x, y, z = points
        solid = np.maximum(chest(points) - 0.011, 0.366 - z)
        gap = np.maximum(np.abs(x) - 0.02 - np.clip(0.62 - z, 0, 1) * 0.1, y - 0.02)
        return np.maximum(solid, -np.maximum(gap, -1))

    low, high = (-0.18, -0.13, 0.33), (0.18, 0.13, 0.69)
    strap = [(math.sin(a) * 0.1, 0.6 - (a + 1.05) * 0.1) for a in np.linspace(-0.85, 1.15, 9)]
    bag = Works(5)
    bag.box((0.148, 0.37, 0.02), (0.045, 0.12, 0.13), OLD_LEATHER)
    bag.box((0.156, 0.405, 0.02), (0.045, 0.06, 0.138), LEATHER)
    bag.box((0.181, 0.375, 0.02), (0.008, 0.03, 0.022), GOLD)
    torso = [
        finish(to_mesh("shirt", shirt, low, high, 0.008, 700), LINEN),
        finish(to_mesh("jacket", jacket, low, high, 0.0065, 1500), LEATHER),
        finish(to_mesh("neck", neck, (-0.12, -0.07, 0.55), (0.12, 0.07, 0.68), 0.008, 260), SKIN),
        thread(
            "strap",
            on_front(lambda p: np.minimum(jacket(p), shirt(p) - 0.008), strap, 0.002),
            0.0085,
            OLD_LEATHER,
            200,
        ),
        thread("belt", hem(shirt, (0, 0), 0.388), 0.009, RIBBON, 240),
        bag.to_object("bag"),
    ]
    return [
        together("move_head", NECK, head),
        together("move_hat", (0, 0, 0.83), hat),
        together("move_shirt", (0, 0, 0), torso),
        trousers(KHAKI, LEATHER, RIBBON),
        *arm(-1, LEATHER, LEATHER, 0.007),
        *arm(1, LEATHER, LEATHER, 0.007),
    ]


def torc_of_gold() -> bpy.types.Object:
    """As the ones of the museums: an open ring that gets thicker, with a pear at each end."""
    ring = [
        (math.sin(a) * 0.115, -0.004 * math.cos(a), 0.12 - math.cos(a) * 0.115)
        for a in np.linspace(math.pi + 0.42, math.pi * 3 - 0.42, 25)
    ]

    def torc(points: Points) -> np.ndarray:
        solid = None
        for index, (one, other) in enumerate(pairwise(ring)):
            middle = 1 - abs(index - 11.5) / 12
            thick = 0.0105 + 0.0065 * middle
            piece = capsule(points, one, other, thick)
            solid = piece if solid is None else np.minimum(solid, piece)
        for end in (ring[0], ring[-1]):
            solid = join(solid, ellipsoid(points, end, (0.021, 0.021, 0.026)), 0.008)
        return solid

    gold = to_mesh("torc", torc, (-0.17, -0.05, -0.04), (0.17, 0.05, 0.29), 0.004, 1300)
    return together("move_torc", (0, 0, 0), [finish(gold, GOLD)])


def plinth() -> bpy.types.Object:
    stone = Works(8)
    pale, dark = ink("#a9a294"), ink("#6f695e")
    for low, tall, wide in ((0, 0.12, 0.56), (0.12, 0.5, 0.42), (0.62, 0.1, 0.54)):
        stone.box((0, low + tall / 2, 0), (wide, tall, wide), stone.uneven(pale, 0.06))
    # On each side, a triskele: three arms that turn
    for turn in range(4):
        cos, sin = math.cos(turn * math.pi / 2), math.sin(turn * math.pi / 2)

        def spot(x: float, y: float, cos=cos, sin=sin) -> tuple[float, float, float]:
            return (x * cos + 0.213 * sin, 0.37 + y, -x * sin + 0.213 * cos)

        for limb in range(3):
            line = []
            for step in range(8):
                a = limb / 3 * math.tau + step * 0.42
                far = 0.012 + step * 0.0165
                line.append(spot(math.cos(a) * far, math.sin(a) * far))
            for one, other in pairwise(line):
                stone.beam(one, other, 0.018, 0.018, dark)
    return stone.to_object("move_plinth")


def castro() -> list[bpy.types.Object]:
    """What he has come for, what holds it, and what he should have thought about."""
    noise = Noise(21)

    def boulder(points: Points) -> np.ndarray:
        return ellipsoid(points, (0, 0, 0), (0.4, 0.4, 0.4)) + 0.02 * noise(points, 0.3, 3)

    ball = to_mesh("boulder", boulder, (-0.46,) * 3, (0.46,) * 3, 0.03, 900)
    finish(ball, ink("#8f8a7e"))
    ball.data.materials.clear()
    ball.data.materials.append(rock_material())
    return [torc_of_gold(), plinth(), together("move_boulder", (0, 0, 0), [ball])]


def fighter() -> list[bpy.types.Object]:
    """In white, with a band on his forehead, and a post to stand on."""

    def coat(points: Points) -> np.ndarray:
        x, y, z = points
        solid = np.maximum(chest(points) - 0.008, 0.33 - z)
        solid = join(
            solid, np.maximum(ellipsoid(points, (0, 0, 0.37), (0.125, 0.092, 0.07)), 0.32 - z), 0.03
        )
        opening = np.maximum(np.abs(x + 0.004) - np.clip(z - 0.53, 0, 1) * 0.36, y + 0.03)
        return np.maximum(solid, -np.maximum(opening, 0.52 - z))

    def skin(points: Points) -> np.ndarray:
        return np.maximum(chest(points) - 0.001, 0.5 - points[2])

    low, high = (-0.18, -0.13, 0.3), (0.18, 0.13, 0.69)
    knot = [(0.0, -0.092, 0.405), (0.03, -0.1, 0.36), (0.035, -0.098, 0.31)]
    other = [(0.0, -0.092, 0.405), (-0.022, -0.1, 0.365), (-0.03, -0.098, 0.325)]
    torso = [
        finish(to_mesh("coat", coat, low, high, 0.0065, 1700), WHITE),
        finish(to_mesh("skin", skin, low, high, 0.008, 420), SKIN),
        finish(to_mesh("neck", neck, (-0.12, -0.07, 0.55), (0.12, 0.07, 0.68), 0.008, 260), SKIN),
        thread("belt", hem(coat, (0, 0), 0.405, 22), 0.0105, BLACK, 300),
        thread("knot", knot, 0.009, BLACK, 100),
        thread("knot", other, 0.009, BLACK, 100),
    ]

    def hood(points: Points) -> np.ndarray:
        """Short hair, that goes down to the ears."""
        solid = ellipsoid(points, (0, 0.012, 0.802), (0.0945, 0.099, 0.108))
        window = ellipsoid(points, (0, -0.11, 0.765), (0.08, 0.1, 0.082))
        solid = np.maximum(np.maximum(solid, -window), 0.726 - points[2])
        return solid - 0.003 * np.sin(points[0] * 190 + points[1] * 60)

    band_at = 0.838
    ribbon = hem(lambda p: np.minimum(face(p), hood(p)), (0, 0.004), band_at, 26)
    tails = [
        [(0.0, 0.112, band_at), (0.02, 0.14, band_at - 0.03), (0.03, 0.15, band_at - 0.09)],
        [(0.0, 0.112, band_at), (-0.02, 0.135, band_at - 0.03), (-0.024, 0.14, band_at - 0.075)],
    ]
    head = [
        skin_of_face(),
        finish(to_mesh("hood", hood, (-0.13, -0.14, 0.68), (0.13, 0.14, 0.95), 0.006, 800), BROWN),
        thread("ribbon", ribbon, 0.0085, WHITE, 420),
        bead((0, -0.1, band_at), (0.012, 0.006, 0.009), RED, 6),
        *(thread("tail", tail, 0.0062, WHITE, 90) for tail in tails),
        smile(0.12),
        *eyes(BROWN, (0.8185, 0.8185)),
    ]
    post = Works(9)
    wood = ink("#6d5842")
    post.post((0, -1.7, 0), 1.7, 0.095, wood, 0.082, 9)
    post.post((0, -0.004, 0), 0.008, 0.078, ink("#8b7355"), 0.076, 9)
    for rope in range(3):
        post.post((0, -0.24 + rope * 0.028, 0), 0.026, 0.096, ink("#b79a63"), sides=10)
    return [
        together("move_head", NECK, head),
        together("move_shirt", (0, 0, 0), torso),
        trousers(WHITE, SKIN),
        *arm(-1, WHITE, SKIN, 0.004),
        *arm(1, WHITE, SKIN, 0.004),
        post.to_object("move_post"),
    ]


# How wide, how long and how tall the body of the granary is, and how much its roof rises
WIDE, LONG, TALL, RISE = 1.16, 2.1, 0.94, 0.44
PLANK = ink("#7a4a2c")


def granary_walls(works: Works) -> None:
    """Granite in the corners, and boards with air between them: the corn has to breathe."""
    wide, long, tall, wood = WIDE, LONG, TALL, PLANK
    x, z = wide / 2, long / 2
    works.box((0, 0.05, 0), (wide + 0.16, 0.1, long + 0.16), GRANITE)
    for east in SIDES:
        for south in (-1, 0, 1):
            works.box(
                (east * (x - 0.05), 0.1 + tall / 2, south * (z - 0.05)), (0.12, tall, 0.12), GRANITE
            )
        for half in SIDES:
            for board in range(9):
                at = half * (0.09 + board * (z - 0.2) / 9 + 0.04)
                works.box(
                    (east * (x - 0.05), 0.1 + tall / 2, at),
                    (0.035, tall - 0.04, 0.085),
                    works.uneven(wood, 0.16),
                )
        works.box((east * (x - 0.05), 0.1 + tall - 0.05, 0), (0.1, 0.1, long - 0.02), GRANITE)
    works.box((0, 0.1 + tall / 2, 0), (wide - 0.2, tall - 0.02, long - 0.24), ink("#20150e"))


def granary_front(works: Works, glow: Works) -> None:
    """Both gables. The one of the south has a door and two holes that look like eyes."""
    wide, tall, rise, wood = WIDE, TALL, RISE, PLANK
    x, z = wide / 2, LONG / 2
    for south in SIDES:
        front = south * (z - 0.04)
        works.box((0, 0.1 + tall / 2, front), (wide - 0.1, tall, 0.1), GRANITE)
        works.face(
            [
                (-south * x, 0.1 + tall, front + south * 0.05),
                (south * x, 0.1 + tall, front + south * 0.05),
                (0, 0.1 + tall + rise, front + south * 0.05),
            ],
            GRANITE,
        )
    front = z + 0.012
    works.box((0, 0.42, front), (0.42, 0.6, 0.03), works.uneven(wood, 0.05))
    works.box((0.15, 0.42, front + 0.02), (0.03, 0.05, 0.02), ink("#c9a24a"))
    for side in SIDES:
        works.box((side * 0.31, 0.84, front - 0.003), (0.2, 0.16, 0.02), ink("#1a120c"))
        glow.box((side * 0.31, 0.84, front + 0.006), (0.15, 0.1, 0.02), ink("#ffd34d"))
        # Where the corn comes out, very fast
        works.post((side * 0.31, 0.12, front - 0.1), 0.07, 0.045, ink("#5b5750"), sides=8)


def granary() -> list[bpy.types.Object]:
    """An hórreo like any other, until somebody touches it. It looks to the south."""
    works, glow = Works(31), Works(32)
    wide, long, tall, rise = WIDE, LONG, TALL, RISE
    z = long / 2
    granary_walls(works)
    granary_front(works, glow)
    roof = Works(33)
    tiled_roof(roof, long, wide, 0, rise, CLAY, 0.14, (0.16, 0.3))
    put(works, roof, (0, 0.1 + tall, 0), math.pi / 2)
    for south in SIDES:
        works.post((0, 0.1 + tall + rise + 0.05, south * (z + 0.02)), 0.3, 0.055, GRANITE, 0.015, 4)
    body = together("move_granary", (0, 0, 0), [works.to_object("granary")])
    lights = glow.to_object("move_granary-eyes", lamp_material())

    # A leg: the pillar, its round stone so that no mouse goes up, and two more pieces inside
    def leg(name: str, build) -> bpy.types.Object:
        piece = Works(34)
        build(piece)
        return piece.to_object(name)

    def thigh(w: Works) -> None:
        """From the hip down, as long as one metre: the website says how much it stretches."""
        w.box((0, -0.5, 0), (0.15, 1.0, 0.15), GRANITE)

    def shin(w: Works) -> None:
        w.box((0, -0.5, 0), (0.115, 1.0, 0.115), w.uneven(GRANITE, 0.05))

    def knee(w: Works) -> None:
        w.box((0, 0, 0), (0.21, 0.17, 0.21), ink("#8d877b"))
        w.box((0, 0, 0), (0.26, 0.07, 0.07), ink("#55504a"))

    def foot(w: Works) -> None:
        w.post((0, 0, 0), 0.07, 0.2, GRANITE, 0.17, 10)
        w.post((0, 0.07, 0), 0.08, 0.1, w.uneven(GRANITE, 0.05), 0.08, 8)

    def cap(w: Works) -> None:
        w.post((0, -0.08, 0), 0.08, 0.15, ink("#a39c8e"), 0.24, 12)

    def cob(w: Works) -> None:
        w.post((0, -0.09, 0), 0.18, 0.02, GOLD, 0.034, 8)

    return [
        body,
        lights,
        leg("move_granary-thigh", thigh),
        leg("move_granary-shin", shin),
        leg("move_granary-knee", knee),
        leg("move_granary-foot", foot),
        leg("move_granary-cap", cap),
        leg("move_cob", cob),
    ]


leaves, lumps = Noise(41), Noise(42)


def hedge(points: Points, solid: np.ndarray) -> np.ndarray:
    return solid - 0.034 * leaves(points, 0.07, 2) - 0.014 * lumps(points, 0.3, 2)


def dinosaur_body(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, 0.05, 1.14), (0.46, 0.66, 0.5))
    solid = join(solid, ellipsoid(points, (0, -0.32, 1.42), (0.38, 0.4, 0.44)), 0.2)
    # The neck goes up and forward, and the tail back
    solid = join(solid, capsule(points, (0, -0.42, 1.6), (0, -0.7, 2.05), 0.3, 0.23), 0.18)
    solid = join(solid, capsule(points, (0, 0.5, 1.06), (0, 1.15, 0.84), 0.33, 0.2), 0.2)
    solid = join(solid, capsule(points, (0, 1.15, 0.84), (0, 1.95, 0.72), 0.2, 0.06), 0.08)
    for side in SIDES:
        thigh = ellipsoid(points, (side * 0.33, 0.06, 0.8), (0.2, 0.3, 0.42))
        shin = capsule(points, (side * 0.35, 0.1, 0.55), (side * 0.35, 0.0, 0.14), 0.14, 0.12)
        foot = ellipsoid(points, (side * 0.35, -0.12, 0.08), (0.15, 0.27, 0.1))
        solid = join(solid, join(join(thigh, shin, 0.1), foot, 0.06), 0.1)
        # Those arms
        upper = capsule(points, (side * 0.3, -0.52, 1.36), (side * 0.33, -0.76, 1.24), 0.075, 0.06)
        hand = capsule(points, (side * 0.33, -0.76, 1.24), (side * 0.3, -0.84, 1.34), 0.055, 0.045)
        solid = join(solid, join(upper, hand, 0.03), 0.05)
    solid = np.maximum(solid, 0.02 - points[2])
    return hedge(points, solid)


def dinosaur_skull(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, -0.82, 2.3), (0.27, 0.33, 0.24))
    solid = join(solid, ellipsoid(points, (0, -1.18, 2.24), (0.2, 0.34, 0.15)), 0.12)
    for side in SIDES:
        solid = join(solid, ellipsoid(points, (side * 0.15, -0.95, 2.47), (0.08, 0.13, 0.06)), 0.06)
    solid = np.maximum(solid, 2.14 - points[2] - np.clip(-0.95 - points[1], 0, 1) * 0.02)
    return hedge(points, solid)


def dinosaur_jaw(points: Points) -> np.ndarray:
    solid = ellipsoid(points, (0, -1.08, 2.1), (0.17, 0.36, 0.1))
    solid = join(solid, ellipsoid(points, (0, -0.8, 2.12), (0.19, 0.2, 0.15)), 0.08)
    return hedge(points, np.maximum(solid, points[2] - 2.13))


def paint_box(thing: bpy.types.Object, seed: int) -> bpy.types.Object:
    """Darker where the sun does not get, and new leaves here and there."""
    places = points_of(thing)
    shade = np.clip(0.5 + 0.9 * leaves(places, 0.09, 2), 0, 1)
    fresh = np.clip(Noise(seed)(places, 0.05, 2) * 2.4 - 0.7, 0, 1)
    colours = mix(tuple(v * 0.52 for v in BOX), BOX, shade)
    return finish(thing, mix(colours, ink("#8cc25a"), fresh * 0.7))


def dinoseto() -> list[bpy.types.Object]:
    """The one of Vigo, of box, trimmed once a month. Its neck, its tail and its jaw move."""
    parts = [
        together(
            "move_dinoseto",
            (0, 0, 0),
            [
                paint_box(
                    to_mesh("body", dinosaur_body, (-0.75, -1.1, 0), (0.75, 2.2, 2.45), 0.03, 4600),
                    43,
                )
            ],
        )
    ]
    # Teeth of white stones, and two eyes that somebody put there one night
    teeth, below = [], []
    for side in SIDES:
        for tooth in range(6):
            y = -1.42 + tooth * 0.085
            x = side * (0.075 + 0.075 * (1 - ((y + 1.0) / 0.48) ** 2) ** 0.5)
            teeth.append(bead((x, y, 2.13), (0.018, 0.02, 0.042), WHITE, 5))
            if tooth < 5:
                below.append(bead((x * 0.86, y + 0.035, 2.135), (0.015, 0.017, 0.032), WHITE, 5))
    look = []
    for side in SIDES:
        look.append(bead((side * 0.215, -0.98, 2.4), (0.035, 0.05, 0.05), WHITE, 8))
        look.append(bead((side * 0.24, -1.0, 2.4), (0.014, 0.022, 0.034), BLACK, 7))
    top = paint_box(
        to_mesh("skull", dinosaur_skull, (-0.4, -1.65, 2.0), (0.4, -0.4, 2.65), 0.024, 2100), 44
    )
    under = paint_box(
        to_mesh("jaw", dinosaur_jaw, (-0.3, -1.55, 1.9), (0.3, -0.5, 2.25), 0.024, 700), 45
    )
    parts.append(together("move_dinoseto-head", (0, -0.7, 2.12), [top, *teeth, *look]))
    parts.append(together("move_dinoseto-jaw", (0, -0.72, 2.12), [under, *below]))
    return parts


if __name__ == "__main__":
    for name, build in (
        ("explorer", explorer),
        ("castro", castro),
        ("fighter", fighter),
        ("granary", granary),
        ("dinoseto", dinoseto),
    ):
        new_scene()
        export(name, build())
