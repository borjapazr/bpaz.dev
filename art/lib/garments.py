"""What each one wears: a polo and an apron of leather, a blouse, a checked jacket, a cardigan.

As in `wardrobe.py`, everything goes over the bodies of `somebody.py` and bends where they do.
"""

import math
from collections.abc import Callable

import bpy
import numpy as np

from lib.piece import Colour, Place, bead, finish, points_of
from lib.solid import Noise, Points, capsule, ellipsoid, join, to_mesh
from lib.somebody import ELBOW, SHOULDER, SIDES, Shape, hem, mix, neck, on_front, reach, thread
from lib.wardrobe import torso
from lib.works import ink

BUTTON = ink("#efe9dc")
Paint = Callable[[Points], np.ndarray]


def _name(side: int) -> str:
    return "left" if side > 0 else "right"


def _of_neck(skin: Colour) -> bpy.types.Object:
    return finish(to_mesh("neck", neck, (-0.12, -0.07, 0.55), (0.12, 0.07, 0.68), 0.008, 260), skin)


def _folds(points: Points, deep: float) -> np.ndarray:
    return deep * np.sin(points[2] * 80 + np.abs(points[0]) * 50)


def _collar(shape: Shape, colour: Colour, wide: float = 0.05) -> list[bpy.types.Object]:
    """Folded down, with its two points at the front."""
    low, high = (-0.1, -0.12, 0.54), (0.1, 0.09, 0.68)

    def ends(points: Points) -> np.ndarray:
        x, y, z = np.abs(points[0]), points[1], points[2]
        down = 0.64 - z
        region = np.maximum(np.maximum(-down, 0.01 + down * 0.5 - x), x - 0.066 + down * 0.55)
        solid = shape(points)
        return np.maximum(np.maximum(np.maximum(solid - 0.0068, -solid - 0.004), region), y)

    back = [
        (wide * 1.04 * math.sin(a), 0.004 + wide * math.cos(a), 0.8) for a in np.linspace(-2, 2, 13)
    ]
    rim = [tuple(reach(shape, spot, (0, 0, -1))) for spot in back]
    return [
        finish(to_mesh("points", ends, low, high, 0.0036, 280), colour),
        thread("collar", rim, 0.009, colour, 220),
    ]


def _buttons(shape: Shape, heights: tuple[float, ...], colour: Colour, x: float = 0.0) -> list:
    spots = on_front(shape, [(x, z) for z in heights], 0.004)
    return [bead(spot, (0.0045, 0.0022, 0.0045), colour, 5) for spot in spots]


def sleeve_to(
    side: int, cloth: Colour | Paint, end: float, thick: float, loose: float = 0.0, folds=0.0016
) -> bpy.types.Object:
    """From the shoulder down to a height, over the elbow if it goes that far."""
    x = side * SHOULDER[0]

    def shape(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (x - side * 0.005, 0, 0.6), (0.047, 0.049, 0.049))
        down = capsule(points, (x, 0, 0.59), (x, 0, end), thick, thick + loose)
        folded = folds * np.sin(points[2] * 170 + points[1] * 60)
        return np.maximum(join(solid, down, 0.02) - folded, end - points[2])

    low, high = (min(x, 0) - 0.09, -0.09, end - 0.03), (max(x, 0) + 0.09, 0.09, 0.68)
    thing = to_mesh("sleeve", shape, low, high, 0.0065, 520)
    return finish(thing, cloth(points_of(thing)) if callable(cloth) else cloth)


def cuffed(
    side: int, cloth: Colour | Paint, cuff: Colour, thick: float, full: float = 0.0
) -> list[bpy.types.Object]:
    """From the elbow to the wrist. `full` is how much air there is before the cuff gathers it."""
    x = side * SHOULDER[0]

    def shape(points: Points) -> np.ndarray:
        solid = capsule(points, (x, 0, ELBOW[2]), (x, 0, 0.335), thick, thick * 0.86 + full)
        gathers = np.sin(np.arctan2(points[1], points[0] - x) * 9) * full * 0.16
        return np.maximum(solid - gathers, 0.318 - points[2])

    low, high = (min(x, 0) - 0.08, -0.08, 0.28), (max(x, 0) + 0.08, 0.08, 0.51)
    thing = to_mesh("lower", shape, low, high, 0.006, 420)
    return [
        finish(thing, cloth(points_of(thing)) if callable(cloth) else cloth),
        thread("cuff", [(x, 0, 0.306), (x, 0, 0.322)], 0.0265, cuff, 170),
    ]


# A polo, and an apron of leather over it ------------------------------------------


def _stout(points: Points, belly: float) -> np.ndarray:
    solid = torso(points)
    if belly:
        solid = join(solid, ellipsoid(points, (0, -0.018, 0.44), (0.106, 0.082, 0.08)), belly)
    return solid


def polo(
    cloth: Colour, darker: Colour, skin: Colour, belt: Colour, belly: float = 0.03
) -> list[bpy.types.Object]:
    """Tucked in, open at the neck, with its three buttons."""

    def body(points: Points) -> np.ndarray:
        hole = ellipsoid(points, (0, -0.03, 0.672), (0.044, 0.062, 0.052))
        opening = capsule(points, (0, -0.09, 0.66), (0, -0.09, 0.6), 0.013, 0.004)
        solid = _stout(points, belly) - 0.006 - _folds(points, 0.0014)
        return np.maximum(np.maximum(np.maximum(solid, 0.38 - points[2]), -hole), -opening)

    low, high = (-0.18, -0.13, 0.34), (0.18, 0.13, 0.7)
    shirt = to_mesh("polo", body, low, high, 0.0065, 1700)
    strip = on_front(body, [(0, z) for z in (0.592, 0.56, 0.53)], -0.001)
    waist = hem(lambda points: _stout(points, belly), (0, 0.002), 0.381, 26)
    return [
        finish(shirt, cloth),
        _of_neck(skin),
        thread("placket", strip, 0.0075, darker, 90),
        *_buttons(body, (0.585, 0.56, 0.535), BUTTON),
        *_collar(body, darker),
        # On the chest, very small, as those of a shop
        bead(
            on_front(body, [(0.05, 0.545)], 0.0015)[0], (0.0055, 0.0016, 0.007), ink("#22304a"), 5
        ),
        thread("belt", waist, 0.0075, belt, 300),
        bead(on_front(body, [(0, 0.382)], 0.007)[0], (0.012, 0.003, 0.009), ink("#b9bcc0"), 6),
    ]


def short_sleeves(cloth: Colour, darker: Colour, skin: Colour, strong: float) -> dict[str, list]:
    """Down to the middle of the arm, and the rest is what he has of so many years of work."""
    parts: dict[str, list] = {}
    for side in SIDES:
        x = side * SHOULDER[0]

        def bare(points: Points, x=x) -> np.ndarray:
            return capsule(points, (x, 0, 0.56), (x, 0, ELBOW[2]), 0.034 + strong, 0.03 + strong)

        low, high = (min(x, 0) - 0.07, -0.07, 0.4), (max(x, 0) + 0.07, 0.07, 0.6)
        parts[f"move_arm-{_name(side)}"] = [
            sleeve_to(side, cloth, 0.505, 0.043 + strong * 0.6, 0.004),
            thread("hem", hem_of_arm(x, 0.507, 0.046 + strong * 0.6), 0.004, darker, 110),
            finish(to_mesh("upper", bare, low, high, 0.007, 260), skin),
        ]
    return parts


def hem_of_arm(x: float, height: float, wide: float) -> list[Place]:
    turns = np.linspace(0, math.tau, 15)
    return [(x + wide * math.cos(a), wide * math.sin(a), height) for a in turns]


def bare_forearm(side: int, skin: Colour, strong: float, hand: Colour) -> list[bpy.types.Object]:
    """Wider under the elbow than at the wrist, and a hand that has held a lot of things."""
    x = side * SHOULDER[0]
    big = 1 + strong * 14

    def shape(points: Points) -> np.ndarray:
        solid = capsule(points, (x, 0, ELBOW[2]), (x, 0, 0.4), 0.029 + strong, 0.031 + strong)
        return join(solid, capsule(points, (x, 0, 0.4), (x, 0, 0.3), 0.03 + strong, 0.022), 0.01)

    def fingers(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (x, -0.002, 0.27), (0.018 * big, 0.029 * big, 0.034))
        for finger in range(4):
            across = (-0.021 + finger * 0.014) * big
            start, end = (x, across, 0.25), (x - side * 0.006, across * 1.05, 0.224)
            solid = join(solid, capsule(points, start, end, 0.0082 * big, 0.007 * big), 0.003)
        root, tip = (x - side * 0.004, -0.028 * big, 0.278), (x - side * 0.014, -0.045 * big, 0.25)
        return join(solid, capsule(points, root, tip, 0.009 * big, 0.0076 * big), 0.006)

    low, high = (min(x, 0) - 0.07, -0.08, 0.2), (max(x, 0) + 0.07, 0.08, 0.51)
    return [
        finish(to_mesh("lower", shape, low, high, 0.006, 300), skin),
        finish(to_mesh("fingers", fingers, low, high, 0.0045, 620), hand),
    ]


def leather_apron(leather: Colour, straps: Colour, belly: float = 0.03) -> list[bpy.types.Object]:
    """From the chest to over the knees, with a pocket for the chalk. The part of the legs hangs."""

    def bib(points: Points) -> np.ndarray:
        x, y, z = points
        solid = _stout(points, belly) - 0.013
        skirt = ellipsoid(points, (0, -0.004, 0.33), (0.112, 0.094, 0.2))
        solid = join(solid, np.maximum(skirt, z - 0.4), 0.02)
        shell = np.maximum(solid, -solid - 0.006)
        wide = 0.052 + np.clip(0.56 - z, 0, 0.1) * 0.62
        shell = np.maximum(shell, np.abs(x) - wide)
        return np.maximum(np.maximum(shell, z - 0.572), np.maximum(0.235 - z, y + 0.012))

    low, high = (-0.14, -0.13, 0.2), (0.14, 0.03, 0.6)
    apron = to_mesh("apron", bib, low, high, 0.005, 1500)
    where = points_of(apron)
    burnt = np.clip(1.4 * Noise(7)(where, 0.03, 3), 0, 1) * 0.5
    dark = tuple(channel * 0.45 for channel in leather)
    outside = lambda points: _stout(points, belly) - 0.011  # noqa: E731
    parts = [finish(apron, mix(leather, dark, burnt))]
    for side in SIDES:
        over = [(side * 0.048, -0.2, z) for z in (0.565, 0.6)]
        line = [tuple(reach(outside, spot, (0, 1, 0))) for spot in over]
        line += [
            tuple(reach(outside, (side * (0.05 - part * 0.03), y, 0.8), (0, 0, -1)))
            for part, y in ((0.0, -0.03), (0.2, 0.0), (0.6, 0.03))
        ]
        line += [tuple(reach(outside, (side * 0.012, 0.2, z), (0, -1, 0))) for z in (0.58, 0.5)]
        parts.append(thread("strap", line, 0.0058, straps, 160))
    round_ = [spot for spot in hem(outside, (0, 0.002), 0.45, 26) if spot[1] > -0.035]
    round_.sort(key=lambda spot: math.atan2(spot[0], spot[1]))
    parts.append(thread("tie", round_, 0.005, straps, 160))
    return parts


# A jacket with a zip -------------------------------------------------------------


def _open(x: np.ndarray, y: np.ndarray, z: np.ndarray, top: float, bottom: float) -> np.ndarray:
    """Under zero in what a jacket leaves open, wider at one end than at the other."""
    part = np.clip((z - 0.34) / 0.28, 0, 1)
    return np.maximum(np.abs(x) - (bottom + (top - bottom) * part), y)


def jacket(
    cloth: Colour | Paint,
    trim: Colour,
    under: Colour,
    skin: Colour,
    length: float = 0.34,
    gap: tuple[float, float] = (0.034, 0.03),
    stands: bool = True,
    belly: float = 0.03,
    triangles: int = 1700,
) -> list[bpy.types.Object]:
    """Open, over something. With a collar that stands, or round."""

    def over(points: Points) -> np.ndarray:
        return _stout(points, belly) - 0.0165 - _folds(points, 0.0018)

    def body(points: Points) -> np.ndarray:
        x, y, z = points
        solid = np.maximum(over(points), length - z)
        shell = np.maximum(solid, -(over(points) + 0.008))
        hole = ellipsoid(points, (0, -0.02, 0.676), (0.052, 0.066, 0.055))
        return np.maximum(np.maximum(shell, -_open(x, y + 0.02, z, *gap)), -hole)

    def inside(points: Points) -> np.ndarray:
        hole = ellipsoid(points, (0, -0.03, 0.672), (0.044, 0.06, 0.05))
        solid = np.maximum(_stout(points, belly) - 0.0045, 0.352 - points[2])
        return np.maximum(solid, -hole)

    low, high = (-0.19, -0.14, length - 0.03), (0.19, 0.14, 0.7)
    outer = to_mesh("jacket", body, low, high, 0.0055, triangles)
    parts = [
        finish(outer, cloth(points_of(outer)) if callable(cloth) else cloth),
        finish(to_mesh("inside", inside, low, high, 0.0075, 700), under),
        _of_neck(skin),
    ]
    for side in SIDES:
        edge = []
        for z in np.linspace(length + 0.006, 0.6, 9):
            part = np.clip((z - 0.34) / 0.28, 0, 1)
            x = side * (gap[1] + (gap[0] - gap[1]) * part)
            edge.append(tuple(reach(over, (x, -0.2, z), (0, 1, 0))))
        parts.append(thread("edge", edge, 0.0042, trim, 150))
    plain = trim if callable(cloth) else cloth
    if stands:

        def collar(points: Points) -> np.ndarray:
            x, y, z = points
            tilt = z - 0.648 - y * 0.1
            tube = np.abs(np.hypot(x / 1.1, y - 0.002) - 0.0585 - np.clip(tilt, 0, 1) * 0.2)
            tube = np.maximum(tube - 0.0055, np.abs(tilt) - 0.021)
            return np.maximum(tube, -np.maximum(np.abs(x) - 0.026, y))

        thing = to_mesh("collar", collar, (-0.1, -0.1, 0.6), (0.1, 0.1, 0.7), 0.0045, 420)
        parts.append(finish(thing, plain))
    else:
        parts += _collar(over, plain, 0.055)
    parts.append(
        thread(
            "hem",
            _behind_the_gap(hem(over, (0, 0.002), length + 0.004, 30), gap[1]),
            0.0068,
            plain,
            260,
        )
    )
    return parts


def _behind_the_gap(spots: list[Place], half: float) -> list[Place]:
    """The turn of a hem from one edge to the other, by the back."""
    kept = [spot for spot in spots[:-1] if spot[1] > 0 or abs(spot[0]) > half]
    return sorted(kept, key=lambda spot: math.atan2(spot[0], spot[1]))


# A blouse ------------------------------------------------------------------------


def slender(points: Points) -> np.ndarray:
    """A body with a waist. The joints are in the same places as in all of them."""
    _x, _y, _z = points
    solid = capsule(points, (0, 0.002, 0.42), (0, 0.002, 0.56), 0.074, 0.076)
    flat = ellipsoid(points, (0, 0.002, 0.405), (0.107, 0.077, 0.07))
    solid = join(solid, flat, 0.03)
    for side in SIDES:
        solid = join(
            solid, ellipsoid(points, (side * 0.036, -0.048, 0.535), (0.038, 0.034, 0.036)), 0.02
        )
    ribs = ellipsoid(points, (0, 0.002, 0.56), (0.094, 0.066, 0.075))
    solid = join(solid, ribs, 0.03)
    yoke = capsule(points, (-0.082, 0.004, 0.603), (0.082, 0.004, 0.603), 0.04)
    return join(solid, yoke, 0.04)


def blouse(cloth: Colour, shade: Colour, skin: Colour) -> list[bpy.types.Object]:
    """Of linen, loose: a seam gathers it under the chest and it opens to the hips."""

    def body(points: Points) -> np.ndarray:
        x, y, z = points
        down = np.clip((0.505 - z) / 0.17, 0, 1)
        skirt = np.hypot(x / (0.09 + 0.045 * down), y / (0.068 + 0.036 * down)) - 1
        skirt = np.maximum(skirt * 0.075, z - 0.512)
        pleats = np.sin(np.arctan2(y, x) * 17) * 0.0034 * (0.3 + down)
        solid = join(slender(points) - 0.0065, skirt - pleats, 0.014)
        neck_ = ellipsoid(points, (0, -0.03, 0.672), (0.052, 0.062, 0.05))
        opening = capsule(points, (0, -0.09, 0.67), (0, -0.09, 0.585), 0.02, 0.002)
        return np.maximum(np.maximum(np.maximum(solid, 0.338 - z), -neck_), -opening)

    low, high = (-0.17, -0.14, 0.31), (0.17, 0.13, 0.7)
    whole = to_mesh("blouse", body, low, high, 0.006, 2300)
    x, y, z = points_of(whole)
    folds = np.clip(np.sin(np.arctan2(y, x) * 17) * -0.6, 0, 1) * np.clip((0.5 - z) / 0.05, 0, 1)
    seam = on_front(body, [(0, height) for height in np.linspace(0.58, 0.42, 6)], -0.0005)
    chest = hem(lambda points: slender(points) - 0.0075, (0, 0.002), 0.508, 26)
    return [
        finish(whole, mix(cloth, shade, folds)),
        _of_neck(skin),
        thread("seam", seam, 0.0028, shade, 70),
        thread("gather", chest, 0.0034, shade, 220),
        *_buttons(body, (0.572, 0.548), BUTTON),
    ]


def checks(cloth: Colour, line: Colour, thread_: Colour) -> Paint:
    """Of wool, in big squares, with threads of another colour that are never quite straight."""
    noise = Noise(17)

    def paint(where: Points) -> np.ndarray:
        x, y, z = where
        turn = np.arctan2(y, x)
        across = np.abs(np.sin(turn * 9))
        up = np.abs(np.sin(z * 88))
        square = np.clip((np.maximum(across, up) - 0.86) / 0.08, 0, 1)
        colours = mix(cloth, line, square * 0.9)
        return mix(colours, thread_, np.clip(noise(where, 0.006, 2) * 1.1 - 0.12, 0, 1) * 0.7)

    return paint


# A cardigan with a band of Christmas -----------------------------------------------

# N is black, R red and W cream
NORDIC = (
    "RRRR",
    "WWWW",
    "WWNW",
    "WNNN",
    "WWNW",
    "WWWW",
    "RRRR",
    "RNRN",
    "NRNR",
    "RRRR",
    "WWWW",
    "WNWN",
)


def knitted(
    shape: Shape,
    middle: tuple[float, float],
    top: float,
    inks: dict[str, Colour],
    columns: int,
    step: float,
    out: float = 0.0016,
) -> bpy.types.Object:
    """A band round a body, stitch by stitch. Each one has its own four corners: their colours must
    not run into the next one."""
    wide = columns + 1
    spots = []
    for index in range(len(NORDIC) + 1):
        for column in range(wide):
            a = column / columns * math.tau
            way = np.array((-math.sin(a), math.cos(a), 0))
            start = np.array((*middle, top - index * step)) - way * 0.2
            spots.append(tuple(reach(shape, tuple(start), tuple(way)) - way * out))
    places, colours, faces = [], [], []
    for index, row in enumerate(NORDIC):
        for column in range(columns):
            one = index * wide + column
            first = len(places)
            places += [spots[at] for at in (one, one + wide, one + wide + 1, one + 1)]
            colours += [inks[row[column % len(row)]]] * 4
            faces.append((first, first + 1, first + 2, first + 3))
    mesh = bpy.data.meshes.new("knitted")
    mesh.from_pydata(places, [], faces)
    thing = bpy.data.objects.new("knitted", mesh)
    bpy.context.scene.collection.objects.link(thing)
    return finish(thing, np.array(colours))


def cardigan(
    wool: Colour, shawl: Colour, under: Colour, skin: Colour, inks: dict[str, Colour]
) -> list[bpy.types.Object]:
    """Thick, with a shawl collar and one button closed."""

    def over(points: Points) -> np.ndarray:
        return torso(points) - 0.013 - _folds(points, 0.0012)

    def body(points: Points) -> np.ndarray:
        x, y, z = points
        # Open down to its first button
        wide = np.clip((z - 0.47) / 0.15, 0, 1) * 0.05
        opening = np.maximum(np.abs(x) - wide, y)
        hole = ellipsoid(points, (0, -0.02, 0.676), (0.054, 0.068, 0.055))
        solid = np.maximum(over(points), 0.348 - z)
        return np.maximum(np.maximum(solid, -np.maximum(opening, -(over(points) + 0.012))), -hole)

    def inside(points: Points) -> np.ndarray:
        hole = ellipsoid(points, (0, -0.03, 0.672), (0.046, 0.06, 0.05))
        return np.maximum(np.maximum(torso(points) - 0.003, 0.45 - points[2]), -hole)

    low, high = (-0.19, -0.13, 0.32), (0.19, 0.13, 0.7)
    whole = to_mesh("cardigan", body, low, high, 0.006, 1900)
    where = points_of(whole)
    lighter = tuple(min(1, channel * 1.3) for channel in wool)
    collar = []
    for side in SIDES:
        line = [
            tuple(reach(over, (side * x, -0.2, z), (0, 1, 0)))
            for x, z in ((0.006, 0.468), (0.022, 0.52), (0.04, 0.575), (0.052, 0.615))
        ]
        line += [
            tuple(reach(over, (side * x, y, 0.8), (0, 0, -1)))
            for x, y in ((0.06, -0.03), (0.058, 0.006), (0.04, 0.036), (0.0, 0.05))
        ]
        collar.append(thread("shawl", line, 0.0135, shawl, 420))
    edge = on_front(over, [(0.004, z) for z in np.linspace(0.468, 0.352, 5)], -0.002)
    return [
        finish(whole, mix(wool, lighter, 0.5 + 0.7 * Noise(3)(where, 0.013, 2))),
        finish(to_mesh("tee", inside, (-0.16, -0.12, 0.43), high, 0.007, 420), under),
        _of_neck(skin),
        knitted(over, (0, 0.002), 0.508, inks, 48, 0.0083),
        *collar,
        thread("edge", edge, 0.0075, shawl, 110),
        thread("rib", hem(over, (0, 0.002), 0.358, 26), 0.0088, shawl, 300),
        *_buttons(
            lambda points: over(points) - 0.004, (0.452, 0.415, 0.378), ink("#2a2320"), 0.004
        ),
    ]


def cardigan_arm(side: int, wool: Colour, shawl: Colour, inks: dict[str, Colour]) -> tuple:
    """The same band goes round the sleeve, and from there down it is dark."""
    x = side * SHOULDER[0]

    def arm(points: Points) -> np.ndarray:
        return capsule(points, (x, 0, 0.59), (x, 0, ELBOW[2]), 0.0435, 0.039)

    upper = [
        sleeve_to(side, wool, ELBOW[2] - 0.01, 0.0435, -0.0045),
        knitted(arm, (x, 0), 0.548, inks, 16, 0.0083, 0.0036),
    ]
    return upper, cuffed(side, shawl, shawl, 0.0385)
