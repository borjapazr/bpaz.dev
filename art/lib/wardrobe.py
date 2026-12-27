"""What people with joints wear when it is not a uniform: jeans, sneakers and open shirts.

It goes over the bodies of `somebody.py`, so everything bends where they do.
"""

import math
from collections.abc import Callable

import bpy
import numpy as np

from lib.piece import Place, bead, finish, points_of, together
from lib.solid import Points, capsule, ellipsoid, join, to_mesh
from lib.somebody import ELBOW, SHOULDER, SIDES, hem, mix, neck, reach, stripe, thread
from lib.works import ink

Cloth = tuple[float, float, float]

GUM, RUBBER = ink("#b67a43"), ink("#f1eee4")


# From the hips down ---------------------------------------------------------


def _leg(points: Points, side: int, wide: float) -> np.ndarray:
    """Straight: as wide at the ankle as at the knee, more or less."""
    thigh = capsule(points, (side * 0.053, 0.002, 0.38), (side * 0.057, 0, 0.2), 0.053, wide)
    shin = capsule(points, (side * 0.057, 0, 0.2), (side * 0.058, 0.004, 0.05), wide, wide - 0.003)
    return join(thigh, shin, 0.012)


def _in_two(solid: np.ndarray, points: Points) -> np.ndarray:
    """Some air between the legs, or the cloth would go from one to the other when they open."""
    return np.maximum(solid, np.minimum(0.007 - np.abs(points[0]), 0.33 - points[2]))


def jeans(cloth: Cloth, inside: Cloth, grass: Cloth | None = None) -> list[bpy.types.Object]:
    """With a turn-up that shows the other side of the cloth, two pockets and the seams outside.
    And with some `grass` on the left knee, for who has been on it."""
    wide = 0.047

    def legs(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0.002, 0.392), (0.101, 0.068, 0.052))
        for side in SIDES:
            solid = join(solid, _leg(points, side, wide), 0.012)
        # Where the knee and the ankle fold it
        folds = np.sin(points[2] * 190 + points[0] * 40) * np.exp(
            -(((points[2] - 0.1) / 0.03) ** 2)
        )
        return np.maximum(_in_two(solid - 0.0016 * folds, points), 0.07 - points[2])

    trousers = to_mesh("legs", legs, (-0.13, -0.1, 0.03), (0.13, 0.1, 0.46), 0.0065, 1700)
    x, y, z = points_of(trousers)
    # Washed where it rubs: the front of the thighs and the knees
    worn = np.exp(-(((np.abs(x) - 0.055) / 0.026) ** 2) - ((z - 0.25) / 0.09) ** 2) * (y < -0.02)
    seam = stripe(y, 0.004, 0.003, 0.004) * (np.abs(x) > 0.075) * (z < 0.36)
    colours = mix(
        mix(cloth, inside, worn * 0.34), mix(cloth, (0, 0, 0), np.full(len(x), 0.4)), seam
    )
    if grass is not None:
        stain = np.exp(-(((x - 0.056) / 0.024) ** 2) - ((z - 0.2) / 0.022) ** 2) * (y < -0.015)
        colours = mix(colours, grass, stain * 0.75)
    parts = [finish(trousers, colours)]
    for side in SIDES:

        def turned_up(points: Points, side=side) -> np.ndarray:
            solid = _in_two(_leg(points, side, wide) - 0.0042, points)
            return np.maximum(np.maximum(solid, 0.063 - points[2]), points[2] - 0.093)

        low, high = _around(side)
        parts.append(finish(to_mesh("turn-up", turned_up, low, high, 0.0045, 420), inside))

        def pocket(points: Points, side=side) -> np.ndarray:
            solid = np.maximum(legs(points) - 0.003, np.abs(points[0] - side * 0.047) - 0.024)
            solid = np.maximum(solid, np.abs(points[2] - 0.365) - 0.023)
            return np.maximum(solid, 0.02 - points[1])

        low, high = (min(0, side * 0.1), 0.0, 0.32), (max(0, side * 0.1), 0.12, 0.41)
        darker = tuple(channel * 0.72 for channel in cloth)
        parts.append(finish(to_mesh("pocket", pocket, low, high, 0.0045, 120), darker))
    return parts


def _around(side: int) -> tuple[tuple, tuple]:
    x = side * 0.058
    return (min(x, 0) - 0.06, -0.14, 0.0), (max(x, 0) + 0.06, 0.09, 0.13)


def sneakers(upper: Cloth, accent: Cloth, sole: Cloth = GUM) -> list[bpy.types.Object]:
    """Low ones, of another decade: a rubber sole, a toe cap, laces and a heel of another colour."""
    parts = []
    for side in SIDES:
        x = side * 0.058
        low, high = _around(side)

        def shoe(points: Points, x=x) -> np.ndarray:
            solid = ellipsoid(points, (x, 0.004, 0.046), (0.036, 0.045, 0.036))
            solid = join(solid, ellipsoid(points, (x, -0.04, 0.034), (0.038, 0.06, 0.026)), 0.024)
            return np.maximum(solid, 0.014 - points[2])

        skin = to_mesh("shoe", shoe, low, high, 0.0035, 900)
        _, y, z = points_of(skin)
        heel = np.clip((y - 0.028) / 0.004 + 0.5, 0, 1)
        side_panel = stripe(y - (z - 0.03) * 0.6, -0.013, 0.0085, 0.003) * (z < 0.056)
        parts.append(finish(skin, mix(upper, accent, np.maximum(heel, side_panel))))

        def flat(points: Points, x=x) -> np.ndarray:
            solid = ellipsoid(points, (x, -0.021, 0.016), (0.0415, 0.081, 0.05))
            return np.maximum(np.maximum(solid, points[2] - 0.021), 0.003 - points[2])

        rubber = to_mesh("sole", flat, low, high, 0.004, 300)
        parts.append(finish(rubber, sole))
        for row in range(3):
            y = -0.036 - row * 0.013
            line = [
                tuple(reach(shoe, (x + across * 0.015, y, 0.12), (0, 0, -1)))
                for across in (-1, 0, 1)
            ]
            parts.append(thread("lace", line, 0.0028, RUBBER, 40))
    return parts


# From the hips up -------------------------------------------------------------


def torso(points: Points) -> np.ndarray:
    """Slimmer than `chest`, and straight from the ribs to the hips."""
    x, y, z = points
    low = np.clip((0.56 - z) / 0.16, 0, 1)
    wide, deep = 0.106 - 0.006 * low, 0.074 - 0.002 * low
    round_ = (np.hypot(x / wide, (y - 0.002) / deep) - 1) * deep
    solid = np.maximum(np.maximum(round_, 0.33 - z), z - 0.6)
    yoke = capsule(points, (-0.08, 0.004, 0.601), (0.08, 0.004, 0.601), 0.046)
    return join(solid, yoke, 0.045)


def tee(cloth: Cloth, skin: Cloth) -> list[bpy.types.Object]:
    """Of the heavy ones, with its ribbed neck."""

    def body(points: Points) -> np.ndarray:
        solid = np.maximum(torso(points), 0.35 - points[2])
        return np.maximum(solid, -ellipsoid(points, (0, -0.024, 0.672), (0.044, 0.062, 0.047)))

    collar = []
    for step in range(21):
        a = step / 20 * math.tau
        x, y = 0.041 * math.cos(a), -0.012 + 0.04 * math.sin(a)
        collar.append(tuple(reach(body, (x, y, 0.8), (0, 0, -1))))
    low, high = (-0.18, -0.12, 0.33), (0.18, 0.12, 0.68)
    ribs = tuple(channel * 0.88 for channel in cloth)
    return [
        finish(to_mesh("tee", body, low, high, 0.0075, 1300), cloth),
        finish(to_mesh("neck", neck, (-0.12, -0.07, 0.55), (0.12, 0.07, 0.68), 0.008, 260), skin),
        thread("collar", collar, 0.0056, ribs, 220),
    ]


BUTTONS = (0.375, 0.43, 0.485, 0.54)


def _wide(height: np.ndarray | float) -> np.ndarray | float:
    """What is left open at the front: narrow at the chest, wider at the neck and at the hem."""
    return 0.026 + np.clip(height - 0.54, 0, 1) * 0.2 + np.clip(0.44 - height, 0, 1) * 0.14


def _opening(points: Points) -> np.ndarray:
    return np.maximum(np.abs(points[0]) - _wide(points[2]), points[1])


def _shirt(points: Points) -> np.ndarray:
    """An overshirt does not follow the body: it falls from the shoulders."""
    folds = 0.0016 * np.sin(points[2] * 85 + np.abs(points[0]) * 60)
    neckline = ellipsoid(points, (0, -0.012, 0.69), (0.058, 0.07, 0.056))
    solid = np.maximum(torso(points) - 0.012 - folds, -neckline)
    return np.maximum(np.maximum(solid, -_opening(points)), 0.338 - points[2])


def _placket(points: Points) -> np.ndarray:
    """The edge of the opening is of two cloths."""
    edge = _opening((np.abs(points[0]) - 0.011, points[1], points[2]))
    solid = np.maximum(np.maximum(_shirt(points) - 0.0034, edge), -_opening(points))
    return np.maximum(np.maximum(solid, 0.336 - points[2]), points[2] - 0.62)


def _pocket(points: Points) -> np.ndarray:
    across, height = np.abs(points[0]) - 0.07, points[2] - 0.52
    # It ends in a point, as an envelope
    point = np.abs(across) * 0.4 - (height + 0.036)
    solid = np.maximum(np.maximum(np.abs(across) - 0.021, height - 0.03), point)
    return np.maximum(np.maximum(solid, _shirt(points) - 0.0044), points[1])


def _flap(points: Points) -> np.ndarray:
    across, height = np.abs(points[0]) - 0.07, points[2] - 0.546
    solid = np.maximum(np.abs(across) - 0.0235, np.abs(height) - 0.0095)
    return np.maximum(np.maximum(solid, _shirt(points) - 0.0074), points[1])


def _bend(spots: list[Place], count: int) -> np.ndarray:
    """A smooth line through some points."""
    known = np.asarray(spots)
    known = np.vstack([2 * known[0] - known[1], known, 2 * known[-1] - known[-2]])
    line = []
    for at in np.linspace(0, len(spots) - 1 - 1e-6, count):
        step, part = int(at), at % 1
        before, one, other, after = known[step : step + 4]
        line.append(
            one
            + 0.5 * part * (other - before)
            + part**2 * (before - 2.5 * one + 2 * other - 0.5 * after)
            + part**3 * (1.5 * (one - other) + 0.5 * (after - before))
        )
    return np.array(line)


def _collar(cloth: Cloth) -> bpy.types.Object:
    """It goes round the neck and lies down on the chest, in two points. One strip, folded."""
    half = [(0, 0.056, 0.668), (0.045, 0.036, 0.667), (0.056, -0.008, 0.66), (0.036, -0.056, 0.63)]
    falls = [(0, 0.08, 0.63), (0.07, 0.05, 0.64), (0.082, -0.02, 0.636), (0.056, -0.08, 0.588)]

    def both(side: list[Place]) -> list[Place]:
        return [(-x, y, z) for x, y, z in reversed(side[1:])] + side

    count, rows = 33, 5
    fold, hem_ = _bend(both(half), count), _bend(both(falls), count)
    outside, inside = [], []
    heart = np.array((0, 0, 0.55))
    for top, end in zip(fold, hem_, strict=True):
        for row in range(rows):
            part = row / (rows - 1)
            spot = top + (end - top) * part
            way = (spot - heart) / np.linalg.norm(spot - heart)
            on_it = reach(_shirt, tuple(heart + way * 0.25), tuple(-way), 0.25)
            # It stands at the fold, and lies on the shirt from there on
            lies = 1 - (1 - part) ** 3
            place = top + (on_it - top) * lies if row else top
            outside.append(tuple(place + way * 0.0085))
            inside.append(tuple(place + way * 0.001))
    points, faces = [*outside, *inside], []
    much = len(outside)

    def quad(a: int, b: int, c: int, d: int) -> None:
        faces.append((a, b, c, d))

    for step in range(count - 1):
        for row in range(rows - 1):
            a, b = step * rows + row, (step + 1) * rows + row
            quad(a, b, b + 1, a + 1)
            quad(much + a, much + a + 1, much + b + 1, much + b)
        a, b = step * rows, (step + 1) * rows
        quad(b, a, much + a, much + b)
        quad(a + rows - 1, b + rows - 1, much + b + rows - 1, much + a + rows - 1)
    for step, way in ((0, 1), (count - 1, -1)):
        for row in range(rows - 1):
            a = step * rows + row
            quad(*(a, a + 1, much + a + 1, much + a)[::way])
    mesh = bpy.data.meshes.new("collar")
    mesh.from_pydata(points, [], faces)
    thing = bpy.data.objects.new("collar", mesh)
    bpy.context.scene.collection.objects.link(thing)
    return finish(thing, cloth)


def overshirt(cloth: Cloth, darker: Cloth, buttons: Cloth) -> list[bpy.types.Object]:
    """Open over the tee, with its collar, two pockets and the buttons that nobody closes."""
    low, high = (-0.19, -0.14, 0.32), (0.19, 0.14, 0.7)
    front = (0.19, 0.0, 0.7)
    places = (reach(_placket, (_wide(z) + 0.0055, -0.2, z), (0, 1, 0)) for z in BUTTONS)
    return [
        *(bead(tuple(place), (0.0052, 0.0034, 0.0052), buttons, 6) for place in places),
        finish(to_mesh("overshirt", _shirt, low, high, 0.0065, 2300), cloth),
        finish(to_mesh("placket", _placket, low, front, 0.004, 800), darker),
        finish(to_mesh("pocket", _pocket, low, front, 0.0035, 420), cloth),
        finish(to_mesh("flap", _flap, low, front, 0.0035, 320), darker),
        _collar(darker),
        thread("hem", hem(_shirt, (0, 0.02), 0.346, 26), 0.0042, darker, 260),
    ]


def hoodie(cloth: Cloth, darker: Cloth, cords: Cloth, skin: Cloth) -> list[bpy.types.Object]:
    """With its hood down, the pocket for both hands and two cords, never of the same length."""

    def body(points: Points) -> np.ndarray:
        folds = 0.0018 * np.sin(points[2] * 80 + np.abs(points[0]) * 50)
        solid = np.maximum(torso(points) - 0.009 - folds, 0.352 - points[2])
        return np.maximum(solid, -ellipsoid(points, (0, -0.018, 0.672), (0.05, 0.064, 0.05)))

    def hood(points: Points) -> np.ndarray:
        """Empty, on the back, and round the neck until the cords."""
        bag = ellipsoid(points, (0, 0.068, 0.61), (0.08, 0.058, 0.06))
        x, y, z = points
        tilt = z - 0.652 - (y - 0.0) * 0.16
        rim = np.hypot(np.hypot(x / 1.08, y + 0.002) - 0.054, tilt) - 0.0165
        return np.maximum(
            join(bag, rim, 0.02), -ellipsoid(points, (0, 0.03, 0.69), (0.05, 0.05, 0.05))
        )

    def pouch(points: Points) -> np.ndarray:
        across, height = np.abs(points[0]), points[2] - 0.415
        # Its sides are cut for the hands
        slant = across - 0.066 + np.clip(height + 0.005, 0, 1) * 0.8
        solid = np.maximum(np.maximum(slant, np.abs(height) - 0.034), body(points) - 0.0048)
        return np.maximum(solid, points[1])

    low, high = (-0.18, -0.13, 0.33), (0.18, 0.14, 0.72)
    parts = [
        finish(to_mesh("hoodie", body, low, high, 0.007, 1500), cloth),
        finish(to_mesh("hood", hood, low, high, 0.006, 900), cloth),
        finish(to_mesh("pouch", pouch, low, (0.18, 0.0, 0.5), 0.004, 420), darker),
        finish(to_mesh("neck", neck, (-0.12, -0.07, 0.55), (0.12, 0.07, 0.68), 0.008, 260), skin),
        thread("rib", hem(body, (0, 0.002), 0.362, 26), 0.0085, darker, 300),
    ]
    for side, end in zip(SIDES, (0.548, 0.532), strict=True):
        line = [
            tuple(reach(body, (side * 0.019, -0.2, z), (0, 1, 0)) - (0, 0.0035, 0))
            for z in np.linspace(0.622, end, 6)
        ]
        parts += [
            thread("cord", line, 0.0032, cords, 70),
            bead(line[-1], (0.0052, 0.0045, 0.0075), cords, 6),
        ]
    return parts


def rain_hood(cloth: Cloth) -> list[bpy.types.Object]:
    """Up, round the head, with room to look to both sides and for the hair that he has."""
    middle, size = (0, 0.012, 0.806), (0.124, 0.132, 0.15)

    def shape(points: Points) -> np.ndarray:
        _, y, z = points
        outside = ellipsoid(points, middle, size)
        # What the face looks through leans back, and its edge is lower at the chin
        front = (y + 0.034) * -1 - (z - 0.8) * 0.12
        solid = np.maximum(np.maximum(outside, -outside - 0.0075), front)
        return np.maximum(solid, 0.668 - z)

    rim = []
    for step in range(25):
        a = math.radians(-128 + 256 * step / 24)
        x, z = math.sin(a), math.cos(a)
        y = -0.034 - (z * 0.14) * 0.12
        deep = math.sqrt(1 - ((y - middle[1]) / size[1]) ** 2) - 0.03
        rim.append((x * size[0] * deep, y, middle[2] + z * size[2] * deep))
    low, high = (-0.15, -0.1, 0.65), (0.15, 0.17, 0.97)
    return [
        finish(to_mesh("hood", shape, low, high, 0.0055, 900), cloth),
        thread("rim", rim, 0.0072, cloth, 300),
    ]


def sleeve(side: int, cloth: Cloth) -> bpy.types.Object:
    """Down to the elbow. What is under it belongs to the forearm: `rolled`."""
    x = side * SHOULDER[0]

    def shape(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (x - side * 0.006, 0, 0.6), (0.052, 0.054, 0.053))
        down = capsule(points, (x, 0, 0.59), (x, 0, ELBOW[2]), 0.045, 0.039)
        folds = np.sin(points[2] * 170 + points[1] * 60) * np.clip((0.54 - points[2]) / 0.06, 0, 1)
        return join(solid, down, 0.02) - 0.0018 * folds

    low, high = (min(x, 0) - 0.09, -0.09, 0.38), (max(x, 0) + 0.09, 0.09, 0.68)
    thing = finish(to_mesh("sleeve", shape, low, high, 0.0065, 560), cloth)
    return together(f"move_arm-{'left' if side > 0 else 'right'}", (x, 0, SHOULDER[2]), [thing])


def rolled(side: int, cloth: Cloth, inside: Cloth) -> list[bpy.types.Object]:
    """A sleeve with two turns, under the elbow. It bends with the forearm."""
    x = side * SHOULDER[0]
    low, high = (min(x, 0) - 0.07, -0.07, 0.36), (max(x, 0) + 0.07, 0.07, 0.5)

    def tube(first: float, last: float, thick: float) -> Callable[[Points], np.ndarray]:
        def shape(points: Points) -> np.ndarray:
            solid = capsule(points, (x, 0, ELBOW[2]), (x, 0, 0.35), thick, thick - 0.002)
            return np.maximum(np.maximum(solid, first - points[2]), points[2] - last)

        return shape

    return [
        finish(to_mesh("rolled", tube(0.405, 0.5, 0.0385), low, high, 0.006, 220), cloth),
        finish(to_mesh("turn", tube(0.392, 0.424, 0.0425), low, high, 0.0045, 260), inside),
    ]
