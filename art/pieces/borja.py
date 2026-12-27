"""Borja, dressed to go out: an open overshirt, a white tee, dark jeans and retro sneakers.

His head is in `lib/portrait.py` and what he wears in `lib/wardrobe.py`. His forearms, with the
watch, and the yellow raincoat come from the sketch, already packed, in `borja-himself.glb`.

Usage: blender --background --python art/pieces/borja.py
"""

import sys
from pathlib import Path

import bmesh
import bpy

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import PIECES, export, new_scene, paint_material, together
from lib.portrait import head
from lib.somebody import ELBOW, SIDES, SKIN
from lib.wardrobe import jeans, overshirt, rain_hood, rolled, sleeve, sneakers, tee
from lib.works import ink

TOBACCO, TOBACCO_DARK, LINING = ink("#94643a"), ink("#744a28"), ink("#c79b6c")
ECRU = ink("#f2ede1")
INDIGO, SELVEDGE = ink("#26324a"), ink("#8593a6")
PINE = ink("#24503f")
HORN = ink("#3b2618")
YELLOW = ink("#f2c01e")


def himself() -> dict[str, bpy.types.Object]:
    """The parts that come made, with the paint of everybody."""
    bpy.ops.import_scene.gltf(filepath=str(PIECES / "borja-himself.glb"))
    parts = {thing.name: thing for thing in bpy.context.selected_objects if thing.type == "MESH"}
    bpy.context.view_layer.objects.active = next(iter(parts.values()))
    # Both sleeves of the raincoat share one shape
    bpy.ops.object.make_single_user(object=True, obdata=True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    for thing in parts.values():
        thing.data.materials.clear()
        thing.data.materials.append(paint_material())
    return parts


def raincoat(coat: bpy.types.Object) -> bpy.types.Object:
    """The hood that it had was half a shell behind the head: it goes, and a real one comes."""
    mesh = bmesh.new()
    mesh.from_mesh(coat.data)
    high = 0.71 - coat.location.z
    bmesh.ops.delete(mesh, geom=[one for one in mesh.verts if one.co.z > high], context="VERTS")
    mesh.to_mesh(coat.data)
    mesh.free()
    return together("move_coat", tuple(coat.location), [coat, *rain_hood(YELLOW)])


def forearm(side: int, bare: bpy.types.Object) -> bpy.types.Object:
    """His own, with the hand and the watch, and the sleeve rolled up over it."""
    pivot = (side * ELBOW[0], 0, ELBOW[2])
    return together(bare.name, pivot, [*rolled(side, TOBACCO, LINING), bare])


if __name__ == "__main__":
    new_scene()
    parts = himself()
    parts["move_head"] = head()
    parts["move_coat"] = raincoat(parts["move_coat"])
    for side, name in zip(SIDES, ("right", "left"), strict=True):
        parts[f"move_forearm-{name}"] = forearm(side, parts[f"move_forearm-{name}"])
        parts[f"move_arm-{name}"] = sleeve(side, TOBACCO)
    clothes = [*tee(ECRU, SKIN), *overshirt(TOBACCO, TOBACCO_DARK, HORN)]
    parts["move_shirt"] = together("move_shirt", (0, 0, 0), clothes)
    below = [*jeans(INDIGO, SELVEDGE), *sneakers(ECRU, PINE)]
    parts["move_body"] = together("move_body", (0, 0, 0), below)
    export("borja", list(parts.values()))
