"""Haircuts. Each one is a shape over the skull, and how light its locks are.

They only know the skull, so any of them fits any head.
"""

import math
from collections.abc import Callable
from dataclasses import dataclass

import numpy as np

from lib.piece import Place
from lib.solid import Noise, Points, capsule, ellipsoid, join

NOISE = Noise(12)
Skull = Callable[[Points], np.ndarray]


@dataclass(frozen=True)
class Cut:
    shape: Callable[[Points, Skull], np.ndarray]
    # Between 0 and 1, how light it is at each point
    light: Callable[[Points], np.ndarray]
    # How much of the skin is seen through it on the sides
    shaved: float = 0.3
    triangles: int = 2400
    room: tuple[Place, Place] = ((-0.125, -0.13, 0.66), (0.125, 0.14, 0.985))


def _mirror(points: Points) -> Points:
    return np.abs(points[0]), points[1], points[2]


def strands(points: Points, across: float = 0.0075) -> np.ndarray:
    """Noise that is longer than it is wide, as hair is. It goes from the crown to the forehead."""
    x, y, z = points
    return NOISE((x + y * 0.12, y * 0.16, z * 0.2), across, 2)


def _light(points: Points) -> np.ndarray:
    return 0.28 + 1.5 * strands(points)


def hairline(
    points: Points, front: float = 0.8715, recedes: float = 0.0, low: float = 0.722
) -> np.ndarray:
    """Under zero where there is hair: across the forehead, and down in front of the ears.
    `recedes` is how much it has gone back at the temples."""
    x, y, z = _mirror(points)
    corner = np.exp(-(((x - 0.043) / 0.016) ** 2)) * recedes
    over = front + corner - np.clip(x - 0.048, 0, 1) * 0.1
    temple = front + corner * 0.6 - np.clip(y + 0.052 - recedes * 0.5, 0, 1) * 3.4
    ears = np.where(y < 0.012, 0.788, 0.788 - np.clip(y - 0.026, 0, 1) * 1.35)
    limit = np.maximum(np.minimum(over, temple), np.maximum(ears, low))
    round_ear = ellipsoid((x, y, z), (0.088, 0.014, 0.783), (0.028, 0.0215, 0.035))
    return np.maximum((limit - z) * 0.6, -round_ear)


def _on_top(x: float, y: float, wide: float = 0.0845, high: float = 0.1) -> float:
    room = 1 - (x / wide) ** 2 - ((y - 0.012) / 0.093) ** 2
    return 0.838 + high * math.sqrt(max(0.0, room))


Lock = tuple[Place, Place, Place, float]


def _with(solid: np.ndarray, points: Points, locks: list[Lock], soft: float = 0.0045):
    for root, middle, tip, wide in locks:
        lock = capsule(points, root, middle, wide * 0.8, wide)
        lock = join(lock, capsule(points, middle, tip, wide, 0.0018), 0.006)
        solid = join(solid, lock, soft)
    return solid


def _short(points: Points, skull: Skull, region: np.ndarray, top: float) -> np.ndarray:
    """Shorter and shorter towards the ears, and with a lot of it on the top."""
    z = points[2]
    bone = skull(points)
    sides = bone - 0.0022 - np.clip(z - 0.792, 0, 0.06) * 0.1
    crown = ellipsoid(points, (0, 0.012, 0.838), (0.0835, 0.092, top))
    return np.maximum(np.maximum(join(sides, crown, 0.012), region), -bone - 0.006)


def _combed(points: Points, solid: np.ndarray, deep: float = 0.0042) -> np.ndarray:
    grain = np.abs(strands(points)) ** 0.7 * np.clip((points[2] - 0.8) / 0.05, 0.2, 1)
    return solid - deep * grain


# Of Borja -------------------------------------------------------------------


def _fringe() -> list[Lock]:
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
        z = _on_top(x, y)
        up = dice.uniform(0.002, 0.0065)
        middle = (x + dice.uniform(-0.002, 0.004), y, z + up * 0.5 - 0.002)
        tip = (x + dice.uniform(-0.004, 0.01), y - 0.017, z + up)
        found.append(((x, y + 0.02, z - 0.007), middle, tip, 0.0058))
    return found


def _forward(points: Points, skull: Skull) -> np.ndarray:
    solid = _short(points, skull, hairline(points), 0.099)
    return _combed(points, _with(solid, points, _fringe()))


forward = Cut(_forward, _light)


# Short, thick and standing up -------------------------------------------------


def _standing() -> list[Lock]:
    """From the forehead up, and a bit to one side: nobody combs it, and it does not need it."""
    dice = np.random.default_rng(21)
    found = []
    for x in np.linspace(-0.057, 0.057, 13):
        y = -0.066 + 9 * x**2
        z = 0.884 - 5 * x**2
        lean = 0.008 + dice.uniform(-0.006, 0.006)
        up = 0.036 + dice.uniform(-0.005, 0.006) - 4 * x**2
        middle = (x + lean * 0.4, y - 0.006, z + up * 0.62)
        found.append(((x, y + 0.012, z), middle, (x + lean, y + 0.01, z + up), 0.0076))
    for _ in range(34):
        turn, far = dice.uniform(0, math.tau), math.sqrt(dice.uniform(0.02, 1)) * 0.066
        x, y = far * math.cos(turn), 0.014 + far * math.sin(turn)
        z = _on_top(x, y, high=0.096)
        up = dice.uniform(0.005, 0.0105)
        middle = (x + 0.002, y - 0.004, z + up * 0.6)
        found.append(((x, y + 0.006, z - 0.006), middle, (x + 0.006, y - 0.003, z + up), 0.0062))
    return found


def _brushed_up(points: Points, skull: Skull) -> np.ndarray:
    solid = _short(points, skull, hairline(points, 0.876, 0.011), 0.095)
    return _combed(points, _with(solid, points, _standing()), 0.0036)


brushed_up = Cut(_brushed_up, _light, shaved=0.22)


# Curls ------------------------------------------------------------------------


def _curls() -> list[tuple[Place, float]]:
    """Each one is a small knot, larger on the top, and they never leave a hole."""
    dice = np.random.default_rng(8)
    golden = math.pi * (3 - math.sqrt(5))
    found = []
    for index in range(118):
        up = 1 - (index + 0.5) / 118 * 0.86
        turn = index * golden
        flat = math.sqrt(1 - up**2)
        x, y = 0.081 * flat * math.cos(turn), 0.008 + 0.092 * flat * math.sin(turn)
        z = 0.834 + (0.099 + dice.uniform(-0.003, 0.004)) * up
        size = 0.0098 + 0.0072 * up + dice.uniform(-0.0024, 0.003)
        found.append(((x, y, z), size))
    return found


def _curly(points: Points, skull: Skull) -> np.ndarray:
    region = hairline(points, 0.874, 0.007)
    solid = _short(points, skull, region, 0.093)
    knots = np.full_like(solid, 1.0)
    x, y, z = points
    for (a, b, c), size in _curls():
        if c < 0.86 and b < -0.03:
            continue
        away = np.sqrt((x - a) ** 2 + (y - b) ** 2 + (z - c) ** 2)
        # A dimple in the middle of each one: that is what makes it a curl and not a ball
        ring = away - size - 0.0016 * np.sin(away / size * 7.5)
        knots = np.minimum(knots, ring)
    knots = np.maximum(knots, 0.836 - z - 0.4 * np.clip(y, 0, 1))
    solid = join(solid, np.maximum(knots, region * 0.6 - 0.003), 0.003)
    return solid - 0.0012 * NOISE(points, 0.006, 2)


def _light_of_curls(points: Points) -> np.ndarray:
    return 0.35 + 1.2 * NOISE(points, 0.011, 2)


curly = Cut(_curly, _light_of_curls, shaved=0.24, triangles=2900)


# Short with volume --------------------------------------------------------------


def _swept() -> list[Lock]:
    """From a parting on the left, over the forehead and behind the ears."""
    dice = np.random.default_rng(5)
    found = []
    for part in np.linspace(0, 1, 15):
        x = 0.03 - 0.098 * part
        y = -0.062 + 8.5 * x**2
        root = (0.028 - 0.034 * part, -0.03 + 0.012 * part, 0.934 - 0.006 * part)
        middle = (x * 0.8 + 0.002, y - 0.006, 0.918 - 0.026 * part)
        tip = (
            x - 0.006,
            y + 0.004 + 0.026 * part,
            0.882 - 0.05 * part + dice.uniform(-0.003, 0.003),
        )
        found.append((root, middle, tip, 0.0098))
    for part in np.linspace(0, 1, 8):
        x = 0.032 + 0.046 * part
        y = -0.056 + 0.03 * part
        root = (0.034, -0.024 + 0.012 * part, 0.932)
        middle = (x, y, 0.916 - 0.02 * part)
        found.append((root, middle, (x + 0.004, y + 0.012, 0.878 - 0.046 * part), 0.0092))
    return found


def _with_volume(points: Points, skull: Skull) -> np.ndarray:
    """It covers half of the ears, and leaves the neck free."""
    x, y, z = side = _mirror(points)
    cap = ellipsoid(points, (0, 0.014, 0.828), (0.089, 0.0975, 0.108))
    cap = join(cap, ellipsoid(side, (0.066, 0.014, 0.822), (0.0255, 0.054, 0.036)), 0.024)
    cap = join(cap, ellipsoid(points, (0, 0.05, 0.79), (0.064, 0.05, 0.055)), 0.024)
    # The face, and the neck
    window = ellipsoid(points, (-0.004, -0.112, 0.79), (0.077, 0.096, 0.094))
    limit = 0.774 + np.clip(0.02 - y, 0, 1) * 0.6 - np.clip(y - 0.03, 0, 1) * 0.62
    solid = np.maximum(np.maximum(cap, -window), (limit - z) * 0.8)
    solid = np.maximum(solid, -skull(points) - 0.006)
    solid = _with(solid, points, _swept(), 0.007)
    waves = np.sin((z - y * 0.5) * 95 + np.abs(x) * 30)
    return solid - 0.0016 * waves - 0.0034 * np.abs(strands(points, 0.009)) ** 0.7


with_volume = Cut(_with_volume, _light, shaved=0.0, triangles=2300)


# For everybody else ---------------------------------------------------------------


def _cropped(points: Points, skull: Skull) -> np.ndarray:
    return _combed(points, _short(points, skull, hairline(points, 0.873, 0.006), 0.091), 0.003)


def _receding(points: Points, skull: Skull) -> np.ndarray:
    """What is left goes round the head, and there is little on the top."""
    solid = _short(points, skull, hairline(points, 0.893, 0.022), 0.0865)
    return _combed(points, solid, 0.0024)


def _long(points: Points, skull: Skull) -> np.ndarray:
    """To the shoulders, behind the ears at the front."""
    side = _mirror(points)
    x, y, z = side
    cap = ellipsoid(points, (0, 0.016, 0.826), (0.0945, 0.101, 0.11))
    fall = capsule(side, (0.05, 0.036, 0.8), (0.06, 0.044, 0.64), 0.046, 0.03)
    fall = join(fall, capsule(points, (0, 0.062, 0.8), (0, 0.07, 0.63), 0.05, 0.034), 0.03)
    cap = join(cap, fall, 0.03)
    window = ellipsoid(points, (0, -0.108, 0.782), (0.071, 0.096, 0.1))
    solid = np.maximum(np.maximum(cap, -window), -skull(points) - 0.006)
    solid = np.maximum(solid, -capsule(points, (0, -0.02, 0.72), (0, -0.03, 0.6), 0.052, 0.07))
    locks = np.sin(np.arctan2(y, x) * 26 + z * 24)
    return solid - 0.0026 * locks - 0.003 * np.abs(strands(points, 0.01)) ** 0.7


def _tied(points: Points, skull: Skull) -> np.ndarray:
    """Pulled back, in a tail that hangs."""
    solid = _short(points, skull, hairline(points, 0.878, 0.004), 0.092)
    tail = capsule(points, (0, 0.1, 0.862), (0, 0.142, 0.83), 0.021, 0.026)
    tail = join(tail, capsule(points, (0, 0.142, 0.83), (0, 0.128, 0.72), 0.026, 0.009), 0.012)
    return _combed(points, join(solid, tail, 0.008), 0.003)


def _bun(points: Points, skull: Skull) -> np.ndarray:
    solid = _short(points, skull, hairline(points, 0.876, 0.004), 0.092)
    knot = ellipsoid(points, (0, 0.104, 0.868), (0.037, 0.032, 0.034))
    x, _, z = points
    twist = 0.0022 * np.sin(np.arctan2(z - 0.868, x) * 3 + np.hypot(x, z - 0.868) * 260)
    return _combed(points, join(solid, knot - twist, 0.006), 0.003)


_LONG_ROOM = ((-0.13, -0.13, 0.58), (0.13, 0.19, 0.985))
cropped = Cut(_cropped, _light, shaved=0.34, triangles=1500)
receding = Cut(_receding, _light, shaved=0.42, triangles=1300)
long = Cut(_long, _light, shaved=0.0, triangles=2200, room=_LONG_ROOM)
tied = Cut(_tied, _light, shaved=0.12, triangles=1800, room=_LONG_ROOM)
bun = Cut(_bun, _light, shaved=0.12, triangles=1800, room=_LONG_ROOM)
