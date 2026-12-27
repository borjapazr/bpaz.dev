"""The head of Borja, sculpted from two portraits that he chose. Here there is only the model.

Its proportions were measured on them: a long face with straight sides and a wide jaw, thick hair
that falls a bit on the forehead, straight eyebrows, a short beard with some grey on the chin and a
smile that shows his teeth. It is still a small person of a map, so the eyes are larger.
"""

import math

import bpy
import numpy as np

from lib.piece import Place, bead, finish, points_of, together
from lib.solid import Noise, Points, capsule, carve, ellipsoid, join, to_mesh
from lib.somebody import DARK, NECK, SKIN, WHITE, mix, reach, thread
from lib.works import ink

HAIR, HAIR_LIGHT = ink("#241a14"), ink("#4a3628")
BEARD, GREY, LIPS = ink("#33241b"), ink("#a39a90"), ink("#cb7d72")
IRIS, IRIS_EDGE, TEETH = ink("#7f8a74"), ink("#39423a"), ink("#fbf7ee")
EYE = (0.0325, -0.0665, 0.8)
LID = 0.0204
# How far the lids leave it open: to each side, up and down
LID_WIDE, LID_UP, LID_DOWN = 0.016, 0.0078, 0.0064
LOW, HIGH = (-0.13, -0.15, 0.6), (0.13, 0.14, 0.97)
NOISE = Noise(12)


def _mirror(points: Points) -> Points:
    """Both sides are the same: it is enough to think of the left one."""
    return np.abs(points[0]), points[1], points[2]


def _skull(points: Points) -> np.ndarray:
    side = _mirror(points)
    solid = ellipsoid(points, (0, 0.01, 0.812), (0.0795, 0.093, 0.098))
    solid = join(solid, ellipsoid(points, (0, -0.024, 0.738), (0.0625, 0.066, 0.066)), 0.035)
    # The corner of the jaw, and the chin
    solid = join(solid, ellipsoid(side, (0.0445, 0.002, 0.729), (0.0205, 0.034, 0.025)), 0.028)
    solid = join(solid, ellipsoid(points, (0, -0.067, 0.689), (0.027, 0.021, 0.0185)), 0.024)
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
        solid, capsule(points, (0, -0.083, 0.813), (0, -0.103, 0.777), 0.0076, 0.0102), 0.016
    )
    solid = join(solid, ellipsoid(points, (0, -0.1045, 0.7725), (0.0122, 0.0112, 0.0095)), 0.008)
    solid = join(solid, ellipsoid(side, (0.0134, -0.0925, 0.7695), (0.0078, 0.011, 0.0074)), 0.006)
    # What is under it: a mouth that comes forward a bit
    solid = join(solid, ellipsoid(points, (0, -0.074, 0.731), (0.033, 0.0165, 0.022)), 0.02)
    ear = ellipsoid(side, (0.083, 0.012, 0.787), (0.0125, 0.0185, 0.029))
    ear = carve(ear, ellipsoid(side, (0.098, 0.006, 0.789), (0.0095, 0.0095, 0.0175)), 0.006)
    return join(solid, ear, 0.008)


def _shell(solid: np.ndarray, region: np.ndarray, thick: float) -> np.ndarray:
    """A thin layer over the skin, only where `region` is under zero."""
    return np.maximum(np.maximum(solid - thick, region), -solid - 0.004)


# The mouth -------------------------------------------------------------------

MOUTH, MOUTH_WIDE = 0.7375, 0.0275


def _teeth_between(across: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Where the teeth end, down and up. A smile: its corners are higher than its middle."""
    part = np.clip(across / MOUTH_WIDE, -1.2, 1.2) ** 2
    return MOUTH - 0.0088 + 0.0116 * part, MOUTH - 0.0012 + 0.0036 * part


def _mouth(points: Points, what: str) -> np.ndarray:
    """A lip, or the teeth, as a thin layer on the skin."""
    across, z = np.abs(points[0]), points[2]
    low, high = _teeth_between(across)
    fades = np.sqrt(np.clip(1 - (across / MOUTH_WIDE) ** 2, 0, 1))
    if what == "upper":
        # The bow in the middle
        full = 0.0044 * fades - 0.0012 * np.exp(-((across / 0.0045) ** 2))
        region, thick = np.maximum(high - 0.0004 - z, z - high - full), 0.0026
    elif what == "lower":
        region, thick = np.maximum(z - low - 0.0004, low - 0.0066 * fades**1.3 - z), 0.0028
    else:
        region, thick = np.maximum(low - z, z - high), 0.0008
    return _shell(face(points), np.maximum(region, across - MOUTH_WIDE + 0.0012), thick)


# The beard -------------------------------------------------------------------


def _cheek_line(across: np.ndarray) -> np.ndarray:
    """How high it grows on the cheeks: low, and up to the ear only at the end."""
    rises = np.clip(across - 0.021, 0, 0.012) * 1.6 + np.clip(across - 0.033, 0, 1) * 1.05
    return 0.7035 + rises + np.clip(across - 0.058, 0, 1) * 2.2


def _where_it_grows(points: Points) -> np.ndarray:
    """Under zero in the beard: along the jaw, on the chin, and in front of the ears."""
    x, y, z = _mirror(points)
    top = (z - _cheek_line(x)) * 0.75
    side = np.maximum(z - 0.8, np.abs(y + 0.017 + (z - 0.76) * 0.12) - 0.0095)
    side = np.maximum(side, 0.05 - x)
    region = np.minimum(np.maximum(top, y - 0.006 + (z - 0.7) * 0.2), side)
    # From the moustache a line goes down on each side of the mouth, and one more under the lip
    strap = np.maximum(np.abs(x - 0.0375 + (z - 0.735) * 0.1) - 0.0048, np.abs(z - 0.7325) - 0.0165)
    patch = np.maximum(x - 0.0068 + (z - 0.715) * 0.16, np.abs(z - 0.7115) - 0.0095)
    region = np.minimum(region, np.maximum(np.minimum(strap, patch), y + 0.045))
    # Under the jaw it ends where the neck begins
    region = np.maximum(region, 0.678 + np.clip(y + 0.06, 0, 1) * 0.28 - z)
    low, high = _teeth_between(x)
    lips = np.maximum(np.maximum(low - 0.0105 - z, z - high - 0.006), x - MOUTH_WIDE - 0.001)
    return np.maximum(region, -lips)


def _whiskers(points: Points) -> np.ndarray:
    """Under zero in the moustache: it leaves the lip free, and its ends go down to the beard."""
    x, y, z = _mirror(points)
    _, high = _teeth_between(x)
    under = high + 0.0046 * np.sqrt(np.clip(1 - (x / MOUTH_WIDE) ** 2, 0, 1)) + 0.0006
    over = 0.7578 - 6.5 * x**2 - 0.0016 * np.exp(-((x / 0.0035) ** 2))
    return np.maximum(np.maximum(under - z, z - over), np.maximum(x - 0.041, y + 0.045))


def beard(points: Points) -> np.ndarray:
    """All of it is one layer. It grows out of the skin: at its edge it is as thick as nothing."""
    ragged = 0.0011 * np.sin(points[0] * 900 + points[2] * 300) + 0.0008 * NOISE(points, 0.005, 2)
    region = np.minimum(_where_it_grows(points), _whiskers(points)) + ragged
    thick = np.clip(-region * 0.55, 0, 0.0024) + 0.0006 * np.sin(points[0] * 1300 + points[2] * 700)
    return _shell(face(points), region, thick)


def _paint_of_beard(points: Points) -> np.ndarray:
    """Dark, with some skin under it, and grey on the chin: those have been there for years."""
    x, _, z = _mirror(points)
    deep = np.clip(-np.minimum(_where_it_grows(points), _whiskers(points)) / 0.004, 0, 1)
    old = np.exp(-(((z - 0.69) / 0.0125) ** 2) - (x / 0.048) ** 2)
    old = np.clip(old * (0.55 + 1.3 * NOISE(points, 0.0045, 2)), 0, 1)
    return mix(SKIN, mix(BEARD, GREY, old * 0.8), 0.72 + 0.24 * deep)


# The eyebrows ----------------------------------------------------------------


def eyebrow(points: Points) -> np.ndarray:
    """Thick, almost straight, and thinner where it goes down."""
    x, _, z = _mirror(points)
    along = np.clip((x - 0.012) / 0.049, 0, 1)
    # Its inner end is not lower than the outer one, or he would look angry
    middle = 0.8222 + 0.0044 * np.sin(along * 2.75) - 0.002 * along
    half = 0.0044 * (1 - 0.6 * along**1.6) * (0.72 + 0.28 * np.clip(along / 0.18, 0, 1))
    region = np.maximum(np.abs(z - middle) - half, np.abs(x - 0.036) - 0.024)
    hairs = 0.0006 * np.sin(x * 1400 + z * 700)
    return _shell(face(points), np.maximum(region, points[1] + 0.03), 0.0034 + hairs)


# The hair --------------------------------------------------------------------


def _hairline(points: Points) -> np.ndarray:
    """Under zero where there is hair: straight on the forehead, and down in front of the ears."""
    x, y, z = _mirror(points)
    front = 0.8715 - np.clip(x - 0.048, 0, 1) * 0.1
    temple = 0.8715 - np.clip(y + 0.052, 0, 1) * 3.4
    ears = np.where(y < 0.012, 0.788, 0.788 - np.clip(y - 0.026, 0, 1) * 1.35)
    limit = np.maximum(np.minimum(front, temple), np.maximum(ears, 0.722))
    round_ear = ellipsoid((x, y, z), (0.088, 0.014, 0.783), (0.028, 0.0215, 0.035))
    return np.maximum((limit - z) * 0.6, -round_ear)


def _fringe() -> list[tuple[Place, Place, Place, float]]:
    """What falls on the forehead: short locks, each one its own way, and some more on the top."""
    dice = np.random.default_rng(14)
    found = []
    for x in np.linspace(-0.06, 0.06, 15):
        aside = 0.003 + dice.uniform(-0.007, 0.008)
        y = -0.065 + 9 * x**2 + dice.uniform(-0.002, 0.002)
        falls = 0.0735 + dice.uniform(-0.0045, 0.003) - 2.2 * x**2
        root, middle = (x, y + 0.024, 0.914 - 5 * x**2), (x + aside * 0.4, y - 0.01, 0.9 - 5 * x**2)
        found.append((root, middle, (x + aside, y - 0.0135, 0.8 + falls), 0.0072))
    for _ in range(26):
        turn, far = dice.uniform(0, math.tau), math.sqrt(dice.uniform(0.02, 1)) * 0.064
        x, y = far * math.cos(turn), 0.012 + far * math.sin(turn)
        z = 0.838 + 0.1 * math.sqrt(1 - (x / 0.0845) ** 2 - ((y - 0.012) / 0.093) ** 2)
        up = dice.uniform(0.002, 0.0065)
        middle = (x + dice.uniform(-0.002, 0.004), y, z + up * 0.5 - 0.002)
        tip = (x + dice.uniform(-0.004, 0.01), y - 0.017, z + up)
        found.append(((x, y + 0.02, z - 0.007), middle, tip, 0.0058))
    return found


def _strands(points: Points) -> np.ndarray:
    """Noise that is longer than it is wide, as hair is. It goes from the crown to the forehead."""
    x, y, z = points
    return NOISE((x + y * 0.12, y * 0.16, z * 0.2), 0.0075, 2)


def hair(points: Points) -> np.ndarray:
    region = _hairline(points)
    z = points[2]
    # Shorter and shorter towards the ears, and with a lot of it on the top
    sides = _skull(points) - 0.0022 - np.clip(z - 0.792, 0, 0.06) * 0.1
    solid = join(sides, ellipsoid(points, (0, 0.012, 0.838), (0.0835, 0.092, 0.099)), 0.012)
    solid = np.maximum(np.maximum(solid, region), -_skull(points) - 0.006)
    for root, middle, tip, wide in _fringe():
        lock = capsule(points, root, middle, wide * 0.8, wide)
        lock = join(lock, capsule(points, middle, tip, wide, 0.0018), 0.006)
        solid = join(solid, lock, 0.0045)
    return solid - 0.0042 * np.abs(_strands(points)) ** 0.7 * np.clip((z - 0.8) / 0.05, 0.2, 1)


# All together ----------------------------------------------------------------


def _skin() -> bpy.types.Object:
    skin = to_mesh("face", face, LOW, HIGH, 0.0028, 3000)
    x, y, z = points = points_of(skin)
    side = np.abs(x)
    cheeks = np.exp(-(((side - 0.045) / 0.019) ** 2) - ((z - 0.771) / 0.0165) ** 2) * (y < -0.03)
    nose = np.exp(-((x / 0.015) ** 2) - ((z - 0.772) / 0.011) ** 2) * (y < -0.085)
    ears = np.clip((side - 0.084) / 0.008, 0, 1) * 0.7
    colours = mix(
        SKIN, (0.76, 0.29, 0.19), np.maximum(np.maximum(cheeks * 1.25, nose), ears) * 0.42
    )
    # What was shaved this morning, next to what was not
    shaved = np.clip(1 - np.maximum(_where_it_grows(points), 0) / 0.007, 0, 1) * 0.2
    colours = mix(colours, BEARD, shaved)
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
        disc(0.0083, 0.0005, IRIS_EDGE, 16),
        disc(0.007, 0.0009, IRIS, 16),
        disc(0.0038, 0.0013, DARK, 12),
        disc(0.0018, 0.0017, WHITE, 7, (-0.0028, 0.0034)),
        thread("lashes", rim(LID_UP + 0.0002, 1), 0.0018, HAIR, 70),
        thread("lower-lid", rim(-LID_DOWN - 0.0001, 1), 0.0016, (0.55, 0.26, 0.17), 56),
    ]


def head() -> bpy.types.Object:
    grown = to_mesh("beard", beard, (-0.095, -0.12, 0.655), (0.095, 0.03, 0.82), 0.0021, 1700)
    mane = to_mesh("hair", hair, (-0.115, -0.125, 0.7), (0.115, 0.13, 0.97), 0.0031, 2400)
    where = points_of(mane)
    # Each lock has its own light, and on the sides it is so short that the skin shows
    light = 0.28 + 1.5 * _strands(where)
    skin = np.clip((0.822 - where[2]) / 0.05, 0, 1) * 0.3
    parts = [
        _skin(),
        finish(mane, mix(mix(HAIR, HAIR_LIGHT, light), SKIN, skin)),
        finish(grown, _paint_of_beard(points_of(grown))),
        finish(
            to_mesh("eyebrow", eyebrow, (-0.068, -0.12, 0.8), (0.068, -0.03, 0.86), 0.0022, 220),
            HAIR,
        ),
        *_eye(-1),
        *_eye(1),
    ]
    low, high = (-0.034, -0.12, 0.712), (0.034, -0.05, 0.76)
    for what, triangles, colour in (
        ("upper", 130, LIPS),
        ("lower", 150, LIPS),
        ("teeth", 110, TEETH),
    ):
        layer = to_mesh(
            what, lambda points, what=what: _mouth(points, what), low, high, 0.0014, triangles
        )
        parts.append(finish(layer, colour))
    # The shade between the teeth and the lip of above
    line = [
        tuple(reach(face, (x, -0.2, float(_teeth_between(np.float64(abs(x)))[1])), (0, 1, 0)))
        for x in np.linspace(-MOUTH_WIDE - 0.0015, MOUTH_WIDE + 0.0015, 23)
    ]
    line = [(x, y - 0.0012, z) for x, y, z in line]
    parts.append(thread("mouth", line, 0.0011, ink("#4a231c"), 110))
    whole = together("move_head", NECK, parts)
    whole.data.validate()
    return whole
