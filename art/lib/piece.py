"""What every piece of the map shares: how it is painted and how it leaves Blender."""

from pathlib import Path

import bpy
import numpy as np

Colour = tuple[float, float, float]
Place = tuple[float, float, float]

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


def points_of(thing: bpy.types.Object) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Where its points are, as three lists: the shapes of `solid` understand them like that."""
    places = np.empty(len(thing.data.vertices) * 3, dtype=np.float32)
    thing.data.vertices.foreach_get("co", places)
    return tuple(places.reshape(-1, 3).T)


def finish(thing: bpy.types.Object, colours: np.ndarray | Colour) -> bpy.types.Object:
    """Smooth, and painted: one colour for each point, or one for everything."""
    for polygon in thing.data.polygons:
        polygon.use_smooth = True
    each = np.broadcast_to(np.asarray(colours, dtype=float), (len(thing.data.vertices), 3))
    colour_corners(thing.data, [tuple(row) for row in np.clip(each, 0, 1)])
    thing.data.materials.append(paint_material())
    return thing


def bead(place: Place, size: Place, colour: Colour, detail: int = 8) -> bpy.types.Object:
    """A small ball: eyes, noses, buttons."""
    bpy.ops.mesh.primitive_uv_sphere_add(segments=detail + 2, ring_count=detail, radius=1)
    thing = bpy.context.object
    thing.scale, thing.location = size, place
    bpy.ops.object.transform_apply()
    return finish(thing, colour)


def together(name: str, pivot: Place, parts: list[bpy.types.Object]) -> bpy.types.Object:
    """One object that turns around its pivot."""
    bpy.ops.object.select_all(action="DESELECT")
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    thing = bpy.context.object
    thing.name = thing.data.name = name
    bpy.context.scene.cursor.location = pivot
    bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
    return thing


def export(name: str, things: list[bpy.types.Object], folder: Path = PIECES) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    for thing in things:
        thing.select_set(True)
        thing.data.calc_loop_triangles()
        print(f"{thing.name}: {len(thing.data.loop_triangles)} triangles")
    bpy.ops.export_scene.gltf(
        filepath=str(folder / f"{name}.glb"),
        use_selection=True,
        export_format="GLB",
        export_vertex_color="ACTIVE",
        export_yup=True,
    )
