"""The coloured world of the home page, from exactly the same camera as its drawing.

Usage: blender --background --python art/world/render_home.py -- <width> <samples>
       blender --background --python art/world/render_home.py -- close-ups <pixels> <samples>

The second one takes the same picture again, but only around what the texts talk about, and with
much more detail. `tools/pictures/list-close-ups.ts` says which squares,
and where the cows and the neighbours are: they move, so they are not in any piece.
"""

import json
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent))
import scene as world

LOOK = "AgX - Medium High Contrast"
*close_ups, width, samples = sys.argv[sys.argv.index("--") + 1 :]
width, samples = int(width), int(samples)

plan = json.loads((world.BUILD / "close-ups.json").read_text())
world.start()
world.bring_pieces(without=("borja",))
world.bring_herd(plan["herd"])
world.bring_neighbours(plan["wheel"], plan["mars"])
# In this picture it does not rain
world.bring_somebody("borja", plan["borja"], without=("move_coat", "move_sleeve", "move_cuff"))
world.bring_somebody("copita", plan["copita"])
world.bring_somebody("sums", plan["sums"])
world.bring_somebody("milker", plan["milker"])
world.paint(night=False)
world.sea()
world.light((14, 56, 92), power=5.4, warmth=(1, 0.88, 0.7))
world.sky(high=(0.2, 0.38, 0.72), low=(0.95, 0.88, 0.8), power=0.95)
camera = json.loads((Path(__file__).with_name("home-camera.json")).read_text())
world.camera_from_matrices(camera["matrix"], camera["projection"])

if not close_ups:
    world.render(world.BUILD / "home.png", width, round(width / camera["aspect"]), samples, LOOK)
else:
    across, down = plan["sheet"]
    for square in plan["squares"]:
        x, y, side = square["x"], square["y"], square["side"]
        world.crop(x / across, (x + side) / across, y / down, (y + side) / down)
        density = width / side
        output = world.BUILD / "close-ups" / f"{square['id']}.png"
        world.render(output, round(across * density), round(down * density), samples, LOOK)
