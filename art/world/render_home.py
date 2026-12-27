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
world.light((14, 56, 92), power=5.4, warmth=(1, 0.88, 0.7))
world.sky(high=(0.2, 0.38, 0.72), low=(0.95, 0.88, 0.8), power=0.95)
camera = json.loads((Path(__file__).with_name("home-camera.json")).read_text())
world.camera_from_matrices(camera["matrix"], camera["projection"])
world.render(world.BUILD / "home.png", width, width // 2, samples, "AgX - Medium High Contrast")
