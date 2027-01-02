# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy==2.5.5"]
# ///
"""What can be known of a piece of music without hearing it.

For each file: how loud each second is, how far the notes of the leading voice are from the ones of
the band, in cents, and how many different ones it has. With three notes or fewer it is a drone,
however in tune it is. An instrument should be under 8 cents. Voices slide, and the piece that is
heard in the trailer is at 12: this finds what is broken, and only an ear says what is good.

Usage: uv run tools/film/measure-music.py <file>...
It needs `ffmpeg`. `uv`, that comes with mise, brings the rest.
"""

import subprocess
import sys

import numpy as np

RATE, WINDOW, PADDED, HOP = 16000, 2048, 8192, 512
LOWEST, HIGHEST = 650, 2600


def samples_of(file: str) -> np.ndarray:
    command = [
        "ffmpeg",
        "-v",
        "error",
        "-i",
        file,
        "-ac",
        "1",
        "-ar",
        str(RATE),
        "-f",
        "f32le",
        "-",
    ]
    sound = subprocess.run(command, capture_output=True, check=True).stdout  # noqa: S603
    return np.frombuffer(sound, np.float32)


def loudness(samples: np.ndarray) -> list[int]:
    seconds = [samples[at : at + RATE] for at in range(0, len(samples), RATE)]
    return [round(10 * np.log10(float(np.mean(part**2)) + 1e-9)) for part in seconds]


def leading_voice(samples: np.ndarray) -> np.ndarray:
    """The pitch of what is heard most between two heights, as the number of a key of a piano."""
    window = np.hanning(WINDOW)
    low, high = (int(edge * PADDED / RATE) for edge in (LOWEST, HIGHEST))
    pitches = []
    for at in range(0, len(samples) - WINDOW, HOP):
        band = np.abs(np.fft.rfft(samples[at : at + WINDOW] * window, PADDED))[low:high]
        top = int(band.argmax())
        if not 0 < top < len(band) - 1 or band[top] < 6 * np.median(band):
            pitches.append(np.nan)
            continue
        before, here, after = np.log(band[top - 1 : top + 2] + 1e-9)
        exact = low + top + 0.5 * (before - after) / (before - 2 * here + after)
        pitches.append(69 + 12 * np.log2(exact * RATE / PADDED / 440))
    return np.array(pitches)


def notes_in(pitches: np.ndarray) -> np.ndarray:
    """What is held for a moment: its pitch and how long it lasts."""
    notes, at = [], 0
    while at < len(pitches):
        end = at
        while end + 1 < len(pitches) and abs(pitches[end + 1] - pitches[at]) < 0.45:
            end += 1
        if end - at >= 3:
            notes.append((np.median(pitches[at : end + 1]), (end - at + 1) * HOP / RATE))
        at = end + 1
    return np.array(notes).reshape(-1, 2)


def main(files: list[str]) -> None:
    for file in files:
        samples = samples_of(file)
        notes = notes_in(leading_voice(samples))
        print(f"\n{file}\n  loudness by second: {loudness(samples)}")
        if len(notes) == 0:
            print("  no voice leads")
            continue
        pitch, lasts = notes.T
        cents = ((pitch + 0.5) % 1 - 0.5) * 100
        # A band may be a bit higher or lower than a piano, all of it, and that is in tune
        own = np.angle(np.sum(np.exp(2j * np.pi * cents / 100) * lasts)) * 100 / (2 * np.pi)
        off = np.abs((cents - own + 50) % 100 - 50)
        different = len(set(np.round(pitch - own / 100)))
        bad = 100 * lasts[off > 25].sum() / lasts.sum()
        mean = np.average(off, weights=lasts)
        print(f"  off by {mean:.0f} cents, {bad:.0f} % of it very much, {different} notes")


if __name__ == "__main__":
    main(sys.argv[1:])
