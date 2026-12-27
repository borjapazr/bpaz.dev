"""The head of Borja, sculpted from a portrait that he chose. Here there is only the model.

A long face with a clear jaw, straight eyebrows, a beard of a few days and short hair, brushed up at
the front and shorter on the sides. It is still a small person of a map, so the eyes are larger.
"""

import math

import bpy
import numpy as np

from lib.piece import Place, bead, finish, points_of, together
from lib.solid import Noise, Points, capsule, carve, ellipsoid, join, to_mesh
from lib.somebody import DARK, NECK, SKIN, WHITE, mix, reach, thread
from lib.works import ink

HAIR, HAIR_LIGHT = ink("#2b1d16"), ink("#4d3526")
BEARD, LIPS = ink("#38261b"), ink("#c0695b")
IRIS, IRIS_EDGE = ink("#717a68"), ink("#363d33")
EYE = (0.0335, -0.0665, 0.798)
LID = 0.0204
# How far the lids leave it open: to each side, up and down
LID_WIDE, LID_UP, LID_DOWN = 0.0163, 0.0084, 0.0074
LOW, HIGH = (-0.13, -0.15, 0.6), (0.13, 0.14, 0.97)
NOISE = Noise(12)


def _mirror(points: Points) -> Points:
    """Both sides are the same: it is enough to think of the left one."""
    return np.abs(points[0]), points[1], points[2]


def _skull(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = ellipsoid(points, (0, 0.01, 0.812), (0.0835, 0.094, 0.098))
    solid = join(solid, ellipsoid(points, (0, -0.024, 0.738), (0.061, 0.065, 0.066)), 0.035)
    # The corner of the jaw, and the chin
    solid = join(solid, ellipsoid(side, (0.0435, 0.002, 0.73), (0.0205, 0.034, 0.024)), 0.028)
    solid = join(solid, ellipsoid(points, (0, -0.067, 0.688), (0.0245, 0.021, 0.018)), 0.024)
    solid = join(solid, ellipsoid(side, (0.047, -0.056, 0.768), (0.021, 0.021, 0.014)), 0.028)
    return join(solid, capsule(points, (0, 0.008, 0.7), (0, 0.006, 0.63), 0.04), 0.018)


def _eyelids(points: Points) -> np.ndarray:
    """The hole that they leave: an almond, a bit lower towards the nose."""
    x, y, z = _mirror(points)
    across = x - EYE[0]
    height = z - EYE[2] - across * 0.1
    up = np.where(height > 0, LID_UP, LID_DOWN)
    return np.maximum(np.hypot(across / LID_WIDE, height / up) - 1, (y + 0.06) / 0.01) * 0.009


def face(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = _skull(points)
    brow = capsule(side, (0.01, -0.083, 0.822), (0.05, -0.066, 0.824), 0.0095)
    solid = join(solid, brow, 0.02)
    # Between the eyebrow and the cheek there is a hollow, and in it an eye with its lids
    solid = carve(solid, ellipsoid(side, (0.03, -0.1, 0.799), (0.02, 0.016, 0.012)), 0.014)
    solid = join(solid, ellipsoid(side, EYE, (LID, LID, LID)), 0.006)
    solid = np.maximum(solid, -_eyelids(points))
    # A straight nose, with its tip and its wings
    solid = join(
        solid, capsule(points, (0, -0.083, 0.813), (0, -0.103, 0.777), 0.007, 0.0092), 0.014
    )
    solid = join(solid, ellipsoid(points, (0, -0.1055, 0.7725), (0.0108, 0.0115, 0.0095)), 0.008)
    solid = join(solid, ellipsoid(side, (0.0108, -0.0945, 0.7695), (0.0072, 0.0105, 0.0072)), 0.006)
    # What is under it: a mouth that comes forward a bit
    solid = join(solid, ellipsoid(points, (0, -0.074, 0.734), (0.028, 0.0165, 0.021)), 0.02)
    ear = ellipsoid(side, (0.0855, 0.012, 0.783), (0.0115, 0.0185, 0.0275))
    ear = carve(ear, ellipsoid(side, (0.1, 0.006, 0.785), (0.0095, 0.0095, 0.0165)), 0.006)
    return join(solid, ear, 0.008)


def _shell(solid: np.ndarray, region: np.ndarray, thick: float) -> np.ndarray:
    """A thin layer over the skin, only where `region` is under zero."""
    return np.maximum(np.maximum(solid - thick, region), -solid - 0.004)


# The mouth -------------------------------------------------------------------

MOUTH = 0.7335


def _line_of_mouth(across: np.ndarray) -> np.ndarray:
    """A smile with the lips closed: its corners go up."""
    return MOUTH - 0.0012 + 15 * across**2


def _lips(points: Points, upper: bool) -> np.ndarray:
    across = np.abs(points[0])
    height = points[2] - _line_of_mouth(across)
    fades = np.sqrt(np.clip(1 - (across / 0.0235) ** 2, 0, 1))
    if upper:
        # The bow in the middle
        full = 0.0036 * fades - 0.001 * np.exp(-((across / 0.004) ** 2))
        region = np.maximum(-height + 0.0002, height - full)
    else:
        region = np.maximum(height + 0.0006, -height - 0.0056 * fades)
    region = np.maximum(region, across - 0.023)
    solid = face(points)
    return np.maximum(np.maximum(solid - 0.0019, region), -solid - 0.003)


def _corners() -> list[Place]:
    """Where the lips meet, and a bit more to each side: that is where a smile is seen from far."""
    return [
        tuple(
            reach(face, (x, -0.2, float(_line_of_mouth(np.float64(x)))), (0, 1, 0)) - (0, 0.0018, 0)
        )
        for x in np.linspace(-0.0285, 0.0285, 25)
    ]


# The beard -------------------------------------------------------------------


def _cheek_line(across: np.ndarray) -> np.ndarray:
    """How high it grows: from the moustache, down over the cheek, and up to the ear."""
    low = 0.733 + np.clip(across - 0.034, 0, 1) * 0.75
    return np.maximum(low, 0.7575 - np.clip(across - 0.021, 0, 1) * 1.7)


def _where_it_grows(points: Points) -> np.ndarray:
    """Under zero in the beard. It is also how the skin next to it is painted."""
    x, y, z = _mirror(points)
    top = (z - _cheek_line(x)) * 0.8
    # Up to the ear along the jaw, and from there the hair of the sides
    side = np.maximum(z - 0.8, np.abs(y + 0.017 + (z - 0.76) * 0.12) - 0.0095)
    side = np.maximum(side, 0.05 - x)
    region = np.minimum(np.maximum(top, y - 0.006 + (z - 0.7) * 0.2), side)
    # Under the jaw it ends where the neck begins
    region = np.maximum(region, 0.678 + np.clip(y + 0.06, 0, 1) * 0.28 - z)
    lips = np.hypot(x / 0.0245, (z - MOUTH + 0.0016 - 11 * x**2) / 0.0062) - 1
    return np.maximum(region, -lips * 0.006)


def _beard(points: Points) -> np.ndarray:
    """How much of the skin it hides: it is painted, because a beard of a few days has no thickness.
    More under the nose and on the chin, and less and less towards its edge."""
    x, y, z = _mirror(points)
    deep = np.clip(0.2 - _where_it_grows(points) / 0.0055, 0, 1)
    middle = np.exp(-((x / 0.03) ** 2)) * (z < 0.765) * (y < -0.04)
    return deep * (0.76 + 0.12 * middle + 0.14 * NOISE(points, 0.006, 2))


def _moustache(points: Points) -> np.ndarray:
    """Thicker than the rest, so it has a shape. Its ends do not go down: he would look sad."""
    x, y, z = _mirror(points)
    half = 0.0058 * np.sqrt(np.clip(1 - (x / 0.0275) ** 2, 0, 1))
    half = half - 0.0016 * np.exp(-((x / 0.0035) ** 2))
    region = np.maximum(np.abs(z - 0.7492 + 2.5 * x**2) - half, y + 0.05)
    thick = np.clip(-region * 0.6, 0, 0.0022) + 0.0004 * np.sin(x * 1500 + z * 500)
    return _shell(face(points), region, thick)


# The eyebrows ----------------------------------------------------------------


def eyebrow(points: Points) -> np.ndarray:
    """Thick, almost straight, and thinner where it goes down."""
    x, _, z = _mirror(points)
    along = np.clip((x - 0.0125) / 0.043, 0, 1)
    # Its inner end is not lower than the outer one, or he would look angry
    middle = 0.8222 + 0.0036 * np.sin(along * 2.7) - 0.0022 * along
    half = 0.0041 * (1 - 0.6 * along**1.6) * (0.72 + 0.28 * np.clip(along / 0.18, 0, 1))
    region = np.maximum(np.abs(z - middle) - half, np.abs(x - 0.034) - 0.0225)
    hairs = 0.0006 * np.sin(x * 1400 + z * 700)
    return _shell(face(points), np.maximum(region, points[1] + 0.03), 0.0034 + hairs)


# The hair --------------------------------------------------------------------


def _hairline(points: Points) -> np.ndarray:
    """Under zero where there is hair: high at the front, back at the temples, down to the ears."""
    x, y, z = _mirror(points)
    front = 0.8675 - np.clip(x - 0.045, 0, 1) * 0.12 + 0.0022 * np.sin(points[0] * 330 + 1)
    temple = 0.8675 - np.clip(y + 0.05, 0, 1) * 2.5
    ears = np.where(y < 0.012, 0.79, 0.79 - np.clip(y - 0.026, 0, 1) * 1.35)
    limit = np.maximum(np.minimum(front, temple), np.maximum(ears, 0.722))
    round_ear = ellipsoid((x, y, z), (0.09, 0.014, 0.778), (0.03, 0.0215, 0.034))
    return np.maximum((limit - z) * 0.6, -round_ear)


def _locks() -> list[tuple[Place, Place, float]]:
    """Brushed up and a little to one side. The ones of the front are the longest."""
    dice = np.random.default_rng(8)
    found = []
    for row, back in enumerate(np.linspace(-0.062, 0.066, 9)):
        wide = 0.061 * math.sqrt(max(0.1, 1 - ((back - 0.004) / 0.094) ** 2))
        count = 10 if row % 2 else 9
        for place in range(count):
            x = -wide + 2 * wide * place / (count - 1) + dice.uniform(-0.004, 0.004)
            y = back + dice.uniform(-0.004, 0.004)
            inside = 1 - (x / 0.0835) ** 2 - ((y - 0.01) / 0.094) ** 2
            z = 0.812 + 0.098 * math.sqrt(max(0.05, inside))
            long = 0.032 - 0.014 * row / 8 + dice.uniform(-0.007, 0.005)
            long *= 1 - 0.4 * (abs(x) / 0.062) ** 2
            # The first ones come out of the forehead, and fall back over the others
            lean = 0.012 if row == 0 else 0.007
            root = (x, y + 0.004, z - 0.008)
            tip = (x + x * 0.08 + dice.uniform(-0.004, 0.017), y + lean, z + long)
            found.append((root, tip, dice.uniform(0.0085, 0.0112)))
    return found


def _strands(points: Points) -> np.ndarray:
    """Noise that is longer than it is wide, as hair is."""
    x, y, z = points
    return NOISE((x, y, z * 0.22), 0.009, 2)


def hair(points: Points) -> np.ndarray:
    region = _hairline(points)
    x, y, z = points
    # Shorter and shorter towards the ears
    thick = 0.0022 + np.clip(z - 0.8, 0, 0.07) * 0.1
    solid = np.maximum(_skull(points) - thick, region)
    solid = np.maximum(solid, -_skull(points) - 0.006)
    top = np.full_like(solid, 1.0)
    for root, tip, wide in _locks():
        top = join(top, capsule(points, root, tip, wide, 0.0046), 0.0035)
    ragged = 0.003 * np.sin(x * 330 + 1) + 0.002 * np.sin(x * 910)
    top = np.maximum(top, 0.864 + ragged - z - np.clip(y + 0.05, 0, 1) * 0.12)
    return join(solid, top, 0.008) - 0.0016 * _strands(points)


# All together ----------------------------------------------------------------


def _skin() -> bpy.types.Object:
    skin = to_mesh("face", face, LOW, HIGH, 0.0026, 4200)
    x, y, z = points = points_of(skin)
    side = np.abs(x)
    cheeks = np.exp(-(((side - 0.046) / 0.02) ** 2) - ((z - 0.763) / 0.014) ** 2) * (y < -0.03)
    nose = np.exp(-((x / 0.015) ** 2) - ((z - 0.772) / 0.011) ** 2) * (y < -0.085)
    ears = np.clip((side - 0.084) / 0.008, 0, 1) * 0.7
    colours = mix(SKIN, (0.76, 0.29, 0.19), np.maximum(np.maximum(cheeks, nose), ears) * 0.4)
    colours = mix(colours, BEARD, _beard(points))
    lids = np.exp(-(((side - EYE[0]) / 0.017) ** 2) - ((z - 0.8085) / 0.005) ** 2) * (y < -0.06)
    return finish(skin, mix(colours, (0.5, 0.22, 0.15), lids * 0.35))


def _eye(side: int) -> list[bpy.types.Object]:
    middle = np.array((side * EYE[0], EYE[1], EYE[2]))
    ball = LID - 0.0022
    iris = middle + np.array((-side * 0.0008, 0, 0.0004))

    def disc(size: float, out: float, colour, sides: int, at=(0.0, 0.0)) -> bpy.types.Object:
        """A coin on the eye, as round as it is."""
        spots = []
        for far, turn in [(0, 0), *((size, step / sides * math.tau) for step in range(sides))]:
            x, z = at[0] + far * math.cos(turn), at[1] + far * math.sin(turn)
            away = math.sqrt(max(0, (ball + out) ** 2 - x**2 - z**2))
            spots.append((iris[0] + x, iris[1] - away, iris[2] + z))
        faces = [(0, step + 1, (step + 1) % sides + 1) for step in range(sides)]
        mesh = bpy.data.meshes.new("disc")
        mesh.from_pydata(spots, [], faces)
        thing = bpy.data.objects.new("disc", mesh)
        bpy.context.scene.collection.objects.link(thing)
        return finish(thing, colour)

    def rim(up: float, reach_: float) -> list[Place]:
        line = []
        for part in np.linspace(-reach_, reach_, 11):
            across = part * LID_WIDE
            height = across * 0.1 + up * math.sqrt(max(0, 1 - part**2))
            away = math.sqrt(max(0, (LID + 0.0001) ** 2 - across**2 - height**2))
            line.append((side * (EYE[0] + across), EYE[1] - away, EYE[2] + height))
        return line

    return [
        bead(tuple(middle), (ball, ball, ball), WHITE, 8),
        disc(0.0088, 0.0005, IRIS_EDGE, 16),
        disc(0.0074, 0.0009, IRIS, 16),
        disc(0.0038, 0.0013, DARK, 12),
        disc(0.0018, 0.0017, WHITE, 7, (-0.0028, 0.0034)),
        thread("lashes", rim(LID_UP + 0.0002, 1), 0.0018, HAIR, 70),
        thread("lower-lid", rim(-LID_DOWN - 0.0001, 1), 0.0016, (0.55, 0.26, 0.17), 56),
    ]


def head() -> bpy.types.Object:
    def painted(
        name: str, shape, low, high, step: float, triangles: int, colour
    ) -> bpy.types.Object:
        return finish(to_mesh(name, shape, low, high, step, triangles), colour)

    tache = to_mesh(
        "moustache", _moustache, (-0.04, -0.12, 0.725), (0.04, -0.04, 0.77), 0.0016, 320
    )
    mane = to_mesh("hair", hair, (-0.11, -0.12, 0.7), (0.11, 0.13, 0.97), 0.0033, 1700)
    where = points_of(mane)
    # The tips catch the light, and on the sides it is so short that the skin shows
    light = np.clip((where[2] - 0.885) / 0.045, 0, 1) * 0.5 + 0.9 * _strands(where)
    skin = np.clip((0.835 - where[2]) / 0.06, 0, 1) * 0.3
    front = (0.06, -0.05, 0.86)
    parts = [
        _skin(),
        finish(mane, mix(mix(HAIR, HAIR_LIGHT, light), SKIN, skin)),
        finish(tache, mix(SKIN, BEARD, 0.84 + 0.12 * NOISE(points_of(tache), 0.006, 2))),
        painted("eyebrow", eyebrow, (-0.06, -0.12, 0.8), front, 0.0022, 200, HAIR),
        painted(
            "lip",
            lambda p: _lips(p, True),
            (-0.03, -0.12, 0.72),
            (0.03, -0.05, 0.76),
            0.0014,
            110,
            LIPS,
        ),
        painted(
            "lip",
            lambda p: _lips(p, False),
            (-0.03, -0.12, 0.72),
            (0.03, -0.05, 0.76),
            0.0014,
            130,
            LIPS,
        ),
        thread("mouth", _corners(), 0.0015, ink("#4a231c"), 130),
        *_eye(-1),
        *_eye(1),
    ]
    whole = together("move_head", NECK, parts)
    whole.data.validate()
    return whole
