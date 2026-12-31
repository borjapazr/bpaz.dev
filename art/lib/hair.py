"""The hair of an animal, for the pictures. The website grows it by itself, in layers."""

import bpy
import numpy as np
from mathutils import Matrix

from lib.works import ink

# How many hairs, of how many points each one, and how thick they are, in metres, at both ends
HAIRS, POINTS = 26_000, 5
ROOT, TIP = 0.0019, 0.0004
# Shorter than this it is skin, as in `apps/web/src/world/scene/materials/fur.ts`
BALD = 0.0015


def bend(skeleton: bpy.types.Object, pose: dict[str, list[float]]) -> None:
    """
    Puts an animal in a pose of the website: what each bone turns round the axes of the map, where
    up is the second one and the south the third.
    """
    for name, (across, over, along) in pose.items():
        bone = skeleton.pose.bones[name]
        turn = (
            Matrix.Rotation(across, 3, "X")
            @ Matrix.Rotation(over, 3, "Z")
            @ Matrix.Rotation(-along, 3, "Y")
        )
        rest = bone.bone.matrix_local.to_3x3()
        bone.rotation_mode = "QUATERNION"
        bone.rotation_quaternion = (rest.inverted() @ turn @ rest).to_quaternion()
    bpy.context.view_layer.update()


def _hair_material() -> bpy.types.Material:
    """White, and a bit of light goes through it."""
    material = bpy.data.materials.new("hair")
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*ink("#fbf6ec"), 1)
    shader.inputs["Roughness"].default_value = 0.85
    shader.inputs["Transmission Weight"].default_value = 0.12
    return material


def _turns(skin: bpy.types.Object, skeleton: bpy.types.Object) -> tuple[np.ndarray, np.ndarray]:
    """What its bones do to each point of the skin: how it turns, and how far it goes."""
    count = len(skin.data.vertices)
    turns, goes, whole = np.zeros((count, 3, 3)), np.zeros((count, 3)), np.zeros(count)
    moves = {
        group.index: np.array(bone.matrix @ bone.bone.matrix_local.inverted())
        for group in skin.vertex_groups
        if (bone := skeleton.pose.bones.get(group.name))
    }
    for index, point in enumerate(skin.data.vertices):
        for tie in point.groups:
            move = moves.get(tie.group)
            if move is None:
                continue
            turns[index] += move[:3, :3] * tie.weight
            goes[index] += move[:3, 3] * tie.weight
            whole[index] += tie.weight
    return turns / whole[:, None, None], goes / whole[:, None]


def grow(skin: bpy.types.Object, skeleton: bpy.types.Object) -> bpy.types.Object:
    """Thousands of hairs over a skin that says, at each point, where the tip of its hair is."""
    mesh = skin.data
    mesh.calc_loop_triangles()
    count = len(mesh.vertices)
    places, looks, tips = (np.empty(count * 3, dtype=np.float32) for _ in range(3))
    mesh.vertices.foreach_get("co", places)
    mesh.vertices.foreach_get("normal", looks)
    mesh.attributes["_HAIR"].data.foreach_get("vector", tips)
    places, looks, tips = places.reshape(-1, 3), looks.reshape(-1, 3), tips.reshape(-1, 3)
    # What an attribute says is in the axes of the website
    tips = np.stack((tips[:, 0], -tips[:, 2], tips[:, 1]), axis=1)
    faces = np.array([face.vertices for face in mesh.loop_triangles])
    faces = faces[(np.linalg.norm(tips[faces], axis=2) > BALD).all(axis=1)]
    one, other, third = (places[faces[:, corner]] for corner in range(3))
    sizes = np.linalg.norm(np.cross(other - one, third - one), axis=1)

    chance = np.random.default_rng(7)
    chosen = faces[chance.choice(len(faces), HAIRS, p=sizes / sizes.sum())]
    parts = np.sqrt(chance.random((HAIRS, 2)))
    shares = np.stack(
        (1 - parts[:, 0], parts[:, 0] * (1 - parts[:, 1]), parts[:, 0] * parts[:, 1]), axis=1
    )
    between = lambda values: np.einsum("nc,nc...->n...", shares, values[chosen])  # noqa: E731
    turns, goes = _turns(skin, skeleton)
    root, look, tip = between(places), between(looks), between(tips)
    tip = tip * chance.uniform(0.72, 1.05, (HAIRS, 1))
    # No two of them go to the same place
    tip += chance.normal(0, 0.12, (HAIRS, 3)) * np.linalg.norm(tip, axis=1, keepdims=True)
    turn, go = between(turns), between(goes)
    long = np.linalg.norm(tip, axis=1, keepdims=True)

    points = np.empty((HAIRS, POINTS, 3), dtype=np.float32)
    for step in range(POINTS):
        high = step / (POINTS - 1)
        at = root + tip * high + look * long * 0.55 * high * (1 - high)
        points[:, step] = np.einsum("nij,nj->ni", turn, at) + go
    curves = bpy.data.hair_curves.new("hair")
    curves.add_curves([POINTS] * HAIRS)
    curves.position_data.foreach_set("vector", points.ravel())
    thick = np.tile(np.linspace(ROOT, TIP, POINTS), HAIRS).astype(np.float32)
    curves.attributes.new("radius", "FLOAT", "POINT").data.foreach_set("value", thick)
    curves.materials.append(_hair_material())
    hair = bpy.data.objects.new("hair", curves)
    bpy.context.collection.objects.link(hair)
    hair.parent = skeleton
    return hair
