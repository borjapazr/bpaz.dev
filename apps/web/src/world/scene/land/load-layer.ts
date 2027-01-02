import { beyondArea, groundArea } from '@bpaz/map-data';
import {
  Float32BufferAttribute,
  type Group,
  InstancedMesh,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  type Material,
  Mesh,
  MeshLambertMaterial,
  type MeshStandardMaterial,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from 'three';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { insist } from '../../insist.ts';
import { filesOf, type Layer, ownLayer } from '../../layers.ts';
import { worldFile } from '../../world-file.ts';
import { buildsItself, goldenNeon } from '../life/lp45.ts';
import { bakedLight } from '../materials/baked-light.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { graniteIsHere, stonePiece, stoneWalls } from '../materials/granite.ts';
import { houses, observatory } from '../materials/houses.ts';
import { floodlit, litFromBelow } from '../materials/letters.ts';
import { closedNightOf, nightApart, nightMaterials, unlit } from '../materials/night-lights.ts';
import { oldPaving, oldStone, pavedTown } from '../materials/old-stone.ts';
import { comesDown, takesColour } from '../materials/reveal.ts';
import { createRoadMaterial } from '../materials/road-material.ts';
import { soil } from '../materials/soil.ts';
import { streetLight } from '../materials/street-light.ts';
import { autumn, isWood } from '../materials/woods.ts';
import { halvePictures, loadPicture, sharpness } from './picture.ts';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(nightApart);

/** A sign that is lit has to be read. As bright as a window, it is a white rectangle. */
const signGlow = 0.42;
/** Lamps are painted with one colour each, and too much light would leave them flat. */
const lampGlow = 0.75;

/** Light per vertex: on models like these it looks the same and costs a fraction. */
function plainMaterial(source: MeshStandardMaterial): MeshLambertMaterial {
  const material = new MeshLambertMaterial({
    color: source.color,
    map: source.map,
    vertexColors: source.vertexColors,
    side: source.side,
    transparent: source.transparent,
    opacity: source.opacity,
    alphaTest: source.alphaTest,
    // A pane of glass is seen the same from both sides. Drawn once for each of them, it is two shaders and two drawings
    forceSinglePass: true,
  });
  if (source.emissiveMap || source.emissive.getHex() !== 0) {
    const closed = closedNightOf(source);
    material.emissive = source.emissive;
    material.emissiveMap = closed ? unlit : source.emissiveMap;
    material.emissiveIntensity = 0;
    const isSign = source.map !== null && source.map.source === source.emissiveMap?.source;
    const isPainted = source.name.startsWith('Palette');
    nightMaterials.set(material, { glow: isSign ? signGlow : isPainted ? lampGlow : 1, closed });
  }
  for (const picture of [material.map, material.emissiveMap]) {
    if (picture && picture !== unlit) picture.anisotropy = sharpness;
  }
  return material;
}

/**
 * Some pieces bring a fourth number with their paint, how much of it can be seen through, and it always says the same.
 * With it three.js makes another shader for whoever has it: a dozen of them, to read a one.
 */
function forgetSeeThrough({ geometry }: Mesh): void {
  const paint = geometry.getAttribute('color');
  if (paint?.itemSize !== 4) return;
  const { array, normalized } = paint;
  const [all, first] =
    paint instanceof InterleavedBufferAttribute
      ? [paint.data, paint.offset]
      : [new InterleavedBuffer(array, 4), 0];
  geometry.setAttribute('color', new InterleavedBufferAttribute(all, 3, first, normalized));
}

/** A file of the world, with everything that it brings. */
async function open(file: string, onPart?: (loaded: number) => void): Promise<Group> {
  const { scene } = await insist(() =>
    loader.loadAsync(worldFile(file), ({ loaded }) => {
      onPart?.(loaded);
    }),
  );
  scene.traverse((one) => {
    if (one instanceof Mesh) forgetSeeThrough(one);
  });
  return scene;
}

/**
 * The ground is painted with a picture taken from above, so its place is its coordinate. The
 * mesh itself is not touched: it comes packed in small integers, and its node unpacks it.
 */
function layPicture(
  mesh: Mesh,
  { west, east, north, south }: typeof groundArea | typeof beyondArea,
): void {
  const position = mesh.geometry.getAttribute('position');
  const uv = new Float32Array(position.count * 2);
  const point = new Vector3();
  for (let index = 0; index < position.count; index++) {
    point.fromBufferAttribute(position, index).applyMatrix4(mesh.matrixWorld);
    uv[index * 2] = (point.x - west) / (east - west);
    uv[index * 2 + 1] = 1 - (point.z - north) / (south - north);
  }
  mesh.geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
}

/** The ones that are here or on their way: two pieces may wear the same one. */
const pictures = new Map<string, Promise<Texture>>();

function groundPicture(file: string, isHalved: boolean): Promise<Texture> {
  const known = pictures.get(file);
  if (known) return known;
  const coming = (async () => {
    const picture = await loadPicture(worldFile(file), isHalved);
    picture.colorSpace = SRGBColorSpace;
    picture.anisotropy = sharpness;
    return picture;
  })();
  pictures.set(file, coming);
  return coming;
}

/** Each visit has a card of its own, and a picture that has been given to one is not for the next. */
export const forgetPictures = (): void => {
  pictures.clear();
};

/** What all the layers of a visit share. */
export interface Loading {
  readonly water: Material;
  /** Only then do the materials know how to be built. Everybody else must not pay for it. */
  readonly isBuilding: boolean;
  /** How much of it has arrived, from 0 to almost 1. */
  readonly onPart?: (part: number) => void;
  /** As it is seen from a hundred metres, for the pieces that have that version. */
  readonly fromAfar?: boolean;
  readonly isInHand?: boolean;
  /** Here there is no room for the whole map: its pictures come smaller. */
  readonly isLight?: boolean;
}

/** How many times bigger a layer is once it is out of its package, more or less. */
const unpacked = 1.4;

async function loadLayer(
  layer: Layer,
  { water, isBuilding, onPart, fromAfar = false, isInHand = false, isLight = false }: Loading,
): Promise<Group> {
  const { file, weight, far = weight, castsShadow } = layer;
  const isSmall = isInHand || isLight;
  const wears = filesOf(layer, { isAfar: fromAfar, isInHand: isSmall });
  const [scene, picture] = await Promise.all([
    open(wears.model, (loaded) => {
      // What travels is smaller than what arrives, and nobody says how big it will be
      onPart?.(Math.min(0.9, loaded / ((fromAfar ? far : weight) * 1024 * unpacked)));
    }),
    wears.picture ? groundPicture(wears.picture, isLight) : null,
    graniteIsHere,
  ]);
  scene.updateMatrixWorld(true);
  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    if (picture) {
      layPicture(object, file === 'ground' ? groundArea : beyondArea);
      object.material = new MeshLambertMaterial({ map: picture });
      extendMaterial(object.material, [
        ...(file === 'ground' ? [stoneWalls, soil, pavedTown, streetLight] : []),
        ...(isBuilding ? [takesColour] : []),
      ]);
    } else if (object.geometry.hasAttribute('_road')) {
      object.material = createRoadMaterial(isBuilding);
    } else if (file === 'rivers') {
      object.material = water;
    } else {
      const extensions = [
        ...(object.material.name === 'rock' ? [stonePiece] : []),
        ...(object.material.name === 'old-stone' ? [oldStone] : []),
        ...(object.material.name === 'old-paving' ? [oldPaving] : []),
        ...(object.material.name.startsWith('Palette') && file !== 'lp45'
          ? [file === 'antenna' ? observatory : houses]
          : []),
        ...(object.geometry.hasAttribute('_light') ? [bakedLight] : []),
        ...(isWood(object.name) || isWood(object.parent?.name ?? '') ? [autumn] : []),
        // Its walls are for its own neon, and a street lamp would wash it out
        ...(file === 'lp45' ? [] : [streetLight]),
        // Its lamps are at the foot of the stones, and the heather of the hill is under them, in the dark
        ...(file === 'letters' && !(object instanceof InstancedMesh) ? [litFromBelow] : []),
        // As it is lit in Santiago: from the ground, and golden
        ...(object.material.name === 'old-stone' ? [floodlit] : []),
        ...(isBuilding ? [comesDown] : []),
        ...(file === 'lp45' ? [goldenNeon, buildsItself] : []),
      ];
      object.material = plainMaterial(object.material);
      extendMaterial(object.material, extensions);
    }
    object.castShadow = castsShadow;
    object.receiveShadow = true;
  });
  if (isSmall && !picture) await halvePictures(scene);
  return scene;
}

/** Null on every computer but the one where it is being made. */
export async function loadOwnLayer(loading: Loading): Promise<Group | null> {
  const { status } = await fetch('/world/own.glb', { method: 'HEAD' });
  return status === 200 ? loadOrSkip(ownLayer, loading) : null;
}

/** A model with its own materials, for what does not belong to any layer. */
export const loadModel = (file: string): Promise<Group> => open(`${file}.glb`);

/** If a piece does not come, the world goes on without it. */
export async function loadOrSkip(layer: Layer, loading: Loading): Promise<Group | null> {
  try {
    return await loadLayer(layer, loading);
  } catch (error) {
    console.warn(`The world goes on without ${layer.file}`, error);
    return null;
  }
}
