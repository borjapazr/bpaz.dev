"""What only a slow render knows, saved so that the website can show it at once.

- ground.png: how much sky each spot of the ground sees. Houses, walls and trees stop floating.
- points.json: the same for each point of everything that does not repeat.
- shore.png: how far each spot of the sea is from land, for the foam and the shallow water.

Usage: blender --background --python art/world/bake_light.py
"""

import base64
import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

sys.path.append(str(Path(__file__).parent))
import scene as world

LIGHT = world.BUILD / "light"
GROUND_WIDTH = 2048
SHORE_WIDTH = 720
REACH = 3.2
SHORE_REACH = 6.0
WEST, EAST, NORTH, SOUTH = world.GROUND

LIGHT.mkdir(parents=True, exist_ok=True)
scene = world.start()
# Grass is too thin to darken anything, and who moves would leave a stain where they were
world.bring_pieces(without=("grass", "beyond", "borja", "copita", "herd"))
scene.world = bpy.data.worlds.new("white")
scene.world.light_settings.distance = REACH
scene.cycles.samples = 64
scene.render.bake.margin = 8
meshes = [thing for thing in bpy.data.objects if thing.type == "MESH"]


def select_only(thing: bpy.types.Object) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    thing.select_set(True)
    bpy.context.view_layer.objects.active = thing


def places_of(thing: bpy.types.Object) -> np.ndarray:
    local = np.empty(len(thing.data.vertices) * 3, dtype=np.float32)
    thing.data.vertices.foreach_get("co", local)
    matrix = np.array(thing.matrix_world, dtype=np.float32)
    return local.reshape(-1, 3) @ matrix[:3, :3].T + matrix[:3, 3]


def save(name: str, values: np.ndarray) -> None:
    """Rows go from the bottom up, like everything in Blender."""
    height, width = values.shape
    picture = bpy.data.images.new(name, width, height, is_data=True)
    grey = np.clip(values, 0, 1).astype(np.float32)
    picture.pixels = np.dstack([grey, grey, grey, np.ones_like(grey)]).ravel()
    picture.filepath_raw = str(LIGHT / f"{name}.png")
    picture.file_format = "PNG"
    picture.save()


def bake_ground() -> None:
    ground = next(thing for thing in meshes if thing["piece"] == "ground")
    layer = ground.data.uv_layers.new(name="map")
    ground.data.uv_layers.active = layer
    corners = np.empty(len(ground.data.loops), dtype=np.int32)
    ground.data.loops.foreach_get("vertex_index", corners)
    places = places_of(ground)[corners]
    across = (places[:, 0] - WEST) / (EAST - WEST)
    up = (places[:, 1] + SOUTH) / (SOUTH - NORTH)
    layer.data.foreach_set("uv", np.stack([across, up], axis=1).ravel())
    height = round(GROUND_WIDTH * (SOUTH - NORTH) / (EAST - WEST))
    picture = bpy.data.images.new("ground", GROUND_WIDTH, height, is_data=True)
    for slot in ground.material_slots:
        nodes = slot.material.node_tree.nodes
        nodes.active = nodes.new("ShaderNodeTexImage")
        nodes.active.image = picture
    # What lies flat on the ground would paint it black
    flat = [thing for thing in meshes if thing["piece"] in ("roads", "rivers")]
    for thing in flat:
        thing.hide_render = True
    select_only(ground)
    bpy.ops.object.bake(type="AO", target="IMAGE_TEXTURES")
    picture.filepath_raw = str(LIGHT / "ground.png")
    picture.file_format = "PNG"
    picture.save()
    for thing in flat:
        thing.hide_render = False


def bake_points() -> None:
    """All of them become one mesh, so the scene is prepared once and not hundreds of times."""
    single = [
        thing
        for thing in meshes
        if thing.data.users == 1 and thing["piece"] not in ("ground", "rivers")
    ]
    places, faces, ranges, start = [], [], [], 0
    for thing in single:
        own = places_of(thing)
        thing.data.calc_loop_triangles()
        triangles = np.empty(len(thing.data.loop_triangles) * 3, dtype=np.int32)
        thing.data.loop_triangles.foreach_get("vertices", triangles)
        places.append(own)
        faces.append(triangles.reshape(-1, 3) + start)
        ranges.append((thing["piece"], thing.data.name.rpartition("_")[2], start, len(own)))
        start += len(own)
        bpy.data.objects.remove(thing)
    mesh = bpy.data.meshes.new("everything")
    mesh.from_pydata(np.concatenate(places).tolist(), [], np.concatenate(faces).tolist())
    everything = bpy.data.objects.new("everything", mesh)
    bpy.context.collection.objects.link(everything)
    mesh.materials.append(bpy.data.materials.new("white"))
    layer = mesh.color_attributes.new("light", "FLOAT_COLOR", "POINT")
    mesh.color_attributes.active_color = layer
    select_only(everything)
    bpy.ops.object.bake(type="AO", target="VERTEX_COLORS")
    values = np.empty(start * 4, dtype=np.float32)
    layer.data.foreach_get("color", values)
    light = (255 * np.clip(values[::4], 0, 1)).round().astype(np.uint8)
    points: dict[str, dict[str, str]] = {}
    for piece, number, first, count in ranges:
        own = light[first : first + count].tobytes()
        points.setdefault(piece, {})[number] = base64.b64encode(own).decode()
    (LIGHT / "points.json").write_text(json.dumps(points))


def is_inside(rock: bpy.types.Object, place: Vector) -> bool:
    """Going up from inside a solid, its surface is crossed an odd number of times."""
    to_own = rock.matrix_world.inverted()
    start, up = to_own @ place, to_own.to_3x3() @ Vector((0, 0, 1))
    crossings = 0
    while crossings < 20:
        hit, reached, *_ = rock.ray_cast(start, up)
        if not hit:
            break
        crossings += 1
        start = reached + up * 0.001
    return crossings % 2 == 1


def measure_shore() -> None:
    west, east, north, south = world.SHORE
    height = round(SHORE_WIDTH * (south - north) / (east - west))
    for thing in meshes:
        thing.hide_set(thing["piece"] != "ground")
    cave = next(thing for thing in meshes if thing["piece"] == "cave")
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    land = np.zeros((height, SHORE_WIDTH), dtype=bool)
    down = Vector((0, 0, -1))
    for row in range(height):
        y = -south + (row + 0.5) * (south - north) / height
        for column in range(SHORE_WIDTH):
            x = west + (column + 0.5) * (east - west) / SHORE_WIDTH
            hit, place, *_ = scene.ray_cast(graph, Vector((x, y, 90)), down)
            land[row, column] = (hit and place.z > 0.02) or is_inside(cave, Vector((x, y, 0.05)))
    pixels = SHORE_WIDTH / (east - west)
    reach = round(SHORE_REACH * pixels)
    distance = np.where(land, 0.0, np.inf)
    padded = np.pad(land, reach)
    for down_by in range(-reach, reach + 1):
        for across_by in range(-reach, reach + 1):
            far = np.hypot(down_by, across_by)
            if far <= reach:
                moved = padded[
                    reach + down_by : reach + down_by + height,
                    reach + across_by : reach + across_by + SHORE_WIDTH,
                ]
                distance = np.where(moved & (distance > far), far, distance)
    save("shore", np.minimum(distance / reach, 1))


measure_shore()
for thing in meshes:
    thing.hide_set(False)
bake_ground()
bake_points()
print("LIGHT BAKED")
