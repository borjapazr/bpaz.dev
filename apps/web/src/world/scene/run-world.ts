import type { FestivalId, PlaceId, SecretId } from '@bpaz/contracts';
import {
  type NetworkId,
  festivalsOnMap,
  fieldOfView,
  groundArea,
  overview,
  placesOnMap,
  buoysFromLand,
  secretViews,
  sheetView,
  type CameraView,
  type Views,
  visitViews,
  welcome,
} from '@bpaz/map-data';
import {
  DirectionalLight,
  type Group,
  HemisphereLight,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';

import { proportion } from '../../shared/stage/proportion.ts';
import { onPhone } from '../../shared/ui/on-phone.ts';
import {
  cameraPosition,
  fitPlace,
  fitTo,
  flipView,
  isAbove,
  isSameView,
  limits,
  lookAt,
} from '../domain/camera.ts';
import { distanceOf } from '../domain/dial.ts';
import type { BuilderPose } from '../domain/entrance/builder-paths.ts';
import type { FlyingLetter, LetterRoom } from '../domain/entrance/flying-letters.ts';
import { createHeightMap, type HeightMap } from '../domain/height-map.ts';
import type { Buoy } from '../domain/life/buoys.ts';
import { workAt } from '../domain/life/shed.ts';
import { arcIn } from '../domain/life/welder.ts';
import { createPace } from '../domain/pace.ts';
import { earOf } from '../domain/soundscape.ts';
import { add, lengthOf, scale } from '../domain/vector.ts';
import { loadForecast } from '../forecast/load-forecast.ts';
import { type Layer, type LayerFile, layers, layersToStart, ownLayer } from '../layers.ts';
import { createBacklog } from './backlog.ts';
import { createBeam } from './beam.ts';
import { type Borja, createBorja } from './borja.ts';
import { createCompany } from './company.ts';
import { createCopita } from './copita.ts';
import { drawByProgram } from './drawing-order.ts';
import { createDust } from './dust.ts';
import { createEntrance, type Drawing, type Entrance } from './entrance.ts';
import { isSetOpen, openFilmSet, type Operator } from './film-set.ts';
import { createCinema } from './film.ts';
import { createFireworks } from './fireworks.ts';
import { createHalo } from './halo.ts';
import { type Hearing, startHearing } from './hearing.ts';
import { createSurveyor } from './heights.ts';
import { createHours, type SkyChoice, type SkyNow } from './hours.ts';
import { createInhabitants, type Inhabitants } from './inhabitants.ts';
import { letGo } from './let-go.ts';
import { lightLetters } from './letters.ts';
import { createLightning } from './lightning.ts';
import { forgetPictures, loadOrSkip, loadOwnLayer, nightMaterials } from './load-layer.ts';
import { createLookout } from './lookout.ts';
import { createLp45, type Lp45 } from './lp45.ts';
import { createMany } from './many.ts';
import { layDown } from './picture.ts';
import { createPointing, type PlateOnScreen } from './pointing.ts';
import { createRain } from './rain.ts';
import { createSea } from './sea.ts';
import { createSecrets } from './secrets.ts';
import { createSky } from './sky.ts';
import { createHelm } from './steer.ts';
import { loadStreetLight, paintStreetLight } from './street-light.ts';
import { nextTurn } from './turns.ts';
import { createTwoVersions } from './two-versions.ts';
import { createWorkshop } from './workshop.ts';

export type WorldState = 'loading' | 'ready' | 'complete' | 'failed';

/** What somebody comes to see. Without one, it is the whole map. */
export type Goal =
  | { readonly place: PlaceId; readonly isGuided?: boolean }
  | { readonly buoy: Buoy }
  | { readonly buoys: 'all' }
  /** On its own day and at its best hour, whatever day it is today. */
  | { readonly festival: FestivalId }
  /** Something that hides. It comes out for who comes to see it. */
  | { readonly secret: SecretId };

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
  /** One of the three stones over the ría. */
  readonly onNetwork: (network: NetworkId) => void;
  /** Somebody has found something that nobody announces. Some have more than one thing to say. */
  readonly onSecret: (secret: SecretId, saying: number) => void;
  /** The visitor has taken the map in their hands. */
  readonly onExplore: () => void;
  /** Something has begun that has to be seen: the page makes room for it. */
  readonly onWatch: () => void;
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
  /** So many times farther. Less than one is nearer. */
  zoomBy(times: number): void;
  readonly isFromAbove: boolean;
}

export interface World {
  readonly steering: Steering;
  /** Another hour or another weather. With null, the ones of Galicia now. */
  chooseSky(choice: Partial<SkyChoice>): void;
  /** What sky it is. Null while there is no map. */
  readonly sky: SkyNow | null;
  /** Gets to the end of the entrance at once. */
  skip(): void;
  /** Without a goal, to the whole map: it is what every button that leads there says. */
  goTo(goal: Goal | undefined): void;
  goToOverview(): void;
  cover(cover: Cover): void;
  /** Turns the sound on or off. If nobody has pressed anything yet, it begins with the first press. */
  listen(isOn: boolean): void;
  /** Fireworks for a few seconds, over whatever the visitor is looking at. */
  celebrate(): void;
  /** Somebody has found something for the first time, and it has no music of its own. */
  chime(): void;
  stop(): void;
}

/** Somebody comes to see him: he does not make them wait. */
const isHim = (what: Goal | undefined) =>
  what !== undefined && 'place' in what && what.place === 'borja';
/** Who has to come out for who comes to see them. His brother too, and not always is he there. */
const whoComes = (what: Goal | undefined): SecretId | null => {
  if (what && 'secret' in what) return what.secret;
  return what && 'place' in what && what.place === 'brother' ? 'mauro' : null;
};
const dayOf = (what: Goal | undefined) => (what && 'festival' in what ? what.festival : null);

const nothing = () => {};
const noWorld: World = {
  steering: {
    turn: nothing,
    faceNorth: nothing,
    zoomTo: nothing,
    lookAt: nothing,
    flip: nothing,
    zoomBy: nothing,
    isFromAbove: false,
  },
  chooseSky: nothing,
  sky: null,
  skip: nothing,
  goTo: nothing,
  goToOverview: nothing,
  cover: nothing,
  listen: nothing,
  celebrate: nothing,
  chime: nothing,
  stop: nothing,
};

/** With this much room, the general view goes from the last buoy to the campus of Vigo. */
const roomForTheCountry = 1.34;
/** And this is what was left next to the card when the views of the places were chosen. */
const roomForAPlace = 1.15;
/** One for the shadows, which are the dearest, and one as it is going to be, to know what it costs. */
const rehearsalsNeeded = 2;
/** If the last one was slow it may have been learning still. Before thinking badly of a card, it is asked again. */
const secondChances = 2;
const isDoubtful = 0.12;
/** Seconds. Not even a small one with no shadows should take this. */
const hopeless = 0.4;
/** Seconds that a visitor waits for everything to be here. After that, the map opens with what there is. */
const patience = 10;
/** Milliseconds with nothing big moving, and then a phone may rest. */
const restsAfter = 1500;
const secondsToLand = 1.3;
/** What travels first of a piece: how it is seen from afar, if it has that version. */
const weightOf = ({ weight, far }: Layer): number => far ?? weight;
/** Metres from the lens to the first thing that is drawn. The nearer it is, the worse the card tells what is behind what. */
const nearest = 1;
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
  onNetwork,
  onSecret,
  onExplore,
  onWatch,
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
    // Asking the card if each shader is right stops everything until it answers. While working, it is worth it
    renderer.debug.checkShaderErrors = import.meta.env.DEV;
  } catch {
    onState('failed');
    return noWorld;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  drawByProgram(renderer);

  const scene = new Scene();
  // Who is hidden does not need to know where it is: see `placeEverybody`
  scene.matrixWorldAutoUpdate = false;
  const camera = new PerspectiveCamera(fieldOfView, 1, nearest, 3000);
  const sun = new DirectionalLight();
  const ambient = new HemisphereLight();
  const isBuilding = building !== null;
  const sky = createSky(isBuilding);
  const sea = createSea(isBuilding);
  const beam = createBeam();
  const rain = createRain(onPhone());
  const lightning = createLightning({
    calm,
    onThunder(at, loud) {
      hearing?.once('thunder', at, loud);
    },
  });
  sun.castShadow = true;
  // On a phone the whole map is as wide as a hand, and four times fewer dots are all that it can show
  const isPhone = onPhone();
  const finestShadows = isPhone ? 2048 : 4096;
  sun.shadow.mapSize.setScalar(finestShadows);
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
  scene.add(sky.mesh, sea.mesh, beam.mesh, rain.lines, lightning.bolt, sun, sun.target, ambient);
  const dust = createDust();
  const fireworks = createFireworks({
    view: () => helm.view,
    onBurst(at, size) {
      hearing?.once('firework', at, Math.min(1, 0.4 + size * 0.12));
    },
  });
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
      lightning,
      {
        paint(mood) {
          paintStreetLight(mood);
          lightLetters(mood);
          dust.paint(mood);
          fireworks.paint(mood);
          inhabitants?.paint(mood);
          borja?.paint(mood);
        },
      },
    ],
    calm,
    onSky,
  });

  /**
   * How big the canvas is on the page. It is asked several times in each drawing, and each time that somebody asks a
   * page for a size it has to work out first where everything is.
   */
  const size = { width: canvas.clientWidth, height: canvas.clientHeight };
  const isTall = () => size.height > size.width && size.width <= 760;
  const viewOf = (views: Views) => (isTall() ? views.tall : views.wide);
  /** Every layer is here, and then it has been drawn with all of them. */
  let isAllHere = false;
  let isAllDrawn = false;
  /**
   * Building it while it arrives makes a phone stumble, and then nobody sees it. So first everything is
   * gathered, with nothing moving, and then it is shown. On a computer who comes to see a place can start
   * looking round before.
   */
  let gathers = isBuilding || isPhone;
  /** How many times it has been drawn for nobody, so that the card has everything before it begins. */
  let rehearsals = 0;
  let isRehearsed = false;
  /** Something has arrived that the card has not seen yet. */
  let hasNews = false;
  /** How many of those drawings in a row have been hopelessly slow. */
  let slowOnes = 0;
  const oneDot = new Uint8Array(4);
  /** The visitor knows it. */
  let complete = false;
  let covered: Cover = { top: 0, right: 0, bottom: 0 };
  const freeAspect = () => (size.width - covered.right) / size.height;
  /** The general view, from as far as it takes to fit in what the card leaves free. */
  function wholeCountry(): CameraView {
    const view = viewOf(overview);
    return isTall() ? view : fitTo(view, freeAspect(), roomForTheCountry);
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
  function chosenView(what: Goal): CameraView {
    if ('place' in what) {
      const own = what.isGuided ? visitViews[what.place] : undefined;
      return viewOf(own ?? placesOnMap[what.place]);
    }
    if ('secret' in what) {
      // The old code is typed anywhere
      return viewOf(what.secret === 'konami' ? overview : secretViews[what.secret]);
    }
    if ('buoys' in what) return viewOf(buoysFromLand);
    return 'buoy' in what ? viewOfBuoy(what.buoy) : viewOf(festivalsOnMap[what.festival]);
  }
  function viewFor(what: Goal | undefined): CameraView {
    if (!what || ('secret' in what && what.secret === 'konami')) return wholeCountry();
    const view = chosenView(what);
    if (isTall()) return view;
    const { distance, ...rest } = fitPlace(view, freeAspect(), roomForAPlace);
    const { farthest = Infinity } = 'place' in what ? placesOnMap[what.place] : {};
    return { ...rest, distance: Math.min(distance, farthest) };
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

  /** Somebody has moved the map with their hands: from then on it goes where they say. */
  let isTaken = false;
  const helm = createHelm({
    canvas,
    size,
    start: viewFor(goal),
    calm,
    middle: () => ({
      x: (size.width - covered.right) / 2,
      y: (size.height - covered.bottom + covered.top) / 2,
    }),
    onPress: (x, y) => {
      const found = pointing.find(x, y);
      if (!found) return;
      if ('touch' in found) found.touch();
      else if ('buoy' in found) onBuoy(found.buoy);
      else if ('network' in found) onNetwork(found.network);
      else onPlace(found.place);
    },
    onLeave() {
      isTaken = true;
      isBorjaWanted = isHim(place);
      cinema.leave();
      onExplore();
    },
    relief: {
      floorAt: (x, z) => ground.smoothAt(x, z),
      roofAt: (x, z) => {
        // Only once everything is here: until then it would be old each time
        if (!surveyor.isDone) return 0;
        roofs ??= allThatIsTall();
        return roofs(x, z);
      },
      finds: (from, way) => tops.hit(from, way),
    },
  });
  const cinema = createCinema({ helm, hours, isTall });
  const tell = () => {
    onView(helm.view, !isSameView(helm.view, viewFor(undefined)));
  };
  let roofs: ReturnType<HeightMap['bulk']> | null = null;
  /** Houses and trees: what somebody would not want to be inside of. */
  function allThatIsTall(): ReturnType<HeightMap['bulk']> {
    const houses = tops.bulk();
    const trees = createHeightMap(groundArea);
    many.visit((x, y, z, radius) => {
      // A bush is not in the way. And the ball of a tree is wider than its leaves
      if (radius > 0.65) trees.stand({ x, y: y + radius * 0.85, z }, radius * 0.7);
    });
    return (x, z) => Math.max(houses(x, z), trees.at(x, z));
  }
  /** Only the ground, and the top of everything. */
  const ground = createHeightMap(groundArea);
  const tops = createHeightMap(groundArea);
  const surveyor = createSurveyor();
  const halo = createHalo(ground);
  /** What somebody has come to see. Without one, it is the whole country. */
  let place = goal;
  let isBorjaWanted = isHim(goal);
  let hearing: Hearing | null = null;
  let borja: Borja | null = null;
  const onScreen = new Vector3();
  const lookout = createLookout();
  /** Trees, stones and blades of grass: the ones that are seen from here, and with the detail that is seen. */
  const many = createMany(isPhone);
  /** Towns, from afar and as they are. */
  const versions = createTwoVersions(isPhone);
  const { prepare } = createWorkshop(renderer, scene, camera);
  /** Whoever has joints. Nobody is seen until the card knows how to draw them all at once. */
  const company = createCompany();
  company.mesh.visible = false;
  scene.add(company.mesh);
  function join(somebody: Object3D): void {
    company.join(somebody);
    if (company.mesh.visible) return;
    void (async () => {
      await prepare([company.mesh]);
      company.mesh.visible = true;
      changed = true;
      shadowsAreOld = true;
    })();
  }
  const secrets = createSecrets({
    ground,
    tops,
    dust,
    calm,
    hearing: () => hearing,
    borja: () => borja,
    isBorjaWanted: () => isBorjaWanted,
    eye: () => camera.position,
    isSeen({ x, y, z }) {
      const { x: across, y: down, z: away } = onScreen.set(x, y, z).project(camera);
      const right = 1 - (covered.right / size.width) * 2;
      const bottom = (covered.bottom / size.height) * 2 - 1;
      return away < 1 && across > -0.95 && across < right && down > bottom && down < 0.95;
    },
    onSecret,
    filming: () => cinema.score?.id ?? null,
    onFilm(film) {
      cinema.begin(film);
      onWatch();
    },
    prepare,
  });
  scene.add(halo.group, dust.cloud, fireworks.sky);
  /** Only while a film is being made. */
  let operator: Operator | null = null;
  const pointing = createPointing({
    canvas,
    size,
    camera,
    halo,
    tops,
    buoys: () => inhabitants?.afloat ?? [],
    toys: (eye, way) => (entrance ? null : secrets.find(eye, way)),
    isQuiet: () =>
      complete &&
      !calm &&
      !place &&
      !entrance &&
      !cinema.isOn &&
      !document.hidden &&
      !operator?.isFilming,
    free: () => ({
      right: size.width - covered.right,
      bottom: size.height - covered.bottom,
      controls: isTall()
        ? { left: size.width - 160, right: size.width, bottom: 150 }
        : { left: 0, right: 230 * bigger, bottom: 280 * bigger },
    }),
    onPlate,
  });

  const isNight = () => hours.mood.night > 0.5;
  /** What is only there by day, or by night. */
  const timed: { group: Group; only: Layer['only'] }[] = [];
  let copita: ReturnType<typeof createCopita> | null = null;
  let lp45: Lp45 | null = null;

  /** Who lives on the map, and comes when it is complete. */
  let inhabitants: Inhabitants | null = null;
  /** Layers where some of them live. */
  let vines: Group | null = null;
  let turbines: Group | null = null;

  // What is held in a hand has a battery, and gets hot
  const isInHand = isPhone || matchMedia('(pointer: coarse)').matches;
  const pace = createPace(Math.min(isPhone ? 1.75 : 2, devicePixelRatio || 1), isInHand);
  /** When something big moved for the last time: the camera, a scene, a piece that lands. In milliseconds. */
  let lastMove = 0;
  /** Seconds since the last drawing. What lives on the map has to live all of them. */
  let unseen = 0;
  let changed = true;
  let shadowsAreOld = true;

  /** What a piece that has just arrived does not know yet: how much light there is. */
  function paint(): void {
    changed = true;
    shadowsAreOld = true;
    hasNews = true;
    hours.repaint();
    for (const { group, only } of timed) group.visible = (only === 'night') === isNight();
  }

  inhabitants = createInhabitants({
    scene,
    ground,
    hours,
    buoys,
    calm,
    eye: () => camera.position,
    isInPicture: lookout.sees,
    isHopeless: () => pace.hopeless,
    bringCreatures: (boatsIn, isStill) => secrets.bringCreatures(boatsIn, isStill),
    bringToys: (isRoadFree, isStill) => secrets.bringToys(isRoadFree, isStill),
    bringBrothers: (isStill) => secrets.bringBrothers(isStill),
    bringWinks: (isStill, onArrival, boatsIn) => secrets.bringWinks(isStill, onArrival, boatsIn),
    bringNight: () => secrets.bringNight(),
    isBandWanted: () => place !== undefined && 'place' in place && place.place === 'fiesta',
    onToys: (toys) => {
      secrets.addToys(toys);
    },
    onNeighbour(opens) {
      if (opens) onPlace(opens);
    },
    onSound: (what, at, strength) => hearing?.once(what, at, strength),
    onFoot: () => secrets.onFoot(),
    cowsCross: () => secrets.cowsCross(),
    prepare,
    changeMany: many.change,
    join,
    onArrival: paint,
  });
  inhabitants.goToDay(dayOf(goal));

  /** What matters goes in the middle of what nothing covers. */
  function centre(): void {
    const { width: clientWidth, height: clientHeight } = size;
    camera.setViewOffset(
      clientWidth,
      clientHeight,
      covered.right / 2,
      (covered.bottom - covered.top) / 2,
      clientWidth,
      clientHeight,
    );
    // The entrance looks through a window of its own, and the line above has just taken it away
    entrance?.advance(0);
    changed = true;
  }

  /** How much bigger than on a laptop the instruments are: with the screen. */
  let bigger = 1;
  function resize(): void {
    bigger = proportion();
    size.width = canvas.clientWidth;
    size.height = canvas.clientHeight;
    if (size.width === 0 || size.height === 0) return;
    renderer.setPixelRatio(pace.sharpness);
    renderer.setSize(size.width, size.height, false);
    camera.aspect = size.width / size.height;
    centre();
  }

  const arrived = new Set<LayerFile>();
  let entrance: Entrance | null = building
    ? createEntrance({
        scene,
        camera,
        drawing: building.drawing,
        screen: () => ({ width: size.width, height: size.height }),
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
    if (complete) begin();
  }

  /**
   * On a phone, or on a tablet that stands up, the whole country is a stain of colours and nobody knows what to do with
   * it. It begins there and comes down to a square with somebody who says hello: from that near, one wants to touch it.
   */
  const comesDown = () => isInHand && size.height > size.width && !place && !isTaken;
  /** Everything is here and nobody is building it: who lives on the map comes, and the visit begins. */
  function begin(): void {
    const isWelcome = comesDown();
    // Whoever says hello has to be there, and not playing with his brother
    isBorjaWanted ||= isWelcome;
    inhabitants?.come({ vines, turbines });
    if (isWelcome) helm.flyTo(welcome);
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

  /** It is complete when it has been drawn, and not before: with no graphics card that takes seconds. */
  function finish(): void {
    complete = true;
    onState('complete');
    if (!entrance) begin();
  }

  /** Small and with no shadows, for nobody: what has just arrived goes to the card now, and not all at the end. */
  function sketch(): void {
    hasNews = false;
    renderer.setPixelRatio(0.25);
    lookFromHere();
    const cost = costOfDrawing();
    slowOnes = cost > hopeless ? slowOnes + 1 : 0;
    if (slowOnes < 2) return;
    // There is no card here, or as if there were none. Then it is better to see the map as it arrives, with no scene
    pace.expect(cost);
    openAsItIs();
  }

  /** The rest lands while they look. */
  function openAsItIs(): void {
    gathers = false;
    resize();
    if (arrived.size >= layersToStart) onState('ready');
  }

  /** Where each thing is on the map. More than half of who lives here is not there now, or is waiting for its scene. */
  function placeEverybody(): void {
    for (const thing of scene.children) if (thing.visible) thing.updateMatrixWorld();
    company.follow();
  }

  function draw(): void {
    placeEverybody();
    const isWithShadows = renderer.shadowMap.needsUpdate;
    if (isWithShadows) many.castShadows(true);
    renderer.render(scene, camera);
    if (isWithShadows) many.castShadows(false);
  }

  function costOfDrawing(): number {
    const before = performance.now();
    draw();
    // Asking for one dot waits until the card has finished, and then it is known what a drawing costs
    const gl = renderer.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, oneDot);
    return (performance.now() - before) / 1000;
  }

  function lookFromHere(): void {
    if (!entrance) {
      const { view } = helm;
      const { x, y, z } = cameraPosition(view);
      camera.position.set(x, y, z);
      camera.lookAt(view.x, view.y, view.z);
    }
    sky.mesh.position.copy(camera.position);
  }

  /** The first drawing of all is the dearest: the textures travel to the card, and the shadows with them. */
  function rehearse(): void {
    rehearsals += 1;
    const isFirst = rehearsals === 1;
    hours.update(0);
    resize();
    // Its shadows are as fine as they will be, and the picture is small: nobody is looking
    if (isFirst) renderer.setPixelRatio(0.25);
    lookFromHere();
    renderer.shadowMap.needsUpdate = shadowsAreOld;
    shadowsAreOld = false;
    const cost = costOfDrawing();
    if (rehearsals < rehearsalsNeeded) return;
    if (cost > isDoubtful && rehearsals < rehearsalsNeeded + secondChances) return;
    isRehearsed = true;
    pace.expect(cost);
    onState('ready');
  }

  /**
   * The card knows how to draw the sky, the sea and everything that is here from the beginning. It learns by itself,
   * without stopping anybody. Drawing before that would be waiting for it with the page stuck.
   */
  let isWarm = false;
  void (async () => {
    await renderer.compileAsync(scene, camera);
    isWarm = true;
  })();

  const card = renderer.getContext();
  const backlog = card instanceof WebGL2RenderingContext ? createBacklog(card) : null;
  const lookedAt = new Vector3();
  let isSimple = false;
  let stopped = false;
  let last = performance.now();
  const began = last;
  renderer.setAnimationLoop((now) => {
    const turnBegan = performance.now();
    const passed = (now - last) / 1000;
    last = now;
    unseen += passed;
    const isGathering = gathers && rehearsals === 0;
    // One heavy thing in each frame: this one, or a look at what has just arrived
    const looks = isGathering && hasNews && isWarm;
    if (!looks) surveyor.work(isGathering ? 7 : 4);
    if (gathers && !isRehearsed) {
      if (!isAllHere || !surveyor.isDone) {
        if (looks) sketch();
        // On a slow network, a map with four towns is better than a drawing with a percentage
        const isTired = now - began > patience * 1000 && arrived.size >= layersToStart;
        if (isTired && !isAllHere) openAsItIs();
        return;
      }
      rehearse();
      return;
    }
    if (!isWarm) return;
    if (isAllDrawn && !complete && surveyor.isDone) finish();
    const elapsed = pace.step(passed);
    if (pace.hopeless && !isSimple) {
      isSimple = true;
      sky.simplify();
    }
    const light = hours.update(elapsed);
    if (light.changed) {
      changed = true;
      for (const { group, only } of timed) group.visible = (only === 'night') === isNight();
    }
    if (light.shadows) shadowsAreOld = true;
    if (lightning.move(passed, camera)) {
      const { at, power } = lightning.flash;
      hours.flare(power);
      sky.flare(at, power);
      sea.flare(power);
      changed = true;
      lastMove = now;
    }
    if (entrance) {
      // A stall must not be a jump. And whoever cannot see it step by step is taken to the end
      if (pace.overwhelmed && complete) finishEntrance();
      else {
        entrance.advance(Math.min(0.05, passed));
        if (entrance.isLit) hours.choose({ hour: null, weather: null });
        if (entrance.isOver) finishEntrance();
      }
      changed = true;
      lastMove = now;
    } else if (helm.update(elapsed)) {
      changed = true;
      lastMove = now;
      pointing.disturb();
      tell();
    }
    if (cinema.isOn || cinema.zoom !== 1) {
      changed = true;
      lastMove = now;
    }
    if (landing.length > 0) {
      land(elapsed);
      changed = true;
      lastMove = now;
    }
    const stones = secrets.move(elapsed);
    if (stones.picture) {
      changed = true;
      lastMove = now;
    }
    if (stones.shadows) shadowsAreOld = true;
    const works = lp45?.build(calm ? 99 : elapsed, isNight());
    if (works?.moved) changed = true;
    if (works?.shadow) shadowsAreOld = true;
    const quiet = complete && now - lastMove > restsAfter;
    const isBehind = backlog?.isBehind(now) ?? false;
    if (!pace.shouldDraw(passed, { loading: !isAllHere, changed, quiet, isBehind })) return;
    changed = false;
    const step = Math.min(0.1, unseen);
    unseen = 0;
    if (renderer.getPixelRatio() !== pace.sharpness) resize();
    const seconds = now / 1000;
    if (!calm) {
      const wasGrowing = inhabitants?.isGrowing ?? false;
      inhabitants?.move(step, seconds);
      if (wasGrowing) {
        changed = true;
        shadowsAreOld ||= !inhabitants?.isGrowing;
      }
    }
    // After who it follows has moved. Before, the camera would always be a drawing late, and they would tremble
    if (cinema.update(step)) tell();
    if (!entrance) {
      const { view } = helm;
      const { x, y, z } = cameraPosition(view);
      camera.position.set(x, y, z);
      camera.lookAt(view.x, view.y, view.z);
      // A film goes nearer than anybody can: what passes before the lens would be seen cut open
      const near = Math.max(0.15, Math.min(nearest, view.distance / limits.distance[0]));
      if (camera.zoom !== cinema.zoom || camera.near !== near) {
        camera.zoom = cinema.zoom;
        camera.near = near;
        camera.updateProjectionMatrix();
      }
    }
    if (isSetOpen && operator?.isFilming) {
      operator.hold(camera);
      halo.group.visible = false;
    }
    if (!entrance) {
      camera.updateMatrixWorld();
      pointing.update(step);
      halo.update(step, helm.view.distance);
    }
    sky.mesh.position.copy(camera.position);
    camera.updateMatrixWorld();
    const isAnother = lookout.look(camera, canvas.height);
    many.look(lookout.sight, versions.look(lookout.sight) || isAnother);
    if (calm && isAnother) inhabitants?.look();
    if (complete && !entrance) versions.bring(bringWhole);
    // Whoever asks for less movement has it still
    beam.move(calm ? 0 : now / 1000, entrance?.lamp ?? 1);
    if (!calm) {
      sky.move(seconds);
      rain.move(seconds, camera.position, lookedAt.set(helm.view.x, helm.view.y, helm.view.z));
      sea.move(seconds);
      if (dust.move(seconds)) changed = true;
      if (fireworks.move(step, seconds)) {
        changed = true;
        lastMove = now;
      }
      // When he goes for a walk she goes with him
      if (borja?.live(step, seconds, camera.position, copita?.isResting ?? true))
        shadowsAreOld = true;
      copita?.run(step, seconds, borja?.beside ?? null);
    }
    // Shadows draw the whole map again. A machine that cannot keep up waits for the last piece
    if (shadowsAreOld && (isAllHere || !pace.overwhelmed)) {
      renderer.shadowMap.needsUpdate = true;
      shadowsAreOld = false;
    }
    draw();
    backlog?.asked(now);
    pace.worked((performance.now() - turnBegan) / 1000);
    isAllDrawn = isAllHere;
  });

  /** A piece with all its faces, for when somebody is near. It arrives with its shaders made, so that nobody notices. */
  async function bringWhole(layer: Layer): Promise<Group | null> {
    const group = await loadOrSkip(layer, { water: sea.rivers, isBuilding: false, isPhone });
    if (!group || stopped) return null;
    group.visible = false;
    group.name = `${layer.file}-whole`;
    group.traverse((object) => {
      object.matrixAutoUpdate = false;
    });
    await Promise.all([renderer.compileAsync(group, camera, scene), layDown(renderer, group)]);
    if (stopped) return null;
    many.add(group);
    // Its windows have just arrived, and they do not know what time it is
    paint();
    return group;
  }

  function settle(piece: Group, layer: Layer): void {
    roofs = null;
    const { file, arrives, only, far } = layer;
    const group = far === undefined ? piece : versions.put(layer, piece);
    group.name = file;
    if (file === 'copita') {
      copita = createCopita(group);
      copita.group.visible = !entrance;
      secrets.bringCopita(copita);
      scene.add(copita.group);
      join(copita.group);
      return;
    }
    if (file === 'borja') {
      borja = createBorja(group);
      borja.group.visible = !entrance;
      borja.paint(hours.mood);
      borja.group.updateMatrixWorld(true);
      surveyor.measure(borja.group, tops);
      scene.add(borja.group);
      join(borja.group);
      paint();
      return;
    }
    if (file === 'lp45') {
      lp45 = createLp45(group, { isThere: calm || (entrance !== null && isNight()) });
    } else if (only) timed.push({ group, only });
    group.traverse((object) => {
      object.matrixAutoUpdate = false;
    });
    if (arrives === 'from-above' && !calm && !entrance) {
      group.matrixAutoUpdate = true;
      group.position.y = heightOfArrival;
      landing.push({ group, seconds: 0 });
    }
    scene.add(group);
    many.add(group);
    if (file === 'ground') surveyor.measure(group, ground);
    if (file === 'letters') secrets.bringLetters(group);
    if (file === 'antenna') turbines = group;
    if (file === 'nature') vines = group;
    if (file !== 'beyond' && file !== 'grass' && file !== 'rivers') surveyor.measure(group, tops);
    paint();
  }

  // Nobody waits for it: if it comes when the map is already seen, its sky changes little by little
  void (async () => {
    const forecast = await loadForecast();
    if (!stopped) hours.learn(forecast);
  })();

  void (async () => {
    const total = layers.reduce((sum, layer) => sum + weightOf(layer), 0);
    const onTheWay: Promise<Group | null>[] = [];
    /** How much of each layer is here, from 0 to 1. */
    const parts = layers.map(() => 0);
    const count = (index: number, part: number) => {
      parts[index] = Math.max(parts[index] ?? 0, part);
      const arrivedNow = layers.reduce((sum, one, at) => sum + weightOf(one) * (parts[at] ?? 0), 0);
      const share = arrivedNow / total;
      // Not everything is travelling: what has arrived has to be put in its place, and that counts too
      const placed = arrived.size / layers.length;
      onProgress(Math.floor((gathers ? share * 0.85 + placed * 0.14 : share) * 100));
    };
    for (const [index, layer] of layers.entries()) {
      // What is seen first arrives first, also on a slow network. The next ones travel meanwhile
      onTheWay.push(
        ...layers.slice(onTheWay.length, index + (gathers ? 7 : 3)).map(async (next) =>
          loadOrSkip(next, {
            water: sea.rivers,
            isBuilding,
            fromAfar: true,
            isPhone,
            onPart: (part) => {
              count(layers.indexOf(next), part);
            },
          }),
        ),
      );
      // eslint-disable-next-line no-await-in-loop
      const group = await onTheWay[index];
      if (stopped) return;
      if (group) {
        // eslint-disable-next-line no-await-in-loop
        await Promise.all([renderer.compileAsync(group, camera, scene), layDown(renderer, group)]);
        if (stopped) return;
        // It comes from the turn of a drawing, which has already had enough
        // eslint-disable-next-line no-await-in-loop
        await nextTurn();
        // These ones are not of the map: they walk on it
        const isLoose = layer.file === 'copita' || layer.file === 'borja';
        // eslint-disable-next-line no-await-in-loop
        if (entrance && !isLoose) await entrance.prepare(group);
        // eslint-disable-next-line no-await-in-loop
        await nextTurn();
        if (stopped) return;
        settle(group, layer);
      } else if (index === 0) {
        // Without ground there is no world. Without a town there is a gap, and that is all
        onState('failed');
        return;
      }
      arrived.add(layer.file);
      count(index, 1);
      if (index + 1 === layersToStart && !gathers) onState('ready');
    }
    if (import.meta.env.DEV) {
      const own = await loadOwnLayer({ water: sea.rivers, isBuilding });
      if (stopped) return;
      if (own) {
        await entrance?.prepare(own);
        settle(own, ownLayer);
      }
    }
    isAllHere = true;
    // Only the last look is left, and whoever waits is told
    onProgress(100);
    // The shadows that were waiting for the last piece
    changed = true;
  })();

  /** Where the visitor is and what is happening there, for the ear. */
  function here() {
    const { x, y, z } = earOf(camera.position, helm.view, isTall());
    const [east, , south] = camera.matrixWorld.elements;
    const { mood } = hours;
    return {
      listener: { x, y, z, right: { x: east, z: south } },
      now: {
        night: mood.night,
        rain: mood.rain,
        wind: mood.wind,
        mist: mood.mist,
        festival: inhabitants?.festival ?? null,
        band: inhabitants?.isPlaying ?? false,
        // The same clock as the light that is seen
        arc:
          calm || workAt(hours.hour, mood.rain) !== 'welds' ? 0 : arcIn(performance.now() / 1000),
        duel: secrets.areFencing,
        cheers: inhabitants?.cheers ?? 0,
      },
      score: cinema.score ?? secrets.score,
    };
  }

  secrets.summon(whoComes(goal));
  const watch = new ResizeObserver(resize);
  watch.observe(canvas);
  paint();
  resize();
  tell();

  if (isSetOpen) {
    operator = openFilmSet(
      {
        look(view) {
          helm.flyTo(view, true);
        },
        sky(choice) {
          hours.choose(choice);
          changed = true;
        },
        press(at) {
          const eye = camera.position;
          const way = add(at, eye, -1);
          const touch = secrets.find(eye, scale(way, 1 / lengthOf(way)));
          touch?.();
          return touch !== null;
        },
        brothers(plan) {
          secrets.askBrothers(plan);
        },
        cost: costOfDrawing,
      },
      scene,
      camera,
      renderer,
    );
  }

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
      zoomBy(times) {
        helm.comeTo(helm.view.distance * times);
      },
      get isFromAbove() {
        return isAbove(helm.view);
      },
    },
    chooseSky(choice) {
      hours.choose(choice);
      changed = true;
    },
    get sky() {
      return hours.sky;
    },
    skip() {
      entrance?.skip();
    },
    goTo(next) {
      cinema.leave();
      if (entrance) finishEntrance();
      place = next;
      isBorjaWanted = isHim(next);
      inhabitants?.goToDay(dayOf(next));
      secrets.summon(whoComes(next));
      helm.flyTo(viewFor(next));
    },
    goToOverview() {
      cinema.leave();
      place = undefined;
      isBorjaWanted = false;
      inhabitants?.goToDay(null);
      secrets.summon(null);
      helm.flyTo(viewFor(undefined));
    },
    cover(next) {
      if (helm.isInHand && !entrance) {
        // The card folds because somebody is dragging the map: it must not slip from their finger
        helm.steady(() => {
          covered = next;
          centre();
        });
        return;
      }
      // Whoever has not moved keeps seeing the same, with more room or with less
      const isWatching = helm.isStill && isSameView(helm.view, viewFor(place));
      covered = next;
      centre();
      if (isWatching && !entrance) helm.flyTo(viewFor(place), true);
    },
    celebrate() {
      fireworks.begin();
      // From the door of a house nobody sees them: a step back, and the eyes up
      const { view } = helm;
      if (view.distance < 60 || view.elevation > 0.4) {
        helm.flyTo({ ...view, distance: Math.max(74, view.distance), elevation: 0.16 });
      }
    },
    chime() {
      hearing?.chime();
    },
    listen(isOn) {
      if (isOn) hearing ??= startHearing(here, () => complete);
      else {
        hearing?.stop();
        hearing = null;
      }
    },
    stop() {
      stopped = true;
      inhabitants?.leave();
      hearing?.stop();
      entrance?.finish();
      renderer.setAnimationLoop(null);
      watch.disconnect();
      helm.stop();
      pointing.stop();
      nightMaterials.clear();
      forgetPictures();
      letGo(renderer, scene);
    },
  };
}
