import type { Group, Material } from 'three';

import { type Layer, type LayerFile, layersToStart, ownLayer } from '../../layers.ts';
import type { Entrance } from '../entrance.ts';
import type { NightLights } from '../materials/night-lights.ts';
import type { OpenScene } from '../open-scene.ts';
import { nextTurn } from '../turns.ts';
import { bringLayers } from './bring-layers.ts';
import type { Landing } from './landing.ts';
import { loadOrSkip, loadOwnLayer } from './load-layer.ts';
import type { Many } from './many.ts';
import { closePictures, layDown } from './picture.ts';
import type { Relief } from './relief.ts';
import type { TwoVersions } from './two-versions.ts';

interface Options extends Pick<OpenScene, 'renderer' | 'scene' | 'camera'> {
  readonly water: Material;
  readonly isBuilding: boolean;
  readonly isInHand: boolean;
  readonly isLight: boolean;
  readonly calm: boolean;
  readonly many: Pick<Many, 'add'>;
  readonly relief: Pick<Relief, 'ground' | 'tops' | 'measure'>;
  readonly versions: Pick<TwoVersions, 'put'>;
  readonly nightLights: Pick<NightLights, 'dress'>;
  readonly landing: Pick<Landing, 'add'>;
  readonly entrance: () => Entrance | null;
  readonly isNight: () => boolean;
  /** Everybody waits for all of them, behind the drawing: then more of them can travel at once. */
  readonly isGathering: () => boolean;
  readonly isOver: () => boolean;
  /** Somebody who comes with the land and is not of it. True when there is nothing else to be done with them. */
  readonly onResident: (file: LayerFile, group: Group) => boolean;
  /** A piece of the land is in its place. */
  readonly onPlaced: (file: LayerFile, group: Group) => void;
  /** There is something new to be seen, and it does not know yet how much light there is. */
  readonly onNews: () => void;
  readonly onProgress: (percent: number) => void;
  /** With what is here somebody can begin to look round. */
  readonly onEnough: () => void;
  readonly onAllHere: () => void;
}

export interface Arrival {
  /** With these on the map, somebody can begin to look round. */
  readonly isEnough: boolean;
  readonly isAllHere: boolean;
  /** Layers where somebody lives. */
  readonly homes: { readonly vines: Group | null; readonly turbines: Group | null };
  readonly has: (file: LayerFile) => boolean;
  /** What is only there by day, or by night. */
  showByHour(): void;
  /** A piece with all its faces, for when somebody is near. */
  readonly bringWhole: (layer: Layer) => Promise<Group | null>;
  /** All the land, in its order. False when there is no ground: without it there is no world. */
  bring(): Promise<boolean>;
}

/** What does not move by itself has its place worked out once. */
const standStill = (group: Group): void => {
  group.traverse((object) => {
    object.matrixAutoUpdate = false;
  });
};
/** What nobody treads on, and nobody can be hidden behind. */
const isFlat = new Set<LayerFile>(['beyond', 'grass', 'rivers']);

/** Brings the land, piece by piece, and puts each one in its place with everything ready to be drawn. */
export function createArrival({
  renderer,
  scene,
  camera,
  water,
  isBuilding,
  isInHand,
  isLight,
  calm,
  many,
  relief,
  versions,
  nightLights,
  landing,
  entrance,
  isNight,
  isGathering,
  isOver,
  onResident,
  onPlaced,
  onNews,
  onProgress,
  onEnough,
  onAllHere,
}: Options): Arrival {
  const arrived = new Set<LayerFile>();
  const timed: { readonly group: Group; readonly only: Layer['only'] }[] = [];
  let isAllHere = false;
  let vines: Group | null = null;
  let turbines: Group | null = null;

  /** Its shaders are made and its pictures go to the card before anybody sees it. */
  async function getReady(group: Group): Promise<void> {
    await Promise.all([
      renderer.compileAsync(group, camera, scene),
      layDown(renderer, group, isOver),
      nightLights.dress(group),
    ]);
  }

  function settle(piece: Group, layer: Layer): void {
    const { file, arrives, only, far } = layer;
    const group = far === undefined ? piece : versions.put(layer, piece);
    group.name = file;
    if (onResident(file, group)) {
      onNews();
      return;
    }
    if (only && file !== 'lp45') timed.push({ group, only });
    standStill(group);
    if (arrives === 'from-above' && !calm && !entrance()) landing.add(group);
    scene.add(group);
    many.add(group);
    if (file === 'ground') relief.measure(group, relief.ground);
    if (file === 'antenna') turbines = group;
    if (file === 'nature') vines = group;
    if (!isFlat.has(file)) relief.measure(group, relief.tops);
    onPlaced(file, group);
    onNews();
  }

  return {
    get isEnough() {
      return arrived.size >= layersToStart;
    },
    get isAllHere() {
      return isAllHere;
    },
    get homes() {
      return { vines, turbines };
    },
    has: (file) => arrived.has(file),
    showByHour() {
      for (const { group, only } of timed) group.visible = (only === 'night') === isNight();
    },
    // It arrives with its shaders made, so that nobody notices
    async bringWhole(layer) {
      const group = await loadOrSkip(layer, { water, isBuilding: false, isInHand, isLight });
      if (!group) return null;
      group.visible = false;
      group.name = `${layer.file}-whole`;
      standStill(group);
      if (!isOver()) await getReady(group);
      if (isOver()) {
        closePictures(group);
        return null;
      }
      many.add(group);
      onNews();
      return group;
    },
    async bring() {
      const isWorld = await bringLayers({
        isGathering,
        load: (layer, onPart) =>
          loadOrSkip(layer, { water, isBuilding, fromAfar: true, isInHand, isLight, onPart }),
        async prepare(group, { file }) {
          await getReady(group);
          // It comes from the turn of a drawing, which has already had enough
          await nextTurn();
          // These ones are not of the map: they walk on it
          if (!isOver() && file !== 'copita' && file !== 'borja') await entrance()?.prepare(group);
        },
        settle,
        onArrival({ file }, index) {
          arrived.add(file);
          if (index + 1 === layersToStart) onEnough();
        },
        onProgress,
        isOver,
      });
      if (isOver() || !isWorld) return isWorld;
      if (import.meta.env.DEV) {
        const own = await loadOwnLayer({ water, isBuilding });
        if (isOver()) return true;
        if (own) {
          await entrance()?.prepare(own);
          settle(own, ownLayer);
        }
      }
      isAllHere = true;
      // Only the last look is left, and whoever waits is told
      onProgress(100);
      onAllHere();
      return true;
    },
  };
}
