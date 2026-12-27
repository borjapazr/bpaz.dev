import type { FestivalId, PlaceId } from '@bpaz/contracts';
import {
  type CameraView,
  festivalsOnMap,
  fieldOfView,
  groundArea,
  overview,
  placesOnMap,
  sheetView,
  type Views,
} from '@bpaz/map-data';
import {
  DirectionalLight,
  type Group,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';

import { cameraPosition, fitTo, flipView, isSameView, lookAt } from '../domain/camera.ts';
import { distanceOf } from '../domain/dial.ts';
import type { BuilderPose } from '../domain/entrance/builder-paths.ts';
import type { FlyingLetter, LetterRoom } from '../domain/entrance/flying-letters.ts';
import { createHeightMap } from '../domain/height-map.ts';
import { galicianTime } from '../domain/hours.ts';
import type { Buoy } from '../domain/life/buoys.ts';
import { createPace } from '../domain/pace.ts';
import { dayFor, dayOfTheYear, festivalOn } from '../domain/year.ts';
import { type Layer, type LayerFile, layers, layersToStart } from '../layers.ts';
import { createBeam } from './beam.ts';
import { type Borja, createBorja } from './borja.ts';
import { createBuoys } from './buoys.ts';
import { createCopita } from './copita.ts';
import { createEntrance, type Drawing, type Entrance } from './entrance.ts';
import { createFestival } from './festivals/create-festival.ts';
import { createFields, type Fields } from './fields.ts';
import { createHalo } from './halo.ts';
import { type Hearing, startHearing } from './hearing.ts';
import { measure } from './heights.ts';
import { createHours, type SkyChoice, type SkyNow } from './hours.ts';
import { createLife, type Life } from './life/create-life.ts';
import type { Moving } from './life/moving.ts';
import { loadOrSkip, nightMaterials } from './load-layer.ts';
import { createLp45, type Lp45 } from './lp45.ts';
import { createPointing, type PlateOnScreen } from './pointing.ts';
import { createRain } from './rain.ts';
import { createSea } from './sea.ts';
import { createSky } from './sky.ts';
import { createHelm } from './steer.ts';
import { loadStreetLight, paintStreetLight } from './street-light.ts';

export type WorldState = 'loading' | 'ready' | 'complete' | 'failed';

/** What somebody comes to see. Without one, it is the whole map. */
export type Goal =
  | { readonly place: PlaceId }
  | { readonly buoy: Buoy }
  /** On its own day and at its best hour, whatever day it is today. */
  | { readonly festival: FestivalId };

interface Options {
  readonly canvas: HTMLCanvasElement;
  /** Where to start. */
  readonly goal: Goal | undefined;
  /** The articles, afloat. */
  readonly buoys: readonly Buoy[];
  readonly onState: (state: WorldState) => void;
  readonly onProgress: (percent: number) => void;
  readonly onPlace: (place: PlaceId) => void;
  readonly onBuoy: (buoy: Buoy) => void;
  /** The visitor has taken the map in their hands. */
  readonly onExplore: () => void;
  /** On every drawing in which the camera has moved. Away means not in the general view. */
  readonly onView: (view: CameraView, isAway: boolean) => void;
  /** The name of the place that is lit up, on every drawing in which it moves. */
  readonly onPlate: (plate: PlateOnScreen | null) => void;
  /** The hour and the weather of the map, each time they are others. */
  readonly onSky: (now: SkyNow) => void;
  /** Built in front of the visitor, on top of the drawing. Null to find it already there. */
  readonly building: Building | null;
}

/** What the entrance needs from the page. */
export interface Building {
  readonly hour: number;
  readonly drawing: Drawing;
  readonly letters: readonly LetterRoom[];
  readonly onBuilders: (poses: readonly BuilderPose[], letters: readonly FlyingLetter[]) => void;
  readonly onBuilt: () => void;
}

/** Pixels of the canvas that something else covers, on each side. */
export interface Cover {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** What the compass can ask for. */
export interface Steering {
  turn(azimuth: number, elevation: number): void;
  faceNorth(): void;
  /** From 0, the whole map, to 1, at the door of a house. */
  zoomTo(zoom: number): void;
  lookAt(x: number, z: number): void;
  /** From the side to straight from above, and back. */
  flip(): void;
}

export interface World {
  readonly steering: Steering;
  /** Another hour or another weather. With null, the ones of Galicia now. */
  chooseSky(choice: Partial<SkyChoice>): void;
  /** Gets to the end of the entrance at once. */
  skip(): void;
  /** Without a goal, back to where the visitor was before the last one. */
  goTo(goal: Goal | undefined): void;
  goToOverview(): void;
  cover(cover: Cover): void;
  /** Turns the sound on or off. On, only from a press. */
  listen(isOn: boolean): void;
  stop(): void;
}

const dayOf = (what: Goal | undefined) => (what && 'festival' in what ? what.festival : null);

const nothing = () => {};
const noWorld: World = {
  steering: {
    turn: nothing,
    faceNorth: nothing,
    zoomTo: nothing,
    lookAt: nothing,
    flip: nothing,
  },
  chooseSky: nothing,
  skip: nothing,
  goTo: nothing,
  goToOverview: nothing,
  cover: nothing,
  listen: nothing,
  stop: nothing,
};

/** With this much room, the general view goes from the last buoy to the campus of Vigo. */
const roomForTheCountry = 1.34;
/** When each festival looks its best. */
const bestHour: Readonly<Record<FestivalId, number>> = {
  carnival: 12.5,
  'san-juan': 23.4,
  corn: 19.5,
  'grape-harvest': 11,
  samain: 20.5,
  magosto: 19.5,
  christmas: 21,
};
const secondsToLand = 1.3;
const heightOfArrival = 16;

/** Runs the world on a canvas. React only says where to go; everything else happens here. */
export function runWorld({
  canvas,
  goal,
  buoys,
  onState,
  onProgress,
  onPlace,
  onBuoy,
  onExplore,
  onView,
  onPlate,
  onSky,
  building,
}: Options): World {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      // While it is built the page is behind, and has to be seen
      alpha: building !== null,
      powerPreference: 'high-performance',
    });
  } catch {
    onState('failed');
    return noWorld;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(fieldOfView, 1, 1, 3000);
  const sun = new DirectionalLight();
  const ambient = new HemisphereLight();
  const isBuilding = building !== null;
  const sky = createSky(isBuilding);
  const sea = createSea(isBuilding);
  const beam = createBeam();
  const rain = createRain();
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, {
    left: -112,
    right: 112,
    top: 118,
    bottom: -118,
    near: 10,
    far: 420,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.12;
  sun.target.position.set(18, 0, -4);
  scene.add(sky.mesh, sea.mesh, beam.mesh, rain.lines, sun, sun.target, ambient);
  const hours = createHours({
    scene,
    sun,
    ambient,
    nightMaterials,
    painted: [
      sky,
      sea,
      beam,
      rain,
      {
        paint(mood) {
          paintStreetLight(mood);
          life?.paint(mood);
          afloat?.paint(mood);
          celebrated?.paint(mood);
          borja?.paint(mood);
        },
      },
    ],
    calm,
    onSky,
  });

  const isTall = () => canvas.clientHeight > canvas.clientWidth && canvas.clientWidth <= 760;
  const viewOf = (views: Views) => (isTall() ? views.tall : views.wide);
  /** Every layer is here. */
  let complete = false;
  let covered: Cover = { top: 0, right: 0, bottom: 0 };
  /** The general view, from as far as it takes to fit in what the card leaves free. */
  function wholeCountry(): CameraView {
    const view = viewOf(overview);
    const { clientWidth, clientHeight } = canvas;
    return isTall()
      ? view
      : fitTo(view, (clientWidth - covered.right) / clientHeight, roomForTheCountry);
  }
  /** From the side where the drawing sees it, so that both are the same buoy. */
  const viewOfBuoy = ({ x, z }: Buoy): CameraView => ({
    x,
    y: 2.3,
    z,
    distance: isTall() ? 40 : 25,
    azimuth: sheetView.azimuth,
    elevation: 0.2,
  });
  function viewFor(what: Goal | undefined): CameraView {
    if (!what) return wholeCountry();
    if ('place' in what) return viewOf(placesOnMap[what.place]);
    return 'buoy' in what ? viewOfBuoy(what.buoy) : viewOf(festivalsOnMap[what.festival]);
  }

  /** The streets light up when their picture arrives. Without it they are dark, and that is all. */
  async function lightStreets(): Promise<void> {
    try {
      await loadStreetLight();
      changed = true;
    } catch (error) {
      console.warn('The streets stay dark', error);
    }
  }
  void lightStreets();

  const helm = createHelm({
    canvas,
    start: viewFor(goal),
    calm,
    onPress: (x, y) => {
      const found = pointing.find(x, y);
      if (!found) return;
      if ('buoy' in found) onBuoy(found.buoy);
      else onPlace(found.place);
    },
    onLeave: onExplore,
  });
  const tell = () => {
    onView(helm.view, !isSameView(helm.view, viewFor(undefined)));
  };
  /** Where the visitor was before going to a place, to bring them back. */
  let before: CameraView | null = null;

  /** Only the ground, and the top of everything. */
  const ground = createHeightMap(groundArea);
  const tops = createHeightMap(groundArea);
  const halo = createHalo(ground);
  scene.add(halo.group);
  let isAtPlace = goal !== undefined;
  const pointing = createPointing({
    canvas,
    camera,
    halo,
    tops,
    buoys: () => (afloat ? buoys : []),
    isQuiet: () => complete && !calm && !isAtPlace && !entrance && !document.hidden,
    free: () => ({
      right: canvas.clientWidth - covered.right,
      bottom: canvas.clientHeight - covered.bottom,
    }),
    onPlate,
  });

  const isNight = () => hours.mood.night > 0.5;
  /** What is only there by day, or by night. */
  const timed: { group: Group; only: Layer['only'] }[] = [];
  let copita: ReturnType<typeof createCopita> | null = null;
  let borja: Borja | null = null;
  let lp45: Lp45 | null = null;

  /** The articles are content: they are there also when nothing moves. */
  let afloat: Moving | null = null;
  async function bringBuoys(): Promise<void> {
    try {
      afloat = await createBuoys(buoys, calm || pace.overwhelmed);
      if (stopped) return;
      afloat.paint(hours.mood);
      scene.add(...afloat.objects);
      changed = true;
    } catch (error) {
      console.warn('The sea has no buoys', error);
    }
  }

  /** What the year brings: the festival of today, or the one that somebody has asked for. */
  const { day } = galicianTime(new Date());
  const today = festivalOn(day);
  const festivals = new Map<FestivalId, Promise<Moving>>();
  let celebrated: Moving | null = null;
  let celebrating: FestivalId | null = null;
  /** The one that somebody wants to see, whatever day it is. */
  let asked: FestivalId | null = null;
  async function celebrate(id: FestivalId | null): Promise<void> {
    if (id === celebrating) return;
    celebrating = id;
    for (const object of celebrated?.objects ?? []) scene.remove(object);
    celebrated = null;
    paint();
    if (!id) return;
    try {
      const coming = festivals.get(id) ?? createFestival(id, ground);
      festivals.set(id, coming);
      const next = await coming;
      // Somebody may have asked for another one meanwhile
      if (stopped || id !== celebrating) return;
      celebrated = next;
      next.paint(hours.mood);
      for (const object of next.objects) scene.add(object);
      paint();
    } catch (error) {
      festivals.delete(id);
      celebrating = null;
      console.warn(`Without ${id}`, error);
    }
  }
  /** The corn and the vines, as they are on that day of the year. */
  let fields: Fields | null = null;
  let natureLayer: Group | null = null;
  const dayOnTheMap = () => dayOfTheYear(asked ? dayFor(asked, day) : day);
  async function bringFields(): Promise<void> {
    try {
      fields = await createFields(natureLayer, calm || pace.overwhelmed);
      if (stopped) return;
      fields.goTo(dayOnTheMap());
      scene.add(...fields.objects);
      paint();
    } catch (error) {
      console.warn('The fields stay as they were', error);
    }
  }

  /** Another day, at its best hour. With null, back to the one of today. */
  function goToDay(festival: FestivalId | null): void {
    if (festival === asked) return;
    asked = festival;
    hours.choose(
      festival
        ? { hour: bestHour[festival], weather: 'clear', day: dayFor(festival, day) }
        : { hour: null, weather: null, day: null },
    );
    fields?.goTo(dayOnTheMap());
    // Before that there is no ground to stand on
    if (complete) void celebrate(asked ?? today);
  }
  goToDay(dayOf(goal));

  /** Cars, boats and everything that moves on its own. It comes when the map is complete. */
  let life: Life | null = null;
  let turbinesLayer: Group | null = null;
  async function bringLife(): Promise<void> {
    // Who asks for less movement, or cannot see it step by step, has a still map
    if (calm || pace.overwhelmed) return;
    try {
      life = await createLife(scene, turbinesLayer);
      life.paint(hours.mood);
    } catch (error) {
      console.warn('The map stays still', error);
    }
  }

  function bringTheRest(): void {
    void bringBuoys();
    void bringLife();
    void bringFields();
    void celebrate(asked ?? today);
  }

  const pace = createPace(Math.min(2, devicePixelRatio || 1));
  let changed = true;
  let shadowsAreOld = true;

  /** What a piece that has just arrived does not know yet: how much light there is. */
  function paint(): void {
    changed = true;
    shadowsAreOld = true;
    hours.repaint();
    for (const { group, only } of timed) group.visible = (only === 'night') === isNight();
  }

  /** What matters goes in the middle of what nothing covers. */
  function centre(): void {
    const { clientWidth, clientHeight } = canvas;
    camera.setViewOffset(
      clientWidth,
      clientHeight,
      covered.right / 2,
      (covered.bottom - covered.top) / 2,
      clientWidth,
      clientHeight,
    );
    changed = true;
  }

  function resize(): void {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setPixelRatio(pace.sharpness);
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    centre();
  }

  const arrived = new Set<LayerFile>();
  let entrance: Entrance | null = building
    ? createEntrance({
        scene,
        camera,
        drawing: building.drawing,
        screen: () => ({ width: canvas.clientWidth, height: canvas.clientHeight }),
        isTall,
        goal: () => viewFor(undefined),
        offset: () => ({ x: covered.right / 2, y: (covered.bottom - covered.top) / 2 }),
        isHere: (layer) => arrived.has(layer),
        letters: building.letters,
        onBuilders: building.onBuilders,
      })
    : null;
  // They build by day or by night, as the page is. The real hour comes with the light
  if (building) hours.choose({ hour: building.hour, weather: 'clear' });
  function finishEntrance(): void {
    hours.choose({ hour: null, weather: null });
    entrance?.finish();
    entrance = null;
    helm.flyTo(viewFor(undefined), true);
    for (const one of [copita, borja]) if (one) one.group.visible = true;
    changed = true;
    tell();
    building?.onBuilt();
    if (complete) bringTheRest();
  }

  const landing: { group: Group; seconds: number }[] = [];
  function land(elapsed: number): void {
    for (const piece of landing) {
      piece.seconds += elapsed;
      const left = 1 - Math.min(1, piece.seconds / secondsToLand);
      piece.group.position.y = heightOfArrival * left ** 3;
      piece.group.updateMatrixWorld(true);
    }
    const pieces = landing.length;
    for (let index = landing.length - 1; index >= 0; index--) {
      if ((landing[index]?.seconds ?? 0) >= secondsToLand) landing.splice(index, 1);
    }
    if (landing.length !== pieces) shadowsAreOld = true;
  }

  const lookedAt = new Vector3();
  let isSimple = false;
  let stopped = false;
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const passed = (now - last) / 1000;
    last = now;
    // After a pause things go on from where they were. A machine that cannot keep up jumps instead
    const elapsed = Math.min(pace.overwhelmed ? 2 : 0.1, passed);
    if (pace.overwhelmed && !isSimple) {
      isSimple = true;
      sky.simplify();
    }
    const light = hours.update(elapsed);
    if (light.changed) {
      changed = true;
      for (const { group, only } of timed) group.visible = (only === 'night') === isNight();
    }
    if (light.shadows) shadowsAreOld = true;
    if (entrance) {
      // A stall must not be a jump. And whoever cannot see it step by step is taken to the end
      if (pace.overwhelmed && complete) finishEntrance();
      else {
        entrance.advance(Math.min(0.05, passed));
        if (entrance.isLit) hours.choose({ hour: null, weather: null });
        if (entrance.isOver) finishEntrance();
      }
      changed = true;
    } else if (helm.update(elapsed)) {
      changed = true;
      pointing.disturb();
      tell();
    }
    if (landing.length > 0) {
      land(elapsed);
      changed = true;
    }
    const works = lp45?.build(calm ? 99 : elapsed, isNight());
    if (works?.moved) changed = true;
    if (works?.shadow) shadowsAreOld = true;
    if (!pace.shouldDraw(passed, { loading: !complete, changed })) return;
    changed = false;
    if (renderer.getPixelRatio() !== pace.sharpness) resize();
    if (!entrance) {
      const { view } = helm;
      const { x, y, z } = cameraPosition(view);
      camera.position.set(x, y, z);
      camera.lookAt(view.x, view.y, view.z);
    }
    if (!entrance) {
      camera.updateMatrixWorld();
      pointing.update(Math.min(0.1, passed));
      halo.update(Math.min(0.1, passed), helm.view.distance);
    }
    sky.mesh.position.copy(camera.position);
    if (!calm) {
      const seconds = now / 1000;
      sky.move(seconds);
      beam.move(seconds);
      rain.move(seconds, camera.position, lookedAt.set(helm.view.x, helm.view.y, helm.view.z));
      sea.move(seconds);
      life?.move(Math.min(0.1, passed), seconds);
      afloat?.move(Math.min(0.1, passed), seconds);
      celebrated?.move(Math.min(0.1, passed), seconds);
      if (fields?.isGrowing) {
        fields.move(Math.min(0.1, passed), seconds);
        changed = true;
        if (!fields.isGrowing) shadowsAreOld = true;
      }
      copita?.run(seconds);
      borja?.live(Math.min(0.1, passed), seconds, camera.position);
    }
    // Shadows draw the whole map again. A machine that cannot keep up waits until it is complete
    if (shadowsAreOld && (complete || !pace.overwhelmed)) {
      renderer.shadowMap.needsUpdate = true;
      shadowsAreOld = false;
    }
    renderer.render(scene, camera);
  });

  function settle(group: Group, { file, arrives, only }: Layer): void {
    if (file === 'copita') {
      copita = createCopita(group);
      copita.group.visible = !entrance;
      scene.add(copita.group);
      return;
    }
    if (file === 'borja') {
      borja = createBorja(group);
      borja.group.visible = !entrance;
      borja.paint(hours.mood);
      borja.group.updateMatrixWorld(true);
      measure(borja.group, tops);
      scene.add(borja.group);
      paint();
      return;
    }
    if (file === 'lp45') {
      lp45 = createLp45(group, { isThere: calm || (entrance !== null && isNight()) });
    } else if (only) timed.push({ group, only });
    group.traverse((object) => {
      object.matrixAutoUpdate = false;
    });
    entrance?.prepare(group);
    if (arrives === 'from-above' && !calm && !entrance) {
      group.matrixAutoUpdate = true;
      group.position.y = heightOfArrival;
      landing.push({ group, seconds: 0 });
    }
    scene.add(group);
    if (file === 'ground') measure(group, ground);
    if (file === 'antenna') turbinesLayer = group;
    if (file === 'nature') natureLayer = group;
    if (file !== 'beyond' && file !== 'grass' && file !== 'rivers') measure(group, tops);
    paint();
  }

  void (async () => {
    const total = layers.reduce((sum, { weight }) => sum + weight, 0);
    const onTheWay: Promise<Group | null>[] = [];
    let weight = 0;
    for (const [index, layer] of layers.entries()) {
      // What is seen first arrives first, also on a slow network. The next two travel meanwhile
      onTheWay.push(
        ...layers
          .slice(onTheWay.length, index + 3)
          .map((next) => loadOrSkip(next, { water: sea.material, isBuilding })),
      );
      // eslint-disable-next-line no-await-in-loop
      const group = await onTheWay[index];
      if (stopped) return;
      if (group) {
        // eslint-disable-next-line no-await-in-loop
        await renderer.compileAsync(group, camera, scene);
        if (stopped) return;
        settle(group, layer);
      } else if (index === 0) {
        // Without ground there is no world. Without a town there is a gap, and that is all
        onState('failed');
        return;
      }
      arrived.add(layer.file);
      weight += layer.weight;
      onProgress(Math.round((weight / total) * 100));
      if (index + 1 === layersToStart) onState('ready');
    }
    complete = true;
    // The shadows that were waiting for the last piece
    changed = true;
    onState('complete');
    if (!entrance) bringTheRest();
  })();

  let hearing: Hearing | null = null;
  /** Where the visitor is and what is happening there, for the ear. */
  function here() {
    const { x, y, z } = camera.position;
    const [east, , south] = camera.matrixWorld.elements;
    const { mood } = hours;
    return {
      listener: { x, y, z, right: { x: east, z: south } },
      now: {
        night: mood.night,
        rain: mood.rain,
        wind: mood.wind,
        mist: mood.mist,
        festival: celebrating,
      },
    };
  }

  const size = new ResizeObserver(resize);
  size.observe(canvas);
  paint();
  resize();
  tell();

  return {
    steering: {
      turn: helm.turn,
      faceNorth() {
        helm.flyTo({ ...helm.view, azimuth: 0 });
      },
      zoomTo(zoom) {
        helm.comeTo(distanceOf(zoom));
      },
      lookAt(x, z) {
        helm.flyTo(lookAt(helm.view, { x, y: ground.at(x, z) + 2, z }));
      },
      flip() {
        helm.flyTo(flipView(helm.view));
      },
    },
    chooseSky(choice) {
      hours.choose(choice);
      changed = true;
    },
    skip() {
      entrance?.skip();
    },
    goTo(next) {
      if (entrance) finishEntrance();
      isAtPlace = next !== undefined;
      goToDay(dayOf(next));
      if (next) {
        before ??= helm.view;
        helm.flyTo(viewFor(next));
      } else {
        helm.flyTo(before ?? viewFor(undefined));
        before = null;
      }
    },
    goToOverview() {
      isAtPlace = false;
      goToDay(null);
      before = null;
      helm.flyTo(viewFor(undefined));
    },
    cover(next) {
      const isWatchingAll = !isAtPlace && helm.isStill && isSameView(helm.view, viewFor(undefined));
      covered = next;
      centre();
      if (isWatchingAll && !entrance) helm.flyTo(viewFor(undefined), true);
    },
    listen(isOn) {
      if (isOn) hearing ??= startHearing(here);
      else {
        hearing?.stop();
        hearing = null;
      }
    },
    stop() {
      stopped = true;
      hearing?.stop();
      entrance?.finish();
      renderer.setAnimationLoop(null);
      size.disconnect();
      helm.stop();
      pointing.stop();
      nightMaterials.clear();
      renderer.dispose();
    },
  };
}
