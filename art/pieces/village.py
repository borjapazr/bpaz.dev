"""The village of Frades: two houses, a stable, a barn, a hairdresser's and where to throw a ball.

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
from lib.frades.farm import stable
from lib.frades.house import garden, house
from lib.frades.red import red_house
from lib.frades.salon import DEEP as SALON_DEEP
from lib.frades.salon import SIGN, clothes_line, salon
from lib.frades.walls import WINE, writing
from lib.frades.yard import barn, forge, lean_to, silos
from lib.homestead import put
from lib.living import Pose, blonde, cow, patched, person
from lib.piece import export, new_scene
from lib.works import Ground, Works, ink, lamp_material

# Where each thing stands, to the east and to the south
HOUSE, STABLE, RED = (45.4, -12.2), (50.05, -13.5), (56.3, -12.2)
# Behind, up the lane: the barn with its silos, where iron is mended, and the hairdresser's
BARN, SILOS, FORGE = (40.4, -16.2), (36.3, -15.5), (39.0, -12.4)
SALON, SALON_TURN = (38.8, -25.6), -0.12
DARK, CEMENT = ink("#22262b"), ink("#a5a298")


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
    village.raise_(red_house(), RED, (6.6, 2.9))


def hairdressers(village: Village) -> None:
    x, z = SALON
    level = village.raise_(salon(), SALON, (5.0, SALON_DEEP), SALON_TURN)
    cos, sin = math.cos(SALON_TURN), math.sin(SALON_TURN)

    def there(east: float, up: float, south: float) -> tuple[float, float, float]:
        return (x + east * cos + south * sin, level + up, z - east * sin + south * cos)

    # It has no sign of its own in the street: this one is ours
    front = SALON_DEEP / 2
    for text, size, up in (("PELUQUERÍA", 0.105, 0.078), ("María Jesús", 0.185, -0.062)):
        village.write(text, size, WINE, there(SIGN.x, SIGN.y + up, front + 0.064), SALON_TURN)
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
    village.stand(hairdresser, there(1.78, 0.03, front + 0.78), SALON_TURN + 0.1, 1.06)
    # Somebody goes in, with her bag on her arm
    customer = person(
        "customer",
        (0.14, 0.2, 0.28),
        (0.05, 0.045, 0.05),
        (0.62, 0.6, 0.57),
        Pose(
            (
                ((-0.17, -0.02, 0.6), (-0.15, -0.1, 0.5)),
                ((0.17, -0.02, 0.6), (0.13, -0.17, 0.56)),
            ),
            coat=0.2,
            long_hair=True,
        ),
    )
    village.stand(customer, there(0.62, 0.03, front + 0.42), SALON_TURN + math.pi - 0.2, 1.02)
    bag = Works(66)
    bag.box((0.17, 0.42, 0.12), (0.05, 0.13, 0.17), ink("#8a4a34"))
    for end in (0.06, 0.18):
        bag.beam((0.17, 0.48, end), (0.15, 0.58, 0.13), 0.012, 0.012, ink("#6b3827"))
    put(village.works, bag, there(0.62, 0.03, front + 0.42), SALON_TURN + math.pi - 0.2)
    line = Works(63)
    clothes_line(line)
    east, _, south = there(3.4, 0, -0.1)
    put(village.works, line, (east, village.land.at(east, south), south), SALON_TURN)


def farm(village: Village) -> None:
    land = village.land
    stall = village.raise_(stable(), STABLE, (4.9, 5.4))
    x, z = STABLE
    # The cement in front, down to the road
    village.works.paving(
        (x - 2.45, z + 2.72),
        (4.9, 1.9),
        (stall + 0.02, land.at(x, z + 4.6) + 0.03),
        CEMENT,
        (1.2, 0.95),
    )
    village.raise_(barn(), BARN, (4.5, 4.4))
    village.lay(silos, SILOS, 0.02)
    where_iron_is_mended(village)

    front = z + 2.7
    at_the_door = cow("cow-door", patched(5))
    village.stand(at_the_door, (x - 0.55, stall + 0.02, front - 0.35), 0.12, 0.98)
    village.stand(cow("cow-behind", blonde), (x - 1.15, stall + 0.02, front - 1.0), -0.2)
    outside = (46.4, land.at(46.4, -16.3), -16.3)
    village.stand(cow("cow-out", blonde, grazes=True), outside, 1.9, 1.02)


def where_iron_is_mended(village: Village) -> None:
    """A roof, a cow of iron and who makes it, kneeling next to one of its legs."""
    level = village.raise_(lean_to(), FORGE, (2.9, 2.6))
    x, z = FORGE
    ground = Works(64)
    ground.paving((x - 1.45, z - 1.3), (2.9, 2.7), level + 0.005, ink("#8f887a"), (1.45, 1.35))
    put(village.works, ground, (0, 0, 0))
    iron = Works(65)
    forge(iron)
    put(village.works, iron, (x - 0.1, level + 0.01, z + 0.25), math.pi - 0.12)
    blue = (0.05, 0.12, 0.32)
    arms = (((-0.17, -0.1, 0.6), (-0.05, -0.27, 0.56)), ((0.17, -0.1, 0.6), (0.06, -0.3, 0.55)))
    welder = person("welder", blue, blue, (0.75, 0.73, 0.7), Pose(arms, kneels=True))
    place, turn = (x + 0.92, level + 0.01, z + 0.42), -math.pi / 2 - 0.1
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
hairdressers(frades)
farm(frades)
left, right, back, front = COURT
spots = [
    (left + (right - left) * a / 6, back + (front - back) * b / 6)
    for a in range(7)
    for b in range(7)
]
court(frades.works, 0.03 + max(frades.land.at(x, z) for x, z in spots))
export("village", frades.pieces())
