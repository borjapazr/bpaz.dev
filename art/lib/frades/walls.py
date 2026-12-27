"""What the houses of the village share: their colours, their walls and what is written on them."""

import math

import bpy
from mathutils import Matrix

from lib.homestead import IRON, put, window
from lib.piece import finish
from lib.works import Works, ink

RUBBLE = ink("#a08a6c")
SALMON = ink("#d9a08c")
BLOCK = ink("#9a9b96")
WINE = ink("#7a2136")
PINK, BLUE, RED = ink("#e07aa8"), ink("#7a8fe0"), ink("#d8463a")


def plaster(
    w: Works, wide: float, deep: float, low: float, high: float, rise: float, colour
) -> None:
    """Four walls and both gables, a shade lighter towards the top: walls are never one colour."""
    x, z = wide / 2, deep / 2
    corners = [(-x, z), (x, z), (x, -z), (-x, -z)]
    steps = 4
    for one in range(4):
        (x1, z1), (x2, z2) = corners[one], corners[(one + 1) % 4]
        for step in range(steps):
            a, b = low + (high - low) * step / steps, low + (high - low) * (step + 1) / steps
            shade = tuple(value * (0.88 + 0.12 * step / steps) for value in colour)
            w.face([(x1, a, z1), (x2, a, z2), (x2, b, z2), (x1, b, z1)], shade)
    for side in (-1, 1):
        gable = [
            (side * x, high, side * z),
            (side * x, high, -side * z),
            (side * x, high + rise, 0),
        ]
        w.face(gable, colour)


def rubble(w: Works, wide: float, deep: float, low: float, high: float, colour, block) -> None:
    """A ground floor of small stones, from the four sides."""
    x, z = wide / 2, deep / 2
    for start, end in (
        ((-x, z), (x, z)),
        ((x, z), (x, -z)),
        ((x, -z), (-x, -z)),
        ((-x, -z), (-x, z)),
    ):
        w.masonry(start, end, low, high, colour, block, 0.62)


def lantern(w: Works, glow: Works, x: float, y: float, z: float) -> None:
    w.box((x, y + 0.13, z - 0.07), (0.03, 0.03, 0.16), IRON)
    glow.box((x, y, z), (0.085, 0.13, 0.085), ink("#ffe2ad"))
    w.post((x, y + 0.065, z), 0.075, 0.08, IRON, 0.005, 4)


def gutter(w: Works, wide: float, deep: float, eaves: float, out: float, colour) -> None:
    for side in (-1, 1):
        w.box(
            (0, eaves - 0.035, side * (deep / 2 + out + 0.02)), (wide + 0.32, 0.065, 0.075), colour
        )
        w.box(
            (side * (wide / 2 + 0.035), eaves / 2, side * (deep / 2 + 0.05)),
            (0.05, eaves, 0.05),
            colour,
        )


def writing(text: str, size: float, colour, place, turn: float = 0) -> bpy.types.Object:
    curve = bpy.data.curves.new(text, "FONT")
    curve.body, curve.size = text, size
    curve.align_x, curve.align_y = "CENTER", "CENTER"
    curve.extrude, curve.resolution_u = 0.006, 2
    thing = bpy.data.objects.new(text, curve)
    bpy.context.collection.objects.link(thing)
    bpy.context.view_layer.objects.active = thing
    bpy.ops.object.select_all(action="DESELECT")
    thing.select_set(True)
    bpy.ops.object.convert(target="MESH")
    thing = bpy.context.object
    finish(thing, colour)
    for polygon in thing.data.polygons:
        polygon.use_smooth = False
    x, y, z = place
    thing.matrix_world = (
        Matrix.Translation((x, -z, y))
        @ Matrix.Rotation(turn, 4, "Z")
        @ Matrix.Rotation(math.pi / 2, 4, "X")
    )
    return thing


def side_window(w, glow, east, y, z, wide, tall, blind, is_lit=True) -> None:
    piece, light = Works(3), Works(4)
    window(piece, light, 0, 0, 0, wide, tall, blind, is_lit=is_lit)
    turn = math.pi / 2 if east > 0 else -math.pi / 2
    put(w, piece, (east, y, z), turn)
    put(glow, light, (east, y, z), turn)
