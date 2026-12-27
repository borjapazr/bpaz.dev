"""Somebody on a stone bench, doing sums in a notebook. Around sixty, tanned, with white hair.

He is modelled sitting: his origin is on the ground, under him, and he looks at -Y. The website
moves his head and the arm that writes. The bench is in `lib/frades/house.py`.

Usage: blender --background --python art/pieces/sums.py
"""

import math
import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.piece import bead, export, finish, new_scene, points_of, together
from lib.solid import Noise, Points, capsule, ellipsoid, join, to_mesh
from lib.somebody import (
    SIDES,
    chest,
    eyes,
    face,
    mix,
    neck,
    on_front,
    reach,
    smile,
    thread,
)
from lib.works import Works, ink

TANNED = (0.6, 0.31, 0.19)
# Grey: the white that has come, and the dark that is left
WHITE_HAIR, DARK_HAIR = ink("#dcdad5"), ink("#5f5d5b")
SHIRT, SHIRT_DARK = ink("#9fb6cc"), ink("#7f99b3")
CORDUROY, LEATHER = ink("#5a5346"), ink("#4a3222")
PAPER, INK, COVER = ink("#f7f4ea"), ink("#28407c"), ink("#1f4f8f")
WOOD = ink("#e0a93a")
# How much lower his hips are than when he stands
DOWN = 0.172
NECK = (0, 0.01, 0.672 - DOWN)
# The arm that writes hangs from here. In the coordinates of who is sitting
ELBOW = (-0.15, 0.01, 0.458 - DOWN + 0.012)
HAND = (-0.052, -0.158, 0.313)
BOOK = (0.01, -0.165, 0.289)
NOISE = Noise(21)


def _receding(points: Points) -> np.ndarray:
    """Under zero where he has hair: in the middle, and from the ears backwards."""
    x, y, z = np.abs(points[0]), points[1], points[2]
    # Two bays go in at the temples, and between them there is a cape
    front = -0.05 + 0.085 * np.clip((x - 0.014) / 0.034, 0, 1)
    front = front - 0.05 * np.clip((x - 0.064) / 0.014, 0, 1)
    top = front - y
    ears = np.where(y < 0.004, 0.79 - np.clip(y + 0.03, 0, 1) * 0.6, 0.735 - y * 0.35)
    return np.maximum(top, ears - z)


def hair(points: Points) -> np.ndarray:
    """Thin over his head and thicker round it, combed backwards."""
    x, y, z = points
    solid = ellipsoid(points, (0, 0.006, 0.79), (0.0895, 0.0955, 0.11))
    combed = 0.0016 * np.sin(x * 260 + y * 40) + 0.002 * NOISE((x, y * 0.3, z * 0.5), 0.012, 2)
    thick = 0.004 + 0.008 * np.clip((0.86 - z) / 0.07, 0, 1) + 0.004 * np.clip(y / 0.06, 0, 1)
    ear = ellipsoid((np.abs(x), y, z), (0.096, 0.006, 0.764), (0.024, 0.022, 0.034))
    shell = np.maximum(solid - thick - combed, -solid - 0.01)
    return np.maximum(np.maximum(shell, _receding(points)), -ear)


def _greying(points: Points) -> np.ndarray:
    """White at the temples, and with some dark left on the top and at the back, lock by lock."""
    x, y, z = points
    locks = NOISE((x, y * 0.22, z * 0.35), 0.0085, 2)
    temples = np.clip((np.abs(x) - 0.055) / 0.03, 0, 1) * np.clip((0.045 - y) / 0.05, 0, 1)
    return mix(DARK_HAIR, WHITE_HAIR, 0.5 + 1.0 * locks + 0.32 * temples)


def head() -> bpy.types.Object:
    skin = to_mesh("face", face, (-0.13, -0.14, 0.62), (0.13, 0.14, 0.92), 0.005, 2200)
    x, y, z = points_of(skin)
    red = np.exp(-(((np.abs(x) - 0.047) / 0.024) ** 2) - ((z - 0.752) / 0.022) ** 2) * (y < -0.03)
    red = np.maximum(red, np.exp(-((x / 0.016) ** 2) - ((z - 0.768) / 0.014) ** 2) * (y < -0.08))
    # The sun has been longer on the top of it
    sun = np.clip((z - 0.84) / 0.05, 0, 1) * 0.35
    colours = mix(mix(TANNED, (0.62, 0.2, 0.12), red * 0.5), (0.5, 0.23, 0.13), sun)
    white = to_mesh("hair", hair, (-0.13, -0.14, 0.66), (0.13, 0.14, 0.93), 0.0045, 1500)
    where = points_of(white)
    lines = [
        thread(
            "line",
            on_front(face, [(a * 0.034, up - a * a * 0.003) for a in (-1, -0.5, 0, 0.5, 1)]),
            0.0016,
            (0.42, 0.19, 0.11),
            60,
        )
        for up in (0.848, 0.858)
    ]
    parts = [
        finish(skin, colours),
        finish(
            white,
            _greying(where),
        ),
        smile(0.8),
        *eyes(ink("#8b8885"), (0.823, 0.823)),
        *lines,
    ]
    for part in parts:
        part.location.z -= DOWN
        part.location.y += 0.01
    whole = together("move_head", NECK, parts)
    bpy.context.view_layer.objects.active = whole
    return whole


def shirt(points: Points) -> np.ndarray:
    """Tucked in, and with some more of him than when he was twenty."""
    solid = join(chest(points), ellipsoid(points, (0, -0.02, 0.455), (0.108, 0.09, 0.085)), 0.04)
    solid = np.maximum(solid, 0.385 - points[2]) - 0.0016 * np.sin(points[2] * 90 + points[0] * 30)
    return np.maximum(solid, -ellipsoid(points, (0, -0.034, 0.672), (0.044, 0.06, 0.05)))


def _points_of_collar(points: Points) -> np.ndarray:
    x, y, z = np.abs(points[0]), points[1], points[2]
    down = 0.634 - z
    region = np.maximum(np.maximum(-down, 0.012 + down * 0.52 - x), x - 0.066 + down * 0.6)
    solid = shirt(points)
    return np.maximum(np.maximum(np.maximum(solid - 0.0062, -solid - 0.004), region), y)


def _torso() -> list[bpy.types.Object]:
    low, high = (-0.18, -0.14, 0.36), (0.18, 0.13, 0.68)
    parts = [
        finish(to_mesh("shirt", shirt, low, high, 0.007, 1500), SHIRT),
        finish(to_mesh("neck", neck, (-0.12, -0.07, 0.55), (0.12, 0.07, 0.68), 0.008, 260), TANNED),
        thread(
            "placket",
            on_front(shirt, [(0, z) for z in (0.6, 0.54, 0.48, 0.42)]),
            0.006,
            SHIRT_DARK,
            120,
        ),
    ]
    for z in (0.585, 0.54, 0.495, 0.45):
        x, y, up = on_front(shirt, [(0, z)], 0.0055)[0]
        parts.append(bead((x, y, up), (0.0045, 0.002, 0.0045), WHITE_HAIR, 5))
    # A collar with its two points, and a pen in the pocket, just in case
    parts.append(finish(to_mesh("points", _points_of_collar, low, high, 0.0036, 260), SHIRT_DARK))
    back = [(0.052 * math.sin(a), 0.004 + 0.05 * math.cos(a), 0.8) for a in np.linspace(-2, 2, 13)]
    round_ = [tuple(reach(shirt, spot, (0, 0, -1))) for spot in back]
    parts.append(thread("collar", round_, 0.0085, SHIRT_DARK, 220))
    pocket = on_front(
        shirt, [(0.036, 0.552), (0.036, 0.51), (0.078, 0.51), (0.078, 0.552), (0.036, 0.552)]
    )
    parts.append(thread("pocket", pocket, 0.0024, SHIRT_DARK, 90))
    pen = on_front(shirt, [(0.066, 0.53), (0.066, 0.568)], 0.004)
    parts.append(thread("pen", pen, 0.0036, INK, 40))
    for part in parts:
        part.location.z -= DOWN
        part.location.y += 0.01
    return parts


def _legs() -> list[bpy.types.Object]:
    """Sitting: the thighs forward, and the shins down to the ground."""

    def trousers(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0.02, 0.24), (0.108, 0.085, 0.062))
        for side in SIDES:
            knee = (side * 0.072, -0.2, 0.216)
            thigh = capsule(points, (side * 0.056, 0.0, 0.228), knee, 0.056, 0.046)
            shin = capsule(points, knee, (side * 0.074, -0.19, 0.06), 0.045, 0.039)
            solid = join(solid, join(thigh, shin, 0.02), 0.016)
        # Corduroy
        solid = solid - 0.0011 * np.sin(points[0] * 420)
        return np.maximum(solid, 0.05 - points[2])

    parts = [
        finish(
            to_mesh("legs", trousers, (-0.14, -0.27, 0.03), (0.14, 0.12, 0.32), 0.0065, 1500),
            CORDUROY,
        )
    ]
    for side in SIDES:
        x = side * 0.076

        def shoe(points: Points, x=x) -> np.ndarray:
            solid = ellipsoid(points, (x, -0.19, 0.042), (0.036, 0.044, 0.036))
            solid = join(solid, ellipsoid(points, (x, -0.232, 0.031), (0.037, 0.06, 0.026)), 0.02)
            return np.maximum(solid, 0.006 - points[2])

        low, high = (min(x, 0) - 0.06, -0.31, 0.0), (max(x, 0) + 0.06, -0.1, 0.12)
        parts.append(finish(to_mesh("shoe", shoe, low, high, 0.006, 340), LEATHER))
    return parts


def _hand(points: Points, palm: tuple[float, float, float], grips: bool) -> np.ndarray:
    x, y, z = palm
    solid = ellipsoid(points, palm, (0.022, 0.028, 0.017))
    for finger in range(4):
        across = -0.018 + finger * 0.012
        start = (x + across, y - 0.012, z)
        end = (x + across * (0.5 if grips else 0.9), y - 0.036, z - (0.012 if grips else 0.004))
        solid = join(solid, capsule(points, start, end, 0.0078, 0.0064), 0.004)
    return solid


def _still_arm() -> list[bpy.types.Object]:
    """The left one: it holds the notebook."""
    shoulder, elbow, wrist = (0.128, 0.01, 0.6 - DOWN), (0.158, 0.0, 0.31), (0.1, -0.135, 0.298)

    def sleeve(points: Points) -> np.ndarray:
        solid = ellipsoid(points, shoulder, (0.045, 0.047, 0.047))
        return join(solid, capsule(points, shoulder, elbow, 0.04, 0.034), 0.02)

    def bare(points: Points) -> np.ndarray:
        solid = capsule(points, elbow, wrist, 0.029, 0.021)
        return join(solid, _hand(points, (0.09, -0.16, 0.295), False), 0.012)

    low, high = (0.03, -0.23, 0.2), (0.23, 0.08, 0.5)
    rolled = [tuple(np.add(elbow, np.subtract(wrist, elbow) * part)) for part in (0.12, 0.24)]
    return [
        finish(to_mesh("sleeve", sleeve, low, high, 0.007, 420), SHIRT),
        finish(to_mesh("bare", bare, low, high, 0.0055, 620), TANNED),
        thread("rolled", rolled, 0.034, SHIRT_DARK, 160),
    ]


def _upper_right() -> list[bpy.types.Object]:
    shoulder = (-0.128, 0.01, 0.6 - DOWN)

    def sleeve(points: Points) -> np.ndarray:
        solid = ellipsoid(points, shoulder, (0.045, 0.047, 0.047))
        return join(solid, capsule(points, shoulder, ELBOW, 0.04, 0.034), 0.02)

    return [
        finish(
            to_mesh("sleeve", sleeve, (-0.23, -0.08, 0.22), (-0.05, 0.1, 0.5), 0.007, 420), SHIRT
        )
    ]


def _notebook() -> bpy.types.Object:
    """Squared paper, and half a page of sums. In the coordinates of the map: east, up and south."""
    works = Works(31)
    x, y, z = BOOK
    south = -y
    tilt = 0.05

    def spot(east: float, down: float, up: float = 0.0) -> tuple[float, float, float]:
        return (x + east, z + up - down * math.sin(tilt), south + down * math.cos(tilt))

    def sheet(west: float, east: float, top: float, bottom: float, up: float, colour) -> None:
        works.face(
            [
                spot(west, bottom, up),
                spot(east, bottom, up),
                spot(east, top, up),
                spot(west, top, up),
            ],
            colour,
        )

    sheet(-0.094, 0.094, -0.066, 0.066, 0.0, COVER)
    sheet(-0.088, -0.002, -0.061, 0.061, 0.005, PAPER)
    sheet(0.002, 0.088, -0.061, 0.061, 0.005, PAPER)
    blue = ink("#c9d6ea")
    for row in range(9):
        down = -0.052 + row * 0.013
        for west in (-0.085, 0.005):
            sheet(west, west + 0.08, down, down + 0.0009, 0.0056, blue)
    # Sums that are seen as sums: figures in columns, a line and what they make
    for page, columns in ((-0.075, 3), (0.014, 2)):
        for column in range(columns):
            left = page + column * 0.025
            for row in range(3 if page > 0 else 4):
                down = -0.049 + row * 0.013
                for figure in range(2):
                    at = left + figure * 0.0075
                    sheet(at, at + 0.0046, down, down + 0.0017, 0.0062, INK)
                    sheet(at + 0.0032, at + 0.0046, down, down + 0.0078, 0.0062, INK)
                    if (row + figure + column) % 2:
                        sheet(at, at + 0.0046, down + 0.0062, down + 0.0078, 0.0062, INK)
            line = -0.049 + (3 if page > 0 else 4) * 0.013 - 0.0022
            sheet(left - 0.002, left + 0.016, line, line + 0.0014, 0.0062, INK)
    return works.to_object("notebook")


def writing_arm() -> bpy.types.Object:
    """From the elbow to the tip of the pencil."""
    toward = np.subtract(HAND, ELBOW)
    wrist = tuple(np.add(ELBOW, toward * 0.82))

    def bare(points: Points) -> np.ndarray:
        return join(capsule(points, ELBOW, wrist, 0.029, 0.0205), _hand(points, HAND, True), 0.012)

    low, high = (-0.2, -0.23, 0.22), (-0.0, 0.06, 0.36)
    rolled = [tuple(np.add(ELBOW, toward * part)) for part in (0.1, 0.2)]
    tip = (-0.036, -0.196, 0.2935)
    end = (-0.062, -0.158, 0.366)
    middle = tuple(np.add(tip, np.subtract(end, tip) * 0.14))
    parts = [
        finish(to_mesh("bare", bare, low, high, 0.0055, 640), TANNED),
        thread("rolled", rolled, 0.034, SHIRT_DARK, 160),
        thread("pencil", [middle, end], 0.0048, WOOD, 60),
        thread("lead", [tip, middle], 0.0028, INK, 40),
        bead(end, (0.0055, 0.0055, 0.006), ink("#d8605a"), 5),
    ]
    return together("move_arm", ELBOW, parts)


if __name__ == "__main__":
    new_scene()
    body = [*_torso(), *_legs(), *_still_arm(), *_upper_right(), _notebook()]
    export("sums", [together("move_body", (0, 0, 0), body), head(), writing_arm()])
