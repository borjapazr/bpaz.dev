"""Heads, sculpted. All of them have the same skull and their own features.

The proportions were measured on two portraits of Borja, and `Look` says how anybody else is
different: a jaw, a nose, a haircut, a beard, the years. They are still small people of a map, so
their eyes are larger than they should be.
"""

import math
from dataclasses import dataclass, field

import bpy
import numpy as np

from lib.haircuts import Cut, forward
from lib.piece import Colour, Place, bead, finish, points_of, together
from lib.solid import Noise, Points, capsule, carve, ellipsoid, join, to_mesh
from lib.somebody import DARK, NECK, SIDES, SKIN, WHITE, mix, reach, thread
from lib.works import ink

TEETH = ink("#fbf7ee")
BROWN_EYES, LIPS, GREY = ink("#5b3d26"), ink("#cb7d72"), ink("#a39a90")
EYE = (0.0325, -0.0665, 0.8)
LID = 0.0204
# How far the lids leave it open: to each side, up and down
LID_WIDE, LID_UP, LID_DOWN = 0.016, 0.0078, 0.0064
LOW, HIGH = (-0.13, -0.15, 0.6), (0.13, 0.14, 0.97)
NOISE = Noise(12)
MOUTH, MOUTH_WIDE = 0.7375, 0.0275


@dataclass(frozen=True)
class Beard:
    """How much of it there is, from the shadow of two days to a short beard, and its grey hairs."""

    colour: Colour
    grey: Colour = GREY
    thick: float = 1.0
    # Of the chin, and of all of it
    old: float = 0.8
    full: float = 1.0


@dataclass(frozen=True)
class Look:
    """What makes somebody be who they are. One is how Borja is."""

    hair: Colour
    hair_light: Colour
    skin: Colour = SKIN
    iris: Colour = BROWN_EYES
    lips: Colour = LIPS
    brows: Colour | None = None
    brow_thick: float = 1.0
    # Up at the outer end, or down
    brow_tilt: float = 0.0
    # How wide it is at the jaw and at the temples, and how long
    jaw: float = 1.0
    temples: float = 1.0
    long: float = 1.0
    chin: float = 1.0
    cheeks: float = 1.0
    nose: float = 1.0
    eyes: float = 1.0
    # A smile with teeth, or with the mouth closed
    teeth: bool = True
    smile: float = 1.0
    beard: Beard | None = None
    # From 0 to 1: the lines round the eyes, on the forehead and next to the mouth
    years: float = 0.0
    blush: float = 1.0
    glasses: Colour | None = None
    lashes: float = 1.0
    cut: Cut = field(default_factory=lambda: forward)
    # How many triangles, next to who is seen from nearest
    detail: float = 1.0


def _mirror(points: Points) -> Points:
    """Both sides are the same: it is enough to think of the left one."""
    return np.abs(points[0]), points[1], points[2]


def skull(points: Points) -> np.ndarray:
    """What is under the skin and the hair, the same for everybody."""
    side = _mirror(points)
    solid = ellipsoid(points, (0, 0.01, 0.812), (0.0795, 0.093, 0.098))
    solid = join(solid, ellipsoid(points, (0, -0.024, 0.738), (0.0625, 0.066, 0.066)), 0.035)
    # The corner of the jaw, and the chin
    solid = join(solid, ellipsoid(side, (0.0445, 0.002, 0.729), (0.0205, 0.034, 0.025)), 0.028)
    solid = join(solid, ellipsoid(points, (0, -0.067, 0.689), (0.027, 0.021, 0.0185)), 0.024)
    solid = join(solid, ellipsoid(side, (0.047, -0.056, 0.768), (0.021, 0.021, 0.014)), 0.028)
    return join(solid, capsule(points, (0, 0.008, 0.7), (0, 0.006, 0.63), 0.04), 0.018)


def _shell(solid: np.ndarray, region: np.ndarray, thick: float | np.ndarray) -> np.ndarray:
    """A thin layer over the skin, only where `region` is under zero."""
    return np.maximum(np.maximum(solid - thick, region), -solid - 0.004)


def _near(value: np.ndarray, middle: float, wide: float) -> np.ndarray:
    return np.exp(-(((value - middle) / wide) ** 2))


class Head:
    """The head of somebody. Every part of it asks their look."""

    def __init__(self, look: Look) -> None:
        self.look = look
        self.brows = look.brows or look.hair

    # The face ---------------------------------------------------------------

    def _eyelids(self, points: Points) -> np.ndarray:
        """The hole that they leave: an almond, a bit lower towards the nose."""
        x, y, z = _mirror(points)
        across = x - EYE[0]
        height = z - EYE[2] - across * 0.1
        up = np.where(height > 0, LID_UP, LID_DOWN) * self.look.eyes
        return np.maximum(np.hypot(across / LID_WIDE, height / up) - 1, (y + 0.06) / 0.01) * 0.009

    def face(self, points: Points) -> np.ndarray:
        look = self.look
        side = _mirror(points)
        solid = skull(points)
        if look.cheeks != 1:
            full = 0.0165 * look.cheeks
            solid = join(solid, ellipsoid(side, (0.042, -0.054, 0.757), (full, full, full)), 0.02)
        chin = (0.024 * look.chin, 0.0185 * look.chin, 0.0165 * look.chin)
        solid = join(solid, ellipsoid(points, (0, -0.07, 0.6885), chin), 0.02)
        brow = capsule(side, (0.01, -0.083, 0.822), (0.05, -0.066, 0.824), 0.0095)
        solid = join(solid, brow, 0.02)
        # Between the eyebrow and the cheek there is a hollow, and in it an eye with its lids
        solid = carve(solid, ellipsoid(side, (0.03, -0.1, 0.799), (0.02, 0.016, 0.012)), 0.014)
        solid = join(solid, ellipsoid(side, EYE, (LID, LID, LID)), 0.006)
        solid = np.maximum(solid, -self._eyelids(points))
        # A nose, with its tip and its wings
        big = look.nose
        bridge = capsule(
            points, (0, -0.083, 0.813), (0, -0.083 - 0.02 * big, 0.777), 0.0076 * big, 0.0102 * big
        )
        solid = join(solid, bridge, 0.016)
        tip = ellipsoid(
            points,
            (0, -0.083 - 0.0215 * big, 0.7725),
            (0.0122 * big, 0.0112 * big, 0.0095 * big),
        )
        solid = join(solid, tip, 0.008)
        wing = ellipsoid(
            side,
            (0.0134 * big, -0.083 - 0.0095 * big, 0.7695),
            (0.0078 * big, 0.011 * big, 0.0074 * big),
        )
        solid = join(solid, wing, 0.006)
        # What is under it: a mouth that comes forward a bit
        solid = join(solid, ellipsoid(points, (0, -0.074, 0.731), (0.033, 0.0165, 0.022)), 0.02)
        if look.years:
            solid = solid + self._lines(points) * 0.0019 * look.years
        ear = ellipsoid(side, (0.083, 0.012, 0.787), (0.0125, 0.0185, 0.029))
        ear = carve(ear, ellipsoid(side, (0.098, 0.006, 0.789), (0.0095, 0.0095, 0.0175)), 0.006)
        return join(solid, ear, 0.008)

    def _lines(self, points: Points) -> np.ndarray:
        """Where the years are: on the forehead, by the eyes, and from the nose to the mouth."""
        x, y, z = _mirror(points)
        front = np.clip((-0.03 - y) / 0.02, 0, 1)
        forehead = sum(
            _near(z + 2.2 * x**2, height, 0.0016) * _near(x, 0, 0.03) for height in (0.845, 0.856)
        )
        crow = sum(
            _near(z - 0.8 - (x - 0.052) * slope, 0, 0.0014) * _near(x, 0.06, 0.008)
            for slope in (0.5, 0.0, -0.5)
        )
        fold = _near(x - 0.02 - np.clip(0.768 - z, 0, 0.05) * 0.52, 0, 0.0024) * _near(
            z, 0.752, 0.016
        )
        return (forehead * 0.7 + crow + fold * 1.3) * front

    # The mouth ----------------------------------------------------------------

    def _teeth_between(self, across: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
        """Where the teeth end, down and up. In a smile the corners are higher than the middle."""
        part = np.clip(across / MOUTH_WIDE, -1.2, 1.2) ** 2
        joy = self.look.smile
        if not self.look.teeth:
            line = MOUTH - 0.0052 + 0.0072 * joy * part
            return line, line
        return MOUTH - 0.0088 * joy + 0.0116 * joy * part, MOUTH - 0.0012 + 0.0036 * joy * part

    def _mouth(self, points: Points, what: str) -> np.ndarray:
        """A lip, or the teeth, as a thin layer on the skin."""
        across, z = np.abs(points[0]), points[2]
        low, high = self._teeth_between(across)
        fades = np.sqrt(np.clip(1 - (across / MOUTH_WIDE) ** 2, 0, 1))
        if what == "upper":
            # The bow in the middle
            full = 0.0044 * fades - 0.0012 * np.exp(-((across / 0.0045) ** 2))
            region, thick = np.maximum(high - 0.0004 - z, z - high - full), 0.0026
        elif what == "lower":
            region, thick = np.maximum(z - low - 0.0004, low - 0.0066 * fades**1.3 - z), 0.0028
        else:
            region, thick = np.maximum(low - z, z - high), 0.0008
        return _shell(self.face(points), np.maximum(region, across - MOUTH_WIDE + 0.0012), thick)

    # The beard ------------------------------------------------------------------

    def _where_it_grows(self, points: Points) -> np.ndarray:
        """Under zero in the beard: along the jaw, on the chin, and in front of the ears."""
        x, y, z = _mirror(points)
        # Low on the cheeks, and up to the ear only at the end
        rises = np.clip(x - 0.021, 0, 0.012) * 1.6 + np.clip(x - 0.033, 0, 1) * 1.05
        top = (z - 0.7035 - rises - np.clip(x - 0.058, 0, 1) * 2.2) * 0.75
        side = np.maximum(z - 0.8, np.abs(y + 0.017 + (z - 0.76) * 0.12) - 0.0095)
        side = np.maximum(side, 0.05 - x)
        region = np.minimum(np.maximum(top, y - 0.006 + (z - 0.7) * 0.2), side)
        # From the moustache a line goes down on each side of the mouth, and one more under the lip
        strap = np.abs(x - 0.0375 + (z - 0.735) * 0.1) - 0.0048
        strap = np.maximum(strap, np.abs(z - 0.7325) - 0.0165)
        patch = np.maximum(x - 0.0068 + (z - 0.715) * 0.16, np.abs(z - 0.7115) - 0.0095)
        region = np.minimum(region, np.maximum(np.minimum(strap, patch), y + 0.045))
        # Under the jaw it ends where the neck begins
        region = np.maximum(region, 0.678 + np.clip(y + 0.06, 0, 1) * 0.28 - z)
        low, high = self._teeth_between(x)
        lips = np.maximum(np.maximum(low - 0.0105 - z, z - high - 0.006), x - MOUTH_WIDE - 0.001)
        return np.maximum(region, -lips)

    def _whiskers(self, points: Points) -> np.ndarray:
        """Under zero in the moustache: it leaves the lip free, and goes down to the beard."""
        x, y, z = _mirror(points)
        _, high = self._teeth_between(x)
        under = high + 0.0046 * np.sqrt(np.clip(1 - (x / MOUTH_WIDE) ** 2, 0, 1)) + 0.0006
        over = 0.7578 - 6.5 * x**2 - 0.0016 * np.exp(-((x / 0.0035) ** 2))
        return np.maximum(np.maximum(under - z, z - over), np.maximum(x - 0.041, y + 0.045))

    def _bearded(self, points: Points) -> np.ndarray:
        return np.minimum(self._where_it_grows(points), self._whiskers(points))

    def _beard(self, points: Points) -> np.ndarray:
        """All of it is one layer. It grows out of the skin: at its edge it is thin."""
        x, _, z = points
        ragged = 0.0011 * np.sin(x * 900 + z * 300) + 0.0008 * NOISE(points, 0.005, 2)
        region = self._bearded(points) + ragged
        most = 0.0024 * self.look.beard.thick
        thick = np.clip(-region * 0.55, 0, most) + 0.0006 * np.sin(x * 1300 + z * 700)
        return _shell(self.face(points), region, thick)

    def _paint_of_beard(self, points: Points) -> np.ndarray:
        """Dark, with some skin under it, and grey on the chin, where it always begins."""
        look, beard = self.look, self.look.beard
        x, _, z = _mirror(points)
        deep = np.clip(-self._bearded(points) / 0.004, 0, 1)
        old = np.exp(-(((z - 0.69) / 0.0125) ** 2) - (x / 0.048) ** 2)
        old = np.clip(old * (0.55 + 1.3 * NOISE(points, 0.0045, 2)), 0, 1)
        colour = mix(beard.colour, beard.grey, old * beard.old)
        return mix(look.skin, colour, (0.72 + 0.24 * deep) * beard.full)

    # The eyebrows -----------------------------------------------------------------

    def _eyebrow(self, points: Points) -> np.ndarray:
        """Almost straight, and thinner where it goes down."""
        x, _, z = _mirror(points)
        look = self.look
        along = np.clip((x - 0.012) / 0.049, 0, 1)
        # Its inner end is not lower than the outer one, or they would look angry
        middle = 0.8222 + 0.0044 * np.sin(along * 2.75) + (look.brow_tilt - 0.002) * along
        half = 0.0044 * (1 - 0.6 * along**1.6) * (0.72 + 0.28 * np.clip(along / 0.18, 0, 1))
        half = half * look.brow_thick
        region = np.maximum(np.abs(z - middle) - half, np.abs(x - 0.036) - 0.024)
        hairs = 0.0006 * np.sin(x * 1400 + z * 700)
        thick = 0.0022 + 0.0012 * look.brow_thick + hairs
        return _shell(self.face(points), np.maximum(region, points[1] + 0.03), thick)

    # All together -------------------------------------------------------------------

    def _count(self, triangles: int) -> int:
        return max(12, int(triangles * self.look.detail))

    def _skin(self) -> bpy.types.Object:
        look = self.look
        fine = 0.0028 if look.detail > 0.6 else 0.0042
        skin = to_mesh("face", self.face, LOW, HIGH, fine, self._count(3000))
        x, y, z = points = points_of(skin)
        side = np.abs(x)
        cheeks = _near(side, 0.045, 0.019) * _near(z, 0.771, 0.0165) * (y < -0.03)
        nose = _near(x, 0, 0.015) * _near(z, 0.772, 0.011) * (y < -0.085)
        ears = np.clip((side - 0.084) / 0.008, 0, 1) * 0.7
        warm = np.maximum(np.maximum(cheeks * 1.25, nose), ears) * 0.42 * look.blush
        rosy = tuple(
            channel * part for channel, part in zip(look.skin, (1, 0.67, 0.63), strict=True)
        )
        colours = mix(look.skin, rosy, warm)
        if look.years:
            darker = tuple(channel * 0.66 for channel in look.skin)
            colours = mix(colours, darker, self._lines(points) * 0.7 * look.years)
        if look.beard:
            # What was shaved this morning, next to what was not
            shaved = np.clip(1 - np.maximum(self._where_it_grows(points), 0) / 0.007, 0, 1) * 0.2
            colours = mix(colours, look.beard.colour, shaved * look.beard.full)
        lids = _near(side, EYE[0], 0.017) * _near(z, 0.8085, 0.005) * (y < -0.06)
        shade = tuple(
            channel * part for channel, part in zip(look.skin, (0.66, 0.51, 0.5), strict=True)
        )
        return finish(skin, mix(colours, shade, lids * 0.35))

    def _eye(self, side: int) -> list[bpy.types.Object]:
        look = self.look
        middle = np.array((side * EYE[0], EYE[1], EYE[2]))
        ball = LID - 0.0022
        iris = middle + np.array((-side * 0.0008, 0, 0.0004))
        far_away = look.detail < 0.6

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

        def rim(up: float) -> list[Place]:
            line = []
            for part in np.linspace(-1, 1, 7 if far_away else 11):
                across = part * LID_WIDE
                height = across * 0.1 + up * math.sqrt(max(0, 1 - part**2))
                away = math.sqrt(max(0, (LID + 0.0001) ** 2 - across**2 - height**2))
                line.append((side * (EYE[0] + across), EYE[1] - away, EYE[2] + height))
            return line

        edge = tuple(channel * 0.4 for channel in look.iris)
        up, down = LID_UP * look.eyes, LID_DOWN * look.eyes
        sides = 9 if far_away else 16
        parts = [
            bead(tuple(middle), (ball, ball, ball), WHITE, 6 if far_away else 8),
            disc(0.0083, 0.0005, edge, sides),
            disc(0.007, 0.0009, look.iris, sides),
            disc(0.0038, 0.0013, DARK, 7 if far_away else 12),
            disc(0.0018, 0.0017, WHITE, 5 if far_away else 7, (-0.0028, 0.0034)),
            thread("lashes", rim(up + 0.0002), 0.0018 * look.lashes, DARK, self._count(70)),
        ]
        if not far_away:
            shade = tuple(
                channel * part for channel, part in zip(look.skin, (0.72, 0.6, 0.57), strict=True)
            )
            parts.append(thread("lower-lid", rim(-down - 0.0001), 0.0016, shade, 56))
        return parts

    def _glasses(self) -> list[bpy.types.Object]:
        """Round and thin. They rest on the nose, and their arms go to the ears."""
        colour = self.look.glasses
        parts = []
        for side in SIDES:
            middle = (side * 0.034, -0.0965, 0.7985)
            turns = np.linspace(0, math.tau, 19)
            ring = [
                (
                    middle[0] + 0.0215 * math.cos(a),
                    middle[1] + abs(middle[0] + 0.0215 * math.cos(a)) ** 2 * 3.6,
                    middle[2] + 0.0205 * math.sin(a),
                )
                for a in turns
            ]
            parts.append(thread("rim", ring, 0.0015, colour, self._count(260)))
            x, y, z = max(ring, key=lambda spot: spot[0] * side)
            arm = [(x, y, z), (side * 0.077, -0.055, 0.803), (side * 0.088, 0.006, 0.802)]
            parts.append(thread("arm", arm, 0.0014, colour, self._count(60)))
        bridge = [(-0.0125, -0.0985, 0.8), (0, -0.104, 0.8045), (0.0125, -0.0985, 0.8)]
        parts.append(thread("bridge", bridge, 0.0015, colour, self._count(50)))
        return parts

    def _shaped(self, thing: bpy.types.Object) -> None:
        """The proportions, once everything is in its place: what is on the face goes with it."""
        look = self.look
        if look.jaw == look.temples == look.long == 1:
            return
        x, y, z = points_of(thing)
        up = np.clip((z - 0.7) / 0.13, 0, 1)
        wide = look.jaw + (look.temples - look.jaw) * up * up * (3 - 2 * up)
        # The neck stays: it goes into what they wear
        own = np.clip((z - 0.655) / 0.03, 0, 1)
        x = x * (1 + (wide - 1) * own)
        z = np.where(z > 0.8, z, 0.8 - (0.8 - z) * (1 + (look.long - 1) * own))
        thing.data.vertices.foreach_set("co", np.stack([x, y, z], 1).astype(np.float32).ravel())
        thing.data.update()

    def _hair(self) -> bpy.types.Object:
        look, cut = self.look, self.look.cut
        fine = 0.0031 if look.detail > 0.6 else 0.0046
        mane = to_mesh(
            "hair",
            lambda points: cut.shape(points, skull),
            *cut.room,
            fine,
            self._count(cut.triangles),
        )
        where = points_of(mane)
        # Each lock has its own light, and on the sides it is so short that the skin shows
        skin = np.clip((0.822 - where[2]) / 0.05, 0, 1) * cut.shaved
        return finish(mane, mix(mix(look.hair, look.hair_light, cut.light(where)), look.skin, skin))

    def build(self) -> bpy.types.Object:
        look = self.look
        parts = [self._skin(), self._hair(), *self._eye(-1), *self._eye(1)]
        low, high = (-0.068, -0.12, 0.8), (0.068, -0.03, 0.86)
        brows = to_mesh("eyebrow", self._eyebrow, low, high, 0.0022, self._count(220))
        parts.append(finish(brows, self.brows))
        if look.beard:
            low, high = (-0.095, -0.12, 0.655), (0.095, 0.03, 0.82)
            grown = to_mesh("beard", self._beard, low, high, 0.0021, self._count(1700))
            parts.append(finish(grown, self._paint_of_beard(points_of(grown))))
        low, high = (-0.034, -0.12, 0.712), (0.034, -0.05, 0.76)
        layers = [("upper", 130, look.lips), ("lower", 150, look.lips)]
        if look.teeth:
            layers.append(("teeth", 110, TEETH))
        for what, triangles, colour in layers:
            layer = to_mesh(
                what,
                lambda points, what=what: self._mouth(points, what),
                low,
                high,
                0.0014,
                self._count(triangles),
            )
            parts.append(finish(layer, colour))
        # The shade between the teeth and the lip of above, or between both lips
        line = []
        for x in np.linspace(-MOUTH_WIDE - 0.0015, MOUTH_WIDE + 0.0015, 23):
            z = float(self._teeth_between(np.float64(abs(x)))[1])
            a, b, c = reach(self.face, (x, -0.2, z), (0, 1, 0))
            line.append((a, b - 0.0012, c))
        parts.append(thread("mouth", line, 0.0011, ink("#4a231c"), self._count(110)))
        for part in parts:
            self._shaped(part)
        whole = together("move_head", NECK, parts)
        whole.data.validate()
        return whole


    def glasses(self) -> bpy.types.Object:
        """On their own: they are so thin that whatever makes a head light would break them."""
        parts = self._glasses()
        for part in parts:
            self._shaped(part)
        return together("move_glasses", NECK, parts)


def head(look: Look) -> bpy.types.Object:
    return Head(look).build()
