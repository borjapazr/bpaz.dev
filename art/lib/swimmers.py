"""Who lives in the sea: a body as thick at each place as a line says, and fins that are not boards.

They look to +X, and the water is at z = 0.
"""

import math
from collections.abc import Sequence
from dataclasses import dataclass

import numpy as np

from lib.piece import Place
from lib.solid import Points

Line = Sequence[tuple[float, float]]


def along(x: np.ndarray, line: Line) -> np.ndarray:
    """What a line says at each place, with no corners: its points are joined as a hand would."""
    places, values = (np.array(numbers, dtype=float) for numbers in zip(*line, strict=True))
    slopes = np.gradient(values, places)
    which = np.clip(np.searchsorted(places, x, side="right") - 1, 0, len(places) - 2)
    start, end = places[which], places[which + 1]
    wide = end - start
    t = np.clip((x - start) / wide, 0, 1)
    a, b = values[which], values[which + 1]
    c, d = slopes[which] * wide, slopes[which + 1] * wide
    return (
        a * (2 * t**3 - 3 * t**2 + 1)
        + c * (t**3 - 2 * t**2 + t)
        + b * (3 * t**2 - 2 * t**3)
        + d * (t**3 - t**2)
    )


@dataclass(frozen=True)
class Trunk:
    """A body from its tail to its nose: how high over its middle, how deep and how wide it is."""

    top: Line
    bottom: Line
    wide: Line
    middle: Line = ((-1, 0), (1, 0))

    def __call__(self, points: Points) -> np.ndarray:
        x, y, z = points
        up = z - along(x, self.middle)
        high = np.maximum(np.where(up > 0, along(x, self.top), along(x, self.bottom)), 1e-3)
        wide = np.maximum(along(x, self.wide), 1e-3)
        far = np.sqrt((y / wide) ** 2 + (up / high) ** 2)
        inside = (far - 1) * np.minimum(high, wide)
        start, end = self.top[0][0], self.top[-1][0]
        return np.maximum(inside, np.maximum(start - x, x - end))

    def level(self, points: Points) -> np.ndarray:
        """How high each point is on its body: -1 on the belly, 1 on the back."""
        x, _, z = points
        up = z - along(x, self.middle)
        high = np.where(up > 0, along(x, self.top), along(x, self.bottom))
        return np.clip(up / np.maximum(high, 1e-3), -1, 1)


@dataclass(frozen=True)
class Fin:
    """A blade that grows from the body, thick where it is born and sharp at its edges."""

    root: Place
    #: Towards its tip, and towards the edge that cuts the water.
    out: Place
    ahead: Place
    long: float
    #: Where both edges are, from the root to the tip, in metres from the line that goes out.
    front: Line
    back: Line
    thick: float

    def __call__(self, points: Points) -> np.ndarray:
        out = np.array(self.out, dtype=float)
        out /= np.linalg.norm(out)
        ahead = np.array(self.ahead, dtype=float)
        ahead -= out * ahead.dot(out)
        ahead /= np.linalg.norm(ahead)
        up = np.cross(out, ahead)
        x, y, z = (one - own for one, own in zip(points, self.root, strict=True))
        t = (x * out[0] + y * out[1] + z * out[2]) / self.long
        across = x * ahead[0] + y * ahead[1] + z * ahead[2]
        high = x * up[0] + y * up[1] + z * up[2]
        inside = np.clip(t, 0, 1)
        front, back = along(inside, self.front), along(inside, self.back)
        chord = np.maximum(front - back, 1e-3)
        # As the wing of a plane: its thickest part is near the front
        place = np.clip((front - across) / chord, 0, 1)
        lens = np.sqrt(place) * (1 - place) * 2.6
        edges = np.maximum(across - front, back - across)
        ends = np.maximum(-t, t - 1) * self.long
        half = self.thick * (1 - 0.72 * inside) * np.clip(lens, 0, 1) * 0.5
        return np.maximum(np.maximum(edges * 0.8, ends), np.abs(high) - half)


def mirrored(points: Points) -> Points:
    """Both sides at once: what is made for the left one is on the right one too."""
    return points[0], np.abs(points[1]), points[2]


def arc(places: Sequence[Place], steps: int = 8) -> list[Place]:
    """A line that goes softly through some places."""
    spots = np.array(places, dtype=float)
    at = np.linspace(0, 1, len(spots))
    return [
        tuple(
            float(along(np.array([t]), list(zip(at, spots[:, axis], strict=True)))[0])
            for axis in range(3)
        )
        for t in np.linspace(0, 1, steps)
    ]


def ripple(points: Points, size: float) -> np.ndarray:
    """No animal has a ruler: an edge that comes and goes a little."""
    x, y, z = points
    return np.sin(x * math.tau / size) * 0.5 + np.sin((y * 1.7 + z * 2.3) * math.tau / size) * 0.5
