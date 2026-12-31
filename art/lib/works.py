"""Masonry, carpentry and ironwork: what is built with straight pieces, in the metres of the map.

Everything here is said as the map says it: `x` to the east, `y` up and `z` to the south.
"""

import math
from collections.abc import Sequence
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

from lib.piece import Colour, colour_corners, paint_material

Point = Sequence[float]


def ink(code: str) -> Colour:
    """A colour as people write them, `#c9b98f`, in the light that Blender counts with."""
    values = [int(code[start : start + 2], 16) / 255 for start in (1, 3, 5)]
    return tuple(
        value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4 for value in values
    )


class Ground:
    """How high the map is, asked to the piece that the website shows."""

    def __init__(self, piece: Path) -> None:
        bpy.ops.import_scene.gltf(filepath=str(piece))
        points, faces = [], []
        for thing in list(bpy.context.selected_objects):
            if thing.type == "MESH":
                first = len(points)
                points.extend(thing.matrix_world @ vertex.co for vertex in thing.data.vertices)
                faces.extend(
                    [first + index for index in polygon.vertices] for polygon in thing.data.polygons
                )
            bpy.data.objects.remove(thing)
        self.tree = BVHTree.FromPolygons(points, faces)

    def at(self, x: float, z: float) -> float:
        hit, *_ = self.tree.ray_cast(Vector((x, -z, 80)), Vector((0, 0, -1)))
        return hit.z if hit else 0.0


# How much the stone of a wall that sticks out the most does it. Glass goes in front of it
STICKS_OUT = 0.022


class Works:
    """Faces and their colours, until they are a mesh. Nothing has more of them than are seen."""

    def __init__(self, seed: int = 1) -> None:
        self.points: list[tuple[float, float, float]] = []
        self.faces: list[list[int]] = []
        self.colours: list[Colour] = []
        self.random = np.random.default_rng(seed)

    def uneven(self, colour: Colour, much: float = 0.12) -> Colour:
        """No two stones are the same."""
        light = 1 + self.random.uniform(-much, much)
        return tuple(value * light for value in colour)

    def face(self, corners: Sequence[Point], colour: Colour) -> None:
        first = len(self.points)
        self.points.extend(tuple(corner) for corner in corners)
        self.faces.append(list(range(first, first + len(corners))))
        self.colours.append(colour)

    def solid(self, rings: Sequence[Sequence[Point]], colour: Colour, ends: str = "both") -> None:
        """Rings of points one after another, as the ribs of a boat, with their skin."""
        count = len(rings[0])
        for low, high in pairwise(rings):
            for index in range(count):
                after = (index + 1) % count
                self.face((low[index], low[after], high[after], high[index]), colour)
        if ends in ("both", "last"):
            self.face(rings[-1], colour)
        if ends in ("both", "first"):
            self.face(rings[0][::-1], colour)

    def box(
        self,
        place: Point,
        size: Point,
        colour: Colour,
        turn: float = 0,
        tilt: float = 0,
        roll: float = 0,
        ends: str = "both",
    ) -> None:
        """From its middle. `tilt` is round its own `x` and `roll` round its own `z`."""
        own = (
            Matrix.Translation(place)
            @ Matrix.Rotation(turn, 4, "Y")
            @ Matrix.Rotation(tilt, 4, "X")
            @ Matrix.Rotation(roll, 4, "Z")
        )
        wide, tall, deep = (value / 2 for value in size)
        rings = [
            [
                own @ Vector((x * wide, y * tall, z * deep))
                for x, z in ((-1, 1), (1, 1), (1, -1), (-1, -1))
            ]
            for y in (-1, 1)
        ]
        self.solid(rings, colour, ends)

    def beam(
        self,
        start: Point,
        end: Point,
        wide: float,
        tall: float,
        colour: Colour,
        is_open: bool = False,
    ) -> None:
        """A straight piece from one point to another. `is_open` if nobody sees where it ends."""
        start, end = Vector(start), Vector(end)
        along = end - start
        turn = math.atan2(-along.z, along.x)
        roll = math.atan2(along.y, math.hypot(along.x, along.z))
        if not is_open:
            self.box((start + end) / 2, (along.length, tall, wide), colour, turn, roll=roll)
            return
        aside = Vector((math.sin(turn), 0, math.cos(turn))) * wide / 2
        up = along.cross(aside).normalized() * tall / 2
        rings = [
            [spot + a * aside + b * up for a, b in ((1, -1), (1, 1), (-1, 1), (-1, -1))]
            for spot in (start, end)
        ]
        self.solid(rings, colour, "none")

    def post(
        self,
        foot: Point,
        height: float,
        radius: float,
        colour: Colour,
        top: float | None = None,
        sides: int = 7,
    ) -> None:
        x, y, z = foot
        rings = [
            [
                (x + math.cos(angle) * wide, level, z - math.sin(angle) * wide)
                for angle in (index / sides * math.tau for index in range(sides))
            ]
            for level, wide in ((y, radius), (y + height, radius if top is None else top))
        ]
        self.solid(rings, colour, "last")

    def ball(self, place: Point, size: Point, colour: Colour, detail: int = 6) -> None:
        x, y, z = place
        rings = []
        for row in range(1, detail):
            level = row / detail * math.pi
            rings.append(
                [
                    (
                        x + math.cos(angle) * math.sin(level) * size[0],
                        y - math.cos(level) * size[1],
                        z - math.sin(angle) * math.sin(level) * size[2],
                    )
                    for angle in (index / (detail + 2) * math.tau for index in range(detail + 2))
                ]
            )
        self.solid(rings, colour)

    def masonry(
        self,
        start: Point,
        end: Point,
        low: float,
        high: float,
        colour: Colour,
        block: tuple[float, float] = (0.52, 0.29),
        depth: float = 0.3,
    ) -> None:
        """A wall seen from its right side: rows of stones, and the joints behind them.

        The less `depth`, the darker they are.
        """
        (x1, z1), (x2, z2) = start, end
        length = math.hypot(x2 - x1, z2 - z1)
        along = ((x2 - x1) / length, (z2 - z1) / length)
        out = (-along[1], along[0])
        joint, gap = tuple(value * depth for value in colour), 0.012

        def spot(far: float, level: float, forward: float) -> Point:
            return (
                x1 + along[0] * far + out[0] * forward,
                level,
                z1 + along[1] * far + out[1] * forward,
            )

        self.face(
            [
                spot(0, low, -0.02),
                spot(length, low, -0.02),
                spot(length, high, -0.02),
                spot(0, high, -0.02),
            ],
            joint,
        )
        rows = max(1, round((high - low) / block[1]))
        tall = (high - low) / rows
        for row in range(rows):
            far = -block[0] * (0.5 if row % 2 else 0)
            while far < length - 0.02:
                wide = block[0] * self.random.uniform(0.8, 1.2)
                left, right = max(0, far) + gap, min(length, far + wide) - gap
                far += wide
                if right - left < 0.05:
                    continue
                level, forward = low + row * tall, self.random.uniform(0, STICKS_OUT)
                self.face(
                    [
                        spot(left, level + gap, forward),
                        spot(right, level + gap, forward),
                        spot(right, level + tall - gap, forward),
                        spot(left, level + tall - gap, forward),
                    ],
                    self.uneven(colour, 0.2),
                )

    def dry_wall(
        self,
        way: Sequence[Point],
        colour: Colour,
        tall: float = 0.46,
        thick: float = 0.3,
        sunk: float = 0.12,
    ) -> None:
        """Loose stones, one after another and one on top of another, along a line of the ground."""
        legs = [math.dist(one, other) for one, other in pairwise(way)]
        whole = sum(legs)

        def spot(far: float) -> Vector:
            for (one, other), leg in zip(pairwise(way), legs, strict=True):
                if far <= leg:
                    return Vector(one).lerp(Vector(other), max(0, far) / leg)
                far -= leg
            return Vector(way[-1])

        rows = ((0, 0.5, 1), (0.5, 0.82, 0.9), (0.82, 1, 1.12))
        for number, (low, high, wide) in enumerate(rows):
            far = 0.0
            while far < whole - 0.05:
                step = self.random.uniform(0.34, 0.58) * (0.7 if number == 1 else 1)
                end = whole if whole - far - step < 0.2 else far + step
                start, stop = spot(far), spot(end)
                along = stop - start
                flat = Vector((along.x, 0, along.z)).normalized()
                aside = Vector((-flat.z, 0, flat.x)) * thick * wide / 2
                bottom = -sunk if number == 0 else tall * low
                top = tall * high + self.random.uniform(-0.018, 0.018)
                inset = flat * 0.012
                rings = [
                    [
                        start + inset + aside + Vector((0, level, 0)),
                        stop - inset + aside + Vector((0, level, 0)),
                        stop - inset - aside + Vector((0, level, 0)),
                        start + inset - aside + Vector((0, level, 0)),
                    ]
                    for level in (bottom, top)
                ]
                self.solid(rings, self.uneven(colour, 0.22), "last")
                far = end

    def paving(
        self,
        corner: Point,
        size: tuple[float, float],
        level: float | tuple[float, float],
        colour: Colour,
        slab: tuple[float, float] = (0.6, 0.42),
        turn: float = 0,
    ) -> None:
        """Slabs from a corner, `size` to the east and to the south. It may go down on its way."""
        near, far = level if isinstance(level, tuple) else (level, level)
        cos, sin = math.cos(turn), math.sin(turn)
        joint, gap = tuple(value * 0.35 for value in colour), 0.012

        def spot(east: float, south: float, down: float = 0) -> Point:
            height = near + (far - near) * south / size[1] - down
            return (
                corner[0] + east * cos + south * sin,
                height,
                corner[1] - east * sin + south * cos,
            )

        wide, deep = size
        self.face(
            [
                spot(0, deep, 0.015),
                spot(wide, deep, 0.015),
                spot(wide, 0, 0.015),
                spot(0, 0, 0.015),
            ],
            joint,
        )
        rows = max(1, round(deep / slab[1]))
        for row in range(rows):
            top, bottom = row * deep / rows + gap, (row + 1) * deep / rows - gap
            left = -slab[0] * (0.5 if row % 2 else 0)
            while left < wide - 0.02:
                long = slab[0] * self.random.uniform(0.85, 1.15)
                start, end = max(0, left) + gap, min(wide, left + long) - gap
                left += long
                if end - start > 0.04:
                    self.face(
                        [spot(start, bottom), spot(end, bottom), spot(end, top), spot(start, top)],
                        self.uneven(colour, 0.13),
                    )

    def ring(
        self,
        middle: Point,
        inner: float,
        outer: float,
        colour: Colour,
        tall: float = 0,
        start: float = 0,
        end: float = math.tau,
        each: float = 0.3,
        uneven: float = 0,
        gap: float = 0,
    ) -> None:
        """Flat, or with a step if it is `tall`: kerbs, pavements and round islands."""
        x, y, z = middle
        steps = max(3, math.ceil((end - start) * outer / each))
        for step in range(steps):
            one = start + (end - start) * step / steps + gap / outer
            other = start + (end - start) * (step + 1) / steps - gap / outer
            shade = self.uneven(colour, uneven) if uneven else colour

            def spot(angle: float, far: float, level: float) -> Point:
                return (x + math.cos(angle) * far, y + level, z - math.sin(angle) * far)

            self.face(
                [spot(one, inner, tall), spot(one, outer, tall), spot(other, outer, tall)]
                + ([spot(other, inner, tall)] if inner > 0 else []),
                shade,
            )
            if tall:
                self.face(
                    [
                        spot(one, outer, 0),
                        spot(other, outer, 0),
                        spot(other, outer, tall),
                        spot(one, outer, tall),
                    ],
                    shade,
                )
                if inner > 0:
                    self.face(
                        [
                            spot(other, inner, 0),
                            spot(one, inner, 0),
                            spot(one, inner, tall),
                            spot(other, inner, tall),
                        ],
                        shade,
                    )

    def to_object(self, name: str, material: bpy.types.Material | None = None) -> bpy.types.Object:
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x, -z, y) for x, y, z in self.points], [], self.faces)
        colours = [(0.0, 0.0, 0.0)] * len(self.points)
        for corners, colour in zip(self.faces, self.colours, strict=True):
            for corner in corners:
                colours[corner] = tuple(min(1, max(0, value)) for value in colour)
        colour_corners(mesh, colours)
        mesh.materials.append(material or paint_material())
        mesh.validate()
        thing = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(thing)
        return thing


def lamp_material(name: str = "night", power: float = 1) -> bpy.types.Material:
    """What the website lights at night. With less `power`, it is a wall next to a lamp."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    material = paint_material(name)
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Emission Color"].default_value = (power, 0.72 * power, 0.36 * power, 1)
    shader.inputs["Emission Strength"].default_value = 1
    return material
