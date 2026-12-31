import type { CameraView } from '@bpaz/map-data';
import {
  Frustum,
  InstancedBufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  type Object3D,
  type PerspectiveCamera,
  type Scene,
  Vector3,
  type WebGLRenderer,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import type { Plan } from '../../domain/life/brothers.ts';
import type { SkyChoice } from '../sky/hours.ts';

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
 * Whether the set is open: while working, and in a build made to be measured on a real phone. The site that is published
 * does not have a line of it. See `tools/measure`.
 */
export const isSetOpen = import.meta.env.DEV || import.meta.env['VITE_OPEN_SET'] === 'yes';

/**
 * What a film needs and a visitor does not: the camera anywhere, with no limits, and pressing things
 * wherever they are. See `tools/film`.
 */
export interface FilmSet {
  look(view: CameraView): void;
  /** Any hour, and not only the four of the menu. */
  sky(choice: SkyChoice): void;
  /** Presses what is at a point of the map. False when there is nothing. */
  press(at: Point3): boolean;
  /** What the two of them do from now on. On the map it is chance who says it. */
  brothers(plan: Plan): void;
  /** Seconds that a picture takes from here, with the card made to finish it before going on. */
  cost(): number;
}

export interface Operator {
  /** Whether somebody has the camera in their hands. The map does not show itself meanwhile. */
  readonly isFilming: boolean;
  /** Puts the camera where it has been told, after everybody else. */
  hold(camera: PerspectiveCamera): void;
}

const point = ({ x, y, z }: Vector3): Point3 => ({ x, y, z });

/** Who is drawn from here and how much of it, the dearest first: what to look at before making anything lighter. */
function countDrawn(scene: Scene, camera: PerspectiveCamera) {
  const sight = new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
  );
  const drawn = new Map<string, { calls: number; triangles: number }>();
  function visit(object: Object3D, who: string): void {
    if (!object.visible) return;
    if (object instanceof Mesh && (!object.frustumCulled || sight.intersectsObject(object))) {
      const { geometry } = object;
      const whole = geometry.index?.count ?? geometry.getAttribute('position').count;
      const once = Math.min(geometry.drawRange.count, whole) / 3;
      const repeated = geometry instanceof InstancedBufferGeometry ? geometry.instanceCount : 1;
      const times = object instanceof InstancedMesh ? object.count : repeated;
      const sum = drawn.get(who) ?? { calls: 0, triangles: 0 };
      drawn.set(who, { calls: sum.calls + 1, triangles: sum.triangles + once * times });
    }
    for (const child of object.children) visit(child, who || child.name || child.type);
  }
  for (const [index, object] of scene.children.entries()) {
    visit(object, object.name || `${object.type} ${index}`);
  }
  return [...drawn]
    .map(([who, { calls, triangles }]) => ({ who, calls, triangles }))
    .toSorted((one, other) => other.triangles - one.triangles);
}

export function openFilmSet(
  set: FilmSet,
  scene: Scene,
  visitor: PerspectiveCamera,
  renderer: WebGLRenderer,
): Operator {
  let lens: (() => Lens) | null = null;
  const matrix = new Matrix4();
  const place = new Vector3();
  const axis = new Vector3();
  Object.assign(globalThis, {
    filmSet: {
      ...set,
      drawn: () => countDrawn(scene, visitor),
      /** To turn things off one by one, and see what each one costs. */
      scene,
      renderer,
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
