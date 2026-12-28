"""The wordmark of Inditex, as the company publishes it: one outline of 1085 by 217."""

import tempfile
from pathlib import Path

import bpy
from mathutils import Matrix

from lib.piece import Colour, Place, finish

WIDE, TALL = 1085.34, 216.71
OUTLINE = (
    "M39.58 0L0 0L0 216.71L39.6 216.71L39.58 0ZM249.91 0L210.31 0L210.31 150.21L98.97 0L59.38"
    " 0L59.38 216.71L98.97 216.71L98.97 66.49L210.33 216.71L249.93 216.71L249.91 0ZM353.85,0h"
    "-84.14V216.71h84.14c28.7-.03,56.21-11.46,76.51-31.78,20.28-20.31,31.7-47.84,31.74-76.56-"
    ".04-28.72-11.45-56.26-31.74-76.57C410.07,11.47,382.55,.03,353.85,0Zm63.46,134.63c-3.45,8"
    ".34-8.51,15.92-14.89,22.3-6.38,6.38-13.95,11.44-22.29,14.88-8.34,3.44-17.27,5.2-26.28,5."
    "18h-44.54V39.56h44.54c9.02-.02,17.96,1.74,26.31,5.19,8.34,3.45,15.92,8.51,22.3,14.9,6.38"
    ",6.39,11.44,13.98,14.88,22.33,3.44,8.35,5.21,17.3,5.19,26.34,0,9.03-1.76,17.97-5.21,26.3"
    "1ZM516.51 0L476.95 0L476.95 216.71L516.54 216.71L516.51 0ZM709.53 0L536.3 0L536.3 39.65L"
    "603.17 39.65L603.17 216.71L642.77 216.71L642.77 39.56L709.59 39.56L709.53 0ZM879.59 176."
    "99L768.86 176.99L768.86 128.14L879.59 128.14L879.59 88.49L768.86 88.49L768.86 39.56L879."
    "59 39.56L879.59 0L729.33 0L729.33 216.71L879.59 216.71L879.59 176.99ZM1013.1,106.37L1083"
    ".57,0h-49.13l-45.43,70.47L943.56,0h-49.13l70.47,106.46-72.41,110.24h49.45l46.98-74.36,46"
    ".96,74.36h49.46l-72.24-110.33Z"
)


def wordmark(
    tall: float, colour: Colour, place: Place, turn: float, deep: float = 0.02
) -> bpy.types.Object:
    """Standing on a wall, centred on its place, with some thickness."""
    with tempfile.TemporaryDirectory() as folder:
        file = Path(folder) / "wordmark.svg"
        file.write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {WIDE} {TALL}">'
            f'<path d="{OUTLINE}"/></svg>'
        )
        before = set(bpy.data.objects)
        bpy.ops.import_curve.svg(filepath=str(file))
    curves = [thing for thing in bpy.data.objects if thing not in before]
    bpy.ops.object.select_all(action="DESELECT")
    for curve in curves:
        curve.select_set(True)
        curve.data.dimensions, curve.data.resolution_u = "2D", 3
        curve.data.materials.clear()
    bpy.context.view_layer.objects.active = curves[0]
    bpy.ops.object.convert(target="MESH")
    if len(curves) > 1:
        bpy.ops.object.join()
    thing = bpy.context.object
    bpy.ops.object.transform_apply()
    xs = [vertex.co.x for vertex in thing.data.vertices]
    ys = [vertex.co.y for vertex in thing.data.vertices]
    size = tall / (max(ys) - min(ys))
    middle = Matrix.Translation((-(max(xs) + min(xs)) / 2, -(max(ys) + min(ys)) / 2, 0))
    solid = thing.modifiers.new("solid", "SOLIDIFY")
    solid.thickness, solid.offset = deep / size, 1
    bpy.ops.object.modifier_apply(modifier=solid.name)
    finish(thing, colour)
    for polygon in thing.data.polygons:
        polygon.use_smooth = False
    x, y, z = place
    thing.matrix_world = (
        Matrix.Translation((x, -z, y))
        @ Matrix.Rotation(turn, 4, "Z")
        @ Matrix.Rotation(1.5707963, 4, "X")
        @ Matrix.Scale(size, 4)
        @ middle
    )
    return thing
