"""One skin over a skeleton: for who has no clothes to hide where a part ends and another begins."""

from dataclasses import dataclass

import bpy

from lib.piece import Place


@dataclass(frozen=True)
class Bone:
    name: str
    over: str | None
    """The one that carries it."""
    start: Place
    """Where it turns."""
    end: Place


def _armature(name: str, bones: list[Bone], as_they_are: bool) -> bpy.types.Object:
    """As the bones are, to know what of the skin goes with each one; or all of them looking up."""
    armature = bpy.data.objects.new(name, bpy.data.armatures.new(name))
    bpy.context.collection.objects.link(armature)
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.mode_set(mode="EDIT")
    for bone in bones:
        x, y, z = bone.start
        if "-right" in bone.name:
            x = -x
        one = armature.data.edit_bones.new(f"move_{bone.name}")
        one.head = (x, y, z)
        end = bone.end if as_they_are else (bone.start[0], y, z + 0.05)
        one.tail = (-end[0] if "-right" in bone.name else end[0], end[1], end[2])
        one.roll = 0
        if bone.over:
            one.parent = armature.data.edit_bones[f"move_{bone.over}"]
    bpy.ops.object.mode_set(mode="OBJECT")
    return armature


def _only(*things: bpy.types.Object) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    for thing in things:
        thing.select_set(True)
    bpy.context.view_layer.objects.active = things[-1]


def dress_skeleton(
    name: str,
    bones: list[Bone],
    skin: bpy.types.Object,
    stuck: dict[str, list[bpy.types.Object]],
) -> list[bpy.types.Object]:
    """
    Ties a skin to its bones, each point to the ones that it has near. What is stuck to a bone goes
    only with it.

    Every bone looks up in what is exported, whatever its own way is: the website turns them round
    the axes of the map, and it does not have to know how each one was laid. It finds them as
    `move_…`, like the parts of anybody.
    """
    real = _armature("real", bones, True)
    _only(skin, real)
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")
    loose = [point.index for point in skin.data.vertices if not point.groups]
    if loose:
        message = f"{len(loose)} points of {name} go with no bone"
        raise RuntimeError(message)
    skin.modifiers.clear()
    skin.parent = None
    for bone, parts in stuck.items():
        for part in parts:
            group = part.vertex_groups.new(name=f"move_{bone}")
            group.add(range(len(part.data.vertices)), 1, "REPLACE")
    everything = [part for parts in stuck.values() for part in parts]
    _only(*everything, skin)
    bpy.ops.object.join()
    whole = bpy.context.object
    whole.name = whole.data.name = name
    # A card reads four of them for each point
    bpy.ops.object.vertex_group_limit_total(group_select_mode="ALL", limit=4)
    bpy.ops.object.vertex_group_normalize_all(group_select_mode="ALL", lock_active=False)
    bpy.data.objects.remove(real)
    skeleton = _armature("skeleton", bones, False)
    whole.parent = skeleton
    whole.modifiers.new("skeleton", "ARMATURE").object = skeleton
    return [skeleton, whole]
