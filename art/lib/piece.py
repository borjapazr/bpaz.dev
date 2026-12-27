"""What every piece of the map shares: how it is painted and how it leaves Blender."""

from pathlib import Path

import bpy

PIECES = Path(__file__).resolve().parents[1] / "pieces"


def new_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def paint_material(name: str = "paint") -> bpy.types.Material:
    """One material for everything: colour comes from the points of each mesh."""
    if name in bpy.data.materials:
        return bpy.data.materials[name]
    material = bpy.data.materials.new(name)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 1
    shader.inputs["Metallic"].default_value = 0
    colour = nodes.new("ShaderNodeVertexColor")
    colour.layer_name = "Color"
    links.new(colour.outputs["Color"], shader.inputs["Base Color"])
    material.use_backface_culling = True
    return material


def rock_material() -> bpy.types.Material:
    """The website and the renders recognise this name and add the texture of granite."""
    return paint_material("rock")


def colour_corners(mesh: bpy.types.Mesh, by_vertex: list[tuple[float, float, float]]) -> None:
    layer = mesh.color_attributes.new("Color", "BYTE_COLOR", "CORNER")
    for loop in mesh.loops:
        layer.data[loop.index].color = (*by_vertex[loop.vertex_index], 1)


def export(name: str, things: list[bpy.types.Object]) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    for thing in things:
        thing.select_set(True)
        thing.data.calc_loop_triangles()
        print(f"{thing.name}: {len(thing.data.loop_triangles)} triangles")
    bpy.ops.export_scene.gltf(
        filepath=str(PIECES / f"{name}.glb"),
        use_selection=True,
        export_format="GLB",
        export_vertex_color="ACTIVE",
        export_yup=True,
    )
