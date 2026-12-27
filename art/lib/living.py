"""Cows and people, sculpted as volumes: from close, nobody is made of boxes."""

from collections.abc import Callable
from dataclasses import dataclass
from functools import partial

import bpy
import numpy as np

from lib.piece import bead, finish, points_of, together
from lib.solid import Noise, Points, capsule, ellipsoid, join, to_mesh

SIDES = (-1, 1)
SKIN = (0.78, 0.46, 0.33)
DARK = (0.012, 0.01, 0.01)

Coat = Callable[[Points], np.ndarray]


def blend(first, second, part: np.ndarray) -> np.ndarray:
    first, second = np.asarray(first), np.asarray(second)
    return first + (second - first) * np.clip(part, 0, 1)[:, None]


def blonde(points: Points) -> np.ndarray:
    """The breed of the country: cinnamon, and paler on the belly, the legs and the nose."""
    _, y, z = points
    coat = blend((0.42, 0.17, 0.05), (0.66, 0.4, 0.2), (0.62 - z) / 0.5)
    return blend(coat, (0.78, 0.6, 0.44), (-0.72 - y) / 0.08)


def patched(seed: int, dark=(0.02, 0.018, 0.016), pale=(0.8, 0.77, 0.7)) -> Coat:
    """Black and white, for milk."""

    def coat(points: Points) -> np.ndarray:
        spots = Noise(seed)(points, 0.42, 2)
        colours = blend(pale, dark, (spots - 0.02) / 0.03)
        return blend(colours, pale, (0.24 - points[2]) / 0.04)

    return coat


def cow(name: str, coat: Coat, grazes: bool = False) -> bpy.types.Object:
    """On its four legs, looking along -Y, with its origin on the ground."""
    drop = 0.4 if grazes else 0.0
    head = np.array((0, -0.76 + 0.02 * grazes, 0.8 - drop * 1.35))

    def body(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0.12, 0.6), (0.19, 0.4, 0.2))
        solid = join(solid, ellipsoid(points, (0, -0.24, 0.6), (0.165, 0.22, 0.205)), 0.1)
        solid = join(solid, ellipsoid(points, (0, 0.42, 0.65), (0.165, 0.15, 0.15)), 0.08)
        # Hips and the line of the back, which is what tells a cow from a sausage
        solid = join(solid, capsule(points, (0, -0.3, 0.76), (0, 0.5, 0.78), 0.035, 0.04), 0.09)
        for side in SIDES:
            solid = join(
                solid, ellipsoid(points, (side * 0.11, 0.4, 0.74), (0.055, 0.07, 0.045)), 0.05
            )
        neck_end = head + np.array((0, 0.13, -0.01 + 0.06 * grazes))
        solid = join(solid, capsule(points, (0, -0.34, 0.68), tuple(neck_end), 0.135, 0.085), 0.1)
        solid = join(solid, ellipsoid(points, (0, -0.4, 0.46), (0.045, 0.16, 0.09)), 0.09)
        solid = join(solid, ellipsoid(points, (0, 0.28, 0.4), (0.1, 0.11, 0.075)), 0.05)
        for side in SIDES:
            for y, knee, thick in ((-0.3, -0.31, 0.062), (0.4, 0.45, 0.085)):
                solid = join(
                    solid,
                    capsule(
                        points, (side * 0.105, y, 0.52), (side * 0.11, knee, 0.27), thick, 0.04
                    ),
                    0.05,
                )
                solid = join(
                    solid,
                    capsule(points, (side * 0.11, knee, 0.27), (side * 0.11, y, 0.05), 0.036, 0.03),
                    0.02,
                )
        return solid

    def face(points: Points) -> np.ndarray:
        x, y, z = head
        down = 0.13 + 0.05 * grazes
        solid = ellipsoid(points, (x, y + 0.04, z + 0.02), (0.075, 0.095, 0.085))
        solid = join(solid, capsule(points, (x, y, z), (x, y - 0.1, z - down), 0.062, 0.05), 0.05)
        solid = join(
            solid, ellipsoid(points, (x, y - 0.125, z - down - 0.005), (0.056, 0.045, 0.045)), 0.03
        )
        for side in SIDES:
            ear = capsule(
                points,
                (side * 0.07, y + 0.05, z + 0.055),
                (side * 0.165, y + 0.06, z + 0.03),
                0.02,
                0.012,
            )
            solid = join(solid, ear, 0.02)
        return solid

    low, high = (-0.3, -1.1, 0.0), (0.3, 0.72, 1.0)
    parts = []
    for part, shape, triangles, step in (("body", body, 1300, 0.017), ("face", face, 520, 0.011)):
        thing = to_mesh(part, shape, low, high, step, triangles)
        parts.append(finish(thing, coat(points_of(thing))))
    x, y, z = head
    down = 0.13 + 0.05 * grazes
    parts.append(bead((x, y - 0.158, z - down), (0.04, 0.018, 0.028), (0.35, 0.2, 0.17), 6))
    for side in SIDES:
        parts.append(bead((side * 0.064, y - 0.02, z + 0.03), (0.012, 0.014, 0.014), DARK, 6))
        horn = to_mesh(
            f"horn{side}",
            lambda p, side=side: join(
                capsule(
                    p,
                    (side * 0.045, y + 0.06, z + 0.095),
                    (side * 0.115, y + 0.045, z + 0.12),
                    0.017,
                    0.012,
                ),
                capsule(
                    p,
                    (side * 0.115, y + 0.045, z + 0.12),
                    (side * 0.13, y + 0.015, z + 0.18),
                    0.012,
                    0.004,
                ),
                0.008,
            ),
            (-0.17, y - 0.03, z + 0.05),
            (0.17, y + 0.12, z + 0.22),
            0.008,
            70,
        )
        parts.append(finish(horn, (0.62, 0.55, 0.42)))
        parts.extend(
            bead((side * 0.11, foot - 0.005, 0.03), (0.04, 0.048, 0.034), (0.06, 0.05, 0.045), 6)
            for foot in (-0.3, 0.4)
        )
    tail = to_mesh(
        "tail",
        lambda p: join(
            capsule(p, (0, 0.55, 0.72), (0, 0.61, 0.34), 0.016, 0.01),
            ellipsoid(p, (0, 0.615, 0.28), (0.022, 0.022, 0.06)),
            0.02,
        ),
        (-0.06, 0.48, 0.18),
        (0.06, 0.68, 0.8),
        0.009,
        90,
    )
    parts.append(finish(tail, coat(points_of(tail)) * 0.8))
    return together(name, (0, 0, 0), parts)


Place = tuple[float, float, float]
Arm = tuple[Place, Place]


@dataclass(frozen=True)
class Pose:
    """How somebody is: where each elbow and each hand are, and whether they are on one knee.

    `legs` says where each knee and each ankle are, for who is sitting or riding.
    """

    arms: tuple[Arm, Arm]
    kneels: bool = False
    legs: tuple[Arm, Arm] | None = None
    coat: float = 0.0
    long_hair: bool = False

    def lift(self, place: Place) -> Place:
        return (place[0], place[1], place[2] - (0.2 if self.kneels else 0.0))

    def leg(self, side: int) -> tuple[Place, Place]:
        """Its knee and its ankle."""
        if self.legs:
            return self.legs[0 if side < 0 else 1]
        if not self.kneels:
            return (side * 0.058, -0.012, 0.28), (side * 0.06, 0.004, 0.06)
        if side < 0:
            return (side * 0.07, -0.19, 0.27), (side * 0.07, -0.17, 0.05)
        return (side * 0.07, -0.05, 0.05), (side * 0.07, 0.2, 0.06)

    def shoe(self, side: int) -> Place:
        if self.legs:
            x, y, z = self.legs[0 if side < 0 else 1][1]
            return (x, y - 0.03, z - 0.03)
        if not self.kneels:
            return (side * 0.062, -0.03, 0.03)
        return (side * 0.07, -0.19, 0.03) if side < 0 else (side * 0.07, 0.23, 0.05)


def _legs(points: Points, pose: Pose) -> np.ndarray:
    lift = pose.lift
    solid = ellipsoid(points, lift((0, 0, 0.5)), (0.098, 0.075, 0.08))
    for side in SIDES:
        knee, ankle = pose.leg(side)
        thigh = capsule(points, lift((side * 0.052, 0, 0.47)), knee, 0.056, 0.046)
        solid = join(join(solid, thigh, 0.03), capsule(points, knee, ankle, 0.044, 0.036), 0.012)
    return solid


def _torso(points: Points, pose: Pose) -> np.ndarray:
    lift = pose.lift
    solid = ellipsoid(points, lift((0, 0.002, 0.63)), (0.1, 0.07, 0.13))
    solid = join(solid, ellipsoid(points, lift((0, 0, 0.55)), (0.1, 0.076, 0.09)), 0.05)
    shoulders = capsule(points, lift((-0.09, 0, 0.735)), lift((0.09, 0, 0.735)), 0.042)
    solid = join(solid, shoulders, 0.05)
    if pose.coat:
        hem = lift((0, 0.004, 0.55 - pose.coat))
        solid = join(solid, capsule(points, lift((0, 0, 0.55)), hem, 0.095, 0.11), 0.04)
        solid = np.maximum(solid, hem[2] - 0.05 - points[2])
    for side, (elbow, hand) in zip(SIDES, pose.arms, strict=True):
        upper = capsule(points, lift((side * 0.115, 0, 0.735)), lift(elbow), 0.04, 0.034)
        lower = capsule(points, lift(elbow), lift(hand), 0.034, 0.028)
        solid = join(join(solid, upper, 0.025), lower, 0.012)
    return solid


def _face(points: Points, pose: Pose) -> np.ndarray:
    lift = pose.lift
    solid = ellipsoid(points, lift((0, -0.004, 0.9)), (0.072, 0.078, 0.088))
    solid = join(solid, ellipsoid(points, lift((0, -0.03, 0.865)), (0.05, 0.05, 0.045)), 0.03)
    solid = join(solid, ellipsoid(points, lift((0, -0.082, 0.89)), (0.012, 0.016, 0.015)), 0.012)
    return join(solid, capsule(points, lift((0, 0, 0.83)), lift((0, 0.008, 0.75)), 0.034), 0.02)


def _hair(points: Points, pose: Pose) -> np.ndarray:
    lift = pose.lift
    solid = ellipsoid(points, lift((0, 0.016, 0.92)), (0.083, 0.086, 0.09))
    if pose.long_hair:
        fall = ellipsoid(points, lift((0, 0.045, 0.84)), (0.082, 0.05, 0.1))
        solid = join(solid, fall, 0.04)
    else:
        nape = ellipsoid(points, lift((0, 0.04, 0.88)), (0.072, 0.05, 0.06))
        solid = join(solid, nape, 0.03)
    window = ellipsoid(points, lift((0, -0.095, 0.875)), (0.066, 0.075, 0.084))
    return np.maximum(solid, -window) - 0.003 * np.sin(points[0] * 160)


def person(name: str, top: Place, trousers: Place, hair: Place, pose: Pose) -> bpy.types.Object:
    """Somebody of a metre, as everybody on the map. The first three are colours."""
    low, high = (-0.4, -0.42, 0.0), (0.4, 0.3, 1.05)
    parts = [
        finish(to_mesh(part, partial(shape, pose=pose), low, high, step, triangles), colour)
        for part, shape, triangles, colour, step in (
            ("legs", _legs, 700, trousers, 0.012),
            ("torso", _torso, 1100, top, 0.011),
            ("face", _face, 620, SKIN, 0.008),
            ("hair", _hair, 700, hair, 0.008),
        )
    ]
    parts += [bead(pose.lift(hand), (0.032, 0.032, 0.036), SKIN, 6) for _, hand in pose.arms]
    for side in SIDES:
        eye = pose.lift((side * 0.027, -0.0745, 0.906))
        parts.append(bead(eye, (0.008, 0.006, 0.009), DARK, 6))
        parts.append(bead(pose.shoe(side), (0.042, 0.075, 0.032), (0.035, 0.028, 0.026), 6))
    mouth = pose.lift((0, -0.0745, 0.862))
    parts.append(bead(mouth, (0.017, 0.005, 0.0035), (0.42, 0.13, 0.1), 6))
    return together(name, (0, 0, 0), parts)
