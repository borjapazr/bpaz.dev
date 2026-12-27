"""The stable: bare blocks, old sheets on top and a sliding gate that is never shut."""

import itertools
import math

from lib.frades.walls import BLOCK, lantern
from lib.homestead import FIBRE, SHEET, put, ribbed_roof
from lib.works import Works, ink

STRAW = ink("#c9a957")


def _stable_walls(w: Works, x: float, z: float, eaves: float, rise: float) -> None:
    block = (0.4, 0.2)
    for start, end in (((x, z), (x, -z)), ((x, -z), (-x, -z)), ((-x, -z), (-x, z))):
        w.masonry(start, end, -0.4, eaves, BLOCK, block, 0.55)
    # The front, round the way in: from the left end to the gate, over it, and the rest
    door_left, door_right, door_top = -1.55, -0.02, 1.24
    w.masonry((-x, z), (door_left, z), -0.4, door_top, BLOCK, block, 0.55)
    w.masonry((door_right, z), (x, z), -0.4, door_top, BLOCK, block, 0.55)
    w.masonry((-x, z), (x, z), door_top, eaves, BLOCK, block, 0.55)
    for side in (-1, 1):
        w.face(
            [
                (-side * x, eaves, side * (z - 0.005)),
                (side * x, eaves, side * (z - 0.005)),
                (0, eaves + rise, side * (z - 0.005)),
            ],
            tuple(v * 0.93 for v in BLOCK),
        )


def _straw(w: Works, x: float, z: float, eaves: float) -> None:
    """Inside there is straw, and it is dark at the back."""
    w.face([(-x, 0.03, z), (x, 0.03, z), (x, 0.03, z - 2.2), (-x, 0.03, z - 2.2)], ink("#8d7443"))
    w.face(
        [(-x, 0, z - 2.2), (x, 0, z - 2.2), (x, eaves, z - 2.2), (-x, eaves, z - 2.2)],
        ink("#1b1712"),
    )
    for side, face in ((-1.7, 1), (0.13, -1)):
        w.face(
            [
                (side, 0, z - 0.02 if face > 0 else z - 2.2),
                (side, 0, z - 2.2 if face > 0 else z - 0.02),
                (side, eaves, z - 2.2 if face > 0 else z - 0.02),
                (side, eaves, z - 0.02 if face > 0 else z - 2.2),
            ],
            ink("#4d463b"),
        )
    for _straw in range(46):
        a = w.random.uniform(0, math.tau)
        w.box(
            (w.random.uniform(-1.5, 0), 0.045, z - w.random.uniform(0.0, 1.9)),
            (0.17, 0.012, 0.02),
            w.uneven(STRAW, 0.25),
            a,
        )


def sheet_leaf(
    w: Works,
    place: tuple[float, float, float],
    size: tuple[float, float],
    colour,
    turn: float = 0,
) -> None:
    """A door of corrugated sheet with its three bars. `place` is the middle of its foot."""
    (x, y, z), (wide, tall) = place, size
    leaf, folds = Works(33), round(wide / 0.08)
    for fold in range(folds):
        shade = w.uneven(colour, 0.05)
        leaf.box(
            ((fold + 0.5) * wide / folds - wide / 2, tall / 2, 0.008 * (fold % 2)),
            (wide / folds + 0.002, tall, 0.02),
            tuple(v * (0.9 if fold % 2 else 1) for v in shade),
        )
    for up in (0.08, tall / 2, tall - 0.06):
        leaf.box((0, up, 0.03), (wide, 0.035, 0.018), ink("#6b757c"))
    put(w, leaf, (x, y, z), turn)


def _gate(w: Works, z: float) -> None:
    """Two leaves of sheet hanging from their rail."""
    sheet_leaf(w, (-1.94, 0.02, z + 0.09), (0.72, 1.2), ink("#8fa0ad"))
    sheet_leaf(w, (-1.2, 0.02, z + 0.045), (0.72, 1.2), SHEET)
    w.box((-1.15, 1.3, z + 0.07), (2.55, 0.05, 0.05), ink("#6b757c"))


def _milk_room(w: Works, z: float) -> None:
    """The room of the milk tank, white, with the grille of its cooler."""
    tx, tz, tw, td, th = 1.22, z + 0.52, 1.6, 1.04, 1.08
    w.box((tx, th / 2 - 0.15, tz), (tw, th + 0.3, td), ink("#dfe5e7"))
    for seam in (-0.4, 0.0, 0.4):
        w.box((tx + seam, th / 2, tz + td / 2), (0.012, th, 0.012), ink("#b4bdc1"))
    for step in range(12):
        w.box(
            (tx - tw / 2 - 0.1 + step * (tw + 0.2) / 11, th + 0.09, tz + 0.05),
            (0.168, 0.03, td + 0.3),
            tuple(v * (0.88 if step % 2 else 1) for v in w.uneven(FIBRE, 0.06)),
            tilt=0.13,
        )
    w.box((tx + 0.1, 0.42, tz + td / 2 + 0.05), (0.76, 0.46, 0.12), ink("#c6cdd0"))
    for bar in range(9):
        w.box(
            (tx + 0.1, 0.25 + bar * 0.042, tz + td / 2 + 0.115),
            (0.64, 0.02, 0.02),
            ink("#22262a"),
            tilt=0.5,
        )


def stable() -> tuple[Works, Works]:
    w, glow = Works(31), Works(32)
    wide, deep, eaves, rise = 4.9, 5.4, 1.45, 0.64
    x, z = wide / 2, deep / 2
    _stable_walls(w, x, z, eaves, rise)
    _straw(w, x, z, eaves)
    ribbed_roof(w, wide, deep, eaves, rise, (FIBRE, ink("#b08a80")), 0.2)
    for beam in range(8):
        at = -x + 0.3 + beam * (wide - 0.6) / 7
        w.box(
            (at, eaves + rise - abs(at) * rise / x - 0.03, z + 0.08),
            (0.055, 0.1, 0.2),
            ink("#5b4a3a"),
        )
    _gate(w, z)
    _milk_room(w, z)
    lantern(w, glow, -0.78, eaves + 0.12, z + 0.2)
    # What is left of the yellow hose: the other end is wherever somebody had it
    hose = [
        (2.24, 0.45, z + 0.98),
        (2.26, 0.05, z + 1.12),
        (1.9, 0.03, z + 1.3),
        (1.5, 0.03, z + 1.18),
        (1.2, 0.03, z + 1.3),
        (0.75, 0.03, z + 1.24),
        (0.3, 0.03, z + 1.32),
    ]
    for one, other in itertools.pairwise(hose):
        w.beam(one, other, 0.032, 0.032, ink("#e8c22a"))
    return w, glow
