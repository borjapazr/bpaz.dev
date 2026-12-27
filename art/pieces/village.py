"""The village of Frades: a house, a stable, a shed, a hairdresser's and where to throw a ball.

It is modelled over the ground of the map, in its own coordinates, so it needs `art/build/pieces`.
People, places and names are here because their owners said yes. See `docs/design/world.md`.

Usage: blender --background --python art/pieces/village.py
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix

sys.path.append(str(Path(__file__).parents[1]))
from lib.frades.court import COURT, court
from lib.frades.farm import forge, shed, silo, stable
from lib.frades.house import garden, house
from lib.frades.salon import SIGN, clothes_line, salon
from lib.frades.walls import WINE, writing
from lib.homestead import put
from lib.living import Pose, blonde, cow, patched, person
from lib.piece import export, new_scene
from lib.works import Ground, Works, ink, lamp_material

# Where each thing stands, to the east and to the south
HOUSE, STABLE, SHED, SALON = (44.75, -13.3), (49.4, -14.1), (54.3, -14.3), (59.2, -13.0)
SALON_TURN = -0.04
DARK = ink("#22262b")


class Village:
    """Everything that is built, until it is one mesh."""

    def __init__(self) -> None:
        self.land = Ground(Path(__file__).parents[1] / "build/pieces/ground.glb")
        self.works, self.lit, self.soft = Works(11), Works(12), Works(13)
        self.things: list[bpy.types.Object] = []

    def raise_(
        self, piece, place: tuple[float, float], size: tuple[float, float], turn=0.0
    ) -> float:
        """As high as the ground in front of it, so that no door is in the air."""
        (x, z), (wide, deep) = place, size
        level = 0.02 + max(
            self.land.at(x + a * wide / 2, z + b * deep / 2)
            for a in (-0.6, 0, 0.6)
            for b in (0.2, 1)
        )
        for whole, part in zip((self.works, self.lit, self.soft), piece, strict=False):
            put(whole, part, (x, level, z), turn)
        return level

    def lay(self, build, place: tuple[float, float], up: float = 0, turn: float = 0) -> None:
        """Something that lies on the ground."""
        piece = Works(62)
        build(piece)
        put(self.works, piece, (place[0], self.land.at(*place) + up, place[1]), turn)

    def stand(self, thing, place: tuple[float, float, float], turn: float, size=1.0) -> None:
        x, y, z = place
        thing.matrix_world = (
            Matrix.Translation((x, -z, y)) @ Matrix.Rotation(turn, 4, "Z") @ Matrix.Scale(size, 4)
        )
        self.things.append(thing)

    def write(self, *what: object) -> None:
        self.things.append(writing(*what))

    def pieces(self) -> list[bpy.types.Object]:
        """One mesh, so that all of it is drawn at once, and what is lit at night."""
        self.things.append(self.works.to_object("village"))
        for thing in self.things:
            bpy.context.view_layer.objects.active = thing
            thing.select_set(True)
        bpy.ops.object.join()
        whole = bpy.context.object
        whole.name = "village"
        bpy.context.view_layer.update()
        return [
            whole,
            self.lit.to_object("village-lamps", lamp_material()),
            self.soft.to_object("village-room", lamp_material("lit-room", 0.4)),
        ]


def houses(village: Village) -> None:
    x, z = HOUSE
    level = village.raise_(house(), HOUSE, (4, 2.7))
    village.write("1967", 0.15, ink("#f6f3ea"), (x + 1.58, level + 3.38, z + 1.43))
    yard = Works(61)
    garden(yard)
    put(village.works, yard, (x, level - 0.02, z))

    x, z = SALON
    level = village.raise_(salon(), SALON, (4.6, 3.1), SALON_TURN)
    cos, sin, out = math.cos(SALON_TURN), math.sin(SALON_TURN), 1.55 + 0.064
    # It has no sign of its own in the street: this one is ours
    for text, size, up in (("PELUQUERÍA", 0.105, 0.078), ("María Jesús", 0.185, -0.062)):
        place = (x + SIGN.x * cos + out * sin, level + SIGN.y + up, z - SIGN.x * sin + out * cos)
        village.write(text, size, WINE, place, SALON_TURN)
    hairdresser = person(
        "hairdresser",
        (0.86, 0.85, 0.82),
        (0.035, 0.05, 0.1),
        (0.2, 0.075, 0.03),
        Pose(
            (
                ((-0.175, -0.01, 0.6), (-0.14, -0.06, 0.47)),
                ((0.19, -0.02, 0.68), (0.23, -0.07, 0.87)),
            ),
            coat=0.16,
            long_hair=True,
        ),
    )
    village.stand(hairdresser, (x + 0.98, level + 0.03, z + 1.98), 0.25, 1.06)


def farm(village: Village) -> None:
    land = village.land
    stall = village.raise_(stable(), STABLE, (4.9, 5.0))
    barn = village.raise_(shed(), SHED, (4.3, 4.2))
    # The cement in front of both
    village.works.paving(
        (47.1, -11.55),
        (9.55, 1.75),
        ((stall + barn) / 2, (land.at(49, -9.8) + land.at(55, -9.8)) / 2 + 0.03),
        ink("#a5a298"),
        (1.9, 1.75),
    )
    village.lay(forge, (55.3, -10.95), 0.04, -0.5)
    village.lay(clothes_line, (58.6, -17.0), 0, 1.3)
    village.lay(silo, (50.0, -18.5), 0.02, 0.04)

    x, front = STABLE[0], STABLE[1] + 2.5
    at_the_door = cow("cow-door", patched(5))
    village.stand(at_the_door, (x - 0.55, stall + 0.02, front - 0.35), 0.12, 0.98)
    village.stand(cow("cow-behind", blonde), (x - 1.15, stall + 0.02, front - 1.0), -0.2)
    outside = (46.2, land.at(46.2, -17.6), -17.6)
    village.stand(cow("cow-out", blonde, grazes=True), outside, 1.9, 1.02)

    blue = (0.05, 0.12, 0.32)
    arms = (((-0.17, -0.1, 0.6), (-0.05, -0.27, 0.56)), ((0.17, -0.1, 0.6), (0.06, -0.3, 0.55)))
    welder = person("welder", blue, blue, (0.75, 0.73, 0.7), Pose(arms, kneels=True))
    place, turn = (56.15, land.at(56.15, -10.5) + 0.05, -10.35), math.pi - 0.5
    village.stand(welder, place, turn, 1.02)
    mask = Works(71)
    mask.box((0, 0.7, 0.125), (0.15, 0.2, 0.03), DARK)
    mask.box((0, 0.735, 0.145), (0.1, 0.045, 0.012), ink("#3f7f5a"))
    for side in (-1, 1):
        mask.box((side * 0.085, 0.7, 0.07), (0.02, 0.18, 0.12), DARK)
    put(village.works, mask, place, turn)


new_scene()
frades = Village()
houses(frades)
farm(frades)
court(frades.works, 0.03 + max(frades.land.at(x, z) for x in COURT[:2] for z in COURT[2:]))
export("village", frades.pieces())
