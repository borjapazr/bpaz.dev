"""The whole world inside Blender: the same pieces the website downloads, under real light."""

import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

REPOSITORY = Path(__file__).resolve().parents[2]
sys.path.append(str(REPOSITORY / "art"))
from lib import hair
from lib.card import use_card

PIECES = REPOSITORY / "art/build/pieces"
BUILD = REPOSITORY / "art/build"
# What the map is painted with, and the task that leaves each one there
FROM_ABOVE = BUILD / "top.jpg"
FAR_LAND = BUILD / "raw/beyond.png"
COAST = BUILD / "light/shore.png"

# The same areas as packages/map-data: west, east, north and south
GROUND = (-62, 98, -112, 104)
BEYOND = (-90, 620, -150, 620)
SHORE = (-82, 98, -126, 112)

ROCK = REPOSITORY / "art/textures/rock.png"
ROCK_SIZE = 5.5
GRANITE = (0.32, 0.3, 0.26)

# Three.js looks along Y up and Blender along Z up
TO_BLENDER = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1)))


def needs(*files: tuple[Path, str]) -> None:
    """Stops before the first render if something is missing, and says which task makes it."""
    missing = [
        f"Not there: {file.relative_to(REPOSITORY)}. {how}"
        for file, how in files
        if not file.exists()
    ]
    if missing:
        raise SystemExit("\n".join(missing))


def start() -> bpy.types.Scene:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    bpy.ops.preferences.addon_enable(module="cycles")
    use_card(scene)
    return scene


def new_material(name: str, roughness: float) -> tuple[bpy.types.Material, bpy.types.Node]:
    material = bpy.data.materials.new(name)
    shader = material.node_tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = roughness
    return material, shader


def place_on_map(nodes, links, picture: Path, area: tuple[float, ...]) -> bpy.types.Node:
    """A picture of the map, laid where it belongs: its place is its coordinate."""
    west, east, north, south = area
    position = nodes.new("ShaderNodeNewGeometry")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.vector_type = "POINT"
    mapping.inputs["Scale"].default_value = (1 / (east - west), 1 / (south - north), 0)
    mapping.inputs["Location"].default_value = (-west / (east - west), south / (south - north), 0)
    image = nodes.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(str(picture), check_existing=True)
    image.extension = "EXTEND"
    links.new(position.outputs["Position"], mapping.inputs["Vector"])
    links.new(mapping.outputs["Vector"], image.inputs["Vector"])
    return image


def seen_from_above(name: str, picture: Path, area: tuple[float, ...]) -> bpy.types.Material:
    material, shader = new_material(name, 0.95)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    image = place_on_map(nodes, links, picture, area)
    links.new(image.outputs["Color"], shader.inputs["Base Color"])
    return material


def water(name: str, colour: tuple[float, float, float], wave: float) -> bpy.types.Material:
    material, shader = new_material(name, 0.12)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader.inputs["Base Color"].default_value = (*colour, 1)
    shader.inputs["IOR"].default_value = 1.33
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 1.1
    noise.inputs["Detail"].default_value = 6
    position = nodes.new("ShaderNodeNewGeometry")
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = wave
    bump.inputs["Distance"].default_value = 0.25
    links.new(position.outputs["Position"], noise.inputs["Vector"])
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    return material


def granite(nodes, links, tint: bpy.types.NodeSocket) -> bpy.types.NodeSocket:
    """The texture of the rock seen from three sides, so it never stretches. Grey is neutral."""
    place = nodes.new("ShaderNodeNewGeometry")
    size = nodes.new("ShaderNodeVectorMath")
    size.operation = "SCALE"
    size.inputs["Scale"].default_value = 1 / ROCK_SIZE
    image = nodes.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(str(ROCK), check_existing=True)
    image.projection = "BOX"
    image.projection_blend = 0.3
    double = nodes.new("ShaderNodeMix")
    double.data_type, double.blend_type = "RGBA", "MULTIPLY"
    double.clamp_result = False
    double.inputs["Factor"].default_value = 1
    double.inputs[7].default_value = (4.6, 4.6, 4.6, 1)
    colour = nodes.new("ShaderNodeMix")
    colour.data_type, colour.blend_type = "RGBA", "MULTIPLY"
    colour.clamp_result = False
    colour.inputs["Factor"].default_value = 1
    links.new(place.outputs["Position"], size.inputs["Vector"])
    links.new(size.outputs["Vector"], image.inputs["Vector"])
    links.new(image.outputs["Color"], double.inputs[6])
    links.new(double.outputs[2], colour.inputs[6])
    links.new(tint, colour.inputs[7])
    return colour.outputs[2]


def make_rock(material: bpy.types.Material) -> None:
    nodes, links = material.node_tree.nodes, material.node_tree.links
    base = nodes["Principled BSDF"].inputs["Base Color"]
    links.new(granite(nodes, links, base.links[0].from_socket), base)


def show_rock_on_slopes(material: bpy.types.Material) -> None:
    """The picture from above has nothing to say about a wall."""
    nodes, links = material.node_tree.nodes, material.node_tree.links
    base = nodes["Principled BSDF"].inputs["Base Color"]
    face = nodes.new("ShaderNodeNewGeometry")
    split = nodes.new("ShaderNodeSeparateXYZ")
    steep = nodes.new("ShaderNodeMapRange")
    steep.interpolation_type = "SMOOTHSTEP"
    steep.inputs["From Min"].default_value, steep.inputs["From Max"].default_value = 0.66, 0.46
    tint = nodes.new("ShaderNodeRGB")
    tint.outputs[0].default_value = (*GRANITE, 1)
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    links.new(face.outputs["Normal"], split.inputs["Vector"])
    links.new(split.outputs["Z"], steep.inputs["Value"])
    links.new(steep.outputs["Result"], mix.inputs["Factor"])
    links.new(base.links[0].from_socket, mix.inputs[6])
    links.new(granite(nodes, links, tint.outputs[0]), mix.inputs[7])
    links.new(mix.outputs[2], base)


def tint_by_object(material: bpy.types.Material) -> None:
    """Multiplies the colour of a material by the one each instance brings."""
    nodes, links = material.node_tree.nodes, material.node_tree.links
    socket = nodes["Principled BSDF"].inputs["Base Color"]
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MULTIPLY"
    mix.inputs["Factor"].default_value = 1
    if socket.is_linked:
        links.new(socket.links[0].from_socket, mix.inputs[6])
    else:
        mix.inputs[6].default_value = socket.default_value
    links.new(nodes.new("ShaderNodeObjectInfo").outputs["Color"], mix.inputs[7])
    links.new(mix.outputs[2], socket)


def instance_number(name: str) -> int:
    return int(name.rpartition(".")[2]) if "." in name else 0


def tint_copies(arrived: list[bpy.types.Object], mesh: str, colours: list[list[float]]) -> None:
    """Gives each copy of a mesh the colour that the importer forgot."""
    copies = [thing for thing in arrived if thing.name.partition(".")[0] == mesh]
    for thing in copies:
        number = instance_number(thing.name)
        if number < len(colours):
            thing.color = (*colours[number], 1)
    for material in {slot.material for thing in copies for slot in thing.material_slots}:
        own = material.copy()
        tint_by_object(own)
        for data in {thing.data for thing in copies}:
            for index, current in enumerate(data.materials):
                if current == material:
                    data.materials[index] = own


def bring_pieces(without: tuple[str, ...] = ()) -> None:
    tints = json.loads((PIECES / "tints.json").read_text())
    for piece in sorted(PIECES.glob("*.glb")):
        if piece.stem in without:
            continue
        before = set(bpy.data.objects)
        bpy.ops.import_scene.gltf(filepath=str(piece))
        arrived = [thing for thing in set(bpy.data.objects) - before if thing.type == "MESH"]
        for thing in arrived:
            thing["piece"] = piece.stem
        for number, colours in tints.get(piece.stem, {}).items():
            tint_copies(arrived, f"{piece.stem}_{number}", colours)


def bring_herd(cows: list[dict]) -> None:
    """The website moves them, so they come from their own model, one by one."""
    bpy.ops.import_scene.gltf(filepath=str(REPOSITORY / "art/pieces/herd.glb"))
    models = {
        thing.name.partition("cow-")[2]: thing
        for thing in bpy.context.selected_objects
        if thing.type == "MESH"
    }
    for cow in cows:
        thing = models[cow["coat"]].copy()
        bpy.context.collection.objects.link(thing)
        thing.matrix_world = Matrix.Translation((cow["x"], -cow["z"], cow["y"])) @ Matrix.Rotation(
            cow["turn"], 4, "Z"
        )
    for thing in models.values():
        bpy.data.objects.remove(thing)


def bring_neighbours(wheel: dict, mars: dict) -> None:
    """Who is always in the same place, though the website moves their arms."""
    folder = REPOSITORY / "art/pieces"
    bpy.ops.import_scene.gltf(filepath=str(folder / "neighbours.glb"))
    for thing in list(bpy.context.selected_objects):
        if thing.name == "move_wheel":
            thing.location = (wheel["x"], -wheel["z"], wheel["y"])
        elif thing.name != "move_busy":
            bpy.data.objects.remove(thing)
    # His glass would be a white ball: only the website sees through it
    bring_somebody("mr-mars", mars, without=("move_glass",))


def bring_somebody(name: str, place: dict, without: tuple[str, ...] = ()) -> None:
    """Somebody with joints, as they were modelled. Or in a pose, if they have hair."""
    bpy.ops.import_scene.gltf(filepath=str(REPOSITORY / "art/pieces" / f"{name}.glb"))
    body = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(body)
    for thing in list(bpy.context.selected_objects):
        if without and thing.name.startswith(without):
            bpy.data.objects.remove(thing)
        elif thing.parent is None:
            thing.parent = body
    if "pose" in place:
        things = {thing.type: thing for thing in bpy.context.selected_objects}
        hair.bend(things["ARMATURE"], place["pose"])
        hair.grow(things["MESH"], things["ARMATURE"])
    body.matrix_world = (
        Matrix.Translation((place["x"], -place["z"], place["y"]))
        @ Matrix.Rotation(place["turn"], 4, "Z")
        @ Matrix.Scale(place["tall"], 4)
    )


def paint(night: bool) -> None:
    from_above = seen_from_above("from above", FROM_ABOVE, GROUND)
    terrain = from_above.copy()
    show_rock_on_slopes(terrain)
    by_name = {
        "ground": terrain,
        "asphalt": from_above,
        "beyond": seen_from_above("beyond", FAR_LAND, BEYOND),
        "rivers": water("river", (0.02, 0.12, 0.16), 0.15),
    }
    for mesh in bpy.data.meshes:
        for index, material in enumerate(mesh.materials):
            key = material.name.partition(".")[0] if material else ""
            if key in by_name:
                mesh.materials[index] = by_name[key]
    for material in list(bpy.data.materials):
        if material.name.partition(".")[0] in ("rock", "old-stone", "old-paving"):
            make_rock(material)
        shader = material.node_tree and material.node_tree.nodes.get("Principled BSDF")
        if shader and not shader.inputs["Emission Color"].is_linked:
            continue
        if shader:
            shader.inputs["Emission Strength"].default_value = 6 if night else 0


def sea() -> None:
    """Deep far away, turquoise over the sand and white where it breaks."""
    bpy.ops.mesh.primitive_plane_add(size=3000, location=(0, 0, 0))
    material = water("sea", (0.006, 0.07, 0.11), 0.35)
    bpy.context.object.data.materials.append(material)
    nodes, links = material.node_tree.nodes, material.node_tree.links
    shader = nodes["Principled BSDF"]
    shore = place_on_map(nodes, links, COAST, SHORE)
    shore.image.colorspace_settings.name = "Non-Color"
    # The edge of the foam is broken by the same waves
    ripple = nodes.new("ShaderNodeTexNoise")
    ripple.inputs["Scale"].default_value = 1.6
    ripple.inputs["Detail"].default_value = 5
    links.new(nodes.new("ShaderNodeNewGeometry").outputs["Position"], ripple.inputs["Vector"])
    edge = nodes.new("ShaderNodeMath")
    edge.operation = "MULTIPLY_ADD"
    edge.inputs[1].default_value = 0.16
    edge.inputs[2].default_value = -0.08
    links.new(ripple.outputs["Fac"], edge.inputs[0])
    distance = nodes.new("ShaderNodeMath")
    links.new(shore.outputs["Color"], distance.inputs[0])
    links.new(edge.outputs[0], distance.inputs[1])
    ramp = nodes.new("ShaderNodeValToRGB")
    foam, deep = ramp.color_ramp.elements
    foam.position, foam.color = 0.025, (0.8, 0.88, 0.86, 1)
    deep.position, deep.color = 0.85, (0.006, 0.07, 0.11, 1)
    for position, colour in ((0.06, (0.1, 0.36, 0.36, 1)), (0.32, (0.02, 0.16, 0.2, 1))):
        ramp.color_ramp.elements.new(position).color = colour
    links.new(distance.outputs[0], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], shader.inputs["Base Color"])


def light(towards: tuple[float, float, float], power: float, warmth: tuple[float, ...]) -> None:
    lamp = bpy.data.lights.new("sun", "SUN")
    lamp.energy = power
    lamp.color = warmth
    lamp.angle = math.radians(1.2)
    sun = bpy.data.objects.new("sun", lamp)
    bpy.context.collection.objects.link(sun)
    direction = TO_BLENDER.to_3x3() @ Vector(towards)
    sun.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()


def sky(high: tuple[float, ...], low: tuple[float, ...], power: float) -> None:
    world = bpy.data.worlds.new("sky")
    bpy.context.scene.world = world
    nodes, links = world.node_tree.nodes, world.node_tree.links
    background = nodes["Background"]
    background.inputs["Strength"].default_value = power
    coordinates = nodes.new("ShaderNodeTexCoord")
    split = nodes.new("ShaderNodeSeparateXYZ")
    ramp = nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = (*low, 1)
    ramp.color_ramp.elements[1].color = (*high, 1)
    ramp.color_ramp.elements[1].position = 0.55
    links.new(coordinates.outputs["Generated"], split.inputs["Vector"])
    links.new(split.outputs["Z"], ramp.inputs["Fac"])
    links.new(ramp.outputs["Color"], background.inputs["Color"])


def camera_from_matrices(matrix: list[float], projection: list[float]) -> bpy.types.Object:
    """A camera of Three.js, with its column-major matrices."""
    data = bpy.data.cameras.new("camera")
    data.sensor_fit = "HORIZONTAL"
    data.sensor_width = 36
    data.lens = projection[0] * data.sensor_width / 2
    # Both count as positive when the window moves right or up, like in the matrix
    data.shift_x = projection[8] / 2
    data.shift_y = projection[9] / 2 * projection[0] / projection[5]
    data.clip_end = 4000
    camera = bpy.data.objects.new("camera", data)
    bpy.context.collection.objects.link(camera)
    camera.matrix_world = TO_BLENDER @ Matrix([matrix[row::4] for row in range(4)])
    bpy.context.scene.camera = camera
    return camera


def crop(left: float, right: float, top: float, bottom: float) -> None:
    """Only a part of what the camera sees, each side from 0 to 1. The picture is that small."""
    settings = bpy.context.scene.render
    settings.use_border = settings.use_crop_to_border = True
    settings.border_min_x, settings.border_max_x = left, right
    settings.border_min_y, settings.border_max_y = 1 - bottom, 1 - top


def render(output: Path, width: int, height: int, samples: int, look: str) -> None:
    scene = bpy.context.scene
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 6
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = look
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = str(output)
    bpy.ops.render.render(write_still=True)
