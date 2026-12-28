"""The headquarters of Inditex in Arteixo, as they are seen from the air: where Borja works.

The plan is the real one, building by building. Every building is built round its own origin and put
in its place: `x` goes along the road, to the north east, and `z` towards it.

Usage: blender --background --python art/pieces/inditex.py
"""

import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix

sys.path.append(str(Path(__file__).parents[1]))
import itertools

from lib.arteixo.facades import (
    DARK,
    PALE,
    SHADE,
    STEEL,
    WHITE,
    band,
    canopy,
    courtyard,
    curtain,
    doors,
    lid,
    lobby,
    louvres,
    machines,
    pane,
    panels,
    rounded,
)
from lib.arteixo.logo import wordmark
from lib.homestead import put
from lib.piece import PIECES, Colour, export, finish, new_scene, together
from lib.works import Works, ink, lamp_material

# The corner of the campus that everything is measured from, and how the road turns it
WHERE, FLOOR, TURN = (-15.5, -35.0), 3.39, -1.08
ALONG, UP = 0.76, 0.9
GRANITE, GRANITE_DARK = ink("#8f918d"), ink("#7b7d79")
LAWN, HEDGE = ink("#6d9845"), ink("#4c7a38")


class Campus:
    def __init__(self) -> None:
        self.works, self.lit = Works(81), Works(82)
        self.things: list[bpy.types.Object] = []
        bpy.ops.import_scene.gltf(filepath=str(PIECES / "foliage.glb"))
        self.crowns = {thing.name: thing for thing in bpy.context.selected_objects}

    def at(self, x: float, z: float, up: float = 0.0) -> tuple[float, float, float]:
        """From the plan to the map."""
        east, south = x * ALONG, z * ALONG
        cos, sin = math.cos(TURN), math.sin(TURN)
        return (
            WHERE[0] + east * cos + south * sin,
            FLOOR + up,
            WHERE[1] - east * sin + south * cos,
        )

    def raise_(self, piece: tuple[Works, Works], x: float, z: float, turn: float = 0.0) -> None:
        for whole, part in zip((self.works, self.lit), piece, strict=True):
            put(whole, part, self.at(x, z), TURN + turn)

    def sign(self, tall: float, colour, x: float, z: float, up: float, deep: float = 0.02) -> None:
        self.things.append(wordmark(tall, colour, self.at(x, z, up), TURN, deep))

    def tree(self, x: float, z: float, size: float, seed: int, name: str = "crown") -> None:
        """A trunk, and one of the crowns of the woods of the map."""
        east, up, south = self.at(x, z)
        self.works.beam(
            (east, up, south),
            (east + 0.02, up + size * 0.62, south),
            0.05 * size,
            0.05 * size,
            ink("#6a553d"),
        )
        crown = self.crowns[name].copy()
        crown.data = crown.data.copy()
        bpy.context.collection.objects.link(crown)
        tint = 1 + ((seed * 37) % 13 - 6) * 0.018
        spots = [vertex.co for vertex in crown.data.vertices]
        low = [min(spot[axis] for spot in spots) for axis in range(3)]
        high = [max(spot[axis] for spot in spots) for axis in range(3)]
        wide = size * 0.86 / max(high[0] - low[0], high[1] - low[1])
        crown.matrix_world = (
            Matrix.Translation((east, -south, up + size * 0.98))
            @ Matrix.Rotation(seed * 1.7, 4, "Z")
            @ Matrix.Diagonal((wide, wide, size * 0.95 / (high[2] - low[2]), 1))
            @ Matrix.Translation(tuple(-(a + b) / 2 for a, b in zip(low, high, strict=True)))
        )
        crown.data.materials.clear()
        for layer in list(crown.data.color_attributes):
            crown.data.color_attributes.remove(layer)
        leaves = [
            (
                0.12 * tint * (0.7 + 0.5 * (spot[2] - low[2]) / (high[2] - low[2])),
                0.27 * tint * (0.7 + 0.5 * (spot[2] - low[2]) / (high[2] - low[2])),
                0.055,
            )
            for spot in spots
        ]
        finish(crown, leaves)
        for polygon in crown.data.polygons:
            polygon.use_smooth = False
        self.things.append(crown)

    def pieces(self) -> list[bpy.types.Object]:
        for thing in self.crowns.values():
            bpy.data.objects.remove(thing)
        self.things.insert(0, self.works.to_object("inditex"))
        bpy.context.view_layer.update()
        whole = together("inditex", (0, 0, 0), self.things)
        return [whole, self.lit.to_object("inditex-lights", lamp_material())]


# The building of Zara: five white bands that go round the corners, and all the glass between them


def zara() -> tuple[Works, Works]:
    w, lit = Works(83), Works(84)
    wide, deep, tall, floors = 18.4 * ALONG, 5.4 * ALONG, 2.75 * UP, 5
    each = tall / floors
    glass, inner, outer = (
        rounded(wide - cut, deep - cut, 0.5 - cut / 3) for cut in (0.3, 0.22, 0.0)
    )
    yards = [(-3.5, 1.7, 1.15), (3.0, 1.7, 1.15)]
    hall = (3.6, 2.5)
    for floor in range(floors):
        low, high = floor * each, (floor + 1) * each
        gaps = [(hall[0] - hall[1] / 2, hall[0] + hall[1] / 2)] if floor < 2 else []
        curtain(w, lit, glass, low - 0.01, high - 0.08, 0.3, gaps)
        band(w, inner, outer, high - 0.17, high + (0.03 if floor == floors - 1 else 0))
    # Mullions, thin and dark, only where the light would show them
    for column in range(int(wide / 0.6)):
        x = -wide / 2 + 0.75 + column * 0.6
        if x > wide / 2 - 0.7:
            break
        for south in (-1, 1):
            if south > 0 and abs(x - hall[0]) < hall[1] / 2 + 0.05:
                continue
            w.box(
                (x, tall / 2, south * (deep / 2 - 0.145)),
                (0.022, tall - 0.1, 0.03),
                DARK,
                ends="none",
            )
    lid(w, outer, tall + 0.03, ink("#eef0ee"), yards)
    for x, across, far in yards:
        courtyard(w, lit, x, across, far, tall + 0.03, floors)
    lobby(w, lit, hall[0], deep / 2 - 0.15, hall[1], 1.35, each * 2 - 0.12)
    doors(w, hall[0], deep / 2 - 0.13, 0.7, 0.46)
    canopy(w, lit, hall[0], deep / 2 - 0.05, 2.9, each * 2 - 0.08, 0.62)
    for x, columns in ((-0.25, 6), (5.6, 5)):
        machines(w, x, 0, tall + 0.03, columns, 4)
    for x, z, columns, rows in (
        (-5.7, 0, 3, 6),
        (-1.95, 1.25, 2, 1),
        (-1.95, -1.25, 2, 1),
        (1.3, 1.25, 2, 1),
        (1.3, -1.25, 2, 1),
    ):
        panels(w, x, z, tall + 0.03, columns, rows)
    return w, lit


# The one of Zara.com: a white grid, as deep as an arm -------------------------------------------


def zara_com() -> tuple[Works, Works]:
    w, lit = Works(85), Works(86)
    wide, deep, tall, floors = 7.6 * ALONG, 5.8 * ALONG, 2.7 * UP, 5
    each, back = tall / floors, 0.12
    hall = (0.86, 1.85)
    loop = [
        (wide / 2 - back, deep / 2 - back),
        (wide / 2 - back, -deep / 2 + back),
        (-wide / 2 + back, -deep / 2 + back),
        (-wide / 2 + back, deep / 2 - back),
    ]
    for floor in range(floors):
        gaps = [(hall[0] - hall[1] / 2, hall[0] + hall[1] / 2)] if floor == 0 else []
        curtain(w, lit, loop, floor * each - 0.01, (floor + 1) * each + 0.01, 0.31, gaps)
        thick = 0.13 if floor == floors - 1 else 0.07
        for south in (-1, 1):
            w.box(
                (0, (floor + 1) * each - 0.02, south * (deep / 2 - back / 2)),
                (wide, thick, back),
                WHITE,
            )
        for east in (-1, 1):
            w.box(
                (east * (wide / 2 - back / 2), (floor + 1) * each - 0.02, 0),
                (back, thick, deep - back * 2),
                WHITE,
            )
    for south in (-1, 1):
        count = 18
        for column in range(count + 1):
            x = -wide / 2 + 0.03 + column * (wide - 0.06) / count
            low = each if south > 0 and abs(x - hall[0]) < hall[1] / 2 - 0.02 else 0
            w.box(
                (x, (tall + low) / 2, south * (deep / 2 - back / 2)),
                (0.05, tall - low, back),
                WHITE,
                ends="none",
            )
    for east in (-1, 1):
        count = 13
        for column in range(1, count):
            z = -deep / 2 + column * deep / count
            w.box(
                (east * (wide / 2 - back / 2), tall / 2, z), (back, tall, 0.05), WHITE, ends="none"
            )
    lid(
        w,
        [
            (wide / 2, deep / 2),
            (wide / 2, -deep / 2),
            (-wide / 2, -deep / 2),
            (-wide / 2, deep / 2),
        ],
        tall + 0.045,
        ink("#e6e9e8"),
    )
    lobby(w, lit, hall[0], deep / 2 - back, hall[1], 1.2, each - 0.05)
    doors(w, hall[0], deep / 2 - back + 0.02, 0.62, 0.42)
    canopy(w, lit, hall[0], deep / 2, 2.2, each + 0.02, 0.6)
    machines(w, -0.2, -0.35, tall + 0.045, 7, 4)
    panels(w, 0, 1.35, tall + 0.045, 8, 2)
    return w, lit


# Where all of it began: a cube of blue glass, a drum of stone and the block of granite of the door


def cube() -> tuple[Works, Works]:
    w, lit = Works(87), Works(88)
    side, tall, floors = 2.9 * ALONG, 2.8 * UP, 6
    half, each = side / 2, tall / floors
    blues = (ink("#2c6cb8"), ink("#3b80cc"), ink("#22589c"))
    corners = [(half, half), (half, -half), (-half, -half), (-half, half)]
    for index, one in enumerate(corners):
        other = corners[(index + 1) % 4]
        for part in range(7):
            a, b = (
                (one[0] + (other[0] - one[0]) * t, one[1] + (other[1] - one[1]) * t)
                for t in (part / 7, (part + 1) / 7)
            )
            for floor in range(floors):
                low, high = floor * each, (floor + 1) * each
                into = lit if w.random.random() < 0.4 else w
                into.face(
                    [(a[0], low, a[1]), (b[0], low, b[1]), (b[0], high, b[1]), (a[0], high, a[1])],
                    w.uneven(blues[(part + floor) % 3], 0.1),
                )
            w.box((a[0], tall / 2, a[1]), (0.022, tall, 0.022), DARK, ends="none")
    for floor in range(floors + 1):
        thick = 0.06 if floor == floors else 0.02
        for x, z, a, b in (
            (0, half, side, 0.03),
            (0, -half, side, 0.03),
            (half, 0, 0.03, side),
            (-half, 0, 0.03, side),
        ):
            w.box((x, floor * each, z), (a + 0.02, thick, b), DARK)
    lid(w, corners, tall + 0.03, ink("#9aa3a6"))
    machines(w, 0, 0, tall + 0.03, 4, 4)
    return w, lit


def drum() -> tuple[Works, Works]:
    w, lit = Works(89), Works(90)
    radius, tall, courses, sides = 1.6 * ALONG, 1.5 * UP, 9, 40
    for course in range(courses):
        low, high = course * tall / courses, (course + 1) * tall / courses
        for step in range(sides):
            a, b = step / sides * math.tau, (step + 1) / sides * math.tau
            corners = [
                (math.cos(b) * radius, low, math.sin(b) * radius),
                (math.cos(a) * radius, low, math.sin(a) * radius),
                (math.cos(a) * radius, high, math.sin(a) * radius),
                (math.cos(b) * radius, high, math.sin(b) * radius),
            ]
            if course in (5, 6) and step % 40 < 26:
                pane(w, lit, corners, 0.6)
            else:
                w.face(corners, w.uneven(ink("#a3a9ab") if course % 2 else ink("#666d71"), 0.05))
    w.post((0, tall - 0.02, 0), 0.05, radius + 0.03, WHITE, sides=sides)
    w.post((0.3, tall + 0.03, 0.2), 0.24, 0.34, ink("#5f8ea6"), 0.0, 4)
    for wide, deep in ((1.5, 0.12), (0.12, 1.5)):
        w.box((-0.1, tall + 0.05, -0.1), (wide, 0.04, deep), PALE)
    return w, lit


def granite() -> tuple[Works, Works]:
    """The main door: grey stone, slab by slab, and the name of the house over the glass."""
    w, lit = Works(91), Works(92)
    wide, deep, tall = 4.6 * ALONG, 2.8 * ALONG, 1.35 * UP
    x, z = wide / 2, deep / 2
    stone = (0.36, 0.2)
    top = tall - 0.4
    for start, end in (((x, z), (x, -z)), ((x, -z), (-x, -z)), ((-x, -z), (-x, z))):
        w.masonry(start, end, 0, tall, GRANITE, stone, 0.07)
    w.masonry((-x, z), (x, z), top, tall, GRANITE, stone, 0.07)
    for side, long in ((-1, 0.5), (1, 0.34)):
        start, end = ((-x, z), (-x + long, z)) if side < 0 else ((x - long, z), (x, z))
        w.masonry(start, end, 0, top, GRANITE, stone, 0.07)
    middle, room = (-x + 0.5 + x - 0.34) / 2, wide - 0.84
    lobby(w, lit, middle, z - 0.1, room, 1.2, top)
    doors(w, middle, z - 0.08, 0.66, 0.44)
    for column in range(1, 8):
        at = middle - room / 2 + column * room / 8
        if abs(at - middle) > 0.4:
            w.box((at, top / 2, z - 0.09), (0.022, top, 0.03), DARK, ends="none")
    canopy(w, lit, middle, z - 0.02, 1.5, top - 0.06, 0.55)
    lid(w, [(x, z), (x, -z), (-x, -z), (-x, z)], tall, ink("#a9aaa5"))
    for south in (-1, 1):
        w.box((0, tall + 0.03, south * (z - 0.04)), (wide, 0.07, 0.09), GRANITE_DARK)
    for east in (-1, 1):
        w.box((east * (x - 0.04), tall + 0.03, 0), (0.09, 0.07, deep), GRANITE_DARK)
    panels(w, 0, -0.1, tall, 5, 2)
    return w, lit


# The workshops, under roofs of red sheet, with their skylights to the north ---------------------


Size = tuple[float, float, float]


def _workshop_walls(w: Works, lit: Works, size: Size) -> None:
    wide, tall, deep = size
    w.box((0, tall / 2, 0), (wide, tall, deep), ink("#e6e8e4"), ends="none")
    for panel in range(int(wide / 0.3)):
        at = -wide / 2 + (panel + 0.5) * wide / int(wide / 0.3)
        for south in (-1, 1):
            w.box(
                (at, tall / 2, south * (deep / 2 + 0.004)), (0.012, tall, 0.012), SHADE, ends="none"
            )
    for column in range(int(wide / 0.62)):
        x = -wide / 2 + (column + 0.5) * wide / int(wide / 0.62)
        for south in (-1, 1):
            z = south * (deep / 2 + 0.012)
            corners = [
                (x - 0.2, tall * 0.56, z),
                (x + 0.2, tall * 0.56, z),
                (x + 0.2, tall * 0.8, z),
                (x - 0.2, tall * 0.8, z),
            ]
            pane(w, lit, corners if south > 0 else corners[::-1], 0.6)


def _workshop_roof(
    w: Works, lit: Works, size: Size, middle: float, each: float, red: Colour
) -> None:
    """Two slopes of ribbed sheet. The one to the north has some of glass."""
    wide, tall, _ = size
    rise, ribs = 0.24, int(wide / 0.12)
    for rib in range(ribs):
        a, b = (-wide / 2 + value * wide / ribs for value in (rib, rib + 1))
        shade = w.uneven(tuple(v * (1 if rib % 2 else 0.9) for v in red), 0.03)
        is_glass = rib % 7 in (3, 4)
        for side in (1, -1):
            low, high = (middle + side * (each / 2 - 0.05), tall), (middle, tall + rise)
            corners = [
                (a, low[1], low[0]),
                (b, low[1], low[0]),
                (b, high[1], high[0]),
                (a, high[1], high[0]),
            ]
            into, colour = (lit, ink("#c8d8dc")) if is_glass and side < 0 else (w, shade)
            into.face(corners if side > 0 else corners[::-1], colour)
    for east in (-1, 1):
        gable = [
            (east * wide / 2, tall, middle + each / 2 - 0.05),
            (east * wide / 2, tall, middle - each / 2 + 0.05),
            (east * wide / 2, tall + rise, middle),
        ]
        w.face(gable if east > 0 else gable[::-1], ink("#d5d8d3"))
    w.box((0, tall + rise + 0.01, middle), (wide, 0.03, 0.07), w.uneven(red, 0.05))


def _workshop_vents(w: Works, size: Size, z: float) -> None:
    """The gutter between two roofs, and what they breathe through."""
    wide, tall, _ = size
    w.box((0, tall + 0.02, z), (wide, 0.05, 0.12), STEEL)
    for vent in range(int(wide / 1.1)):
        x = -wide / 2 + 0.6 + vent * 1.1
        w.box((x, tall + 0.13, z), (0.26, 0.17, 0.2), w.uneven(PALE, 0.05))
        w.post((x, tall + 0.21, z), 0.02, 0.07, DARK, sides=8)


def _docks(w: Works, lit: Works, size: Size) -> None:
    wide, _, deep = size
    for bay in range(4):
        z = -deep / 2 + 0.75 + bay * (deep - 1.5) / 3
        w.box((wide / 2 + 0.03, 0.36, z), (0.09, 0.66, 0.66), DARK)
        w.box((wide / 2 + 0.05, 0.36, z), (0.08, 0.58, 0.52), ink("#b9c0c2"))
        for line in range(5):
            w.box((wide / 2 + 0.094, 0.14 + line * 0.11, z), (0.008, 0.012, 0.52), STEEL)
        lit.box((wide / 2 + 0.08, 0.76, z), (0.05, 0.03, 0.2), ink("#fff3da"))


def workshop(
    size: tuple[float, float, float], roofs: int, red, seed: int, docks: bool
) -> tuple[Works, Works]:
    w, lit = Works(seed), Works(seed + 1)
    wide, deep, tall = size[0] * ALONG, size[1] * ALONG, size[2] * UP
    all_of_it = (wide, tall, deep)
    _workshop_walls(w, lit, all_of_it)
    each = deep / roofs
    for roof in range(roofs):
        _workshop_roof(w, lit, all_of_it, -deep / 2 + (roof + 0.5) * each, each, red)
        if roof:
            _workshop_vents(w, all_of_it, -deep / 2 + roof * each)
    w.box((0, tall + 0.0, deep / 2 - 0.01), (wide + 0.02, 0.07, 0.05), SHADE)
    w.box((0, tall + 0.0, -deep / 2 + 0.01), (wide + 0.02, 0.07, 0.05), SHADE)
    if docks:
        _docks(w, lit, all_of_it)
    return w, lit


def lorry(seed: int) -> tuple[Works, Works]:
    """White, with nothing written on it, and its back to the dock."""
    w, lit = Works(seed), Works(seed + 1)
    w.box((0.15, 0.4, 0), (1.5, 0.52, 0.5), WHITE)
    for rib in range(9):
        w.box((-0.52 + rib * 0.17, 0.4, 0), (0.012, 0.5, 0.512), PALE)
    w.box((0.24, 0.12, 0), (1.9, 0.05, 0.4), DARK)
    w.box((1.2, 0.34, 0), (0.38, 0.44, 0.48), WHITE)
    w.box((1.4, 0.4, 0), (0.012, 0.18, 0.42), ink("#2b3c46"))
    w.box((1.18, 0.6, 0), (0.3, 0.09, 0.42), WHITE)
    for x in (-0.42, -0.22, 0.92, 1.22):
        for side in (-1, 1):
            for step in range(10):
                a, b = step / 10 * math.tau, (step + 1) / 10 * math.tau
                z = side * 0.25
                hub = (x, 0.1, z)
                rim = [(x + math.cos(t) * 0.1, 0.1 + math.sin(t) * 0.1, z) for t in (a, b)]
                w.face([hub, *(rim if side > 0 else rim[::-1])], DARK)
                back = [(p[0], p[1], z - side * 0.09) for p in rim]
                corners = [rim[0], back[0], back[1], rim[1]]
                w.face(corners if side > 0 else corners[::-1], DARK)
    for side in (-1, 1):
        lit.box((1.398, 0.2, side * 0.17), (0.02, 0.05, 0.08), ink("#fff8e6"))
    return w, lit


# The new offices, low and among trees: louvres of white over glass ------------------------------


def offices(size: tuple[float, float, float], seed: int) -> tuple[Works, Works]:
    w, lit = Works(seed), Works(seed + 1)
    wide, deep, tall = size[0] * ALONG, size[1] * ALONG, size[2] * UP
    glass, inner, outer = (
        rounded(wide - cut, deep - cut, 0.4 - cut / 4, 5) for cut in (0.34, 0.2, -0.24)
    )
    middle = tall * 0.5
    curtain(w, lit, glass, 0.02, tall - 0.05, 0.34)
    slab = rounded(wide - 0.02, deep - 0.02, 0.4, 5)
    band(w, glass, slab, middle - 0.05, middle + 0.03)
    band(w, inner, outer, tall - 0.06, tall + 0.03)
    # The upper floor is behind its blades, and the lower one looks at the garden
    for line in range(5):
        level = middle + 0.09 + line * 0.085
        for index, one in enumerate(slab):
            other = slab[(index + 1) % len(slab)]
            w.beam(
                (one[0], level, one[1]),
                (other[0], level, other[1]),
                0.05,
                0.014,
                WHITE,
                is_open=True,
            )
    for one, other in zip(slab[::3], slab[1::3], strict=False):
        w.beam((one[0], 0, one[1]), (one[0], tall - 0.05, one[1]), 0.03, 0.03, WHITE, is_open=True)
        del other
    lid(w, outer, tall + 0.03, ink("#e9ecea"))
    # On its roof, grass on one side and the sun on the other
    w.box((-wide * 0.24, tall + 0.05, 0), (wide * 0.36, 0.05, deep * 0.66), w.uneven(LAWN, 0.05))
    louvres(w, wide * 0.1, 0, tall + 0.03, wide * 0.24, deep * 0.5, 0.24)
    panels(w, wide * 0.34, 0, tall + 0.03, 2, int(deep / 0.55))
    return w, lit


def services() -> tuple[Works, Works]:
    """White fins from the ground to the roof, and a wall of ivy where it looks at the path."""
    w, lit = Works(105), Works(106)
    wide, deep, tall = 5 * ALONG, 3.4 * ALONG, 1.25 * UP
    w.box((0, tall / 2, 0), (wide - 0.08, tall, deep - 0.08), ink("#aab2b2"), ends="none")
    for south in (-1, 1):
        for fin in range(int(wide / 0.13) + 1):
            x = -wide / 2 + fin * wide / int(wide / 0.13)
            w.box((x, tall / 2, south * (deep / 2 - 0.02)), (0.03, tall, 0.09), WHITE, ends="none")
    for east in (-1, 1):
        for fin in range(1, int(deep / 0.13)):
            z = -deep / 2 + fin * deep / int(deep / 0.13)
            w.box((east * (wide / 2 - 0.02), tall / 2, z), (0.09, tall, 0.03), WHITE, ends="none")
    lid(
        w,
        [
            (wide / 2, deep / 2),
            (wide / 2, -deep / 2),
            (-wide / 2, -deep / 2),
            (-wide / 2, deep / 2),
        ],
        tall + 0.02,
        ink("#e4e7e5"),
    )
    machines(w, 0.5, -0.1, tall + 0.02, 6, 4)
    lit.box((-wide / 2 + 0.5, 0.3, deep / 2 + 0.03), (0.4, 0.5, 0.02), ink("#dfe9ea"))
    return w, lit


# What is between them ---------------------------------------------------------------------------


def covered_way(campus: Campus) -> None:
    """From the drum to the last office without getting wet: in Arteixo it is worth it."""
    works, lit = campus.works, campus.lit
    stops = [(-11.2, -0.9), (-10.3, -3.3), (-1.4, -3.3), (9.6, -3.3)]
    for one, other in itertools.pairwise(stops):
        a, b = campus.at(*one, 0.74), campus.at(*other, 0.74)
        works.beam(a, b, 0.56, 0.05, WHITE)
        low = [(x, y - 0.03, z) for x, y, z in (a, b)]
        lit.beam(low[0], low[1], 0.05, 0.012, ink("#fff3da"))
        ground = [(x, y - 0.72, z) for x, y, z in (a, b)]
        works.beam(ground[0], ground[1], 0.6, 0.03, ink("#cfccc2"))
        count = round(math.dist(one, other) / 1.05)
        for post in range(count + 1):
            t = post / count
            x, z = one[0] + (other[0] - one[0]) * t, one[1] + (other[1] - one[1]) * t
            works.post(campus.at(x, z + 0.3), 0.74, 0.02, WHITE, sides=6)


def forecourt(campus: Campus) -> None:
    """Stone from the road to the door, water, benches and trees in a row."""
    piece = Works(107)
    piece.paving((-2.1, 0), (4.2, 3.0), 0.02, ink("#c9c6bc"), (0.5, 0.5))
    piece.box((-1.5, 0.03, 1.4), (0.9, 0.06, 1.9), ink("#8f918d"))
    piece.box((-1.5, 0.055, 1.4), (0.78, 0.03, 1.78), ink("#6fa3b8"))
    for side in (0.9, 1.5):
        piece.box((side, 0.1, 1.5), (0.16, 0.05, 0.8), ink("#b98d5c"))
        for end in (-0.3, 0.3):
            piece.box((side, 0.05, 1.5 + end), (0.14, 0.08, 0.06), DARK)
    put(campus.works, piece, campus.at(-8.9, 5.8), TURN)


def garden(campus: Campus) -> None:
    works = campus.works

    def bed(x: float, z: float, wide: float, deep: float, tall: float, colour) -> None:
        works.box(
            campus.at(x, z, tall / 2),
            (wide * ALONG, tall, deep * ALONG),
            works.uneven(colour, 0.08),
            TURN,
        )

    # A garden where there was one building too many: grass, a path and somewhere to sit
    bed(9.4, -1.6, 4.6, 2.5, 0.05, LAWN)
    for x in (7.6, 8.9, 10.2, 11.3):
        bed(x, -0.72, 0.9, 0.22, 0.16, HEDGE)
    works.beam(
        campus.at(7.0, -1.9, 0.055), campus.at(11.8, -1.5, 0.055), 0.36, 0.02, ink("#cfc9b8")
    )
    for x in (8.2, 10.4):
        works.box(campus.at(x, -1.35, 0.17), (0.6, 0.04, 0.16), ink("#b98d5c"), TURN)
        for side in (-0.32, 0.32):
            works.box(campus.at(x + side, -1.35, 0.1), (0.05, 0.12, 0.14), DARK, TURN)
    for x, z, wide, deep in (
        (-15.1, 0.6, 0.4, 3.4),
        (4.4, 14.2, 7, 0.34),
        (11.4, 14.2, 3.4, 0.34),
        (-1.4, 14.2, 2.4, 0.34),
        (-14.6, 7.4, 1.8, 0.36),
    ):
        bed(x, z, wide, deep, 0.26, HEDGE)
    spots = [(-9 + index * 1.95, -2.25, 0.8) for index in range(8)]
    spots += [
        (12.3 + column * 1.05, -14.4 + row * 1.25 + (column % 2) * 0.6, 0.95)
        for column in range(4)
        for row in range(8)
    ]
    spots += [(8.0, -2.3, 0.72), (11.0, -2.35, 0.78), (9.5, -0.95, 0.62)]
    spots += [
        (-15.6, 5.6, 1.15),
        (-15.9, 2.4, 1.0),
        (-15.4, -3.6, 1.1),
        (-14.8, -5.6, 1.0),
        (-15.5, 8.6, 1.05),
        (-15.7, 11.6, 1.15),
        (-4.6, -9.9, 0.95),
        (-7, -9.6, 0.9),
        (2, -9.7, 0.95),
        (-6.0, 6.6, 0.8),
        (-6.0, 8.4, 0.85),
    ]
    for index, (x, z, size) in enumerate(spots):
        campus.tree(x, z, size, index)
    # The two courtyards of the building of Zara have theirs
    for x in (4.6 - 3.5 / ALONG, 4.6 + 3.0 / ALONG):
        campus.tree(x, 10.9, 1.55, int(x * 10) % 7)


def by_the_road(campus: Campus) -> None:
    """The fence, who looks after the gate and the name of the house, once and in stone."""
    works, lit = campus.works, campus.lit
    for post in range(30):
        x = -17.6 + post * 1.2
        if -8.2 < x < -3.9 or x > 12.6:
            continue
        works.box(campus.at(x, 14.62, 0.2), (0.025, 0.42, 0.025), STEEL, TURN)
        for level in (0.06, 0.38):
            works.box(campus.at(x + 0.6, 14.62, level), (1.08 * ALONG, 0.016, 0.016), STEEL, TURN)
        for bar in range(1, 9):
            works.box(campus.at(x + bar * 0.133, 14.62, 0.22), (0.007, 0.32, 0.007), STEEL, TURN)
    gate = Works(108)
    gate.box((0, 0.36, 0), (0.4, 0.72, 0.4), WHITE)
    gate.box((0, 0.5, 0), (0.42, 0.24, 0.34), ink("#35566a"))
    gate.box((0, 0.74, 0), (0.56, 0.045, 0.56), DARK)
    for stripe in range(6):
        gate.box(
            (0.32 + stripe * 0.2, 0.42, 0.24),
            (0.2, 0.045, 0.04),
            ink("#c8332b") if stripe % 2 == 0 else WHITE,
        )
    put(works, gate, campus.at(-7.1, 12.6), TURN)
    lit.box(campus.at(-7.1, 12.6, 0.7), (0.3, 0.02, 0.3), ink("#fff3da"), TURN)
    # A low wall of granite with grass in front. It says it once: whoever arrives already knows
    wall = Works(109)
    wall.masonry((-1.45, 0.16), (1.45, 0.16), 0, 0.62, GRANITE, (0.36, 0.2), 0.08)
    wall.masonry((1.45, -0.02), (-1.45, -0.02), 0, 0.62, GRANITE, (0.36, 0.2), 0.08)
    for east in (-1, 1):
        wall.box((east * 1.45, 0.31, 0.07), (0.03, 0.62, 0.2), GRANITE_DARK)
    wall.box((0, 0.64, 0.07), (2.98, 0.05, 0.26), GRANITE_DARK)
    wall.box((0, 0.05, 0.34), (2.9, 0.09, 0.24), works.uneven(HEDGE, 0.05))
    put(works, wall, campus.at(16.5, 12.2), TURN)


if __name__ == "__main__":
    new_scene()
    campus = Campus()
    campus.raise_(zara(), 4.6, 10.9)
    campus.raise_(zara_com(), -11.4, 10.7)
    campus.raise_(cube(), -11.7, 2.7)
    campus.raise_(drum(), -13.2, -0.2)
    campus.raise_(granite(), -8.9, 4.3)
    reds = (ink("#a9563f"), ink("#b06a58"), ink("#99463f"))
    campus.raise_(workshop((7.2, 6.4, 1.05), 3, reds[0], 93, False), -3.5, 2.9)
    campus.raise_(workshop((6.2, 6.2, 1.05), 3, reds[1], 95, False), 4, 2.9)
    campus.raise_(workshop((6.6, 6.4, 1.15), 4, reds[2], 97, True), 11.4, 2.9)
    for index, bay in enumerate((0, 1, 3)):
        z = 2.9 + (-6.4 * ALONG / 2 + 0.75 + bay * (6.4 * ALONG - 1.5) / 3) / ALONG
        campus.raise_(lorry(110 + index * 2), 11.4 + 3.3 + 1.0, z)
    campus.raise_(services(), -9.6, -6.6)
    campus.raise_(offices((6.6, 4.8, 1.3), 101), -2.4, -6.4)
    campus.raise_(offices((8.4, 5.2, 1.3), 103), 6.4, -6.3)
    covered_way(campus)
    forecourt(campus)
    garden(campus)
    by_the_road(campus)
    # On the building of Zara, where it is read from the road and from above:
    # a white wall over two floors
    face, up = 10.9 + (5.4 / 2) + 0.05 / ALONG, 2.75 * UP / 5 * 3.98
    campus.works.box(campus.at(0.6, face, up), (5.3, 2.75 * UP / 5 * 1.98, 0.12), WHITE, TURN)
    campus.sign(0.72, ink("#14181c"), 0.6, face + 0.07 / ALONG, up, 0.05)
    # On the granite of the door, and on the wall by the road
    campus.sign(0.2, ink("#eef0ef"), -8.75, 4.3 + 2.8 / 2 + 0.035, 1.35 * UP - 0.2, 0.025)
    campus.sign(0.27, ink("#eef0ef"), 16.5, 12.2 + 0.16 / ALONG + 0.02, 0.36, 0.025)
    export("inditex", campus.pieces())
