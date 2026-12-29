"""A magpie, feather by feather. From a few metres what makes her one is the drawing: white
shoulders, blue on the wing, fingers with white inside and a tail as long as herself, that is green,
blue or violet as the light wants.

She looks to +X. What moves has its hinge at the origin: `apps/web/src/world/scene/life/magpie.ts`.
"""

import math
from collections.abc import Callable, Sequence
from itertools import pairwise

import bpy
import numpy as np

from lib.living import blend
from lib.piece import Colour, Place, bead, finish, points_of, together
from lib.solid import Points, capsule, ellipsoid, join, to_mesh
from lib.works import ink

SIDES = (-1, 1)
BLACK, WHITE = (0.013, 0.015, 0.022), (0.86, 0.86, 0.83)
BLUE, GREEN, VIOLET = ink("#1d5f9e"), ink("#1a7a68"), ink("#4a3a86")
SKY, HORN, SHEEN = ink("#4f9be0"), ink("#23262d"), ink("#1b2f4d")

Paint = Callable[[float], Colour]


def feather(
    root: Place,
    tip: Place,
    wide: float,
    colour: Colour | Paint,
    up: Place = (0, 0, 1),
    bend: float = 0.0,
    point: float = 0.72,
    parts: int = 6,
) -> bpy.types.Object:
    """A blade with its quill a bit higher than its edges. From `point` on, it closes."""
    start, end = np.array(root, dtype=float), np.array(tip, dtype=float)
    along = end - start
    long = np.linalg.norm(along)
    along /= long
    lift = np.array(up, dtype=float)
    aside = np.cross(along, lift)
    aside /= np.linalg.norm(aside)
    lift = np.cross(aside, along)
    places, faces, colours = [], [], []
    for part in range(parts + 1):
        t = part / parts
        opens = min(1.0, (t / 0.14 + 0.28) ** 0.7)
        closes = 1.0 if t < point else math.sqrt(max(0.0, 1 - ((t - point) / (1 - point)) ** 2))
        half = wide / 2 * opens * max(0.06, closes)
        middle = start + along * (long * t) + lift * (bend * long * math.sin(t * math.pi / 2) ** 2)
        for side, high in ((-1, 0.0), (0, wide * 0.13), (1, 0.0)):
            places.append(tuple(middle + aside * (side * half) + lift * high))
            colours.append(colour(t) if callable(colour) else colour)
        if part:
            first = (part - 1) * 3
            for step in (0, 1):
                one = first + step
                faces.append((one, one + 1, one + 4, one + 3))
    mesh = bpy.data.meshes.new("feather")
    mesh.from_pydata(places, [], faces)
    mesh.update()
    thing = bpy.data.objects.new("feather", mesh)
    bpy.context.collection.objects.link(thing)
    return finish(thing, np.array(colours))


def shimmer(t: float) -> Colour:
    """Of a feather of the tail, from the back to its end."""
    steps = ((0.0, BLACK), (0.22, GREEN), (0.58, BLUE), (0.84, VIOLET), (1.0, BLACK))
    for (one, first), (other, last) in pairwise(steps):
        if t <= other:
            part = (t - one) / (other - one)
            return tuple(a + (b - a) * part for a, b in zip(first, last, strict=True))
    return BLACK


def tail(root: Place, tip: Place, opens: float, up: Place) -> list[bpy.types.Object]:
    """Six pairs, twice as long in the middle as outside. `opens` is the angle of the last one."""
    start, end = np.array(root), np.array(tip)
    along = end - start
    aside = np.cross(along, up)
    aside /= np.linalg.norm(aside)
    long = np.linalg.norm(along)
    parts = []
    for pair in range(5, -1, -1):
        reach = 1 - 0.105 * pair
        for side in (-1, 1) if pair else (0,):
            turn = side * (pair / 5) * opens
            way = along / long * math.cos(turn) + aside * math.sin(turn)
            first = start + aside * side * 0.0055 * pair - np.array(up) * 0.0042 * pair
            parts.append(
                feather(tuple(first), tuple(first + way * long * reach), 0.05, shimmer, up)
            )
    return parts


def head() -> bpy.types.Object:
    """Round its neck. The neck goes into the body, whatever she looks at."""

    def shape(points: Points) -> np.ndarray:
        x, y, z = points
        side = (x, np.abs(y), z)
        solid = ellipsoid(points, (0.036, 0, 0.056), (0.063, 0.052, 0.05))
        solid = join(solid, ellipsoid(points, (0.066, 0, 0.044), (0.04, 0.036, 0.034)), 0.02)
        solid = join(
            solid, capsule(points, (0.022, 0, 0.034), (0.002, 0, -0.006), 0.049, 0.051), 0.03
        )
        cheek = ellipsoid(side, (0.044, 0.026, 0.038), (0.034, 0.028, 0.026))
        solid = join(solid, cheek, 0.016)
        # The brow gives her the look of who has a plan
        brow = ellipsoid(side, (0.056, 0.031, 0.083), (0.03, 0.014, 0.009))
        return join(solid, brow, 0.012)

    def beak(points: Points) -> np.ndarray:
        x, y, z = points
        flat = (x, y * 1.25, z)
        falls = np.clip((x - 0.09) / 0.09, 0, 1) ** 2 * 0.011
        upper = capsule(
            (x, y * 1.25, z + falls), (0.082, 0, 0.049), (0.17, 0, 0.044), 0.0188, 0.0038
        )
        lower = capsule(flat, (0.082, 0, 0.035), (0.153, 0, 0.0335), 0.0138, 0.003)
        return np.minimum(upper, lower)

    skull = to_mesh("skull", shape, (-0.1, -0.09, -0.13), (0.14, 0.09, 0.13), 0.0052, 460)
    x, _, z = points_of(skull)
    shine = np.clip((z - 0.06) / 0.05, 0, 1) * np.clip((0.07 - x) / 0.05, 0, 1)
    parts = [
        finish(skull, blend(BLACK, SHEEN, shine)),
        finish(to_mesh("beak", beak, (0.05, -0.03, 0.01), (0.19, 0.03, 0.075), 0.0032, 200), HORN),
    ]
    for side in SIDES:
        parts += [
            bead((0.0635, side * 0.0395, 0.064), (0.0195, 0.011, 0.0195), WHITE, 6),
            bead((0.0672, side * 0.0442, 0.0643), (0.0148, 0.0092, 0.015), ink("#4fa57a"), 7),
            bead((0.0695, side * 0.0486, 0.0645), (0.0088, 0.0064, 0.0096), ink("#0c0f14"), 6),
            bead((0.0745, side * 0.0542, 0.0688), (0.0029, 0.0018, 0.0031), (1, 1, 1), 4),
        ]
    return together("move_magpie-head", (0, 0, 0), parts)


def _trunk(points: Points, spots: Sequence[tuple[Place, Place]], soft: float) -> np.ndarray:
    solid = ellipsoid(points, *spots[0])
    for place, size in spots[1:]:
        solid = join(solid, ellipsoid(points, place, size), soft)
    return solid


def _tilted(points: Points, middle: Place, turn: float) -> Points:
    """The same points, seen by who stands so upright round a place."""
    x, y, z = points[0] - middle[0], points[1], points[2] - middle[2]
    cos, sin = math.cos(turn), math.sin(turn)
    return x * cos + z * sin, y - middle[1], z * cos - x * sin


def _foot(x: float, side: int, colour: Colour) -> list[bpy.types.Object]:
    """Three toes ahead and one behind, and a leg like a wire."""

    def leg(points: Points) -> np.ndarray:
        y = side * 0.036
        solid = capsule(points, (x + 0.012, y, 0.115), (x, y, 0.012), 0.0068, 0.0058)
        for turn in (-0.5, 0.0, 0.5):
            tip = (x + math.cos(turn) * 0.052, y + math.sin(turn) * 0.052, 0.005)
            solid = join(solid, capsule(points, (x, y, 0.009), tip, 0.0062, 0.0036), 0.004)
        return join(
            solid, capsule(points, (x, y, 0.009), (x - 0.034, y, 0.005), 0.006, 0.0036), 0.004
        )

    room = ((x - 0.05, side * 0.036 - 0.04, -0.004), (x + 0.07, side * 0.036 + 0.04, 0.13))
    return [finish(to_mesh("leg", leg, *room, 0.0034, 170), colour)]


def standing() -> bpy.types.Object:
    """On the ground, with her wings folded. Her neck is at (0.082, 0, 0.297)."""
    leans = math.radians(33)
    middle = (0.0, 0, 0.215)

    def body(points: Points) -> np.ndarray:
        own = _tilted(points, middle, leans)
        solid = _trunk(
            own,
            [
                ((0, 0, 0), (0.135, 0.076, 0.079)),
                ((0.066, 0, 0.004), (0.076, 0.07, 0.072)),
                ((-0.13, 0, 0.018), (0.075, 0.036, 0.034)),
            ],
            0.045,
        )
        solid = join(solid, capsule(points, (0.045, 0, 0.25), (0.088, 0, 0.302), 0.062, 0.05), 0.03)
        side = (points[0], np.abs(points[1]), points[2])
        thigh = capsule(side, (-0.004, 0.037, 0.165), (0.014, 0.036, 0.108), 0.029, 0.0115)
        return join(solid, thigh, 0.014)

    trunk = to_mesh("trunk", body, (-0.22, -0.11, 0.06), (0.17, 0.11, 0.34), 0.0062, 440)
    x, y, z = points_of(trunk)
    own = _tilted((x, y, z), middle, leans)
    below = np.clip((-own[2] - 0.004) / 0.012, 0, 1) * np.clip((0.062 - own[0]) / 0.016, 0, 1)
    below *= np.clip((own[0] + 0.128) / 0.02, 0, 1) * np.clip((z - 0.128) / 0.012, 0, 1)
    parts = [finish(trunk, blend(BLACK, WHITE, below))]

    def at(ahead: float, aside: float, high: float) -> Place:
        """A place of her body, before she stands up."""
        cos, sin = math.cos(leans), math.sin(leans)
        return (middle[0] + ahead * cos - high * sin, aside, middle[2] + ahead * sin + high * cos)

    for side in SIDES:
        out = (0, side, 0.42)
        # The long ones of the hand, that cross over the tail
        parts += [
            feather(
                at(-0.02 - step * 0.004, side * (0.073 - step * 0.002), -0.03 + step * 0.009),
                at(-0.232 + step * 0.016, side * (0.03 + step * 0.006), -0.012 + step * 0.011),
                0.034,
                BLACK,
                out,
            )
            for step in range(4)
        ]
        # The blue ones, each over the next
        for step in range(5):
            high = -0.041 + step * 0.0155
            parts.append(
                feather(
                    at(0.052 - step * 0.006, side * (0.077 + step * 0.0012), high),
                    at(-0.152 + step * 0.008, side * (0.05 + step * 0.0045), high + 0.012),
                    0.03,
                    lambda t: tuple(
                        a + (b - a) * min(1, t * 1.7) for a, b in zip(SHEEN, BLUE, strict=True)
                    ),
                    out,
                )
            )
            # And the light on the edge of each one
            parts.append(
                feather(
                    at(0.0 - step * 0.006, side * (0.0815 + step * 0.0012), high - 0.0085),
                    at(-0.13 + step * 0.008, side * (0.0565 + step * 0.0045), high + 0.0025),
                    0.0058,
                    SKY,
                    out,
                    parts=4,
                )
            )

        def shoulder(points: Points, side: int = side) -> np.ndarray:
            own = _tilted(points, middle, leans)
            return ellipsoid(own, (0.05, side * 0.063, 0.002), (0.062, 0.021, 0.05))

        parts.append(
            finish(
                to_mesh(
                    "shoulder", shoulder, (-0.05, -0.12, 0.13), (0.15, 0.12, 0.34), 0.0062, 130
                ),
                BLACK,
            )
        )
        # What everybody knows her by
        for step, (first, last, wide) in enumerate(
            (
                ((0.062, 0.06, 0.042), (-0.072, 0.052, 0.046), 0.044),
                ((0.05, 0.072, 0.024), (-0.07, 0.063, 0.031), 0.036),
            )
        ):
            parts.append(
                feather(
                    at(first[0], side * (first[1] + 0.009), first[2]),
                    at(last[0], side * (last[1] + 0.009), last[2]),
                    wide,
                    WHITE,
                    (0, side * (0.6 + step * 0.4), 0.8),
                    bend=0.05,
                )
            )
        parts += _foot(0.0, side, HORN)
    up = (math.sin(leans) * 0.4, 0, 1)
    parts += tail(at(-0.115, 0, 0.022), (-0.545, 0, 0.052), 0.05, up)
    return together("move_magpie-standing", (0, 0, 0), parts)


def flying() -> bpy.types.Object:
    """Lying on the air: no legs, and a fan for a tail. Her neck is at (0.105, 0, 0.004)."""

    def body(points: Points) -> np.ndarray:
        return _trunk(
            points,
            [
                ((0, 0, 0), (0.142, 0.066, 0.06)),
                ((0.066, 0, 0.004), (0.074, 0.06, 0.056)),
                ((-0.14, 0, 0.008), (0.085, 0.036, 0.027)),
                ((0.115, 0, 0.022), (0.05, 0.05, 0.047)),
            ],
            0.04,
        )

    trunk = to_mesh("trunk", body, (-0.25, -0.1, -0.09), (0.17, 0.1, 0.1), 0.0062, 320)
    x, _, z = points_of(trunk)
    below = np.clip((-z - 0.002) / 0.012, 0, 1) * np.clip((0.07 - x) / 0.016, 0, 1)
    parts = [finish(trunk, blend(BLACK, WHITE, below * np.clip((x + 0.135) / 0.02, 0, 1)))]
    parts += [
        feather(
            (0.055, side * 0.036, 0.05),
            (-0.085, side * 0.045, 0.043),
            0.05,
            WHITE,
            (0, side * 0.35, 1),
            bend=0.03,
        )
        for side in SIDES
    ]
    return together(
        "move_magpie",
        (0, 0, 0),
        [*parts, *tail((-0.12, 0, 0.012), (-0.57, 0, 0.0), 0.3, (0, 0, 1))],
    )


WRIST = 0.185


def wing() -> list[bpy.types.Object]:
    """The left one, open, to +Y: the arm round her shoulder and the hand round its wrist."""

    def arm(points: Points) -> np.ndarray:
        x, y, z = points
        solid = capsule((x, y, z * 1.9), (0.012, 0, 0), (0.028, WRIST, 0), 0.03, 0.026)
        return join(solid, ellipsoid((x, y, z * 2.4), (-0.03, 0.09, 0), (0.055, 0.105, 0.02)), 0.02)

    inner = [
        finish(to_mesh("arm", arm, (-0.12, -0.05, -0.04), (0.08, 0.24, 0.04), 0.0062, 260), BLACK)
    ]
    for step in range(7):
        y = 0.012 + step * 0.0285
        inner.append(
            feather(
                (-0.02, y, -0.002 - step * 0.0006),
                (-0.175 - step * 0.004, y + 0.012, -0.012),
                0.047,
                lambda t: tuple(
                    a + (b - a) * min(1, max(0, t - 0.15) * 1.9)
                    for a, b in zip(BLACK, BLUE, strict=True)
                ),
            )
        )
    hand = []
    for step in range(9):
        a = math.radians(4 + step * 9.6)
        # The third one from the front is the longest
        long = 0.272 - 0.0042 * (step - 2) ** 2
        root = np.array((0.026 - step * 0.0062, 0.004 + step * 0.0012, -step * 0.0012))
        way = np.array((-math.sin(a) + 0.12, math.cos(a), 0))
        way /= np.linalg.norm(way)
        tip = root + way * long
        hand.append(feather(tuple(root), tuple(tip), 0.036, BLACK, bend=0.05, point=0.6))
        # White inside, and it is seen from above and from below
        if step < 8:
            for high in (0.0052, -0.0024):
                lift = np.array((0, 0, high))
                hand.append(
                    feather(
                        tuple(root + way * long * 0.3 + lift + (0, 0, 0.05 * long * 0.2)),
                        tuple(root + way * long * 0.88 + lift + (0, 0, 0.05 * long * 0.95)),
                        0.0195,
                        WHITE,
                        bend=0.0,
                        parts=4,
                    )
                )
    return [
        together("move_magpie-wing", (0, 0, 0), inner),
        together("move_magpie-hand", (0, 0, 0), hand),
    ]


def loose_feather() -> bpy.types.Object:
    """One that is left in the air. The website gives each one its colour."""
    blade = feather((-0.09, 0, 0), (0.09, 0, 0), 0.05, (1, 1, 1), bend=0.12, point=0.5)
    quill = feather(
        (-0.125, 0, -0.004), (0.05, 0, 0.012), 0.006, (0.75, 0.74, 0.7), bend=0.06, parts=3
    )
    return together("move_feather", (0, 0, 0), [blade, quill])


def magpie() -> list[bpy.types.Object]:
    return [standing(), flying(), head(), *wing(), loose_feather()]
