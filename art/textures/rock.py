"""Granite that repeats without a seam. Grey is neutral: whoever uses it gives the colour.

Usage: blender --background --python art/textures/rock.py
"""

import sys
from pathlib import Path

import bpy
import numpy as np

SIZE = 512
OUTPUT = Path(__file__).with_suffix(".png")
random = np.random.default_rng(1492)


def normalised(field: np.ndarray) -> np.ndarray:
    low, high = np.percentile(field, (1, 99))
    return np.clip((field - low) / (high - low), 0, 1)


def noise(roughness: float, stretch: tuple[float, float] = (1, 1)) -> np.ndarray:
    """Noise made from waves that fit exactly in the square."""
    down = np.fft.fftfreq(SIZE)[:, None] * SIZE * stretch[0]
    across = np.fft.fftfreq(SIZE)[None, :] * SIZE * stretch[1]
    frequency = np.sqrt(down**2 + across**2)
    frequency[0, 0] = 1
    waves = np.fft.fft2(random.standard_normal((SIZE, SIZE))) / frequency**roughness
    waves[0, 0] = 0
    return normalised(np.real(np.fft.ifft2(waves)))


def broken(cells: tuple[int, int], bend: float) -> tuple[np.ndarray, np.ndarray]:
    """Rock split in blocks: how far each point is from a crack, and how its face leans."""
    rows, columns = cells
    y, x = np.mgrid[0:SIZE, 0:SIZE] / SIZE
    bend_y = (noise(1.7) - 0.5) * bend
    bend_x = (noise(1.7) - 0.5) * bend
    nearest = np.full((SIZE, SIZE), 9.0)
    second = np.full((SIZE, SIZE), 9.0)
    face = np.zeros((SIZE, SIZE))
    for row in range(rows):
        for column in range(columns):
            centre_y = (row + random.uniform(0.05, 0.95)) / rows
            centre_x = (column + random.uniform(0.05, 0.95)) / columns
            down = ((y + bend_y - centre_y + 0.5) % 1 - 0.5) * rows
            across = ((x + bend_x - centre_x + 0.5) % 1 - 0.5) * columns
            distance = np.hypot(down, across)
            closer = distance < nearest
            lean = down * random.normal(0, 0.5) + across * random.normal(0, 0.5)
            face = np.where(closer, lean + random.normal(0, 0.35), face)
            second = np.minimum(second, np.maximum(distance, nearest))
            nearest = np.minimum(nearest, distance)
    return second - nearest, normalised(face)


def blurred(field: np.ndarray, radius: float) -> np.ndarray:
    frequency = np.hypot(np.fft.fftfreq(SIZE)[:, None], np.fft.fftfreq(SIZE)[None, :])
    return np.real(np.fft.ifft2(np.fft.fft2(field) * np.exp(-((frequency * radius * 4) ** 2))))


gap, faces = broken((5, 3), bend=0.3)
small_gap, small_faces = broken((11, 7), bend=0.24)
layers = noise(1.45, stretch=(1, 4.5))
grain = noise(0.3)
# Cracks come and go: a rock with all of them drawn is a wall
present = np.clip((noise(1.8) - 0.32) * 3, 0, 1)
crack = 1 - np.clip(1 - gap / 0.07, 0, 1) * present
small_crack = 1 - np.clip(1 - small_gap / 0.09, 0, 1) * (1 - present) * 0.7

height = 0.34 * faces + 0.16 * small_faces + 0.3 * layers + 0.2 * noise(1.9)
light = np.roll(height, 1, 0) - np.roll(height, -1, 0)
light += 0.5 * (np.roll(height, 1, 1) - np.roll(height, -1, 1))
hollow = blurred(height, 12) - height

tone = 0.5 + 1.1 * np.tanh(light * 3) / 3 - 0.4 * hollow + 0.16 * (faces - 0.5)
tone += 0.12 * (layers - 0.5) + 0.14 * (grain - 0.5)
tone *= (0.55 + 0.45 * crack) * (0.72 + 0.28 * small_crack)
lichen = np.clip((noise(1.35) - 0.72) * 5, 0, 1)
colour = np.stack([tone * (1 + 0.05 * lichen), tone, tone * (0.96 - 0.16 * lichen)], axis=-1)
colour = np.clip(colour / colour.mean() * 0.5, 0, 1)

picture = bpy.data.images.new("rock", SIZE, SIZE, is_data=True)
picture.pixels = np.dstack([colour, np.ones((SIZE, SIZE))]).astype(np.float32).ravel()
picture.filepath_raw = str(OUTPUT)
picture.file_format = "PNG"
picture.save()
print("ROCK", OUTPUT.name)
sys.stdout.flush()
