"""The coloured world of the home page, from exactly the same camera as its drawing.

Usage: blender --background --python art/world/render_home.py -- <width> <samples>
       blender --background --python art/world/render_home.py -- close-ups <pixels> <samples>
       blender --background --python art/world/render_home.py -- tiles <pixels> <samples>

The other two take the same picture again, in parts and with much more detail: around what the
texts talk about, and the whole country for the screens that are better than the first picture.
`<pixels>` is how wide each part is. `tools/pictures/list-close-ups.ts` says which ones, and where
the cows and the neighbours are: they move, so they are not in any piece. A part that is already
there is not taken again, so it can be stopped and go on later: delete the old ones first. When only
somebody has changed, delete the ones where they are seen.
"""

import json
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).parent))
import scene as world

LOOK = "AgX - Medium High Contrast"
*parts, width, samples = sys.argv[sys.argv.index("--") + 1 :]
width, samples = int(width), int(samples)

world.needs(
    (world.PIECES / "ground.glb", "Run `mise run world:light` first."),
    (world.COAST, "Run `mise run world:light` first."),
    (world.FAR_LAND, "Run `mise run world:amend` first."),
    (world.FROM_ABOVE, "Run `mise run world:ground` first, with `pnpm dev` in another terminal."),
)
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

if not parts:
    world.render(world.BUILD / "home.png", width, round(width / camera["aspect"]), samples, LOOK)
else:
    across, down = plan["sheet"]
    [kind] = parts
    for part in plan[kind]:
        output = world.BUILD / kind / f"{part['id']}.png"
        if output.exists():
            continue
        x, y = part["x"], part["y"]
        world.crop(x / across, (x + part["width"]) / across, y / down, (y + part["height"]) / down)
        density = width / part["width"]
        world.render(output, round(across * density), round(down * density), samples, LOOK)
