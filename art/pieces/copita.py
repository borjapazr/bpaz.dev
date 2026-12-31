"""Copita: white, medium size, and always running.

She is one skin over a skeleton, so nothing of her is seen to begin or to end. Each point of her
skin also says where the tip of its hair is: how long it is there, and to where it falls. The
website grows it (`apps/web/src/world/scene/materials/fur.ts`), and so do the pictures, with
`art/lib/hair.py`.

Usage: blender --background --python art/pieces/copita.py
"""

import math
import sys
from collections.abc import Callable
from itertools import pairwise
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import Place, bead, export, finish, new_scene, points_of, tube
from lib.skeleton import Bone, dress_skeleton
from lib.solid import Points, capsule, carve, ellipsoid, join, to_mesh
from lib.works import ink

Shape = Callable[[Points], np.ndarray]
SIDES = (-1, 1)
WHITE, CREAM, SKIN = ink("#fbf8f1"), ink("#e6cda6"), ink("#cdb9a6")
BLACK, EYE, PINK, MOUTH = ink("#171312"), ink("#21130c"), ink("#d9807c"), ink("#4a2020")
RED, GOLD = ink("#ad211d"), ink("#d2a43c")

# Where she bends. The website has the same numbers, in `domain/life/dog.ts`
ARM, FOREARM, WRIST = (0.062, -0.165, 0.315), (0.069, -0.127, 0.226), (0.069, -0.143, 0.085)
THIGH, SHIN, HOCK = (0.064, 0.165, 0.342), (0.075, 0.104, 0.238), (0.07, 0.212, 0.128)
PAW, FOOT = (0.07, -0.163, 0.0), (0.071, 0.187, 0.0)
CHEST, LOIN = (0, -0.165, 0.315), (0, 0.03, 0.385)
NECK, HEAD = (0, -0.17, 0.39), (0, -0.245, 0.528)
# Her head is drawn on its own, and then it goes here, this much bigger
HEAD_MIDDLE, HEAD_AT, HEAD_SIZE = (0, -0.302, 0.618), (0, -0.287, 0.598), 1.07
EAR, FOLD, EAR_TIP = (0.06, -0.276, 0.662), (0.086, -0.284, 0.644), (0.108, -0.312, 0.553)
TAIL = [
    (0, 0.232, 0.416),
    (0, 0.292, 0.458),
    (0, 0.332, 0.524),
    (0, 0.326, 0.6),
    (0, 0.276, 0.652),
]


def on_head(spot: Place) -> Place:
    """From where something of her head is drawn to where it is."""
    return tuple(
        at + (one - middle) * HEAD_SIZE
        for one, middle, at in zip(spot, HEAD_MIDDLE, HEAD_AT, strict=True)
    )


def _as_drawn(points: Points) -> Points:
    return tuple(
        middle + (axis - at) / HEAD_SIZE
        for axis, middle, at in zip(points, HEAD_MIDDLE, HEAD_AT, strict=True)
    )


BONES = [
    Bone("chest", None, CHEST, LOIN),
    Bone("loin", "chest", LOIN, TAIL[0]),
    Bone("neck", "chest", NECK, HEAD),
    Bone("head", "neck", HEAD, on_head((0, -0.42, 0.59))),
    *(
        Bone(f"tail-{at}", f"tail-{at - 1}" if at else "loin", TAIL[at], TAIL[at + 1])
        for at in range(4)
    ),
    *(
        Bone(
            f"{name}-{side}", over if over in ("chest", "loin", "head") else f"{over}-{side}", *ends
        )
        for side in ("left", "right")
        for name, over, *ends in (
            ("arm", "chest", ARM, FOREARM),
            ("forearm", "arm", FOREARM, WRIST),
            ("paw", "forearm", WRIST, PAW),
            ("thigh", "loin", THIGH, SHIN),
            ("shin", "thigh", SHIN, HOCK),
            ("foot", "shin", HOCK, FOOT),
            ("ear", "head", on_head(EAR), on_head(FOLD)),
            ("ear-tip", "ear", on_head(FOLD), on_head(EAR_TIP)),
        )
    ),
]


def _mirror(points: Points) -> Points:
    return np.abs(points[0]), points[1], points[2]


def _chain(points: Points, spots: list[Place], thick: tuple[float, ...], soft: float) -> np.ndarray:
    """A few bones one after another."""
    solid = np.full_like(points[0], 1.0)
    for (one, other), (first, last) in zip(pairwise(spots), pairwise(thick), strict=True):
        solid = join(solid, capsule(points, one, other, first, last), soft)
    return solid


# Her body, under the hair ---------------------------------------------------------


def trunk(points: Points) -> np.ndarray:
    """A deep chest, a belly that goes up behind it, and a rump."""
    side = _mirror(points)
    solid = ellipsoid(points, (0, -0.112, 0.328), (0.1, 0.148, 0.118))
    solid = join(solid, ellipsoid(points, (0, 0.045, 0.338), (0.097, 0.165, 0.104)), 0.07)
    solid = join(solid, ellipsoid(points, (0, 0.158, 0.355), (0.092, 0.093, 0.094)), 0.06)
    solid = join(solid, capsule(points, (0, -0.155, 0.375), (0, -0.25, 0.525), 0.09, 0.07), 0.06)
    return join(solid, ellipsoid(side, (0.05, -0.165, 0.33), (0.046, 0.067, 0.08)), 0.04)


def toes(points: Points, middle: Place) -> np.ndarray:
    """Four of them, and the two in the middle a bit further."""
    x, y, z = middle
    solid = ellipsoid(points, (x, y, z), (0.031, 0.037, 0.0245))
    for toe in range(4):
        across = (toe - 1.5) * 0.0148
        ahead = y - 0.026 + abs(toe - 1.5) * 0.0055
        solid = join(
            solid, ellipsoid(points, (x + across, ahead, 0.0155), (0.0086, 0.0155, 0.0145)), 0.005
        )
    return np.maximum(solid, 0.0015 - points[2])


def front_leg(points: Points) -> np.ndarray:
    solid = _chain(
        points, [ARM, FOREARM, WRIST, (0.07, -0.155, 0.034)], (0.052, 0.037, 0.026, 0.0255), 0.012
    )
    # What is behind an elbow, and the wrist, that is a bit wider
    solid = join(solid, ellipsoid(points, (0.068, -0.118, 0.236), (0.022, 0.024, 0.026)), 0.02)
    solid = join(solid, ellipsoid(points, (0.0695, -0.146, 0.082), (0.0275, 0.0275, 0.026)), 0.01)
    return join(solid, toes(points, (0.0705, -0.169, 0.0245)), 0.012)


def back_leg(points: Points) -> np.ndarray:
    solid = capsule(points, THIGH, SHIN, 0.064, 0.045)
    # The thigh is wide seen from its side, and it has its muscle behind
    solid = join(solid, ellipsoid(points, (0.064, 0.157, 0.3), (0.051, 0.083, 0.083)), 0.03)
    solid = join(solid, _chain(points, [SHIN, HOCK], (0.042, 0.025), 0.012), 0.02)
    # The heel of a dog is up there, and it has a point
    solid = join(solid, ellipsoid(points, (0.07, 0.2185, 0.133), (0.021, 0.022, 0.024)), 0.01)
    solid = join(solid, capsule(points, HOCK, (0.071, 0.195, 0.034), 0.0245, 0.0235), 0.01)
    return join(solid, toes(points, (0.0715, 0.178, 0.0235)), 0.012)


def skull(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = ellipsoid(points, (0, -0.302, 0.618), (0.081, 0.082, 0.073))
    # Cheeks, and the bones over the eyes
    solid = join(solid, ellipsoid(side, (0.043, -0.322, 0.588), (0.041, 0.053, 0.042)), 0.03)
    solid = join(solid, ellipsoid(side, (0.029, -0.364, 0.658), (0.025, 0.021, 0.0145)), 0.02)
    # The muzzle: short, narrower than her head, with a step in front of the eyes, and her lips
    solid = join(
        solid, capsule(points, (0, -0.37, 0.594), (0, -0.425, 0.5895), 0.0385, 0.0285), 0.02
    )
    solid = join(solid, ellipsoid(side, (0.0155, -0.411, 0.5785), (0.0215, 0.038, 0.0185)), 0.012)
    socket = ellipsoid(side, (0.0385, -0.3945, 0.632), (0.0155, 0.0125, 0.0145))
    solid = carve(solid, socket, 0.009)
    # She pants: her jaw hangs a bit, and what is between it and her lips is open
    gap = np.abs(points[2] - 0.5525 - (points[1] + 0.42) * 0.2) - 0.0042
    solid = np.maximum(solid, -np.maximum(gap, points[1] + 0.372))
    jaw = capsule(points, (0, -0.35, 0.556), (0, -0.4085, 0.537), 0.0295, 0.0185)
    return join(solid, jaw, 0.006)


def ear(points: Points) -> np.ndarray:
    """It is born looking up, folds, and its tip falls next to the eye."""
    solid = np.full_like(points[0], 1.0)
    for (one, other), (first, last) in zip(
        pairwise([EAR, FOLD, EAR_TIP]), pairwise((0.027, 0.037, 0.024)), strict=True
    ):
        along = np.subtract(other, one)
        # Thin across, and wide along her head
        thin = np.cross(along, (0, 1, 0.12))
        thin = thin / np.linalg.norm(thin)
        away = sum((axis - start) * way for axis, start, way in zip(points, one, thin, strict=True))
        flat = tuple(axis + away * way * 2.3 for axis, way in zip(points, thin, strict=True))
        solid = join(solid, capsule(flat, one, other, first, last), 0.014)
    return solid


def face(points: Points) -> np.ndarray:
    """All of her head, where it is drawn."""
    return join(skull(points), ear(_mirror(points)), 0.008)


def tail(points: Points) -> np.ndarray:
    return _chain(points, TAIL, (0.032, 0.0275, 0.0245, 0.021, 0.013), 0.02)


def body(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = join(trunk(points), front_leg(side), 0.022)
    solid = join(solid, back_leg(side), 0.026)
    solid = join(solid, skull(_as_drawn(points)) * HEAD_SIZE, 0.03)
    solid = join(solid, ear(_as_drawn(side)) * HEAD_SIZE, 0.008)
    return join(solid, tail(points), 0.02)


# Her hair ------------------------------------------------------------------------

# On one side of her, and the other is the same. Around which spot it is like that, and how far; how
# long it is, in metres; to where it falls; and how much it stands, from lying on her to straight up
HAIR = [
    # Her face: nothing on her nose, very short until the eyes, and it opens towards the cheeks
    (on_head((0, -0.45, 0.595)), 0.03, 0.002, (0, 1, 0), 0.3),
    (on_head((0, -0.405, 0.612)), 0.03, 0.009, (0, 1, 0.05), 0.35),
    (on_head((0.028, -0.41, 0.575)), 0.028, 0.011, (0.2, 0.9, -0.6), 0.35),
    (on_head((0.0385, -0.39, 0.634)), 0.021, 0.004, (0.4, 1, 0.1), 0.25),
    (on_head((0, -0.372, 0.652)), 0.022, 0.015, (0, 0.7, 0.7), 0.5),
    (on_head((0.03, -0.368, 0.663)), 0.02, 0.014, (0.3, 0.6, 0.7), 0.5),
    (on_head((0, -0.3, 0.695)), 0.04, 0.03, (0, 1, 0.15), 0.6),
    (on_head((0.056, -0.325, 0.648)), 0.026, 0.022, (0.6, 0.8, 0), 0.5),
    (on_head((0.078, -0.3, 0.585)), 0.036, 0.048, (0.45, 0.55, -0.75), 0.6),
    (on_head((0.04, -0.34, 0.54)), 0.03, 0.026, (0.3, 0.8, -0.6), 0.5),
    (on_head((0, -0.395, 0.522)), 0.026, 0.01, (0, 1, -0.3), 0.4),
    # Nor round her mouth
    (on_head((0.018, -0.405, 0.553)), 0.017, 0.004, (0.3, 1, -0.3), 0.3),
    (on_head((0.03, -0.38, 0.556)), 0.014, 0.004, (0.3, 1, -0.3), 0.3),
    # Her neck and her chest, where she is all fluff
    ((0, -0.285, 0.475), 0.05, 0.05, (0, 0, -1), 0.65),
    ((0.065, -0.22, 0.475), 0.05, 0.052, (0.2, 0.35, -1), 0.6),
    ((0, -0.155, 0.5), 0.05, 0.048, (0, 0.75, -0.6), 0.6),
    ((0, -0.255, 0.37), 0.065, 0.07, (0, -0.1, -1), 0.6),
    ((0.068, -0.215, 0.34), 0.055, 0.058, (0.2, 0.1, -1), 0.55),
    ((0, -0.17, 0.232), 0.055, 0.055, (0, 0.2, -1), 0.5),
    # Her back, her sides and her belly
    ((0, -0.09, 0.45), 0.07, 0.046, (0, 1, -0.15), 0.5),
    ((0.105, -0.09, 0.355), 0.07, 0.048, (0.1, 0.7, -0.8), 0.48),
    ((0, 0.06, 0.445), 0.08, 0.044, (0, 1, -0.1), 0.5),
    ((0.1, 0.06, 0.345), 0.07, 0.05, (0.1, 0.75, -0.8), 0.48),
    ((0, -0.02, 0.225), 0.07, 0.055, (0, 0.4, -1), 0.5),
    ((0, 0.11, 0.24), 0.05, 0.046, (0, 0.4, -1), 0.5),
    # Her rump, and what she sits on
    ((0, 0.19, 0.45), 0.05, 0.046, (0, 1, -0.3), 0.55),
    ((0.035, 0.24, 0.37), 0.045, 0.062, (0.1, 0.55, -0.9), 0.62),
    ((0.058, 0.232, 0.29), 0.05, 0.066, (0, 0.4, -1), 0.52),
    ((0.11, 0.155, 0.325), 0.05, 0.042, (0.1, 0.4, -1), 0.48),
    ((0.07, 0.1, 0.26), 0.035, 0.028, (0.15, 0.25, -1), 0.45),
    # Shorter on her legs, and long behind them
    ((0.067, 0.18, 0.175), 0.035, 0.026, (0, 0.35, -1), 0.45),
    ((0.067, 0.235, 0.15), 0.024, 0.036, (0, 0.4, -1), 0.5),
    ((0.067, 0.197, 0.08), 0.04, 0.021, (0, 0.15, -1), 0.45),
    ((0.066, -0.195, 0.29), 0.04, 0.04, (0.15, 0.1, -1), 0.48),
    ((0.066, -0.105, 0.24), 0.032, 0.05, (0, 0.55, -0.9), 0.52),
    ((0.066, -0.125, 0.165), 0.034, 0.038, (0, 0.5, -1), 0.5),
    ((0.066, -0.172, 0.165), 0.036, 0.02, (0, 0, -1), 0.45),
    ((0.066, -0.16, 0.075), 0.036, 0.019, (0, 0.1, -1), 0.45),
    ((0.067, -0.18, 0.02), 0.032, 0.011, (0, -0.5, -0.4), 0.45),
    ((0.067, 0.18, 0.02), 0.032, 0.011, (0, -0.5, -0.4), 0.45),
]
# Where her collar goes round her neck, and to where it looks
COLLAR, COLLAR_WAY = (0, -0.208, 0.459), (0, -0.52, 0.854)


def falls(points: Points) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """What is said around each spot, little by little: how long, to where and how straight."""
    side = np.stack(_mirror(points), axis=1)
    total = np.zeros(len(side))
    long, up, way = np.zeros(len(side)), np.zeros(len(side)), np.zeros((len(side), 3))
    for spot, reach, own, to, stands in HAIR:
        away = np.linalg.norm(side - spot, axis=1) / reach
        weight = np.exp(-(away**2)) + 1e-4 / (1 + away**4)
        total += weight
        long += weight * own
        up += weight * stands
        way += weight[:, None] * np.asarray(to, dtype=float) / np.linalg.norm(to)
    way[:, 0] *= np.where(points[0] < 0, -1, 1)
    return long / total, way / total[:, None], up / total


def along_tail(points: Points) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """How far along her tail each point is, from 0 to 1; what is under it; and how far from it."""
    place = np.stack(points, axis=1)
    best, part, way = np.full(len(place), 9.0), np.zeros(len(place)), np.zeros((len(place), 3))
    for step, (one, other) in enumerate(pairwise(TAIL)):
        bone = np.subtract(other, one)
        t = np.clip((place - one) @ bone / (bone @ bone), 0, 1)
        gap = np.linalg.norm(place - (np.asarray(one) + t[:, None] * bone), axis=1)
        nearer = gap < best
        best = np.where(nearer, gap, best)
        part = np.where(nearer, (step + t) / (len(TAIL) - 1), part)
        way[nearer] = bone / np.linalg.norm(bone)
    return part, way, best


def around_ear(points: Points) -> tuple[np.ndarray, np.ndarray]:
    """How much of an ear each point is, and towards where the ear goes there."""
    side = _as_drawn(_mirror(points))
    solid = ear(side)
    is_ear = np.clip((0.004 - solid) / 0.004, 0, 1) * np.clip((side[0] - 0.066) / 0.014, 0, 1)
    down = np.subtract(EAR_TIP, FOLD) / np.linalg.norm(np.subtract(EAR_TIP, FOLD))
    way = np.broadcast_to(down, (len(side[0]), 3)).copy()
    way[:, 0] *= np.where(points[0] < 0, -1, 1)
    return is_ear, way


def hair_of(points: Points, normals: np.ndarray) -> np.ndarray:
    """From each point of her skin to the tip of its hair."""
    long, way, up = falls(points)
    # Her tail is a feather: longer in the middle, open to both sides and towards its tip
    part, along, gap = along_tail(points)
    is_tail = np.clip((0.04 - gap) / 0.008, 0, 1) * np.clip((points[1] - 0.245) / 0.03, 0, 1)
    plume = 0.044 + 0.046 * np.sin(np.clip(part * 1.15, 0, 1) * math.pi * 0.82)
    long += (plume - long) * is_tail
    opens = along + np.array((0, 0.25, -0.75))
    way += (opens - way) * is_tail[:, None]
    up += (0.72 - up) * is_tail
    is_ear, ear_way = around_ear(points)
    fringe = np.clip((on_head(FOLD)[2] - 0.02 - points[2]) / 0.07, 0, 1)
    long += (0.015 + 0.017 * fringe - long) * is_ear
    way += (ear_way - way) * is_ear[:, None]
    up += (0.36 - up) * is_ear
    # On her skin, and then as straight as it stands there
    lying = way - normals * np.sum(way * normals, axis=1, keepdims=True)
    size = np.linalg.norm(lying, axis=1, keepdims=True)
    lying = lying / np.maximum(size, 1e-6) * np.clip(size * 2.5, 0, 1)
    tip = normals * up[:, None] + lying * np.sqrt(1 - up**2)[:, None]
    # Under her collar it lies flat. What falls on it ends there, and what is born under it opens
    away = np.stack(points, axis=1) - COLLAR
    from_collar = away @ np.asarray(COLLAR_WAY)
    is_neck = np.clip((0.15 - np.linalg.norm(away, axis=1)) / 0.02, 0, 1)
    meets = np.clip(-(tip @ np.asarray(COLLAR_WAY)), 0.02, 1)
    room = np.clip(from_collar - 0.007, 0, 1) / meets + 0.004
    over = is_neck * (from_collar > 0)
    long += (np.minimum(long, room) - long) * over
    long *= 1 - 0.85 * np.exp(-((from_collar / 0.0125) ** 4)) * is_neck
    # None of it goes under the ground
    height = points[2]
    low = np.clip(height / 0.012, 0, 1)
    return tip * long[:, None] * (0.35 + 0.65 * low[:, None])


def coat() -> bpy.types.Object:
    thing = to_mesh("coat", body, (-0.17, -0.48, -0.01), (0.17, 0.4, 0.73), 0.0036, 4200)
    for polygon in thing.data.polygons:
        polygon.use_smooth = True
    points = points_of(thing)
    normals = np.empty(len(thing.data.vertices) * 3, dtype=np.float32)
    thing.data.vertices.foreach_get("normal", normals)
    normals = normals.reshape(-1, 3)
    _, y, z = points
    # White, and a bit of cream on the ears and where the sun has been
    is_ear, _ = around_ear(points)
    cream = np.maximum(
        is_ear * 0.42, np.exp(-(((y - 0.02) / 0.12) ** 2) - ((z - 0.45) / 0.03) ** 2) * 0.12
    )
    colour = np.asarray(WHITE) + (np.asarray(CREAM) - WHITE) * cream[:, None]
    # Her skin shows where there is hardly any hair: the end of the muzzle and between the toes
    bare = np.clip((-0.432 - y) / 0.014, 0, 1) * (z > 0.54)
    colour = colour + (np.asarray(SKIN) - colour) * (bare * 0.55)[:, None]
    finish(thing, colour)
    # What an attribute says goes out as it is, and on the website up is the second number
    east, south, high = hair_of(points, normals).T
    hair = thing.data.attributes.new("_hair", "FLOAT_VECTOR", "POINT")
    hair.data.foreach_set(
        "vector", np.stack((east, high, -south), axis=1).astype(np.float32).ravel()
    )
    return thing


# What has no hair ----------------------------------------------------------------


def reach(shape: Shape, start: Place, way: Place, far: float = 0.3) -> np.ndarray:
    """Where a straight line meets something of her."""
    steps = np.linspace(0, far, 600)
    line = tuple(origin + steps * step for origin, step in zip(start, way, strict=True))
    inside = np.nonzero(shape(line) < 0)[0]
    return np.asarray(start) + np.asarray(way) * (steps[inside[0]] if len(inside) else far)


def nose(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = ellipsoid(points, (0, -0.4485, 0.6035), (0.0185, 0.0135, 0.0125))
    solid = join(solid, ellipsoid(points, (0, -0.4505, 0.5935), (0.0095, 0.0105, 0.0085)), 0.006)
    nostril = ellipsoid(side, (0.0092, -0.4625, 0.6), (0.0042, 0.0056, 0.0034))
    return carve(solid, nostril, 0.002)


def tongue(points: Points) -> np.ndarray:
    """Wide and thin, with its line in the middle. It lies on her jaw and hangs over it."""
    x, y, z = points
    spots = [
        (0, -0.36, 0.5505),
        (0.001, -0.407, 0.5505),
        (0.003, -0.431, 0.542),
        (0.005, -0.4365, 0.517),
    ]
    flat = (x * 0.4, y, z)
    solid = _chain(
        flat, [(a * 0.4, b, c) for a, b, c in spots], (0.0066, 0.0064, 0.0058, 0.0054), 0.004
    )
    return solid + 0.0012 * np.exp(-(((x - 0.003) / 0.003) ** 2))


def eyes() -> list[bpy.types.Object]:
    """Almost black, as in every white dog, with the light of the sky and a dark line around."""
    parts = []
    for side in SIDES:
        x, y, z = reach(face, (side * 0.0385, -0.6, 0.634), (0, 1, 0), 0.4)
        y -= 0.0045
        parts += [
            bead((x, y + 0.0052, z), (0.0178, 0.0098, 0.0164), BLACK, 10),
            bead((x, y + 0.0022, z), (0.0148, 0.0102, 0.0142), EYE, 10),
            bead((x + 0.0044, y - 0.0068, z + 0.0056), (0.0038, 0.002, 0.0036), (1, 1, 1), 6),
            bead(
                (x - 0.0042, y - 0.0066, z - 0.005), (0.002, 0.0012, 0.0018), (0.62, 0.6, 0.58), 4
            ),
        ]
    return parts


def mouth() -> list[bpy.types.Object]:
    """What is seen between her lips, and the line of the lips."""
    inside = bead((0, -0.386, 0.5512), (0.0275, 0.045, 0.0092), MOUTH, 9)
    parts = [
        inside,
        finish(
            to_mesh("tongue", tongue, (-0.034, -0.46, 0.5), (0.034, -0.34, 0.575), 0.0016, 420),
            PINK,
        ),
    ]
    for side in SIDES:
        line = []
        # From under her nose to the corner of her mouth, that goes up
        for turn in np.linspace(0.12, 1.42, 9):
            aim = (side * math.sin(turn), -math.cos(turn), 0)
            back = np.clip((turn - 0.8) / 0.62, 0, 1)
            start = (0, -0.385 + 0.02 * back, 0.559 + 0.011 * back**2)
            far = tuple(a + b * 0.2 for a, b in zip(start, aim, strict=True))
            line.append(
                tuple(reach(face, far, tuple(-a for a in aim), 0.2) + np.multiply(aim, 0.0006))
            )
        parts.append(
            tube(
                line, [0.0014, 0.0019, 0.002, 0.002, 0.002, 0.002, 0.0019, 0.0015, 0.0008], BLACK, 5
            )
        )
    return parts


def collar() -> list[bpy.types.Object]:
    """Of red leather, with the hair of her neck open on both sides of it, and a round tag."""
    count, high = 30, 0.0095
    middle, way = np.array(COLLAR), np.array(COLLAR_WAY)
    across, deep = np.array((1.0, 0, 0)), np.cross(way, (1.0, 0, 0))
    rings = []
    for lift, out in (
        (-high, -0.004),
        (-high * 0.86, 0.0028),
        (high * 0.86, 0.0028),
        (high, -0.004),
    ):
        for step in range(count):
            turn = step / count * math.tau
            aim = across * math.cos(turn) + deep * math.sin(turn)
            start = middle + way * lift + aim * 0.2
            skin = reach(trunk, tuple(start), tuple(-aim), 0.2)
            rings.append(tuple(skin + aim * (0.0135 + out)))
    faces = [
        (
            ring * count + one,
            ring * count + (one + 1) % count,
            (ring + 1) * count + (one + 1) % count,
            (ring + 1) * count + one,
        )
        for ring in range(3)
        for one in range(count)
    ]
    mesh = bpy.data.meshes.new("collar")
    mesh.from_pydata(rings, [], faces)
    mesh.validate()
    thing = bpy.data.objects.new("collar", mesh)
    bpy.context.collection.objects.link(thing)
    bpy.context.view_layer.objects.active = thing
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    lowest = min(rings[count : count * 2], key=lambda spot: spot[1])
    tag = bead((0, lowest[1] - 0.004, lowest[2] - 0.02), (0.0145, 0.0034, 0.0145), GOLD, 10)
    return [finish(thing, RED), tag]


def copita() -> list[bpy.types.Object]:
    skin = coat()
    features = [
        finish(
            to_mesh("nose", nose, (-0.034, -0.48, 0.575), (0.034, -0.425, 0.63), 0.0014, 420), BLACK
        ),
        *eyes(),
        *mouth(),
    ]
    for thing in features:
        for point in thing.data.vertices:
            point.co = on_head(tuple(point.co))
    return dress_skeleton("copita", BONES, skin, {"head": features, "neck": collar()})


if __name__ == "__main__":
    new_scene()
    export("copita", copita())
