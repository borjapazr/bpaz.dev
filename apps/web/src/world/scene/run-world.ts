import type { PlaceId, SecretId } from '@bpaz/contracts';
import { type CameraView, type NetworkId, welcome } from '@bpaz/map-data';
import { type Group, type Object3D, Vector3 } from 'three';

import { proportion } from '../../shared/stage/proportion.ts';
import { isCalm } from '../../shared/ui/is-calm.ts';
import { inHand, onPhone } from '../../shared/ui/on-phone.ts';
import { cameraPosition, isSameView, limits } from '../domain/camera.ts';
import { festivalOf, type Goal, isBorja, viewFor, whoComes } from '../domain/goal.ts';
import type { Buoy } from '../domain/life/buoys.ts';
import { workAt } from '../domain/life/shed.ts';
import { arcIn } from '../domain/life/welder.ts';
import { createPace } from '../domain/pace.ts';
import { createRehearsal } from '../domain/rehearsal.ts';
import { earOf } from '../domain/soundscape.ts';
import { add, lengthOf, scale } from '../domain/vector.ts';
import { loadForecast } from '../forecast/load-forecast.ts';
import { type Layer, type LayerFile, layersToStart, ownLayer } from '../layers.ts';
import { overTheScreen } from '../over-the-screen.ts';
import { createBacklog } from './backlog.ts';
import { createBeam } from './beam.ts';
import { type Borja, createBorja } from './borja.ts';
import { bringLayers } from './bring-layers.ts';
import { createCompany } from './company.ts';
import { createCopita } from './copita.ts';
import { createDust } from './dust.ts';
import { createEntrance, type Entrance } from './entrance.ts';
import { isSetOpen, openFilmSet, type Operator } from './film-set.ts';
import { createCinema } from './film.ts';
import { createFireworks } from './fireworks.ts';
import { createHalo } from './halo.ts';
import { type Hearing, startHearing } from './hearing.ts';
import { createHours, type SkyChoice, type SkyNow } from './hours.ts';
import { createInhabitants, type Inhabitants } from './inhabitants.ts';
import { createLanding } from './landing.ts';
import { letGo, letGoOfPiece } from './let-go.ts';
import { lightLetters } from './letters.ts';
import { createLightning } from './lightning.ts';
import { forgetPictures, loadOrSkip, loadOwnLayer } from './load-layer.ts';
import { createLookout } from './lookout.ts';
import { createLp45, type Lp45 } from './lp45.ts';
import { createMany } from './many.ts';
import { createNightLights, nightMaterials } from './night-lights.ts';
import { nearest, openScene, shadowPaper } from './open-scene.ts';
import { closePictures, layDown } from './picture.ts';
import { createPointing, type PlateOnScreen } from './pointing.ts';
import { createRain } from './rain.ts';
import { createRelief } from './relief.ts';
import { createSea } from './sea.ts';
import { createSecrets } from './secrets.ts';
import { createSky } from './sky.ts';
import { createHelm } from './steer.ts';
import { createSteering } from './steering.ts';
import { loadStreetLight, paintStreetLight } from './street-light.ts';
import { nextTurn } from './turns.ts';
import { createTwoVersions } from './two-versions.ts';
import { createWorkshop } from './workshop.ts';
import { type Building, type Cover, noWorld, type World, type WorldState } from './world.ts';

/** Where somebody was and what they saw, to take them back there. */
export interface Whereabouts {
  readonly view: CameraView;
  readonly sky: Partial<SkyChoice>;
}

interface Options {
  readonly canvas: HTMLCanvasElement;
  /** Where to start. */
  readonly goal: Goal | undefined;
  /** The card has been taken away before: here is where they were. */
  readonly were: Whereabouts | null;
  /** This device does not have room for the whole map. See `domain/losses.ts`. */
  readonly isLight: boolean;
  /** The card has gone, and nothing more can be drawn here. */
  readonly onLost: (whereabouts: Whereabouts) => void;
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

/** Seconds that a visitor waits for everything to be here. After that, the map opens with what there is. */
const patience = 10;
/** Dots of the picture for each one of the page, while nobody is looking. */
const small = 0.25;
/** Milliseconds with nothing big moving, and then a phone may rest. */
const restsAfter = 1500;

/** Runs the world on a canvas. React only says where to go; everything else happens here. */
export function runWorld({
  canvas,
  goal,
  were,
  isLight,
  buoys,
  onLost,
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
  const calm = isCalm();
  const isBuilding = building !== null;
  const isInHand = inHand();
  let stopped = false;
  const open = openScene(canvas, {
    isInHand,
    isLight,
    isOverThePage: isBuilding,
    onLost() {
      const { view } = helm;
      stop();
      onLost({ view, sky: hours.choice });
    },
  });
  if (!open) {
    onState('failed');
    return noWorld;
  }
  const { renderer, scene, camera, sun, ambient } = open;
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
  scene.add(sky.mesh, sea.mesh, beam.mesh, rain.lines, lightning.bolt);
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
    painted: [
      sky,
      sea,
      beam,
      rain,
      lightning,
      {
        paint(mood) {
          nightLights.paint(mood);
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
  const size = { width: canvas.clientWidth, height: canvas.clientHeight, screen: 1 };
  /** What of it is over and under the screen of the browser. What is framed is framed in the screen. */
  let over = overTheScreen();
  size.screen = size.height - over.above - over.below;
  const isTall = () => size.screen > size.width && size.width <= 760;
  /** Every layer is here, and then it has been drawn with all of them. */
  let isAllHere = false;
  let isAllDrawn = false;
  /** On a computer, who comes to see a place can start looking round before. */
  const rehearsal = createRehearsal(isBuilding || isInHand);
  /** Something has arrived that the card has not seen yet. */
  let hasNews = false;
  const oneDot = new Uint8Array(4);
  /** The visitor knows it. */
  let complete = false;
  let covered: Cover = { top: over.above, right: 0, bottom: over.below, beside: 0 };
  /** The page tells it of its screen, and here it is of all the map. */
  const ofTheMap = (cover: Cover): Cover => ({
    ...cover,
    top: cover.top + over.above,
    bottom: cover.bottom + over.below,
  });
  /** Where that is looked at from, on this screen and with this card. */
  const sightOf = (what: Goal | undefined): CameraView =>
    viewFor(what, { isTall: isTall(), aspect: (size.width - covered.right) / size.screen });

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

  /** Trees, stones and blades of grass: the ones that are seen from here, and with the detail that is seen. */
  const many = createMany(isInHand);
  const relief = createRelief(many);
  const { ground, tops } = relief;
  /** Somebody has moved the map with their hands: from then on it goes where they say. */
  let isTaken = false;
  const helm = createHelm({
    canvas,
    size,
    start: were?.view ?? sightOf(goal),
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
      isBorjaWanted = isBorja(place);
      cinema.leave();
      onExplore();
    },
    relief: {
      floorAt: (x, z) => ground.smoothAt(x, z),
      roofAt: relief.roofAt,
      finds: (from, way) => tops.hit(from, way),
    },
  });
  const cinema = createCinema({ helm, hours, isTall });
  const tell = () => {
    onView(helm.view, !isSameView(helm.view, sightOf(undefined)));
  };
  const halo = createHalo(ground);
  /** What somebody has come to see. Without one, it is the whole country. */
  let place = goal;
  let isBorjaWanted = isBorja(goal);
  let hearing: Hearing | null = null;
  let borja: Borja | null = null;
  const onScreen = new Vector3();
  const lookout = createLookout();
  /** Towns, from afar and as they are. */
  const versions = createTwoVersions({
    room: isLight ? 'least' : isInHand ? 'little' : 'plenty',
    letGo(whole, afar) {
      many.forget(whole);
      nightLights.forget(whole);
      letGoOfPiece(whole, afar);
    },
  });
  const isOver = () => stopped;
  const { prepare } = createWorkshop(renderer, scene, camera, isOver);
  const nightLights = createNightLights({
    renderer,
    isInHand: isInHand || isLight,
    isOver,
    onLit() {
      changed = true;
    },
  });
  /** Whoever has joints. Nobody is seen until the card knows how to draw them all at once. */
  const company = createCompany();
  company.mesh.visible = false;
  scene.add(company.mesh);
  function join(somebody: Object3D): void {
    // They were on their way when the visit ended
    if (stopped) return;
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
      top: over.above,
      right: size.width - covered.beside,
      bottom: size.height - covered.bottom,
      controls: isTall()
        ? { left: size.width - 160, right: size.width, bottom: over.above + 150 }
        : { left: 0, right: 230 * bigger, bottom: over.above + 280 * bigger },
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

  const sharpest = isLight ? 1.25 : isInHand ? 1.75 : 2;
  const pace = createPace(Math.min(sharpest, devicePixelRatio || 1), isInHand);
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
  inhabitants.goToDay(festivalOf(goal));

  /** How far the middle of what nothing covers is from the one of the screen. */
  const offset = () => ({
    x: covered.right / 2,
    y: (covered.bottom - over.below - (covered.top - over.above)) / 2,
  });
  /** What matters goes in the middle of what nothing covers. */
  function centre(): void {
    const { width, height, screen } = size;
    const { x, y } = offset();
    // The picture is the one of the screen, and it goes on over it and under it
    camera.setViewOffset(width, screen, x, y - over.above, width, height);
    // The entrance looks through a window of its own, and the line above has just taken it away
    entrance?.advance(0);
    changed = true;
  }

  /** How much bigger than on a laptop the instruments are: with the screen. */
  let bigger = 1;
  /** The page has another size, and the canvas not yet. */
  let isResized = false;
  /** Once for each change: every time that a canvas gets a size, the card makes room for all of its picture again. */
  function resize(sharpness = pace.sharpness): void {
    isResized = false;
    bigger = proportion();
    size.width = canvas.clientWidth;
    size.height = canvas.clientHeight;
    if (size.width === 0 || size.height === 0) return;
    const before = over;
    over = overTheScreen();
    size.screen = size.height - over.above - over.below;
    covered = {
      ...covered,
      top: covered.top - before.above + over.above,
      bottom: covered.bottom - before.below + over.below,
    };
    // In whole dots. With a part of one, three.js would make a canvas of one size and draw on it as if it had another
    const whole = (side: number) => (Math.floor(side * sharpness) + 0.01) / sharpness;
    renderer.setDrawingBufferSize(whole(size.width), whole(size.height), sharpness);
    camera.aspect = size.width / size.screen;
    centre();
  }

  const arrived = new Set<LayerFile>();
  let entrance: Entrance | null = building
    ? createEntrance({
        scene,
        camera,
        drawing: building.drawing,
        screen: () => ({ width: size.width, height: size.screen }),
        over: () => over,
        isTall,
        goal: () => sightOf(undefined),
        offset,
        isHere: (layer) => arrived.has(layer),
        letters: building.letters,
        onBuilders: building.onBuilders,
      })
    : null;
  // They build by day or by night, as the page is. The real hour comes with the light
  if (building) hours.choose({ hour: building.hour, weather: 'clear' });
  if (were) hours.choose(were.sky);
  function finishEntrance(): void {
    hours.choose({ hour: null, weather: null });
    entrance?.finish();
    entrance = null;
    helm.flyTo(sightOf(undefined), true);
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
  const comesDown = () => isInHand && size.screen > size.width && !place && !isTaken && !were;
  /** Everything is here and nobody is building it: who lives on the map comes, and the visit begins. */
  function begin(): void {
    const isWelcome = comesDown();
    // Whoever says hello has to be there, and not playing with his brother
    isBorjaWanted ||= isWelcome;
    inhabitants?.come({ vines, turbines });
    if (isWelcome) helm.flyTo(welcome);
  }

  const landing = createLanding();

  /** It is complete when it has been drawn, and not before: with no graphics card that takes seconds. */
  function finish(): void {
    complete = true;
    onState('complete');
    if (!entrance) begin();
  }

  /** Small and with no shadows, for nobody: what has just arrived goes to the card now, and not all at the end. */
  function sketch(): void {
    hasNews = false;
    if (isResized || renderer.getPixelRatio() !== small) resize(small);
    lookFromHere();
    const cost = costOfDrawing();
    if (!rehearsal.looked(cost)) return;
    // There is no card here, or as if there were none. Then it is better to see the map as it arrives, with no scene
    pace.expect(cost);
    openAsItIs();
  }

  /** The rest lands while they look. */
  function openAsItIs(): void {
    rehearsal.leave();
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
    if (isWithShadows) {
      many.castShadows(true);
      // Not before the first ones: a paper with nothing on it says that there is no sun
      sun.shadow.map ??= shadowPaper(sun.shadow);
    }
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
    const { isFirst } = rehearsal;
    hours.arrive();
    // Its shadows are as fine as they will be, and the picture is small: nobody is looking
    resize(isFirst ? small : pace.sharpness);
    lookFromHere();
    renderer.shadowMap.needsUpdate = shadowsAreOld;
    shadowsAreOld = false;
    const cost = costOfDrawing();
    if (!rehearsal.played(cost)) return;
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
  // A film set has a clock of its own, that goes on without the card: there it would always be behind
  const backlog = !isSetOpen && card instanceof WebGL2RenderingContext ? createBacklog(card) : null;
  const lookedAt = new Vector3();
  let isSimple = false;
  let last = performance.now();
  const began = last;

  /** Something big has moved: it is drawn, and it is not yet time to rest. */
  function stir(now: number): void {
    changed = true;
    lastMove = now;
  }

  /** What happens before the map is seen: it is looked at as it arrives, and rehearsed once it is all here. */
  function getReadyToOpen(now: number, isWithNews: boolean): void {
    if (isAllHere && relief.isDone) {
      rehearse();
      return;
    }
    if (isWithNews) sketch();
    // On a slow network, a map with four towns is better than a drawing with a percentage
    const isTired = now - began > patience * 1000 && arrived.size >= layersToStart;
    if (isTired && !isAllHere) openAsItIs();
  }

  /** The hour, the weather and the lightning. */
  function moveTheSky(now: number, passed: number, elapsed: number): void {
    const light = hours.update(elapsed);
    if (light.changed) {
      changed = true;
      for (const { group, only } of timed) group.visible = (only === 'night') === isNight();
    }
    if (light.shadows) shadowsAreOld = true;
    if (!lightning.move(passed, camera)) return;
    const { at, power } = lightning.flash;
    hours.flare(power);
    sky.flare(at, power);
    sea.flare(power);
    stir(now);
  }

  /** From where it is looked at: by who builds it, or by who has it in their hands. */
  function moveTheView(now: number, passed: number, elapsed: number): void {
    if (entrance) {
      // A stall must not be a jump. And whoever cannot see it step by step is taken to the end
      if (pace.overwhelmed && complete) finishEntrance();
      else {
        entrance.advance(Math.min(0.05, passed));
        if (entrance.isLit) hours.choose({ hour: null, weather: null });
        if (entrance.isOver) finishEntrance();
      }
      stir(now);
    } else if (helm.update(elapsed)) {
      stir(now);
      pointing.disturb();
      tell();
    }
    if (cinema.isOn || cinema.zoom !== 1) stir(now);
  }

  /** What lands, what falls and what is being built: big enough to be drawn on its own account. */
  function moveWhatIsBig(now: number, elapsed: number): void {
    if (landing.isOn) {
      if (landing.move(elapsed)) shadowsAreOld = true;
      stir(now);
    }
    const stones = secrets.move(elapsed);
    if (stones.picture) stir(now);
    if (stones.shadows) shadowsAreOld = true;
    const works = lp45?.build(calm ? 99 : elapsed, isNight());
    if (works?.moved) changed = true;
    if (works?.shadow) shadowsAreOld = true;
  }

  /** Who lives here, and the camera after them: before, it would always be a drawing late, and they would tremble. */
  function moveWhoLivesHere(step: number, seconds: number): void {
    if (!calm) {
      const wasGrowing = inhabitants?.isGrowing ?? false;
      inhabitants?.move(step, seconds);
      if (wasGrowing) {
        changed = true;
        shadowsAreOld ||= !inhabitants?.isGrowing;
      }
    }
    if (cinema.update(step)) tell();
  }

  function placeTheCamera(step: number): void {
    lookFromHere();
    if (!entrance) {
      // A film goes nearer than anybody can: what passes before the lens would be seen cut open
      const near = Math.max(0.15, Math.min(nearest, helm.view.distance / limits.distance[0]));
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
    camera.updateMatrixWorld();
    if (!entrance) {
      pointing.update(step);
      halo.update(step, helm.view.distance);
    }
    sky.mesh.position.copy(camera.position);
  }

  /** Only what is in the picture is drawn, and with the detail that is seen from here. */
  function chooseWhatIsDrawn(): void {
    const isAnother = lookout.look(camera, canvas.height);
    many.look(lookout.sight, versions.look(lookout.sight, cameraPosition(helm.goal)) || isAnother);
    if (calm && isAnother) inhabitants?.look();
    if (complete && !entrance) versions.bring(bringWhole);
  }

  /** The light of the lighthouse, the sky, the water and the two who are always here. */
  function moveTheRest(now: number, step: number, seconds: number): void {
    // Whoever asks for less movement has it still
    beam.move(calm ? 0 : seconds, entrance?.lamp ?? 1);
    if (calm) return;
    sky.move(seconds);
    rain.move(seconds, camera.position, lookedAt.set(helm.view.x, helm.view.y, helm.view.z));
    sea.move(seconds);
    if (dust.move(seconds)) changed = true;
    if (fireworks.move(step, seconds)) stir(now);
    // When he goes for a walk she goes with him
    if (borja?.live(step, seconds, camera.position, copita?.isResting ?? true))
      shadowsAreOld = true;
    copita?.run(step, seconds, borja?.beside ?? null);
  }

  renderer.setAnimationLoop((now) => {
    const turnBegan = performance.now();
    const passed = (now - last) / 1000;
    last = now;
    unseen += passed;
    const { isGathering } = rehearsal;
    // One heavy thing in each frame: this one, or a look at what has just arrived
    const isWithNews = isGathering && hasNews && isWarm;
    if (!isWithNews) relief.work(isGathering ? 7 : 4);
    if (rehearsal.isOn) {
      getReadyToOpen(now, isWithNews);
      return;
    }
    if (!isWarm) return;
    if (isAllDrawn && !complete && relief.isDone) finish();
    const elapsed = pace.step(passed);
    if (pace.hopeless && !isSimple) {
      isSimple = true;
      sky.simplify();
    }
    moveTheSky(now, passed, elapsed);
    moveTheView(now, passed, elapsed);
    moveWhatIsBig(now, elapsed);
    const quiet = complete && now - lastMove > restsAfter;
    const isBehind = backlog?.isBehind(now) ?? false;
    if (!pace.shouldDraw(passed, { loading: !isAllHere, changed, quiet, isBehind })) return;
    changed = false;
    const step = Math.min(0.1, unseen);
    unseen = 0;
    // Turning a phone says it several times. It is done once, with its drawing, and nobody sees an empty canvas
    if (isResized || renderer.getPixelRatio() !== pace.sharpness) resize();
    const seconds = now / 1000;
    moveWhoLivesHere(step, seconds);
    placeTheCamera(step);
    chooseWhatIsDrawn();
    moveTheRest(now, step, seconds);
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
    const group = await loadOrSkip(layer, {
      water: sea.rivers,
      isBuilding: false,
      isInHand,
      isLight,
    });
    if (!group) return null;
    group.visible = false;
    group.name = `${layer.file}-whole`;
    group.traverse((object) => {
      object.matrixAutoUpdate = false;
    });
    if (!stopped) await getReady(group);
    if (stopped) {
      closePictures(group);
      return null;
    }
    many.add(group);
    // Its windows have just arrived, and they do not know what time it is
    paint();
    return group;
  }

  function settle(piece: Group, layer: Layer): void {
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
      relief.measure(borja.group, tops);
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
    if (arrives === 'from-above' && !calm && !entrance) landing.add(group);
    scene.add(group);
    many.add(group);
    if (file === 'ground') relief.measure(group, ground);
    if (file === 'letters') secrets.bringLetters(group);
    if (file === 'antenna') turbines = group;
    if (file === 'nature') vines = group;
    if (file !== 'beyond' && file !== 'grass' && file !== 'rivers') relief.measure(group, tops);
    paint();
  }

  // Nobody waits for it: if it comes when the map is already seen, its sky changes little by little
  void (async () => {
    const forecast = await loadForecast();
    if (!stopped) hours.learn(forecast);
  })();

  /** Its shaders are made and its pictures go to the card before anybody sees it. */
  async function getReady(group: Group): Promise<void> {
    await Promise.all([
      renderer.compileAsync(group, camera, scene),
      layDown(renderer, group, isOver),
      nightLights.dress(group),
    ]);
  }
  async function bringTheMap(): Promise<void> {
    const isWorld = await bringLayers({
      isGathering: () => rehearsal.isOn,
      load: (layer, onPart) =>
        loadOrSkip(layer, {
          water: sea.rivers,
          isBuilding,
          fromAfar: true,
          isInHand,
          isLight,
          onPart,
        }),
      async prepare(group, { file }) {
        await getReady(group);
        // It comes from the turn of a drawing, which has already had enough
        await nextTurn();
        // These ones are not of the map: they walk on it
        if (!stopped && file !== 'copita' && file !== 'borja') await entrance?.prepare(group);
      },
      settle,
      onArrival({ file }, index) {
        arrived.add(file);
        if (index + 1 === layersToStart && !rehearsal.isOn) onState('ready');
      },
      onProgress,
      isOver,
    });
    if (stopped) return;
    if (!isWorld) {
      onState('failed');
      return;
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
  }
  // What arrives has to know from the beginning if it is dark
  hours.arrive();
  void (async () => {
    try {
      await bringTheMap();
    } catch (error) {
      // When the visit has ended, what was on its way has nowhere to go
      if (stopped) return;
      console.warn('The map cannot be finished', error);
      onState('failed');
    }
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
  const watch = new ResizeObserver(() => {
    isResized = true;
    changed = true;
  });
  watch.observe(canvas);
  paint();
  resize(small);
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

  function stop(): void {
    if (stopped) return;
    stopped = true;
    inhabitants?.leave();
    hearing?.stop();
    entrance?.finish();
    backlog?.forget();
    renderer.setAnimationLoop(null);
    watch.disconnect();
    helm.stop();
    pointing.stop();
    nightMaterials.clear();
    forgetPictures();
    if (open) letGo(open);
  }

  return {
    steering: createSteering(helm, (x, z) => ground.at(x, z)),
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
      isBorjaWanted = isBorja(next);
      inhabitants?.goToDay(festivalOf(next));
      secrets.summon(whoComes(next));
      helm.flyTo(sightOf(next));
    },
    goToOverview() {
      cinema.leave();
      place = undefined;
      isBorjaWanted = false;
      inhabitants?.goToDay(null);
      secrets.summon(null);
      helm.flyTo(sightOf(undefined));
    },
    cover(next) {
      if (helm.isInHand && !entrance) {
        // The card folds because somebody is dragging the map: it must not slip from their finger
        helm.steady(() => {
          covered = ofTheMap(next);
          centre();
        });
        return;
      }
      // Whoever has not moved keeps seeing the same, with more room or with less
      const isWatching = helm.isStill && isSameView(helm.view, sightOf(place));
      covered = ofTheMap(next);
      centre();
      if (isWatching && !entrance) helm.flyTo(sightOf(place), true);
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
    stop,
  };
}
