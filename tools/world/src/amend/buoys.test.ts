import path from 'node:path';

import { buoysOnMap } from '@bpaz/map-data';
import { type Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { beforeAll, describe, expect, it } from 'vitest';

import { signHeight } from '../../../../apps/web/src/world/domain/life/buoys.ts';
import { emblems } from '../../../../packages/contracts/src/index.ts';
import { addSign, floatBuoys } from './buoys.ts';

const art = path.join(import.meta.dirname, '../../../../art');
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const open = async (file: string) => io.read(path.join(art, file));
const nodesOf = (document: Document) =>
  document
    .getRoot()
    .listNodes()
    .filter((node) => node.getMesh());

describe('the buoys of the articles (WEB-09)', () => {
  let buoys: Document;
  let signs: readonly string[] = [];
  let materials = 0;
  beforeAll(async () => {
    buoys = await open('base/life/buoys.glb');
    addSign(buoys, await open('pieces/drop.glb'));
    signs = nodesOf(buoys).map((node) => node.getName());
    materials = new Set(
      nodesOf(buoys).flatMap(
        (node) =>
          node
            .getMesh()
            ?.listPrimitives()
            .map((primitive) => primitive.getMaterial()) ?? [],
      ),
    ).size;
    await floatBuoys(buoys);
  });

  it('have a sign for everything that an article can be about', () => {
    expect(signs.toSorted()).toEqual(
      ['move_body', ...emblems.map((emblem) => `move_${emblem}`)].toSorted(),
    );
  });

  it('are of one material, so that no picture has to keep their colours', () => {
    expect(materials).toBe(1);
  });

  it('are in the picture where they are in the drawing, each one with its sign on top', () => {
    const afloat = nodesOf(buoys).map((node) => node.getTranslation());
    expect(afloat).toEqual(
      buoysOnMap.flatMap(({ x, z }) => [
        [x, 0, z],
        [x, signHeight, z],
      ]),
    );
  });
});
