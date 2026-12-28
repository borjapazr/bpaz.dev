"""What it means to take the "no" out of a model, as something that could be on a desk.

Each request is a pin on a board: white porcelain, the ones that the model answers; blue, the ones
that it turns down. A red arrow goes from one group to the other. In the second picture somebody has
taken it out, and there is only one group.

Usage: blender --background --python art/articles/refusal.py -- <width> <samples>
"""

import random
import sys
from pathlib import Path

import bpy
from mathutils import Vector

OUTPUT = Path(__file__).parents[1] / "build" / "articles"
width, samples = (int(one) for one in sys.argv[sys.argv.index("--") + 1 :])

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def ink(code: str) -> tuple[float, float, float, float]:
    channels = (int(code[at : at + 2], 16) / 255 for at in (1, 3, 5))
    return (*((c / 12.92 if c < 0.04 else ((c + 0.055) / 1.055) ** 2.4) for c in channels), 1)


def material(
    name: str, colour: str, rough: float, coat: float = 0, metal: float = 0
) -> bpy.types.Material:
    made = bpy.data.materials.new(name)
    made.use_nodes = True
    skin = made.node_tree.nodes["Principled BSDF"]
    skin.inputs["Base Color"].default_value = ink(colour)
    skin.inputs["Roughness"].default_value = rough
    skin.inputs["Metallic"].default_value = metal
    skin.inputs["Coat Weight"].default_value = coat
    skin.inputs["Coat Roughness"].default_value = 0.08
    return made


PORCELAIN = material("porcelain", "#f4f2ea", 0.28, 0.7)
BLUE = material("blue", "#1b44b8", 0.3, 0.7)
RED = material("red", "#d23a26", 0.34, 0.5)
BOARD = material("board", "#e3e8f3", 0.55)
LINE = material("line", "#8fa3d8", 0.6)
STEEL = material("steel", "#8b94a8", 0.3, metal=1)


def place(thing: bpy.types.Object, skin: bpy.types.Material, bevel: float = 0) -> bpy.types.Object:
    thing.data.materials.append(skin)
    if bevel:
        soft = thing.modifiers.new("soft", "BEVEL")
        soft.width, soft.segments = bevel, 5
    for polygon in thing.data.polygons:
        polygon.use_smooth = True
    return thing


def rod(start: Vector, end: Vector, radius: float, skin: bpy.types.Material) -> bpy.types.Object:
    way = end - start
    bpy.ops.mesh.primitive_cylinder_add(
        radius=radius, depth=way.length, location=(start + end) / 2, vertices=24
    )
    thing = bpy.context.object
    thing.rotation_mode = "QUATERNION"
    thing.rotation_quaternion = way.to_track_quat("Z", "Y")
    return place(thing, skin)


def board() -> None:
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, -0.09))
    slab = bpy.context.object
    slab.scale = (5.3, 3.7, 0.18)
    bpy.ops.object.transform_apply(scale=True)
    place(slab, BOARD, 0.07)
    for step in range(-4, 5):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(step * 0.58, 0, 0.001))
        bpy.context.object.scale = (0.012, 3.36, 0.006)
        place(bpy.context.object, LINE)
    for step in range(-2, 3):
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, step * 0.62, 0.001))
        bpy.context.object.scale = (4.96, 0.012, 0.006)
        place(bpy.context.object, LINE)


def pin(spot: Vector, is_refused: bool, dice: random.Random) -> None:
    rod(Vector((spot.x, spot.y, 0)), spot, 0.013, STEEL)
    if is_refused:
        bpy.ops.mesh.primitive_cube_add(size=0.23, location=spot)
        cube = place(bpy.context.object, BLUE, 0.04)
        cube.rotation_euler = (dice.uniform(-0.3, 0.3), dice.uniform(-0.3, 0.3), dice.uniform(0, 3))
    else:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.14, location=spot, segments=40, ring_count=24)
        place(bpy.context.object, PORCELAIN)


def group(
    middle: Vector, spread: tuple[float, float, float], count: int, dice: random.Random
) -> list[Vector]:
    """Spots around a middle, and none of them inside another."""
    spots: list[Vector] = []
    while len(spots) < count:
        spot = middle + Vector([max(-1.7, min(1.7, dice.gauss(0, 1))) * side for side in spread])
        if spot.z > 0.3 and all((spot - other).length > 0.31 for other in spots):
            spots.append(spot)
    return spots


def arrow(start: Vector, end: Vector) -> None:
    way = (end - start).normalized()
    neck = end - way * 0.34
    rod(start, neck, 0.062, RED)
    bpy.ops.mesh.primitive_cone_add(
        radius1=0.18, radius2=0, depth=0.4, location=(neck + end) / 2, vertices=48
    )
    tip = place(bpy.context.object, RED, 0.012)
    tip.rotation_mode = "QUATERNION"
    tip.rotation_quaternion = way.to_track_quat("Z", "Y")


def as_it_comes() -> None:
    dice = random.Random(11)
    answered, refused = Vector((-1.35, -0.35, 0.72)), Vector((1.4, 0.4, 1.72))
    for spot in group(answered, (0.5, 0.52, 0.22), 14, dice):
        pin(spot, False, dice)
    for spot in group(refused, (0.42, 0.45, 0.22), 13, dice):
        pin(spot, True, dice)
    way = refused - answered
    arrow(answered + way * 0.27, answered + way * 0.76)


def without_it() -> None:
    dice = random.Random(5)
    for index, spot in enumerate(group(Vector((-0.35, 0.1, 0.82)), (0.72, 0.62, 0.24), 27, dice)):
        pin(spot, index % 2 == 1, dice)
    # On the board, in two pieces
    rod(Vector((1.3, -1.36, 0.065)), Vector((1.9, -0.98, 0.065)), 0.062, RED)
    arrow(Vector((1.95, -0.62, 0.065)), Vector((2.12, 0.42, 0.18)))


def light() -> None:
    for spot, power, size, colour in (
        ((-4, -3.5, 6.5), 520, 3.2, (1, 0.95, 0.88)),
        ((5, -1, 4), 190, 4, (0.8, 0.88, 1)),
        ((0, 5, 4.5), 260, 3, (1, 1, 1)),
    ):
        lamp = bpy.data.lights.new("lamp", "AREA")
        lamp.energy, lamp.size, lamp.color = power, size, colour
        thing = bpy.data.objects.new("lamp", lamp)
        thing.location = spot
        thing.rotation_euler = (-Vector(spot)).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(thing)
    world = bpy.data.worlds.new("world")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.75, 0.82, 1, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.35
    scene.world = world
    # The table is only its shadow: the page is under it, white or blue
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -0.18))
    bpy.context.object.is_shadow_catcher = True


def camera() -> None:
    lens = bpy.data.cameras.new("camera")
    lens.lens = 61
    thing = bpy.data.objects.new("camera", lens)
    thing.location = (-1.0, -10.6, 6.0)
    way = Vector((0, 0.05, 0.6)) - thing.location
    thing.rotation_euler = way.to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(thing)
    scene.camera = thing


def render(name: str) -> None:
    scene.render.engine = "CYCLES"
    preferences = bpy.context.preferences.addons["cycles"].preferences
    preferences.compute_device_type = "METAL"
    preferences.get_devices()
    for device in preferences.devices:
        device.use = True
    scene.cycles.device = "GPU"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.render.film_transparent = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = 0.35
    scene.render.resolution_x, scene.render.resolution_y = width, round(width * 0.72)
    scene.render.filepath = str(OUTPUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)


for name, build in (("refusal-before", as_it_comes), ("refusal-after", without_it)):
    for thing in list(bpy.data.objects):
        bpy.data.objects.remove(thing)
    board()
    build()
    light()
    camera()
    render(name)
