"""The score of the trailer, made with numbers: there is no licence to clear.

A muiñeira, 6/8 at 120. A beat is half a second, like in `shots.ts`, so every cut is on one, and
each beat has three steps. The tune is ours.

It needs numpy, and Blender brings it:
"$BLENDER" --background --factory-startup --python tools/film/score.py -- to.wav
"""

import sys
import wave
from pathlib import Path

import numpy as np
from numpy.typing import NDArray

Sound = NDArray[np.float64]

RATE = 48_000
SECONDS = 60.0
BEAT = 0.5
STEP = BEAT / 3
BAR = 4 * BEAT
#: The lighthouse lights up, and the music with it
LIGHT = 12.0
#: Somebody asks Jen, and everything stops to listen
JEN = 32.0
NIGHT = 37.0
PARTY = 40.0
END = 54.0

chance = np.random.default_rng(7)


def ramp(seconds: float) -> Sound:
    return np.arange(int(RATE * seconds)) / RATE


def pitch(note: float) -> float:
    return 440 * 2 ** ((note - 69) / 12)


def band(sound: Sound, low: float, high: float) -> Sound:
    """Keeps what is around the middle of two frequencies, with soft sides."""
    spectrum = np.fft.rfft(sound)
    frequencies = np.maximum(np.fft.rfftfreq(len(sound), 1 / RATE), 1)
    away = np.log(frequencies / np.sqrt(low * high)) / np.log(high / low)
    return np.fft.irfft(spectrum * np.exp(-((away * 1.6) ** 2)), len(sound))


def noise(seconds: float, low: float, high: float) -> Sound:
    sound = band(chance.standard_normal(int(RATE * seconds)), low, high)
    return sound / np.abs(sound).max()


class Desk:
    """Two channels, and a second pair for what goes to the room."""

    def __init__(self) -> None:
        shape = (2, int(RATE * SECONDS))
        self.dry = np.zeros(shape)
        self.room = np.zeros(shape)

    def put(
        self, sound: Sound, at: float, gain: float, pan: float = 0.0, room: float = 0.3
    ) -> None:
        start = max(0, int(at * RATE))
        sound = sound[: self.dry.shape[1] - start] * gain
        sides = np.sqrt([[(1 - pan) / 2], [(1 + pan) / 2]])
        span = slice(start, start + len(sound))
        self.dry[:, span] += sides * sound
        self.room[:, span] += sides * sound * room

    def duck(self, at: float, depth: float, seconds: float) -> None:
        """Makes room for a beat."""
        start = int(at * RATE)
        dip = 1 - depth * np.exp(-ramp(seconds) / (seconds / 4))
        span = slice(start, min(start + len(dip), self.dry.shape[1]))
        self.dry[:, span] *= dip[: span.stop - span.start]

    def mix(self) -> Sound:
        """Everything, with the echo of a stone hall: noise that fades, faster the higher it is."""
        time = ramp(2.6)
        sides = []
        for side in range(2):
            tail = band(chance.standard_normal(len(time)), 350, 5000) * np.exp(-time * 2.6)
            tail[: int(0.012 * RATE)] = 0
            tail /= np.sqrt((tail**2).sum())
            size = self.room.shape[1] + len(tail)
            echo = np.fft.irfft(np.fft.rfft(self.room[side], size) * np.fft.rfft(tail, size), size)
            sides.append(self.dry[side] + echo[: self.dry.shape[1]])
        return np.stack(sides)


# --- Instruments ------------------------------------------------------------------------------


def pad(note: float, seconds: float) -> Sound:
    time = ramp(seconds)
    voices = [
        np.sin(2 * np.pi * pitch(note) * k * (1 + detune) * time + phase) / k**1.6
        for k in range(1, 7)
        for detune, phase in ((-0.0023, 0.0), (0.0, 2.0), (0.0021, 1.0))
    ]
    rise = np.minimum(1, time / 0.5) * np.minimum(1, (seconds - time) / 0.7)
    return np.sum(voices, axis=0) * np.sin(rise * np.pi / 2) ** 2 * 0.12


def harp(note: float, seconds: float = 1.6) -> Sound:
    time = ramp(seconds)
    stiff = 0.0004
    partials = [
        np.sin(2 * np.pi * pitch(note) * k * np.sqrt(1 + stiff * k * k) * time)
        * np.exp(-time * (2.2 + 1.3 * k))
        / k**1.1
        for k in range(1, 10)
    ]
    finger = np.exp(-time * 240) * chance.standard_normal(len(time)) * 0.05
    return (np.sum(partials, axis=0) * np.minimum(1, time / 0.002) + finger) * 0.5


def whistle(note: float, seconds: float, before: float) -> Sound:
    """A flute that slides a little from the note before, and trembles when it stays."""
    time = ramp(seconds + 0.08)
    slide = (before - note) * np.exp(-time * 70)
    tremble = 0.09 * np.sin(2 * np.pi * 5.4 * time) * np.clip((time - 0.18) * 5, 0, 1)
    phase = 2 * np.pi * np.cumsum(pitch(0) * 2 ** ((note + slide + tremble) / 12)) / RATE
    tone = np.sin(phase) + 0.28 * np.sin(2 * phase) + 0.12 * np.sin(3 * phase)
    air = band(chance.standard_normal(len(time)), pitch(note), pitch(note) * 3)
    shape = np.minimum(1, time / 0.025) * np.minimum(1, (time[-1] - time) / 0.07)
    return (tone + air / np.abs(air).max() * 0.14) * shape * 0.42


def bass(note: float, seconds: float) -> Sound:
    time = ramp(seconds)
    tone = [np.sin(2 * np.pi * pitch(note) * k * time) / k**1.8 for k in (1, 2, 3, 4)]
    return np.sum(tone, axis=0) * np.minimum(1, time / 0.006) * np.exp(-time * 2.6) * 0.8


def drum(low: float = 46, seconds: float = 0.42) -> Sound:
    time = ramp(seconds)
    fall = low * time + 2.4 * (1 - np.exp(-time * 34))
    skin = band(chance.standard_normal(len(time)), 700, 2600) * np.exp(-time * 90)
    return np.sin(2 * np.pi * fall) * np.exp(-time * 9) + skin / np.abs(skin).max() * 0.12


def jingles(seconds: float = 0.11) -> Sound:
    """The pandeireta: many small plates, all at once and none in tune."""
    time = ramp(seconds)
    plates = [np.sin(2 * np.pi * f * time) for f in chance.uniform(5200, 12_500, 14)]
    hiss = noise(seconds, 5000, 13_000)
    return (np.mean(plates, axis=0) + hiss * 0.6) * np.exp(-time * 38) * np.minimum(1, time / 0.002)


def bell(notes: tuple[float, ...], seconds: float = 5.0) -> Sound:
    time = ramp(seconds)
    return np.sum(
        [
            np.sin(2 * np.pi * pitch(note) * time + index) * np.exp(-time * (0.8 + 0.3 * index))
            for index, note in enumerate(notes)
        ],
        axis=0,
    ) * np.minimum(1, time / 0.006)


def boom() -> Sound:
    time = ramp(3.2)
    ground = np.sin(2 * np.pi * (34 * time + 3 * (1 - np.exp(-time * 12)))) * np.exp(-time * 1.8)
    return ground + noise(3.2, 60, 700) * np.exp(-time * 3.4) * 0.5


def rise(seconds: float) -> Sound:
    share = ramp(seconds) / seconds
    return noise(seconds, 500, 7000) * share**3 * np.minimum(1, (1 - share) * 40)


# --- The tune ---------------------------------------------------------------------------------

#: The notes of each chord, from low to high, and its bass
CHORDS = {
    "D": ((50, 57, 62, 66, 69), 38),
    "C": ((48, 55, 60, 64, 67), 36),
    "G": ((47, 55, 59, 62, 67), 43),
    "A": ((49, 57, 61, 64, 69), 45),
    "Bm": ((47, 54, 59, 62, 66), 35),
}
#: Which chord each bar has. A bar is two seconds
HARMONY = [
    *("D", "D", "G", "G", "A", "A"),
    *("D", "C", "G", "D", "D", "C", "G", "A", "G", "A"),
    *("Bm", "G", "G", "A"),
    *("D", "C", "G", "D", "Bm", "G", "A"),
    *("D", "D", "D"),
]

#: Bars of the tune: when each note comes, in steps, how long it stays and which one it is
Line = tuple[tuple[int, int, int], ...]
PHRASES: dict[str, Line] = {
    "D": (
        (0, 2, 74), (2, 1, 78), (3, 2, 81), (5, 1, 78),
        (6, 1, 79), (7, 1, 78), (8, 1, 76), (9, 3, 78),
    ),
    "C": (
        (0, 2, 76), (2, 1, 79), (3, 2, 84), (5, 1, 79),
        (6, 1, 81), (7, 1, 79), (8, 1, 76), (9, 3, 79),
    ),
    "G": (
        (0, 2, 83), (2, 1, 81), (3, 2, 79), (5, 1, 81),
        (6, 1, 79), (7, 1, 81), (8, 1, 83), (9, 3, 86),
    ),
    "D'": ((0, 2, 81), (2, 1, 79), (3, 2, 78), (5, 1, 76), (6, 5, 74)),
    "A": ((0, 2, 76), (2, 1, 78), (3, 2, 81), (5, 1, 83), (6, 3, 85), (9, 3, 81)),
    "Bm": (
        (0, 2, 78), (2, 1, 83), (3, 2, 86), (5, 1, 83),
        (6, 1, 81), (7, 1, 79), (8, 1, 78), (9, 3, 78),
    ),
    "G'": ((0, 2, 79), (2, 1, 83), (3, 3, 86), (6, 1, 83), (7, 1, 81), (8, 1, 79), (9, 3, 83)),
    "A'": ((0, 3, 81), (3, 3, 85), (6, 6, 88)),
}  # fmt: skip
TUNE = {
    6: "D", 7: "C", 8: "G", 9: "D'", 10: "D", 11: "C", 12: "G", 13: "A",
    20: "D", 21: "C", 22: "G", 23: "D'", 24: "Bm", 25: "G'", 26: "A'",
}  # fmt: skip


def play_harmony(desk: Desk) -> None:
    for bar, name in enumerate(HARMONY):
        notes, _ = CHORDS[name]
        at = bar * BAR
        for index, note in enumerate(notes):
            desk.put(pad(note, BAR + 0.7), at, 0.17, (index - 2) * 0.35, 0.35)


def play_harp(desk: Desk) -> None:
    """The way the chord is opened: sparse while the page is drawn, and a stream after the light."""
    order = (0, 2, 4, 3, 2, 4, 1, 3, 4, 3, 2, 4)
    for step in range(int(END / STEP)):
        at = step * STEP
        notes, _ = CHORDS[HARMONY[int(at / BAR + 1e-6)]]
        place = step % 12
        if at < 5.5 and place not in (0, 3, 5, 8):
            continue
        if JEN <= at < NIGHT and place % 3 == 1:
            continue
        note = notes[order[place]] + 12
        full = LIGHT <= at < JEN or at >= PARTY
        gain = (0.2 if full else 0.3) * (1.35 if place % 3 == 0 else 1)
        desk.put(harp(note), at, gain, 0.55 * np.sin(step * 0.9), 0.45)


def play_tune(desk: Desk) -> None:
    before = 74.0
    for bar, name in TUNE.items():
        at = bar * BAR
        is_party = at >= PARTY
        for step, length, note in PHRASES[name]:
            when = at + step * STEP
            desk.put(
                whistle(note, length * STEP, before),
                when,
                0.3 if is_party else 0.24,
                0.12,
                0.6,
            )
            desk.put(harp(note, 1.2), when, 0.4, -0.18, 0.4)
            if is_party:
                desk.put(harp(note + 12, 0.9), when, 0.14, -0.4, 0.5)
            before = float(note)


def play_ground(desk: Desk) -> None:
    """Drum, bass and pandeireta. Everything else steps back when the drum speaks."""
    for beat in range(int(LIGHT / BEAT), int(END / BEAT)):
        at = beat * BEAT
        if JEN <= at < PARTY:
            continue
        is_sea = 28 <= at < JEN
        _, low = CHORDS[HARMONY[int(at / BAR + 1e-6)]]
        if not is_sea or beat % 2 == 0:
            desk.duck(at, 0.32, 0.4)
            desk.put(drum(), at, 0.7, room=0.12)
        desk.put(bass(low, 0.46), at, 0.36, room=0.05)
        desk.put(bass(low + 12, 0.18), at + 2 * STEP, 0.2, room=0.05)
        if is_sea:
            continue
        for step, gain in ((0, 0.1), (1, 0.05), (2, 0.085)):
            accent = 1.7 if beat % 2 == 1 and step == 0 else 1
            desk.put(jingles(), at + step * STEP, gain * accent, 0.4, 0.25)
        if at >= PARTY and beat % 4 == 3:
            desk.put(drum(88, 0.24), at + 2 * STEP, 0.4, -0.3, 0.3)


# --- What is seen, heard ----------------------------------------------------------------------


def draw_and_build(desk: Desk) -> None:
    for stroke in range(26):
        seconds = float(chance.uniform(0.08, 0.26))
        pencil = noise(seconds, 2200, 6500) * np.sin(np.pi * ramp(seconds) / seconds) ** 0.7
        desk.put(pencil, 0.15 + stroke * 0.105, 0.05, float(chance.uniform(-0.2, 0.8)), 0.15)
    # Somebody presses the button
    desk.put(harp(86, 0.4), 5.5, 0.3, -0.6, 0.6)
    # A drop of sound for each piece that the agents leave in its place
    for piece in range(30):
        time = ramp(0.2)
        tone = np.sin(2 * np.pi * pitch((74, 78, 81, 86, 90)[piece * 3 % 5]) * time)
        wood = tone * np.exp(-time * 30) * np.minimum(1, time / 0.001)
        desk.put(wood, 6 + STEP * (piece + 3), 0.1, float(chance.uniform(-0.8, 0.8)), 0.5)
    desk.put(rise(3.5), LIGHT - 3.5, 0.3, room=0.4)


def light_the_lamp(desk: Desk) -> None:
    desk.put(boom(), LIGHT, 0.8, room=0.35)
    desk.put(bell((74, 81, 86, 90)), LIGHT, 0.16, room=0.7)
    desk.put(boom(), END, 0.55, room=0.35)
    desk.put(bell((62, 74, 81, 86, 90)), END, 0.13, room=0.7)
    desk.put(bell((74, 81, 88, 93)), END + 2.5, 0.09, room=0.8)
    for index, note in enumerate((62, 66, 69, 74, 78, 81, 86, 90)):
        desk.put(harp(note, 2.6), END + 0.5 + index * STEP, 0.3, (index - 4) * 0.15, 0.7)


def move_things(desk: Desk) -> None:
    for push in (25.6, 26.0, 26.4):
        fall = drum(38, 0.9) + noise(0.9, 90, 900) * np.exp(-ramp(0.9) * 6) * 0.7
        desk.put(fall, push + 0.75, 0.4, 0.2, 0.4)
    for key in range(21):
        desk.put(noise(0.02, 1500, 5000), JEN + 0.25 + key / 19, 0.09, -0.35, 0.15)
    desk.put(harp(81, 0.7), JEN + 1.5, 0.3, -0.2, 0.6)
    for index, note in enumerate((78, 83, 86)):
        desk.put(harp(note), JEN + 2.8 + index * STEP, 0.26, 0.2, 0.6)
    desk.put(rise(3), PARTY - 3, 0.28, room=0.4)
    # The tractor reaches eighty eight
    time = ramp(3.2)
    fire = noise(3.2, 120, 1600) * np.exp(-time * 1.5) * np.minimum(1, time / 0.05)
    desk.put(fire, 45.5, 0.3, 0.3, 0.3)
    # And the bell of a bike, twice
    for ring in (0, 2 * STEP):
        desk.put(bell((96, 103), 0.9) * np.exp(-ramp(0.9) * 5), 49.2 + ring, 0.1, 0.5, 0.6)


def bring_the_sea(desk: Desk) -> None:
    time = ramp(SECONDS)
    tide = np.interp(
        time,
        [0, 11.5, 12.5, 14, 16, 27.5, 29, 31.5, 33, 48.5, 50, 53, 55, 58, SECONDS],
        [0.1, 0.1, 1, 0.9, 0.3, 0.25, 1, 0.9, 0.15, 0.1, 0.45, 0.5, 1, 1, 0.8],
    )
    for side, phase in enumerate((0.0, 1.7)):
        waves = noise(SECONDS, 180, 1500) * (0.45 + 0.55 * np.sin(np.pi * time / 6.4 + phase) ** 2)
        desk.dry[side] += waves * tide * 0.15


#: How loud everything is, by seconds. Just before the two great moments there is a breath
LOUDNESS = (
    *((0, 0), (0.12, 0), (0.7, 0.9), (5.5, 1.0), (11.4, 1.35), (11.75, 0.4), (11.99, 0.2)),
    *((12, 1), (28, 1), (31.8, 1), (32.2, 1), (37, 1), (39.4, 1.35), (39.75, 0.4)),
    *((39.99, 0.2), (40, 1.05), (53.9, 1.05), (54.5, 1.1), (58, 1), (59.95, 0)),
)


def compose() -> Sound:
    desk = Desk()
    play_harmony(desk)
    play_harp(desk)
    # Who comes after this makes everything before it step back
    play_ground(desk)
    play_tune(desk)
    draw_and_build(desk)
    light_the_lamp(desk)
    move_things(desk)
    bring_the_sea(desk)
    mixed = desk.mix()
    time = ramp(SECONDS)
    mixed *= np.interp(time, *zip(*LOUDNESS, strict=True))
    return np.tanh(mixed / np.percentile(np.abs(mixed), 99.9) * 1.1) * 0.8


def main() -> None:
    to = Path(sys.argv[-1])
    to.parent.mkdir(parents=True, exist_ok=True)
    samples = (compose().T * 32_767).astype("<i2")
    with wave.open(str(to), "wb") as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes(samples.tobytes())


if __name__ == "__main__":
    main()
