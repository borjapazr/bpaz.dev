"""The cows of the meadows: a blonde one of the country, and a black and white one for milk.

Each one is sculpted with its head up. The website puts them on the map, bends their necks and makes
them look: see `apps/web/src/world/scene/life/herd.ts`.

Usage: blender --background --python art/pieces/herd.py
"""

import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parents[1]))
from lib.living import blonde, cow, patched
from lib.piece import export, new_scene

new_scene()
export("herd", [cow("move_cow-blonde", blonde), cow("move_cow-patched", patched(5))])
