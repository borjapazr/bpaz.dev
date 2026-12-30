import {
  ClampToEdgeWrapping,
  DataTexture,
  type Material,
  Mesh,
  MeshLambertMaterial,
  MirroredRepeatWrapping,
  type Object3D,
  RepeatWrapping,
  SRGBColorSpace,
  type WebGLRenderer,
  type Wrapping,
} from 'three';
import type { GLTF, GLTFParser } from 'three/addons/loaders/GLTFLoader.js';

import { handOver, openPicture, sharpness } from '../land/picture.ts';
import type { Mood } from '../sky/moods.ts';

/** From this many bytes on a picture is a sheet with the signs of a town, and not four colours. */
const worthClosing = 1000;
/** With less light than this nobody sees that a sign is lit. */
const faint = 0.04;

/** What a sheet that is still closed gives: nothing. The shader is the same with it as with the real one. */
export const unlit = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
unlit.colorSpace = SRGBColorSpace;
unlit.needsUpdate = true;

/** A picture as it came inside of its model, and what there is of it beyond its edges. */
interface Closed {
  readonly file: Blob;
  readonly wrapS: Wrapping;
  readonly wrapT: Wrapping;
}

interface NightWear {
  /** How much it shines, compared with a window. */
  readonly glow: number;
  /** Its picture, if it can wait for the night. */
  readonly closed: Closed | null;
}

/** Windows, lamps and signs, and how each one shines. Only at night. */
export const nightMaterials = new Map<MeshLambertMaterial, NightWear>();

/** What is read here of a model, before it is opened. */
interface Model {
  readonly materials?: {
    emissiveTexture?: { readonly index: number };
    readonly pbrMetallicRoughness?: { readonly baseColorTexture?: { readonly index: number } };
  }[];
  readonly textures?: readonly {
    readonly source?: number;
    readonly sampler?: number;
    readonly extensions?: { readonly EXT_texture_webp?: { readonly source: number } };
  }[];
  readonly images?: readonly { readonly bufferView?: number; readonly mimeType?: string }[];
  readonly bufferViews?: readonly { readonly byteLength: number }[];
  readonly samplers?: readonly { readonly wrapS?: number; readonly wrapT?: number }[];
}

/** By the number that a model gives it, which is the one of WebGL. One that says nothing goes on for ever. */
const wrappings: ReadonlyMap<number, Wrapping> = new Map([
  [33_071, ClampToEdgeWrapping],
  [33_648, MirroredRepeatWrapping],
]);
const wrappingOf = (said = 0): Wrapping => wrappings.get(said) ?? RepeatWrapping;

/** What each material wears at night. It is not in the material: three.js copies them through text, and a file is lost. */
const closedOf = new WeakMap<Material, Closed>();
/** The picture of the night that `nightApart` has left closed. */
export const closedNightOf = (material: Material): Closed | null => closedOf.get(material) ?? null;

/** What is asked here of who reads a model. */
type Reader = Pick<GLTFParser, 'associations' | 'getDependency'> & { readonly json: Model };
interface NightApart {
  readonly name: string;
  beforeRoot(): Promise<void>;
  afterRoot(read: Pick<GLTF, 'scene'>): null;
}

/**
 * Takes the pictures of the night out of a model before it opens them. They are half of all that the map wears, the same
 * signs again and a town of windows, and by day nobody sees any of them.
 */
export function nightApart(parser: Reader): NightApart {
  /** By the number that each material has in its model. */
  const found = new Map<number, Closed>();
  return {
    name: 'night-apart',
    async beforeRoot() {
      const {
        materials = [],
        textures = [],
        images = [],
        bufferViews = [],
        samplers = [],
      } = parser.json;
      const imageOf = (texture: number): number => {
        const { source, extensions } = textures[texture] ?? {};
        return extensions?.EXT_texture_webp?.source ?? source ?? -1;
      };
      await Promise.all(
        materials.map(async (material, index) => {
          const { emissiveTexture: lights, pbrMetallicRoughness: painted } = material;
          if (!lights) return;
          const image = imageOf(lights.index);
          const { bufferView = -1, mimeType = 'image/webp' } = images[image] ?? {};
          // A sign that shines as it is has only one picture, and it is also the one of the day
          const { baseColorTexture: byDay } = painted ?? {};
          if (byDay && imageOf(byDay.index) === image) return;
          if ((bufferViews[bufferView]?.byteLength ?? 0) < worthClosing) return;
          delete material.emissiveTexture;
          const { wrapS, wrapT } = samplers[textures[lights.index]?.sampler ?? -1] ?? {};
          const bytes: ArrayBuffer = await parser.getDependency('bufferView', bufferView);
          found.set(index, {
            file: new Blob([bytes], { type: mimeType }),
            wrapS: wrappingOf(wrapS),
            wrapT: wrappingOf(wrapT),
          });
        }),
      );
    },
    // And not before: what is painted on its points wears a copy of its material. A town with no windows and all of its light
    // is a white town
    afterRoot({ scene }) {
      scene.traverse((one) => {
        if (!(one instanceof Mesh)) return;
        const { material }: Mesh = one;
        for (const each of [material].flat()) {
          const closed = found.get(parser.associations.get(each)?.materials ?? -1);
          if (closed) closedOf.set(each, closed);
        }
      });
      return null;
    },
  };
}

interface Options {
  readonly renderer: WebGLRenderer;
  /** In a hand a town of windows is as big as a stamp. */
  readonly isInHand: boolean;
  readonly isOver: () => boolean;
  /** Somebody has put their lights on. */
  readonly onLit: () => void;
}

export interface NightLights {
  /** It gets dark, or it dawns. */
  paint(mood: Mood): void;
  /** The lights of something that is about to be seen, if it is dark. */
  readonly dress: (piece: Object3D) => Promise<void>;
  /** It is not on the map any more. */
  forget(piece: Object3D): void;
}

const lambertsOf = (piece: Object3D): ReadonlySet<MeshLambertMaterial> => {
  const found = new Set<MeshLambertMaterial>();
  piece.traverse((one) => {
    if (one instanceof Mesh && one.material instanceof MeshLambertMaterial) found.add(one.material);
  });
  return found;
};

/** Opens the pictures of the night when it gets dark, one after another, and lets go of them when it dawns. */
export function createNightLights({ renderer, isInHand, isOver, onLit }: Options): NightLights {
  const asked = new Map<MeshLambertMaterial, Promise<void>>();
  let isDark = false;
  let last: Promise<void> = Promise.resolve();

  async function light(material: MeshLambertMaterial, before: Promise<void>): Promise<void> {
    await before;
    const closed = nightMaterials.get(material)?.closed;
    const isLate = () => !isDark || isOver() || !nightMaterials.has(material);
    if (!closed || isLate()) {
      asked.delete(material);
      return;
    }
    const picture = await openPicture(closed.file, isInHand);
    picture.colorSpace = SRGBColorSpace;
    picture.anisotropy = sharpness;
    picture.wrapS = closed.wrapS;
    picture.wrapT = closed.wrapT;
    await handOver(renderer, [picture], isLate);
    if (isLate()) {
      picture.dispose();
      asked.delete(material);
      return;
    }
    material.emissiveMap = picture;
    onLit();
  }

  function ask(material: MeshLambertMaterial): Promise<void> {
    const known = asked.get(material);
    if (known) return known;
    const coming = light(material, last).catch((error: unknown) => {
      // It stays unlit, and it is not asked again
      console.warn('A sign stays dark', error);
    });
    asked.set(material, coming);
    last = coming;
    return coming;
  }

  function putOut(material: MeshLambertMaterial): void {
    asked.delete(material);
    if (!material.emissiveMap || material.emissiveMap === unlit) return;
    material.emissiveMap.dispose();
    material.emissiveMap = unlit;
  }

  return {
    paint({ nightLights }) {
      const wasDark = isDark;
      isDark = nightLights > faint;
      if (!isDark && !wasDark) return;
      for (const [material, { closed }] of nightMaterials) {
        if (!closed) continue;
        if (isDark) void ask(material);
        else putOut(material);
      }
    },
    async dress(piece) {
      if (!isDark) return;
      const theirs = [...lambertsOf(piece)].filter((one) => nightMaterials.get(one)?.closed);
      await Promise.all(theirs.map(ask));
    },
    forget(piece) {
      for (const material of lambertsOf(piece)) {
        if (nightMaterials.get(material)?.closed) putOut(material);
        nightMaterials.delete(material);
      }
    },
  };
}
