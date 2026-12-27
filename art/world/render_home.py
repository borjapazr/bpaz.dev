"""The coloured world of the home page, from exactly the same camera as its drawing.

Usage: blender --background --python art/world/render_home.py -- <width> <samples>
"""

import json
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent))
import scene as world

width, samples = (int(value) for value in sys.argv[sys.argv.index("--") + 1 :])

world.start()
world.bring_pieces()
world.paint(night=False)
world.sea()
world.light((70, 96, 74), power=4.2, warmth=(1, 0.93, 0.8))
world.sky(high=(0.16, 0.36, 0.74), low=(0.72, 0.84, 0.95), power=0.9)
camera = json.loads((Path(__file__).with_name("home-camera.json")).read_text())
world.camera_from_matrices(camera["matrix"], camera["projection"])
world.render(world.BUILD / "home.png", width, width // 2, samples, "AgX - Medium High Contrast")
