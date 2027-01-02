"""The piece of Mars of Mr. Mars: its red ground with craters, its stones and his rover.

The ones of the sketch go away in `tools/world/src/amend`. His flag and his signpost are still its.
It is modelled over the ground of the map, as `ways.py`: `mise run world:amend` runs both.

Usage: blender --background --python art/pieces/mars.py
"""

import math
import sys
from itertools import pairwise
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import colour_corners, export, new_scene, paint_material, together
from lib.solid import Noise
from lib.works import Ground, Point, Works, ink

GROUND = Path(__file__).parents[1] / "build/raw/ground.glb"

DUST, RUST, DEEP = ink("#cf7048"), ink("#a5452b"), ink("#7c2f1e")
STONE, RUT = ink("#8d4430"), ink("#96402a")
WHITE, GOLD, STEEL = ink("#ece9e1"), ink("#c79a3e"), ink("#8b9297")
TYRE, TREAD, HUB = ink("#2b2e32"), ink("#3a3e43"), ink("#a9afb3")
CELL, FRAME, GLASS = ink("#1f3a73"), ink("#cdd4d8"), ink("#0d1013")

# Its middle, and where he stands: `marsPlace`, in `world/domain/life/neighbours.ts` of the website.
# How high that is, is said at the end
MIDDLE = (79.3, 48.25)
HE_STANDS = (78.95, 48.05)
# How much of it there is over the grass, and the least that is left at the bottom of a crater
THICK, LEAST = 0.19, 0.05
# Where, how wide and how deep
CRATERS = (
    (78.25, 49.2, 0.46, 0.15),
    (80.55, 47.95, 0.34, 0.11),
    (78.55, 46.85, 0.3, 0.09),
    (78.95, 50.0, 0.2, 0.06),
    (80.75, 49.45, 0.19, 0.06),
    (77.95, 48.35, 0.17, 0.05),
)
# Where the rover is, and towards where it goes
ROVER, HEADING = (79.87, 49.15), math.atan2(0.53, 0.47)
NOISE = Noise(21)


def noise(x: float, z: float, size: float) -> float:
    """From -1 to 1, as wide as `size`."""
    return float(NOISE(tuple(np.array([value]) for value in (x, z, 0.5)), size, 2)[0])


class Mars:
    """How high its ground is, over the one of the map."""

    def __init__(self, ground: Ground) -> None:
        self.ground = ground

    def edge(self, angle: float) -> float:
        """How far it gets. Somebody spilt it here, and did not use a compass."""
        x, z = math.cos(angle), math.sin(angle)
        return 2.12 + 0.3 * noise(x * 1.3, z * 1.3, 0.8) + 0.1 * noise(x * 4, z * 4, 0.9)

    def at(self, x: float, z: float) -> float:
        out = math.hypot(x - MIDDLE[0], z - MIDDLE[1])
        part = out / self.edge(math.atan2(z - MIDDLE[1], x - MIDDLE[0]))
        # A low heap. Its edge goes straight into the grass: a soft one is bitten by it
        inside = 1 - 0.55 * float(np.clip((part - 0.55) / 0.37, 0, 1)) ** 2
        over = (THICK + 0.035 * noise(x, z, 0.9) + 0.012 * noise(x, z, 0.28)) * inside
        for cx, cz, wide, deep in CRATERS:
            far = math.hypot(x - cx, z - cz) / wide
            if far < 1.9:
                bowl = -deep * max(0.0, 1 - far**2)
                over += bowl + 0.45 * deep * math.exp(-(((far - 1.05) / 0.28) ** 2))
        sunk = float(np.clip((part - 0.93) / 0.07, 0, 1))
        return self.ground.at(x, z) + max(LEAST, over) * (1 - sunk) - 0.16 * sunk

    def shade(self, x: float, z: float) -> tuple[float, float, float]:
        """Dark at the bottom of a crater, and pale where the wind has left its dust."""
        pale = 0.5 + 0.5 * noise(x + 7, z, 0.75)
        colour = [a + (b - a) * pale for a, b in zip(RUST, DUST, strict=True)]
        dark = 0.0
        for cx, cz, wide, _ in CRATERS:
            far = math.hypot(x - cx, z - cz) / wide
            dark = max(dark, 0.7 * max(0.0, 1 - far))
            colour = [
                value * (1 + 0.16 * math.exp(-(((far - 1.1) / 0.25) ** 2))) for value in colour
            ]
        return tuple(a + (b - a) * dark for a, b in zip(colour, DEEP, strict=True))


def soil(mars: Mars) -> bpy.types.Object:
    """Rings of points from its middle to its edge, and the last one is under the grass."""
    rings, spokes = 16, 46
    spots = [MIDDLE]
    for ring in range(1, rings + 1):
        # The last two are its edge
        part = 0.93 * ring / (rings - 1) if ring < rings else 1.0
        for spoke in range(spokes):
            angle = (spoke + 0.5 * (ring % 2)) / spokes * math.tau
            out = mars.edge(angle) * part
            spots.append((MIDDLE[0] + math.cos(angle) * out, MIDDLE[1] + math.sin(angle) * out))
    faces = [(0, 1 + (spoke + 1) % spokes, 1 + spoke) for spoke in range(spokes)]
    for ring in range(rings - 1):
        near, far = 1 + ring * spokes, 1 + (ring + 1) * spokes
        for spoke in range(spokes):
            after = (spoke + 1) % spokes
            if ring % 2:
                faces.append((near + spoke, near + after, far + spoke))
                faces.append((near + after, far + after, far + spoke))
            else:
                faces.append((near + spoke, near + after, far + after))
                faces.append((near + spoke, far + after, far + spoke))
    mesh = bpy.data.meshes.new("soil")
    mesh.from_pydata([(x, -z, mars.at(x, z)) for x, z in spots], [], faces)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    colour_corners(mesh, [mars.shade(x, z) for x, z in spots])
    mesh.materials.append(paint_material())
    mesh.validate()
    thing = bpy.data.objects.new("soil", mesh)
    bpy.context.collection.objects.link(thing)
    if mesh.polygons[0].normal.z < 0:
        mesh.flip_normals()
    return thing


def stones(works: Works, mars: Mars) -> None:
    """Broken, each one in its way, and half of it under the ground: nobody has put them there."""
    draw = np.random.default_rng(4)
    big = (
        (80.42, 47.35, 0.17),
        (78.42, 47.55, 0.15),
        (80.78, 48.35, 0.11),
        (78.62, 48.62, 0.1),
        (79.72, 46.72, 0.12),
        (79.5, 50.05, 0.13),
        (77.72, 48.95, 0.1),
    )
    small = [
        (MIDDLE[0] + math.cos(a) * r, MIDDLE[1] + math.sin(a) * r, draw.uniform(0.025, 0.05))
        for a, r in zip(draw.uniform(0, math.tau, 26), draw.uniform(0.5, 1.9, 26), strict=True)
    ]
    for x, z, size in [*big, *small]:
        if size < 0.06 and (
            math.hypot(x - ROVER[0], z - ROVER[1]) < 0.62
            or math.hypot(x - HE_STANDS[0], z - HE_STANDS[1]) < 0.3
        ):
            continue
        sides, rows = (7, (-0.5, 0.05, 0.5, 0.78)) if size > 0.06 else (5, (-0.4, 0.55))
        turn, lean = draw.uniform(0, math.tau), draw.uniform(-0.25, 0.25, 2)
        long = draw.uniform(0.75, 1.3)
        floor = mars.at(x, z)
        rings = []
        for up in rows:
            wide = math.sqrt(max(0.05, 1 - (up * 0.98) ** 2))
            ring = []
            for side in range(sides):
                angle = turn + side / sides * math.tau
                out = size * wide * draw.uniform(0.82, 1.14)
                east, south = math.cos(angle) * out * long, math.sin(angle) * out / long
                level = size * 0.82 * (up + lean[0] * math.cos(angle) + lean[1] * math.sin(angle))
                ring.append((x + east, floor + level, z - south))
            rings.append(ring)
        works.solid(rings, works.uneven(STONE, 0.22), "last")


class Rover:
    """In its own axes: where it goes, up, and its right. Each wheel is on its own ground."""

    wheel, tyre, track, base = 0.098, 0.082, 0.285, 0.345

    def __init__(self, works: Works, mars: Mars) -> None:
        self.works, self.mars = works, mars
        # What has only one side
        self.cells = Works(6)
        self.along = Vector((math.cos(HEADING), 0, math.sin(HEADING)))
        self.right = Vector((-math.sin(HEADING), 0, math.cos(HEADING)))
        self.middle = Vector((ROVER[0], 0, ROVER[1]))
        self.hubs = {}
        for side in (-1, 1):
            for place in (-1, 0, 1):
                flat = self.middle + self.along * place * self.base + self.right * side * self.track
                level = mars.at(flat.x, flat.z) + self.wheel - 0.02
                self.hubs[side, place] = flat + Vector((0, level, 0))
        # The body leans as the six of them say
        front, back, right, left = (
            sum(self.hubs[key].y for key in keys) / len(keys)
            for keys in (
                [(-1, 1), (1, 1)],
                [(-1, -1), (1, -1)],
                [(1, place) for place in (-1, 0, 1)],
                [(-1, place) for place in (-1, 0, 1)],
            )
        )
        self.ahead = (self.along * 2 * self.base + Vector((0, front - back, 0))).normalized()
        self.aside = (self.right * 2 * self.track + Vector((0, right - left, 0))).normalized()
        self.up = self.aside.cross(self.ahead).normalized()
        if self.up.y < 0:
            self.up = -self.up
        mean = sum(hub.y for hub in self.hubs.values()) / 6
        self.heart = self.middle + Vector((0, mean + 0.13, 0))

    def spot(self, ahead: float, up: float, right: float) -> Vector:
        return self.heart + self.ahead * ahead + self.up * up + self.aside * right

    def block(
        self, place: Point, size: Point, colour, narrow: float = 1, ends: str = "both"
    ) -> None:
        """A box of its body. `narrow` is how wide its top is, next to its bottom."""
        ahead, up, right = place
        long, tall, wide = (value / 2 for value in size)
        rings = [
            [
                self.spot(ahead + a * long * less, up + level * tall, right + b * wide * less)
                for a, b in ((-1, 1), (1, 1), (1, -1), (-1, -1))
            ]
            for level, less in ((-1, 1), (1, narrow))
        ]
        self.works.solid(rings, colour, ends)

    def round(self, middle: Vector, axis: Vector, rings, colours, sides: int = 12) -> None:
        """Turned on a lathe: how far along its axis and how wide, one after another."""
        one = axis.cross(Vector((0, 1, 0)))
        one = (one if one.length > 0.1 else Vector((1, 0, 0))).normalized()
        other = axis.cross(one)
        angles = [index / sides * math.tau for index in range(sides)]
        made = [
            [middle + axis * far + (one * math.cos(a) + other * math.sin(a)) * wide for a in angles]
            for far, wide in rings
        ]
        for (low, high), colour in zip(pairwise(made), colours, strict=True):
            for index in range(sides):
                after = (index + 1) % sides
                shade = colour[index % len(colour)] if isinstance(colour[0], tuple) else colour
                self.works.face((low[index], low[after], high[after], high[index]), shade)
        for end, colour in ((made[0][::-1], colours[0]), (made[-1], colours[-1])):
            self.works.face(end, colour[0] if isinstance(colour[0], tuple) else colour)

    def wheels(self) -> None:
        half = self.tyre / 2
        for (side, _), hub in self.hubs.items():
            out = self.right * side
            # Its tread, the side of its tyre, the hole of its rim and a hub that comes out of it
            profile = [
                *(
                    (-half, self.wheel * 0.92),
                    (-half * 0.66, self.wheel),
                    (half * 0.66, self.wheel),
                ),
                *((half, self.wheel * 0.9), (half * 0.5, self.wheel * 0.64)),
                (half * 0.95, self.wheel * 0.24),
            ]
            self.round(hub, out, profile, [TYRE, (TYRE, TREAD), TYRE, TYRE, HUB])

    def legs(self) -> None:
        """Two arms on each side, that bend where they meet: each wheel keeps its own ground."""
        beam = self.works.beam
        for side in (-1, 1):
            inner = self.right * side * (self.track - 0.066)
            level = {
                place: self.hubs[side, place] - self.right * side * 0.066 for place in (-1, 0, 1)
            }
            pivot = self.spot(0.06, 0.03, 0) + inner
            bogie = (level[-1] + level[0]) / 2 + Vector((0, 0.105, 0))
            knee = level[1] + Vector((0, 0.12, 0)) - self.along * 0.05
            for start, end in (
                *((pivot, knee), (knee, level[1]), (pivot, bogie)),
                *((bogie, level[0]), (bogie, level[-1])),
            ):
                beam(start, end, 0.024, 0.03, STEEL)
            self.round(
                pivot - self.right * side * 0.05,
                self.right * side,
                [(0, 0.026), (0.072, 0.026)],
                [STEEL],
                7,
            )

    def body(self) -> None:
        self.block((0, 0.0, 0), (0.5, 0.05, 0.3), GOLD)
        self.block((0, 0.065, 0), (0.54, 0.08, 0.35), WHITE, 0.94)
        # Its panels: one over its back and another one on each side
        self.panel((-0.03, 0), (0.62, 0.34), 2)
        for side in (-1, 1):
            self.panel((-0.06, side * 0.262), (0.46, 0.17), 1)

    def panel(self, place: tuple[float, float], size: tuple[float, float], rows: int) -> None:
        """A tray, and its cells. What is between two is at their side: over them it trembles."""
        (ahead, right), (long, wide) = place, size
        self.block((ahead, 0.118, right), (long, 0.02, wide), FRAME, ends="first")

        def cuts(middle: float, whole: float, many: int) -> list[tuple[float, float]]:
            """Strip, cell, strip, cell, strip."""
            lines = [middle + whole * (step / many - 0.5) for step in range(many + 1)]
            edges = [line + move for line in lines for move in (-0.007, 0.007)]
            return list(pairwise([lines[0], *edges[1:-1], lines[-1]]))

        def face(along: tuple[float, float], across: tuple[float, float], colour) -> None:
            spots = ((0, 1), (1, 1), (1, 0), (0, 0))
            self.cells.face([self.spot(along[a], 0.128, across[b]) for a, b in spots], colour)

        columns = cuts(ahead, long, round(long / 0.115))
        for row, across in enumerate(cuts(right, wide, rows)):
            if row % 2 == 0:
                face((columns[0][0], columns[-1][1]), across, FRAME)
                continue
            for column, along in enumerate(columns):
                face(along, across, self.works.uneven(CELL, 0.16) if column % 2 else FRAME)

    def head(self) -> None:
        """Two eyes on a mast, that look at who comes."""
        foot, top = self.spot(0.2, 0.12, 0.1), self.spot(0.2, 0.42, 0.1)
        self.round(
            foot, self.up, [(0, 0.03), (0.03, 0.03), (0.03, 0.014), (0.3, 0.012)], [STEEL] * 3, 7
        )
        face = self.ahead
        for right, size in ((0, (0.062, 0.066, 0.17)),):
            self.block((0.2, 0.452, 0.1 + right), size, WHITE, 0.9)
        for right, wide in ((-0.05, 0.022), (0.05, 0.022), (0, 0.013)):
            eye = top + self.up * 0.032 + self.aside * right + face * 0.029
            self.round(
                eye, face, [(0, wide), (0.018, wide), (0.018, wide * 0.72)], [STEEL, GLASS], 9
            )
        # What it hears the Earth with
        dish = self.spot(-0.2, 0.19, -0.09)
        way = (self.up * 0.8 - self.ahead * 0.45).normalized()
        self.works.beam(self.spot(-0.2, 0.12, -0.09), dish, 0.014, 0.014, STEEL)
        self.round(
            dish, way, [(0, 0.016), (0.03, 0.082), (0.036, 0.082), (0.012, 0.02)], [WHITE] * 3, 9
        )
        self.works.beam(
            self.spot(-0.27, 0.12, 0.13), self.spot(-0.29, 0.38, 0.14), 0.008, 0.008, TYRE
        )

    def arm(self) -> None:
        """At work: it has found something in the sand."""
        shoulder = self.spot(0.27, 0.05, -0.1)
        elbow = self.spot(0.43, 0.18, -0.13)
        flat = self.spot(0.58, 0, -0.1)
        hand = Vector((flat.x, self.mars.at(flat.x, flat.z) + 0.062, flat.z))
        self.works.beam(shoulder, elbow, 0.03, 0.034, STEEL)
        self.works.beam(elbow, hand, 0.024, 0.028, STEEL)
        for place, wide in ((shoulder, 0.028), (elbow, 0.024)):
            self.round(
                place - self.aside * 0.026, self.aside, [(0, wide), (0.052, wide)], [WHITE], 8
            )
        down = Vector((0, -1, 0))
        self.round(
            hand - down * 0.02,
            down,
            [(0, 0.034), (0.05, 0.034), (0.05, 0.014), (0.1, 0.009)],
            [GOLD, STEEL, STEEL],
            8,
        )


def tracks(works: Works, mars: Mars) -> None:
    """Where it has been: two lines that go back to the flag."""
    way = [
        (79.56, 48.8),
        (79.47, 48.55),
        (79.44, 48.2),
        (79.47, 47.8),
        (79.52, 47.4),
        (79.55, 47.0),
        (79.52, 46.62),
    ]
    middle = [Vector((x, 0, z)) for x, z in way]
    for side in (-1, 1):
        rows = []
        for index, spot in enumerate(middle):
            along = (middle[min(index + 1, len(way) - 1)] - middle[max(index - 1, 0)]).normalized()
            aside = Vector((-along.z, 0, along.x))
            rows.append([spot + aside * (side * Rover.track + out) for out in (-0.036, 0.036)])
        steps = [
            [one.lerp(other, part) for one, other in zip(low, high, strict=True)]
            for low, high in pairwise(rows)
            for part in (0, 0.25, 0.5, 0.75)
        ]
        for low, high in pairwise(steps):
            corners = [low[0], low[1], high[1], high[0]]
            works.face(
                [(c.x, mars.at(c.x, c.z) + 0.014, c.z) for c in corners], works.uneven(RUT, 0.1)
            )


def closed(thing: bpy.types.Object) -> bpy.types.Object:
    """Every face looks out, whoever has made it: the website does not draw their back."""
    shape = bmesh.new()
    shape.from_mesh(thing.data)
    bmesh.ops.remove_doubles(shape, verts=shape.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(shape, faces=shape.faces)
    shape.to_mesh(thing.data)
    shape.free()
    return thing


if __name__ == "__main__":
    new_scene()
    place = Mars(Ground(GROUND))
    loose, ruts, works = Works(8), Works(3), Works(5)
    stones(loose, place)
    tracks(ruts, place)
    rover = Rover(works, place)
    rover.wheels()
    rover.legs()
    rover.body()
    rover.head()
    rover.arm()
    print(f"he stands at {place.at(*HE_STANDS):.2f}")
    flat = [ruts.to_object("tracks"), rover.cells.to_object("cells")]
    solids = [closed(one.to_object(name)) for one, name in ((loose, "stones"), (works, "rover"))]
    export("mars", [together("mars", (0, 0, 0), [soil(place), *flat, *solids])])
