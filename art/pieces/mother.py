"""Who has the hairdresser's: her blouse, her glasses, her scissors and her comb. And a customer.

Both have the joints of everybody, see `apps/web/src/world/scene/life/figure.ts`. The customer sits
on a chair of the salon, outside when it is warm, with a cape round her neck.

Usage: blender --background --python art/pieces/mother.py
"""

import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.append(str(Path(__file__).parents[1]))
from lib.garments import blouse, cuffed, sleeve_to
from lib.heads import Head, head
from lib.looks import CUSTOMER, MOTHER
from lib.piece import export, finish, new_scene, together
from lib.solid import Points, capsule, ellipsoid, join, to_mesh
from lib.somebody import ELBOW, SHOULDER, SIDES, arm, thread
from lib.works import Works, ink

LINEN, LINEN_SHADE = ink("#e6ecdd"), ink("#bcc6b2")
TROUSERS, SHOE = ink("#e3dcd0"), ink("#7a1f2c")
CAPE, CAPE_DARK = ink("#2f5d78"), ink("#234659")
STEEL, COMB = ink("#c9ced3"), ink("#2a2a2e")


def slim(cloth, shoe) -> list[bpy.types.Object]:
    """Narrow trousers to the ankle, and flat shoes with a bow."""

    def legs(points: Points) -> np.ndarray:
        solid = ellipsoid(points, (0, 0.004, 0.39), (0.103, 0.074, 0.056))
        for side in SIDES:
            thigh = capsule(
                points, (side * 0.052, 0.002, 0.38), (side * 0.053, 0, 0.2), 0.051, 0.039
            )
            shin = capsule(
                points, (side * 0.053, 0, 0.2), (side * 0.054, 0.004, 0.07), 0.039, 0.029
            )
            solid = join(solid, join(thigh, shin, 0.012), 0.012)
        air = np.minimum(0.01 - np.abs(points[0]), 0.33 - points[2])
        return np.maximum(np.maximum(solid, air), 0.07 - points[2])

    parts = [
        finish(to_mesh("legs", legs, (-0.13, -0.1, 0.04), (0.13, 0.1, 0.46), 0.007, 1500), cloth)
    ]
    for side in SIDES:
        x = side * 0.054

        def ankle(points: Points, x=x) -> np.ndarray:
            return capsule(points, (x, 0.004, 0.08), (x, 0.004, 0.045), 0.02, 0.019)

        def flat(points: Points, x=x) -> np.ndarray:
            solid = ellipsoid(points, (x, 0.006, 0.034), (0.029, 0.04, 0.028))
            solid = join(solid, ellipsoid(points, (x, -0.04, 0.026), (0.03, 0.056, 0.02)), 0.02)
            opening = ellipsoid(points, (x, 0.0, 0.06), (0.024, 0.036, 0.026))
            return np.maximum(np.maximum(solid, -opening), 0.004 - points[2])

        low, high = (min(x, 0) - 0.05, -0.12, 0.0), (max(x, 0) + 0.05, 0.08, 0.1)
        parts += [
            finish(to_mesh("ankle", ankle, low, high, 0.006, 120), MOTHER.skin),
            finish(to_mesh("shoe", flat, low, high, 0.004, 460), shoe),
            thread(
                "bow",
                [(x - 0.016, -0.05, 0.048), (x, -0.05, 0.05), (x + 0.016, -0.05, 0.048)],
                0.0055,
                shoe,
                80,
            ),
        ]
    return parts


def arms(skin, suffix: str = "", cloth=LINEN, shade=LINEN_SHADE) -> list[bpy.types.Object]:
    parts = []
    for side in SIDES:
        name, x = "left" if side > 0 else "right", side * SHOULDER[0]
        spare = arm(side, hand=skin)
        for one in spare[:2]:
            bpy.data.objects.remove(one)
        upper = [sleeve_to(side, cloth, ELBOW[2] - 0.012, 0.038, 0.003)]
        lower = [*cuffed(side, cloth, shade, 0.036, 0.009), spare[2]]
        parts += [
            together(f"move_arm-{name}{suffix}", (x, 0, SHOULDER[2]), upper),
            together(f"move_forearm-{name}{suffix}", (x, 0, ELBOW[2]), lower),
        ]
    return parts


def scissors() -> bpy.types.Object:
    """Two halves, open. They cut because the hand opens and closes them."""
    works = Works(4)
    for side in SIDES:
        works.beam((side * 0.012, 0, 0.0), (side * -0.003, 0, 0.045), 0.006, 0.006, STEEL)
        works.beam((side * -0.003, 0, 0.045), (side * -0.011, 0, 0.125), 0.008, 0.003, STEEL)
        works.ring((side * 0.017, 0, -0.012), 0, 0.012, COMB, each=0.008)
    return works.to_object("move_scissors")


def comb() -> bpy.types.Object:
    works = Works(5)
    works.box((0, 0.006, 0.05), (0.006, 0.014, 0.13), COMB)
    for index in range(15):
        works.box((0, -0.01, -0.006 + index * 0.0085), (0.0035, 0.024, 0.0035), COMB)
    return works.to_object("move_comb")


def customer() -> list[bpy.types.Object]:
    """Under the cape there is somebody who sits: only her head and her shoes come out."""

    def cape(points: Points) -> np.ndarray:
        x, y, z = points
        solid = capsule(points, (-0.085, 0.006, 0.6), (0.085, 0.006, 0.6), 0.056)
        solid = join(solid, ellipsoid(points, (0, -0.01, 0.47), (0.16, 0.125, 0.16)), 0.05)
        # Over her knees, and it falls from them
        knees = ellipsoid(points, (0, -0.13, 0.4), (0.15, 0.16, 0.055))
        solid = join(solid, knees, 0.05)
        falls = np.maximum(ellipsoid(points, (0, -0.16, 0.33), (0.158, 0.135, 0.17)), z - 0.42)
        solid = join(solid, falls, 0.04)
        folds = np.sin(np.arctan2(y + 0.06, x) * 13) * 0.0045 * np.clip((0.55 - z) / 0.2, 0, 1)
        shell = np.maximum(solid - folds, -(solid - folds) - 0.012)
        return np.maximum(
            np.maximum(shell, 0.2 - z), -ellipsoid(points, (0, 0.0, 0.67), (0.045, 0.05, 0.05))
        )

    cloth = finish(
        to_mesh("cape", cape, (-0.2, -0.32, 0.17), (0.2, 0.16, 0.69), 0.0075, 1500), CAPE
    )
    turns = np.linspace(0, 2 * np.pi, 19)
    collar = [(0.046 * np.cos(a), 0.002 + 0.05 * np.sin(a), 0.652) for a in turns]
    legs = Works(12)
    for side in SIDES:
        legs.beam(
            (side * 0.055, 0.24, 0.19), (side * 0.055, 0.05, 0.2), 0.05, 0.044, ink("#3a3f52")
        )
        legs.box((side * 0.055, 0.028, 0.225), (0.056, 0.05, 0.13), ink("#5b3a2a"))
    # The chair, with its foot
    legs.post((0, 0.0, -0.02), 0.03, 0.13, ink("#b9bec4"), 0.12, 18)
    legs.post((0, 0.03, -0.02), 0.24, 0.028, STEEL, 0.028, 12)
    legs.box((0, 0.29, -0.02), (0.3, 0.06, 0.28), ink("#7c1f2b"))
    legs.box((0, 0.44, -0.165), (0.27, 0.3, 0.045), ink("#7c1f2b"))
    for side in SIDES:
        legs.box((side * 0.17, 0.4, -0.02), (0.03, 0.03, 0.22), COMB)
        legs.beam((side * 0.17, 0.29, 0.06), (side * 0.17, 0.39, 0.06), 0.018, 0.018, STEEL)
    whole = head(CUSTOMER)
    whole.name = whole.data.name = "move_customer-head"
    return [
        together(
            "move_customer",
            (0, 0, 0),
            [cloth, thread("collar", collar, 0.007, CAPE_DARK, 260), legs.to_object("chair")],
        ),
        whole,
    ]


if __name__ == "__main__":
    new_scene()
    export(
        "mother",
        [
            head(MOTHER),
            Head(MOTHER).glasses(),
            together("move_shirt", (0, 0, 0), blouse(LINEN, LINEN_SHADE, MOTHER.skin)),
            together("move_body", (0, 0, 0), slim(TROUSERS, SHOE)),
            *arms(MOTHER.skin),
            scissors(),
            comb(),
            *customer(),
        ],
    )
