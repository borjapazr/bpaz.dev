"""The sign of the buoy of an article about Blood, the language: a drop.

The other signs come from the sketch. `tools/world/src/float-buoys.ts` puts this one with them.

Usage: blender --background --python art/pieces/drop.py
"""

import math
import sys
from pathlib import Path

import bpy

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import Colour, export, finish, new_scene, together, tube

RED: Colour = (0.62, 0.014, 0.034)
SHINE: Colour = (0.92, 0.42, 0.42)
# In metres, from the middle of the sign. Its tip stays under the light of the buoy
TIP, RADIUS, LOW = 1.12, 0.8, -1.16
CENTRE = LOW + RADIUS
SIDES, RINGS = 28, 20


def outline() -> list[tuple[float, float]]:
    """From the tip down: how far from the middle, and how high. A bit hollow under the tip."""
    length = TIP - CENTRE
    # Where the straight side would leave the circle
    leaves = math.asin(RADIUS / length)
    edge = (RADIUS * math.cos(leaves), CENTRE + RADIUS * math.sin(leaves))
    side = [
        (edge[0] * (t - 0.16 * math.sin(math.pi * t)), TIP + (edge[1] - TIP) * t)
        for t in (step / 8 for step in range(1, 9))
    ]
    below = [
        (RADIUS * math.cos(a), CENTRE + RADIUS * math.sin(a))
        for a in (
            leaves - (leaves + math.pi / 2) * step / (RINGS - 8) for step in range(1, RINGS - 8)
        )
    ]
    return side + below


def drop() -> bpy.types.Object:
    rings = outline()
    points = [(0.0, 0.0, TIP)]
    for away, height in rings:
        for side in range(SIDES):
            a = side / SIDES * math.tau
            points.append((away * math.cos(a), away * math.sin(a), height))
    points.append((0.0, 0.0, LOW))
    last = len(points) - 1
    faces: list[tuple[int, ...]] = []
    for side in range(SIDES):
        after = (side + 1) % SIDES
        faces.append((0, 1 + side, 1 + after))
        for ring in range(len(rings) - 1):
            top, low = 1 + ring * SIDES, 1 + (ring + 1) * SIDES
            faces.append((top + side, low + side, low + after, top + after))
        end = 1 + (len(rings) - 1) * SIDES
        faces.append((end + side, last, end + after))
    mesh = bpy.data.meshes.new("drop")
    mesh.from_pydata(points, [], faces)
    mesh.validate()
    thing = bpy.data.objects.new("drop", mesh)
    bpy.context.collection.objects.link(thing)
    return finish(thing, RED)


def shine() -> bpy.types.Object:
    """Where the light stays on it, at the left of who looks. The front is where Y goes down."""
    spots = []
    for step in range(7):
        a = math.radians(168 + step * 11)
        flat, height = RADIUS * 0.72 * math.cos(a), CENTRE - RADIUS * 0.72 * math.sin(a) * 0.9
        depth = math.sqrt(max(0.0, RADIUS**2 - flat**2 - (height - CENTRE) ** 2))
        spots.append((flat, -depth, height))
    return tube(spots, [0.02, 0.05, 0.065, 0.07, 0.065, 0.05, 0.02], SHINE, 6)


if __name__ == "__main__":
    new_scene()
    export("drop", [together("move_drop", (0, 0, 0), [drop(), shine()])])
