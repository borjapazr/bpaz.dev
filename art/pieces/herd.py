"""The cows of the meadows: the blonde ones of the country, and the black and white ones for milk.

Four of them are sculpted, and the others are the same ones standing somewhere else.

Usage: blender --background --python art/pieces/herd.py
"""

import sys
from pathlib import Path

import bpy
from mathutils import Matrix

sys.path.append(str(Path(__file__).parents[1]))
from lib.living import blonde, cow, patched
from lib.piece import export, new_scene

# Which one, where it is on the map and where it looks. 0 is to the south
HERD = (
    ("grazing-blonde", (63.4, 4.59, -1.3), 1.67),
    ("standing-patched", (66.0, 4.57, -0.3), 4.51),
    ("grazing-patched", (61.4, 4.57, -0.6), 1.34),
    ("standing-blonde", (66.6, 4.57, -2.6), 5.3),
    ("grazing-patched", (63.9, 4.58, -3.3), 3.28),
    ("standing-blonde", (61.2, 4.57, 1.2), 2.31),
    ("standing-patched", (-12.1, 3.45, 5.5), 4.32),
    ("grazing-blonde", (-11.3, 3.75, 4.1), 1.97),
    ("grazing-patched", (-10.9, 3.8, 6.6), 5.21),
)

new_scene()
sculpted = {
    "grazing-blonde": cow("grazing-blonde", blonde, grazes=True),
    "standing-blonde": cow("standing-blonde", blonde),
    "grazing-patched": cow("grazing-patched", patched(12), grazes=True),
    "standing-patched": cow("standing-patched", patched(5)),
}
things, used = [], set()
for kind, (x, y, z), turn in HERD:
    thing = sculpted[kind]
    if kind in used:
        thing = thing.copy()
        bpy.context.collection.objects.link(thing)
    used.add(kind)
    things.append(thing)
    thing.matrix_world = (
        Matrix.Translation((x, -z, y - 0.01))
        @ Matrix.Rotation(turn, 4, "Z")
        @ Matrix.Scale(1.04, 4)
    )
export("herd", things)
