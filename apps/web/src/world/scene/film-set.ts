import type { CameraView } from '@bpaz/map-data';
import {
  InstancedMesh,
  Matrix4,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  Vector3,
} from 'three';

import type { Point3 } from '../domain/camera.ts';
import type { Plan } from '../domain/life/brothers.ts';
import type { SkyChoice } from './hours.ts';

/** A camera that goes wherever it wants, with the lens that it wants. */
export interface Lens {
  readonly eye: Point3;
  readonly at: Point3;
  /** From the top of the picture to the bottom, in degrees. */
  readonly fov: number;
  /** How much it leans to a side, in radians. */
  readonly roll: number;
}

/** Where something that moves is, and towards where its own axes look. */
export interface Whereabouts extends Point3 {
  readonly east: Point3;
  readonly south: Point3;
}

/**
 * What a film needs and a visitor does not: the camera anywhere, with no limits, and pressing things
 * wherever they are. Only while working: the built site does not have it. See `tools/film`.
 */
export interface FilmSet {
  look(view: CameraView): void;
  /** Any hour, and not only the four of the menu. */
  sky(choice: SkyChoice): void;
  /** Presses what is at a point of the map. False when there is nothing. */
  press(at: Point3): boolean;
  /** What the two of them do from now on. On the map it is chance who says it. */
  brothers(plan: Plan): void;
}

export interface Operator {
  /** Whether somebody has the camera in their hands. The map does not show itself meanwhile. */
  readonly isFilming: boolean;
  /** Puts the camera where it has been told, after everybody else. */
  hold(camera: PerspectiveCamera): void;
}

const point = ({ x, y, z }: Vector3): Point3 => ({ x, y, z });

export function openFilmSet(set: FilmSet, scene: Scene): Operator {
  let lens: (() => Lens) | null = null;
  const matrix = new Matrix4();
  const place = new Vector3();
  const axis = new Vector3();
  Object.assign(globalThis, {
    filmSet: {
      ...set,
      /** Asked just before each drawing, when everybody has already moved. */
      lens(next: (() => Lens) | null) {
        lens = next;
      },
      /** By its name on the scene. One of many is `cars:12`. */
      where(who: string): Whereabouts | null {
        const [name = '', index] = who.split(':');
        const thing: Object3D | undefined = scene.getObjectByName(name);
        if (!thing) return null;
        thing.updateWorldMatrix(true, false);
        matrix.copy(thing.matrixWorld);
        if (thing instanceof InstancedMesh && index !== undefined) {
          thing.getMatrixAt(Number(index), matrix);
          matrix.premultiply(thing.matrixWorld);
        }
        return {
          ...point(place.setFromMatrixPosition(matrix)),
          east: point(axis.setFromMatrixColumn(matrix, 0).normalize()),
          south: point(axis.setFromMatrixColumn(matrix, 2).normalize()),
        };
      },
    },
  });
  return {
    get isFilming() {
      return lens !== null;
    },
    hold(camera) {
      if (!lens) return;
      const { eye, at, fov, roll } = lens();
      camera.clearViewOffset();
      camera.near = 0.06;
      camera.fov = fov;
      camera.updateProjectionMatrix();
      camera.position.set(eye.x, eye.y, eye.z);
      camera.lookAt(at.x, at.y, at.z);
      camera.rotateZ(roll);
    },
  };
}
