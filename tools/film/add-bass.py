"""Puts a bass under the music of the trailer, and what makes a trailer sound big.

The piece is right as it is, and it has nothing under it. Asked again for the same with more bass, a
model writes another song. So the bass is played here, over the piece: it knows its chords, its beat
and how far from A440 it is, all of it measured in the file.

- A bass guitar that gallops, one long and two short in each beat, and jumps an octave in the
  chorus.
- Under it, a clean note that is felt more than heard. It makes room for each blow of the bass drum.
- Drums as big as a house: where a phrase begins, and in a roll that climbs to the chorus.

Usage: python3 tools/film/add-bass.py <piece> <output.wav>
It needs `ffmpeg` and `numpy`. The Python of Blender has it.
"""

import subprocess
import sys
from collections.abc import Callable

import numpy as np

RATE = 48000
BEAT = 0.5
STEP = BEAT / 4
# The first beat comes a bit late, as in `arrange-music.ts`
LATE = 0.02
CENTS = 7.1
VERSE, RISE, CHORUS, LAST = 0, 14, 16, 20

D, G, A, B, C = 38, 31, 33, 35, 36
# One chord for each beat, as they are heard in the piece
CHORDS = [*[D, D, D, D, G, G, A, A] * 3, D, D, D, D, B, A, C, D, B, A, G, A, B, A, D, D]
# What the hand does in each quarter of a beat: how long, how strong and how many notes above
GALLOP = ((0, 0.23, 1.0, 0), (2, 0.11, 0.78, 0), (3, 0.11, 0.86, 0))
JUMP = ((0, 0.23, 1.0, 0), (2, 0.12, 0.95, 12), (3, 0.11, 0.8, 0))
# The last beat of a chord walks to the next one
WALK = ((0, 0.12, 1.0, 0), (1, 0.11, 0.7, 0), (2, 0.12, 0.9, None), (3, 0.11, 0.95, None))

Curve = Callable[[np.ndarray], np.ndarray]

noise = np.random.default_rng(45)


def pitch(note: float) -> float:
    return 440 * 2 ** ((note - 69 + CENTS / 100) / 12)


def read(file: str) -> np.ndarray:
    raw = ["-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"]
    command = ["ffmpeg", "-v", "error", "-i", file, *raw]
    sound = subprocess.run(command, capture_output=True, check=True).stdout  # noqa: S603
    return np.frombuffer(sound, np.float32).reshape(-1, 2).astype(np.float64)


def write(file: str, sound: np.ndarray) -> None:
    raw = ["-f", "f32le", "-ar", str(RATE), "-ac", "2", "-i", "-"]
    command = ["ffmpeg", "-y", "-v", "error", *raw]
    data = sound.astype(np.float32).tobytes()
    subprocess.run([*command, "-c:a", "pcm_s24le", file], input=data, check=True)  # noqa: S603


def shape(sound: np.ndarray, gain: Curve) -> np.ndarray:
    """Changes how loud each frequency is, without moving anything in time."""
    size = len(sound)
    spectrum = np.fft.rfft(sound, axis=0)
    curve = gain(np.maximum(np.fft.rfftfreq(size, 1 / RATE), 1))
    return np.fft.irfft(spectrum * (curve[:, None] if sound.ndim > 1 else curve), size, axis=0)


def low(cut: float, steep: int = 4) -> Curve:
    return lambda f: 1 / np.sqrt(1 + (f / cut) ** (2 * steep))


def high(cut: float, steep: int = 4) -> Curve:
    return lambda f: 1 / np.sqrt(1 + (cut / f) ** (2 * steep))


def pluck(note: float, seconds: float, strength: float) -> np.ndarray:
    """A thick string and a pick: the high notes of each note go first."""
    t = np.arange(int((seconds + 0.05) * RATE)) / RATE
    base = pitch(note)
    sound = np.zeros_like(t)
    for h in range(1, int(min(42, 4200 / base))):
        # Where the pick is, some notes are not there
        touch = abs(np.sin(np.pi * h * 0.19)) / h**0.75
        bright = np.exp(-t * (1.6 + 0.55 * h / strength))
        stretched = base * h * np.sqrt(1 + 0.00009 * h * h)
        sound += touch * bright * np.sin(2 * np.pi * stretched * t + h)
    click = noise.standard_normal(len(t)) * np.exp(-t * 420) * 0.5
    ends = np.clip((seconds + 0.02 - t) / 0.03, 0, 1) * np.clip(t / 0.002, 0, 1)
    return (sound + click) * ends * strength


def below(note: float, seconds: float, strength: float) -> np.ndarray:
    t = np.arange(int((seconds + 0.04) * RATE)) / RATE
    ends = np.clip((seconds + 0.03 - t) / 0.04, 0, 1) * np.clip(t / 0.008, 0, 1)
    wave = np.sin(2 * np.pi * pitch(note) * t)
    # A bit of the octave: the speaker of a phone gives nothing under 150 Hz
    return (wave + 0.3 * np.sin(4 * np.pi * pitch(note) * t)) * ends * strength


def war_drum(strength: float, seconds: float = 1.1) -> np.ndarray:
    t = np.arange(int(seconds * RATE)) / RATE
    falls = pitch(33) + 70 * np.exp(-t * 26)
    skin = np.sin(2 * np.pi * np.cumsum(falls) / RATE) * np.exp(-t * 4.2)
    second = 0.45 * np.sin(2 * np.pi * np.cumsum(falls * 1.59) / RATE) * np.exp(-t * 8)
    slap = shape(noise.standard_normal(len(t)) * np.exp(-t * 55), low(1800, 2)) * 1.1
    room = shape(noise.standard_normal(len(t)) * np.exp(-t * 5.5), low(420, 2)) * 0.22
    return (skin + second + slap + room) * strength * np.clip(t / 0.001, 0, 1)


def crash(seconds: float = 2.4) -> np.ndarray:
    t = np.arange(int(seconds * RATE)) / RATE
    return shape(noise.standard_normal(len(t)) * np.exp(-t * 2.4), high(5200, 2)) * 0.2


def put(track: np.ndarray, sound: np.ndarray, at: float) -> None:
    start = int((LATE + at) * RATE)
    end = min(len(track), start + len(sound))
    if end > start:
        track[start:end] += sound[: end - start]


def play_bass(size: int) -> tuple[np.ndarray, np.ndarray]:
    strings, floor = np.zeros(size), np.zeros(size)
    for beat, root in enumerate(CHORDS):
        at = beat * BEAT
        following = CHORDS[beat + 1] if beat + 1 < len(CHORDS) else D
        is_leaving = following != root and at < RISE
        hand = WALK if is_leaving else JUMP if at >= RISE else GALLOP
        for quarter, seconds, strength, above in hand:
            # Two steps to the next root, from the side where it is
            way = 1 if following > root else -1
            steps = 2 if quarter == 2 else 1
            note = following - way * steps if above is None else root + above
            put(strings, pluck(note, seconds, strength), at + quarter * STEP)
        put(floor, below(root, BEAT - 0.02, 1), at)
    # It ends with everybody, on one note
    put(strings, pluck(D, 1.7, 1.1), LAST)
    put(floor, below(D, 1.5, 1) * np.exp(-np.arange(int(1.54 * RATE)) / RATE * 1.8), LAST)
    return strings, floor


def play_drums(size: int) -> tuple[np.ndarray, np.ndarray]:
    drums, plates = np.zeros(size), np.zeros(size)
    for at in (0, 4, 8, 12):
        put(drums, war_drum(1), at)
        put(drums, war_drum(0.55), at + 1.75)
        put(drums, war_drum(0.7), at + 3.5)
    # Two seconds that climb: beats, halves and quarters
    for index, at in enumerate((0, 0.5, 0.75, 1, 1.25, 1.5, 1.625, 1.75, 1.875)):
        put(drums, war_drum(0.5 + index * 0.07, 0.5), RISE + at)
    for at in (0, 1, 1.75, 2, 3, 3.5, 3.75):
        put(drums, war_drum(1 if at in (0, 2) else 0.7), CHORUS + at)
    put(drums, war_drum(1.25, 1.9), LAST)
    for at in (VERSE, 8, CHORUS, LAST):
        put(plates, crash(), at)
    return drums, plates


def breathing(size: int, least: float) -> np.ndarray:
    """Goes down with each blow of the bass drum, and comes back before the next one."""
    since = (np.arange(size) / RATE - LATE) % BEAT
    return least + (1 - least) * np.clip(since / 0.17, 0, 1) ** 1.6


def loudness(sound: np.ndarray) -> float:
    return float(np.sqrt((sound**2).mean()))


def main(source: str, output: str) -> None:
    piece = read(source)
    size = len(piece)
    strings, floor = play_bass(size)
    drums, plates = play_drums(size)

    # Two basses on the same note fight. Its own stays under each blow, which is where its drum is
    under = shape(piece, low(125))
    until_last = np.arange(size) / RATE < LAST + LATE
    since = (np.arange(size) / RATE - LATE) % BEAT
    stays = np.where(until_last, 0.3 + 0.7 * np.clip((0.2 - since) / 0.08, 0, 1), 1)
    piece = piece - under + under * stays[:, None]

    # A speaker that is about to break, and the same without breaking
    strings = strings / np.abs(strings).max()
    driven = np.tanh(strings * 5) * 0.7 + strings * 0.3

    def growl(f: np.ndarray) -> np.ndarray:
        # What the speaker of a phone can say of a bass is round here
        middle = 1 + 1.2 * np.exp(-(np.log2(f / 700) ** 2) * 2)
        return high(75, 2)(f) * low(3200, 2)(f) * middle

    driven = shape(driven, growl)
    level = loudness(piece)
    driven *= 0.85 * level / loudness(driven)
    floor *= 0.62 * level / loudness(floor)
    drums *= 0.4 * level / loudness(drums)
    plates *= 0.13 * level / loudness(plates)

    # The two hands of the bass, a bit to each side. What is under them stays in the middle
    air = breathing(size, 0.45)
    side = np.roll(shape(driven, high(300, 2)), int(0.011 * RATE)) * 0.35
    mono = (driven + floor * breathing(size, 0.15) / air) * air + drums
    sides = np.stack([side + plates, -side + np.roll(plates, 400)], axis=1)
    mix = piece * 0.92 + mono[:, None] + sides

    # What goes over the edge bends and does not break
    mix *= 1.05 / np.quantile(np.abs(mix), 0.9995)
    write(output, np.tanh(mix * 0.95) * 0.89)


if __name__ == "__main__":
    main(*sys.argv[1:3])
