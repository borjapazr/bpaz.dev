/** Tells Blender which squares of the sheet deserve a picture of their own. */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { sheet, sheets } from '../../apps/web/src/blueprint/domain/sheet.ts';
import { closeUps, frameOf, spotOf } from '../../apps/web/src/blueprint/domain/spots.ts';

const build = path.join(import.meta.dirname, '../../art/build');
const squares = closeUps.flatMap((id) => {
  const spot = spotOf(id);
  return spot ? [{ id, ...frameOf(spot) }] : [];
});
await mkdir(build, { recursive: true });
await writeFile(
  path.join(build, 'close-ups.json'),
  JSON.stringify({ sheet: [sheets.east.to, sheet.height], squares }, null, 2),
);
console.log(`${squares.length} close-ups to take`);
