# /// script
# requires-python = ">=3.13"
# dependencies = ["numpy==2.5.5"]
# ///
"""Puts another bass under the music of the trailer: one that gallops, and has no manners.

The band of the piece plays its bass straight, a note on each half of a beat, and Borja missed the
one of the first version, that never stood still. Asked again for the same with more bass, a model
writes another song. So it is played here over the band. It knows the chords, the beat and how far
from A440 the piece is, all of it measured in the file.

- In the verse it gallops, one long and two short in each beat, and walks to the next chord.
- In the chorus it jumps an octave, and now and then a whole bar goes up and down the neck.
- While somebody reads it plays with the hand on the strings, and before the chorus it climbs.

The bass of the band stays under each blow of its drum, which is where they are one thing.

Usage: uv run tools/film/add-bass.py <piece> <output.wav> [0.7]
The number is how loud it is next to the whole band.
It needs `ffmpeg`. `uv`, that comes with mise, brings the rest.
"""

import subprocess
import sys
from collections.abc import Callable
from pathlib import Path

import numpy as np

RATE = 48000
BEAT = 0.5
STEP = BEAT / 4
# The first beat comes a bit late, as in `arrange-music.ts`
LATE = 0.012
CENTS = 4.3
# The parts of `piece.ts`, in seconds
VERSE, QUIET, BUILD, CHORUS, LAST = 8, 24, 32, 40, 63

NOTES = {"D": 38, "G": 31, "A": 33, "B": 35, "C": 37}
# From the verse on, a bar in each word and a letter in each half of a beat
CHORDS = """
DDDDDDDD GGGGAAAC DDDDDDDD GGAADDDD DDDDGGDD DDDDAADD DDDDGGDD DDDDAACD
DDDDDDDD GGGGAAAA DDDDDDDD GGGGAAAA DDDDDDDD GGGGAAAA DDDDDDDD GGGGAAAA
DDDDGGGG BBBBAAAA AAAAGGGG BBBBAADD DDDDGGGG BBBBAAAC AAAAGGGG BBBBABDD
DDDDGGGG BBBBAAAC DDBBAAGG AABBAADD
""".replace("\n", " ").split()

# What the hand does in a beat: in which quarter, for how long, how strong and how many notes above
Hand = tuple[tuple[int, float, float, int | None], ...]
GALLOP: Hand = ((0, 0.23, 1.0, 0), (2, 0.11, 0.78, 0), (3, 0.11, 0.86, 0))
JUMP: Hand = ((0, 0.23, 1.0, 0), (2, 0.12, 0.95, 12), (3, 0.11, 0.8, 0))
# The neck from one end to the other, for the last bar of a phrase
RUN: Hand = ((0, 0.12, 1.0, 0), (1, 0.1, 0.8, 12), (2, 0.12, 0.92, 7), (3, 0.1, 0.9, 12))
MUTED: Hand = ((0, 0.09, 0.7, 0), (2, 0.07, 0.5, 0), (3, 0.07, 0.6, 0))
# The last beat of a chord walks to the next one
WALK: Hand = ((0, 0.12, 1.0, 0), (1, 0.11, 0.7, 0), (2, 0.12, 0.9, None), (3, 0.11, 0.95, None))

Curve = Callable[[np.ndarray], np.ndarray]

chance = np.random.default_rng(45)


def pitch(note: float) -> float:
    return 440 * 2 ** ((note - 69 + CENTS / 100) / 12)


def read(file: str) -> np.ndarray:
    raw = ["-ac", "2", "-ar", str(RATE), "-f", "f32le", "-"]
    command = ["ffmpeg", "-v", "error", "-i", file, *raw]
    sound = subprocess.run(command, capture_output=True, check=True).stdout  # noqa: S603
    return np.frombuffer(sound, np.float32).reshape(-1, 2).astype(np.float64)


def write(file: str, sound: np.ndarray) -> None:
    # It is the first step, so in a clean clone nobody has made the folder yet
    Path(file).parent.mkdir(parents=True, exist_ok=True)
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
    """A thick string and a pick: the high notes of each note go first, and no two are the same."""
    t = np.arange(int((seconds + 0.05) * RATE)) / RATE
    # Where the pick falls, and how much it pulls the string before letting it go
    pick = chance.normal(0.17, 0.02)
    pulls = 1 + 0.008 * strength * np.exp(-t * 28)
    turns = np.cumsum(pitch(note) * pulls) / RATE
    sound = np.zeros_like(t)
    for h in range(1, int(min(42, 4200 / pitch(note)))):
        touch = abs(np.sin(np.pi * h * pick)) / h**0.8 * chance.uniform(0.75, 1.2)
        bright = np.exp(-t * (1.4 + 0.6 * h / strength))
        stretched = h * np.sqrt(1 + 0.00009 * h * h)
        sound += touch * bright * np.sin(2 * np.pi * (turns * stretched + chance.uniform()))
    # The pick on the metal, and the string that hits the frets when it is played hard
    metal = chance.standard_normal(len(t)) * np.exp(-t * 300) * 0.6
    frets = chance.standard_normal(len(t)) * np.exp(-t * 60) * 0.12 * strength
    ends = np.clip((seconds + 0.02 - t) / 0.03, 0, 1) * np.clip(t / 0.002, 0, 1)
    return (sound + metal + frets) * ends * strength


def in_a_room(sound: np.ndarray) -> np.ndarray:
    """What comes back from the walls of where the band plays, different for each ear."""
    ears = []
    for walls in ((11, 23, 37), (13, 19, 41)):
        ear = sound.copy()
        for index, late in enumerate(walls):
            back = int(late * RATE / 1000)
            ear[back:] += shape(sound, low(1600, 1))[:-back] * 0.22 / (index + 1)
        ears.append(ear)
    return np.stack(ears, axis=1)


def put(track: np.ndarray, sound: np.ndarray, at: float) -> None:
    start = int((LATE + at) * RATE)
    end = min(len(track), start + len(sound))
    if end > start:
        track[start:end] += sound[: end - start]


def hand_of(at: float, *, is_leaving: bool) -> Hand:
    """What is played in a beat, by where it is in the piece."""
    if QUIET <= at < BUILD:
        return MUTED
    # The last bar of each four
    is_turning = (at - VERSE) % 8 >= 6
    if at >= CHORUS:
        return RUN if is_turning else JUMP
    if is_leaving:
        return WALK
    return JUMP if is_turning else GALLOP


def play_bass(size: int) -> np.ndarray:
    strings = np.zeros(size)
    halves = [NOTES[letter] for bar in CHORDS for letter in bar]
    for beat in range(len(halves) // 2):
        at = VERSE + beat * BEAT
        if at >= LAST:
            break
        first, second = halves[beat * 2 : beat * 2 + 2]
        following = halves[beat * 2 + 2]
        climbs = 0.75 + 0.35 * (at - BUILD) / (CHORUS - BUILD) if BUILD <= at < CHORUS else 1
        for quarter, seconds, strength, above in hand_of(at, is_leaving=following != second):
            root = first if quarter < 2 else second
            # Two steps to the next root, from the side where it is
            way = 1 if following > root else -1
            note = following - way * (4 - quarter) if above is None else root + above
            # A hand is not a clock
            when = at + quarter * STEP + chance.normal(0, 0.003)
            put(strings, pluck(note, seconds, strength * climbs * chance.normal(1, 0.05)), when)
    # It ends with everybody, on one note
    put(strings, pluck(NOTES["D"], 2.4, 1.15), LAST)
    return strings


def loudness(sound: np.ndarray) -> float:
    return float(np.sqrt((sound**2).mean()))


def main(source: str, output: str, level: str = "0.7") -> None:
    piece = read(source)
    size = len(piece)
    strings = play_bass(size)
    seconds = np.arange(size) / RATE - LATE

    # Two basses on the same note fight. The one of the band stays under each blow, with its drum
    under = shape(piece, low(125))
    is_playing = (seconds >= VERSE) & (seconds < LAST)
    stays = np.where(is_playing, 0.35 + 0.65 * np.clip((0.2 - seconds % BEAT) / 0.08, 0, 1), 1)
    piece = piece - under + under * stays[:, None]

    # A speaker that is about to break, and the same without breaking
    strings = strings / np.abs(strings).max()
    driven = np.tanh(strings * 6) * 0.75 + strings * 0.25

    def growl(f: np.ndarray) -> np.ndarray:
        # What the speaker of a phone can say of a bass is round here
        middle = 1 + 1.5 * np.exp(-(np.log2(f / 480) ** 2) * 2)
        return high(45, 2)(f) * low(2400, 2)(f) * middle

    bass = shape(driven, growl)
    # It breathes with the drum, and comes back before the next blow
    bass *= 0.6 + 0.4 * np.clip((seconds % BEAT) / 0.12, 0, 1) ** 1.4
    played = np.abs(bass) > 0.001
    bass *= loudness(piece) * float(level) / loudness(bass[played])
    # What goes over the edge bends and does not break
    mixed = piece * 0.95 + in_a_room(bass)
    write(output, np.tanh(mixed) * 0.92)


if __name__ == "__main__":
    main(*sys.argv[1:4])
