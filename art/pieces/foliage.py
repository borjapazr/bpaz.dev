"""Leaves for every tree of the map.

A crown is a dark heart covered with loose leaves. Every leaf looks outwards, so light falls on it
as if it were a soft ball, while its outline is the one of a tree.

Each plant comes twice. From afar a tree is ten dots on a screen, and there are thousands: the
ones called `-far` are what is left of it then, a few faces with the light of the leaves on them.

Usage: blender --background --python art/pieces/foliage.py
"""

import math
import random
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import colour_corners, export, new_scene, paint_material

GOLDEN_ANGLE = math.pi * (3 - math.sqrt(5))
BARK = (0.36, 0.27, 0.19)


class Plant:
    """Collects geometry with the colour and the normal that each point needs."""

    def __init__(self, name: str) -> None:
        self.name = name
        self.shape = bmesh.new()
        self.colours: list[tuple[float, float, float]] = []
        self.normals: list[Vector] = []

    def point(
        self, place: Vector, normal: Vector, colour: tuple[float, float, float]
    ) -> bmesh.types.BMVert:
        self.colours.append(colour)
        self.normals.append(normal.normalized())
        return self.shape.verts.new(place)

    def crown(self, centre: Vector, size: Vector, leaves: int, leaf: float) -> None:
        self.heart(centre, size * 0.74)
        for index in range(leaves):
            height = 1 - 2 * (index + 0.5) / leaves
            turn = index * GOLDEN_ANGLE + random.uniform(-0.35, 0.35)
            ring = math.sqrt(1 - height * height)
            outwards = Vector((ring * math.cos(turn), ring * math.sin(turn), height))
            reach = random.uniform(0.8, 1.0)
            place = centre + Vector(a * b for a, b in zip(outwards, size, strict=True)) * reach
            # Under the tree there is less light, and the leaves that stick out get more
            light = (0.62 + 0.38 * (height * 0.5 + 0.5)) * (0.55 + 0.5 * reach)
            light *= random.uniform(0.86, 1.12)
            self.leaf(place, outwards, leaf * random.uniform(0.75, 1.2), light)

    def leaf(self, place: Vector, outwards: Vector, size: float, light: float) -> None:
        """Two triangles: a rhombus that hangs a little."""
        side = outwards.cross(Vector((0, 0, 1)))
        side = side.normalized() if side.length > 1e-3 else Vector((1, 0, 0))
        along = side.cross(outwards).normalized()
        turn = Matrix.Rotation(random.uniform(-0.9, 0.9), 3, outwards)
        tilt = Matrix.Rotation(random.uniform(-0.75, 0.15), 3, side)
        side, along = turn @ side, turn @ (tilt @ along)
        width = size * random.uniform(0.5, 0.68)
        colour = (light, light, light * 0.94)
        corners = [
            self.point(place + offset, outwards, colour)
            for offset in (along * size, -side * width, -along * size * 0.8, side * width)
        ]
        first = self.shape.faces.new((corners[0], corners[1], corners[2]))
        self.shape.faces.new((corners[0], corners[2], corners[3]))
        first.normal_update()
        if first.normal.dot(outwards) < 0:
            for face in corners[0].link_faces:
                face.normal_flip()

    def heart(self, centre: Vector, size: Vector) -> None:
        ball = bmesh.new()
        bmesh.ops.create_icosphere(ball, subdivisions=1, radius=1)
        points = []
        for vertex in ball.verts:
            place = centre + Vector(a * b for a, b in zip(vertex.co, size, strict=True))
            shade = 0.34 + 0.12 * vertex.co.z
            points.append(self.point(place, vertex.co, (shade, shade * 1.02, shade * 0.9)))
        for face in ball.faces:
            self.shape.faces.new([points[vertex.index] for vertex in face.verts])
        ball.free()

    def ball(self, centre: Vector, size: Vector, faces: int = 20) -> None:
        """A crown seen from afar, as wide as its leaves and with their light."""
        ball = bmesh.new()
        if faces == 8:
            bmesh.ops.create_uvsphere(ball, u_segments=4, v_segments=2, radius=1)
        else:
            bmesh.ops.create_icosphere(ball, subdivisions=1, radius=1)
        ball.verts.ensure_lookup_table()
        points = []
        for vertex in ball.verts:
            place = centre + Vector(a * b for a, b in zip(vertex.co, size, strict=True))
            light = 0.66 + 0.2 * vertex.co.z
            points.append(self.point(place, vertex.co, (light, light, light * 0.93)))
        for face in ball.faces:
            self.shape.faces.new([points[vertex.index] for vertex in face.verts])
        ball.free()

    def trunk(
        self, bottom: Vector, top: Vector, wide: float, narrow: float, sides: int = 5
    ) -> None:
        rings = []
        for place, radius, light in ((bottom, wide, 0.75), (top, narrow, 0.95)):
            ring = []
            for index in range(sides):
                turn = 2 * math.pi * index / sides
                outwards = Vector((math.cos(turn), math.sin(turn), 0))
                colour = tuple(channel * light for channel in BARK)
                ring.append(self.point(place + outwards * radius, outwards, colour))
            rings.append(ring)
        for index in range(sides):
            after = (index + 1) % sides
            self.shape.faces.new(
                (rings[0][index], rings[0][after], rings[1][after], rings[1][index])
            )

    def finish(self) -> bpy.types.Object:
        mesh = bpy.data.meshes.new(self.name)
        self.shape.to_mesh(mesh)
        self.shape.free()
        for polygon in mesh.polygons:
            polygon.use_smooth = True
        mesh.normals_split_custom_set_from_vertices(self.normals)
        colour_corners(mesh, self.colours)
        mesh.materials.append(paint_material())
        plant = bpy.data.objects.new(self.name, mesh)
        bpy.context.collection.objects.link(plant)
        return plant


def crown() -> bpy.types.Object:
    """One ball of leaves. Trees near the roads have about nine."""
    plant = Plant("crown")
    plant.crown(Vector((0, 0, 0)), Vector((1, 1, 1)), leaves=46, leaf=0.42)
    return plant.finish()


def bush() -> bpy.types.Object:
    """The same with fewer leaves: there are thousands, and they are small."""
    plant = Plant("bush")
    plant.crown(Vector((0, 0, 0)), Vector((1, 1, 1)), leaves=22, leaf=0.55)
    return plant.finish()


def grove() -> bpy.types.Object:
    """Three crowns together, for the woods."""
    plant = Plant("grove")
    plant.crown(Vector((0.02, 0.02, 0.9)), Vector((0.62, 0.6, 0.58)), leaves=34, leaf=0.3)
    plant.crown(Vector((0.45, -0.32, 0.62)), Vector((0.48, 0.46, 0.4)), leaves=22, leaf=0.27)
    plant.crown(Vector((-0.44, 0.3, 0.6)), Vector((0.5, 0.48, 0.4)), leaves=22, leaf=0.27)
    return plant.finish()


def eucalyptus() -> bpy.types.Object:
    """Tall, thin and with its leaves up there."""
    plant = Plant("eucalyptus")
    plant.trunk(Vector((0, 0, -0.05)), Vector((0.05, 0.02, 1.7)), wide=0.06, narrow=0.03)
    plant.crown(Vector((0.04, 0, 1.62)), Vector((0.28, 0.28, 0.66)), leaves=30, leaf=0.2)
    plant.crown(Vector((0.3, -0.08, 1.2)), Vector((0.24, 0.24, 0.42)), leaves=18, leaf=0.17)
    return plant.finish()


def far_away() -> list[bpy.types.Object]:
    """The same four, from where nobody can count their leaves."""
    crown, bush, grove, eucalyptus = (
        Plant(f"{name}-far") for name in ("crown", "bush", "grove", "eucalyptus")
    )
    crown.ball(Vector((0, 0, 0)), Vector((1.02, 1.02, 1.02)))
    bush.ball(Vector((0, 0, 0)), Vector((1.12, 1.12, 1.1)), faces=8)
    grove.ball(Vector((0.02, 0.02, 0.9)), Vector((0.64, 0.62, 0.6)))
    grove.ball(Vector((0.45, -0.32, 0.62)), Vector((0.54, 0.52, 0.46)), faces=8)
    grove.ball(Vector((-0.44, 0.3, 0.6)), Vector((0.56, 0.54, 0.46)), faces=8)
    foot, top = Vector((0, 0, -0.05)), Vector((0.05, 0.02, 1.5))
    eucalyptus.trunk(foot, top, wide=0.07, narrow=0.04, sides=3)
    eucalyptus.ball(Vector((0.04, 0, 1.62)), Vector((0.29, 0.29, 0.68)))
    eucalyptus.ball(Vector((0.3, -0.08, 1.2)), Vector((0.27, 0.27, 0.46)), faces=8)
    return [crown.finish(), bush.finish(), grove.finish(), eucalyptus.finish()]


random.seed(1997)
new_scene()
export("foliage", [crown(), bush(), grove(), eucalyptus(), *far_away()])
