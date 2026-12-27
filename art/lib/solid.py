"""Shapes described by how far each point is from their surface, and turned into meshes."""

from collections.abc import Callable

import bpy
import numpy as np
import openvdb

Points = tuple[np.ndarray, np.ndarray, np.ndarray]


class Noise:
    """Smooth noise in space, the same for the same seed."""

    def __init__(self, seed: int) -> None:
        self.values = np.random.default_rng(seed).random((32, 32, 32)).astype(np.float32)

    def once(self, x: np.ndarray, y: np.ndarray, z: np.ndarray) -> np.ndarray:
        corners, weights = [], []
        for axis in (x, y, z):
            whole = np.floor(axis).astype(np.int32)
            part = (axis - whole).astype(np.float32)
            corners.append(whole)
            weights.append(part * part * (3 - 2 * part))
        total = np.zeros_like(x, dtype=np.float32)
        for corner in range(8):
            offsets = [(corner >> axis) & 1 for axis in range(3)]
            weight = np.ones_like(total)
            index = []
            for axis, offset in enumerate(offsets):
                weight *= weights[axis] if offset else 1 - weights[axis]
                index.append((corners[axis] + offset) & 31)
            total += weight * self.values[tuple(index)]
        return total

    def __call__(self, points: Points, size: float, octaves: int = 4) -> np.ndarray:
        """Between -1 and 1, with detail `octaves` times smaller."""
        total, strength, whole = 0.0, 1.0, 0.0
        x, y, z = (axis / size for axis in points)
        for octave in range(octaves):
            total = total + strength * self.once(x + 7.3 * octave, y + 3.1 * octave, z)
            whole += strength
            strength *= 0.5
            x, y, z = x * 2, y * 2, z * 2
        return 2 * total / whole - 1


def ellipsoid(points: Points, centre: tuple[float, ...], radii: tuple[float, ...]) -> np.ndarray:
    scaled = [
        (axis - middle) / radius for axis, middle, radius in zip(points, centre, radii, strict=True)
    ]
    return (np.sqrt(sum(axis**2 for axis in scaled)) - 1) * min(radii)


def join(first: np.ndarray, second: np.ndarray, soft: float) -> np.ndarray:
    blend = np.clip(0.5 + 0.5 * (second - first) / soft, 0, 1)
    return second * (1 - blend) + first * blend - soft * blend * (1 - blend)


def carve(solid: np.ndarray, hole: np.ndarray, soft: float) -> np.ndarray:
    return -join(-solid, hole, soft)


def grid(low: tuple[float, ...], high: tuple[float, ...], step: float) -> Points:
    axes = [
        np.arange(start, end, step, dtype=np.float32) for start, end in zip(low, high, strict=True)
    ]
    return tuple(np.meshgrid(*axes, indexing="ij"))


def to_mesh(
    name: str,
    distance: Callable[[Points], np.ndarray],
    low: tuple[float, float, float],
    high: tuple[float, float, float],
    step: float,
    triangles: int,
) -> bpy.types.Object:
    volume = openvdb.FloatGrid(4 * step)
    volume.copyFromArray(np.clip(distance(grid(low, high, step)), -4 * step, 4 * step))
    volume.gridClass = openvdb.GridClass.LEVEL_SET
    corners, quads = volume.convertToQuads()
    corners = corners * step + np.array(low, dtype=np.float32)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(corners.tolist(), [], quads[:, ::-1].tolist())
    mesh.update()
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(thing)
    bpy.context.view_layer.objects.active = thing
    lighter = thing.modifiers.new("lighter", "DECIMATE")
    lighter.ratio = min(1, triangles / (2 * len(quads)))
    bpy.ops.object.modifier_apply(modifier=lighter.name)
    return thing
