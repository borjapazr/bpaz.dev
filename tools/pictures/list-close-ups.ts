/** Tells Blender which parts of the sheet have a picture of their own, and where the cows are. */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { sheet, sheets } from '../../apps/web/src/blueprint/domain/sheet.ts';
import { closeUps, frameOf, spotOf } from '../../apps/web/src/blueprint/domain/spots.ts';
import { tiles } from '../../apps/web/src/blueprint/domain/tiles.ts';
import { borjaPlace } from '../../apps/web/src/world/domain/life/brothers.ts';
import { sitting, turnsOf } from '../../apps/web/src/world/domain/life/dog.ts';
import { tall } from '../../apps/web/src/world/domain/life/game.ts';
import { herd } from '../../apps/web/src/world/domain/life/herd.ts';
import { milkerPlace } from '../../apps/web/src/world/domain/life/milker.ts';
import { marsPlace, marsTall, wheel } from '../../apps/web/src/world/domain/life/neighbours.ts';
import { benchPlace, sitterTall } from '../../apps/web/src/world/domain/life/sums.ts';

const build = path.join(import.meta.dirname, '../../art/build');
const squares = closeUps.flatMap((id) => {
  const spot = spotOf(id);
  if (!spot) return [];
  const { x, y, side } = frameOf(spot);
  return [{ id: spot.picture, x, y, width: side, height: side }];
});
/** Sitting next to him, and looking at whoever looks at the picture. */
const looks: Readonly<Record<string, number>> = { neck: 0.2, head: 0.25 };
const pose = Object.fromEntries(
  Array.from(turnsOf(sitting), ([bone, turn]) => [`move_${bone}`, [turn, looks[bone] ?? 0, 0]]),
);
await mkdir(build, { recursive: true });
await writeFile(
  path.join(build, 'close-ups.json'),
  JSON.stringify(
    {
      sheet: [sheets.east.to, sheet.height],
      'close-ups': squares,
      tiles,
      herd,
      wheel,
      mars: { ...marsPlace, tall: marsTall },
      borja: { ...borjaPlace, tall: tall.borja },
      sums: { ...benchPlace, tall: sitterTall },
      milker: { ...milkerPlace, tall: milkerPlace.size },
      // Next to him, as when she comes back
      copita: { x: 37.3, y: 4.62, z: 0.95, turn: -0.4, tall: 0.86, pose },
    },
    null,
    2,
  ),
);
console.log(`${squares.length} close-ups and ${tiles.length} tiles to take`);
