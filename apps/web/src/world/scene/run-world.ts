import type { PlaceId, SecretId } from '@bpaz/contracts';
import { type CameraView, type NetworkId, welcome } from '@bpaz/map-data';
import { type Object3D, Vector3 } from 'three';

import { isCalm } from '../../shared/ui/is-calm.ts';
import { inHand } from '../../shared/ui/on-phone.ts';
import { cameraPosition, isSameView, limits } from '../domain/camera.ts';
import { festivalOf, type Goal, isBorja, whoComes } from '../domain/goal.ts';
import type { Buoy } from '../domain/life/buoys.ts';
import { createPace } from '../domain/pace.ts';
import { add, lengthOf, scale } from '../domain/vector.ts';
import { loadForecast } from '../forecast/load-forecast.ts';
import { type Hearing, startHearing } from '../sound/hearing.ts';
import { createListener } from '../sound/listener.ts';
import { createBacklog } from './backlog.ts';
import { isSetOpen, openFilmSet, type Operator } from './camera/film-set.ts';
import { createCinema } from './camera/film.ts';
import { createFrame } from './camera/frame.ts';
import { createHalo } from './camera/halo.ts';
import { createLookout } from './camera/lookout.ts';
import { createPointing, type PlateOnScreen } from './camera/pointing.ts';
import { createHelm } from './camera/steer.ts';
import { createSteering } from './camera/steering.ts';
import { createDue } from './due.ts';
import { createEntrance, type Entrance } from './entrance.ts';
import { createArrival } from './land/arrival.ts';
import { createLanding } from './land/landing.ts';
import { forgetPictures } from './land/load-layer.ts';
import { createMany } from './land/many.ts';
import { createRelief } from './land/relief.ts';
import { createTwoVersions } from './land/two-versions.ts';
import { createWorkshop } from './land/workshop.ts';
import { letGo, letGoOfPiece } from './let-go.ts';
import { createCompany } from './life/company.ts';
import { createInhabitants, type Inhabitants } from './life/inhabitants.ts';
import { createResidents } from './life/residents.ts';
import { createSecrets } from './life/secrets.ts';
import { createNightLights, nightMaterials } from './materials/night-lights.ts';
import { nearest, openScene } from './open-scene.ts';
import { createOpening, unseen } from './opening.ts';
import { createPainter } from './painter.ts';
import { createElements } from './sky/elements.ts';
import type { SkyChoice, SkyNow } from './sky/hours.ts';
import { type Building, noWorld, type World, type WorldState } from './world.ts';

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

/** Milliseconds with nothing big moving, and then a phone may rest. */
const restsAfter = 1500;

/**
 * Runs the world on a canvas. React only says where to go; everything else happens here. Each thing knows how to do its
 * own, in a file with its name: this one introduces them, tells the story of a visit and has the only loop.
 */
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
  const isOver = () => stopped;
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
  const due = createDue();
  const sharpest = isLight ? 1.25 : isInHand ? 1.75 : 2;
  /** What there is to spend on this device. */
  const room = isLight ? 'least' : isInHand ? 'little' : 'plenty';
  const pace = createPace(Math.min(sharpest, devicePixelRatio || 1), isInHand);
  const frame = createFrame({
    canvas,
    renderer,
    camera,
    onCentre() {
      // The entrance looks through a window of its own, and it has just been taken away
      entrance?.advance(0);
      due.picture = true;
    },
    onResize() {
      due.picture = true;
    },
  });
  const { size, isTall, sightOf } = frame;

  /** The visitor knows that it is complete. */
  let complete = false;
  /** Somebody has moved the map with their hands: from then on it goes where they say. */
  let isTaken = false;
  /** What somebody has come to see. Without one, it is the whole country. */
  let place = goal;
  let isBorjaWanted = isBorja(goal);
  let entrance: Entrance | null = null;
  let hearing: Hearing | null = null;
  /** Who lives on the map, and comes when it is complete. */
  let inhabitants: Inhabitants | null = null;
  /** Only while a film is being made. */
  let operator: Operator | null = null;

  const { hours, isNight, ...elements } = createElements({
    scene,
    camera,
    sun,
    ambient,
    due,
    calm,
    isBuilding,
    view: () => helm.view,
    paint(mood) {
      nightLights.paint(mood);
      inhabitants?.paint(mood);
      residents.paint(mood);
    },
    onSound: (what, at, strength) => hearing?.once(what, at, strength),
    onSky,
  });
  /** Trees, stones and blades of grass: the ones that are seen from here, and with the detail that is seen. */
  const many = createMany(isInHand);
  const relief = createRelief(many);
  const { ground, tops } = relief;
  const helm = createHelm({
    canvas,
    size,
    start: were?.view ?? sightOf(goal),
    calm,
    middle: frame.middle,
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
  const lookout = createLookout();
  /** Towns, from afar and as they are. */
  const versions = createTwoVersions({
    room,
    letGo(whole, afar) {
      many.forget(whole);
      nightLights.forget(whole);
      letGoOfPiece(whole, afar);
    },
  });
  const { prepare } = createWorkshop(renderer, scene, camera, isOver);
  const nightLights = createNightLights({
    renderer,
    isInHand: isInHand || isLight,
    isOver,
    onLit() {
      due.picture = true;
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
      due.picture = true;
      due.shadows = true;
    })();
  }

  const onScreen = new Vector3();
  const secrets = createSecrets({
    ground,
    tops,
    dust: elements.dust,
    calm,
    hearing: () => hearing,
    borja: () => residents.borja,
    isBorjaWanted: () => isBorjaWanted,
    eye: () => camera.position,
    isSeen({ x, y, z }) {
      const { covered } = frame;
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
  scene.add(halo.group);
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
    free() {
      const { over, covered, bigger } = frame;
      return {
        top: over.above,
        right: size.width - covered.beside,
        bottom: size.height - covered.bottom,
        controls: isTall()
          ? { left: size.width - 160, right: size.width, bottom: over.above + 150 }
          : { left: 0, right: 230 * bigger, bottom: over.above + 280 * bigger },
      };
    },
    onPlate,
  });
  const residents = createResidents({
    scene,
    due,
    calm,
    room,
    relief,
    mood: () => hours.mood,
    isNight,
    isBeingBuilt: () => entrance !== null,
    join,
    onCopita(copita) {
      secrets.bringCopita(copita);
    },
  });
  const landing = createLanding();
  const arrival = createArrival({
    renderer,
    scene,
    camera,
    water: elements.water,
    isBuilding,
    isInHand,
    isLight,
    calm,
    many,
    relief,
    versions,
    nightLights,
    landing,
    entrance: () => entrance,
    isNight,
    isGathering: () => opening.isOn,
    isOver,
    onResident: residents.settle,
    onPlaced(file, group) {
      if (file === 'letters') secrets.bringLetters(group);
    },
    onNews: hearTheNews,
    onProgress,
    onEnough() {
      if (!opening.isOn) onState('ready');
    },
    onAllHere() {
      // The shadows that were waiting for the last piece
      due.picture = true;
    },
  });
  /** Something has arrived, and it does not know yet how much light there is. */
  function hearTheNews(): void {
    due.picture = true;
    due.shadows = true;
    opening.hear();
    hours.repaint();
    arrival.showByHour();
  }

  const people = createInhabitants({
    scene,
    ground,
    hours,
    buoys,
    calm,
    eye: () => camera.position,
    isInPicture: lookout.sees,
    isHopeless: () => pace.hopeless,
    bringCreatures: (boatsIn, isStill) => secrets.bringCreatures(boatsIn, isStill),
    bringToys: (isStill) => secrets.bringToys(isStill),
    bringBrothers: (isStill) => secrets.bringBrothers(isStill),
    bringWinks: (isStill, onArrival, boats) => secrets.bringWinks(isStill, onArrival, boats),
    bringNight: (isStill) => secrets.bringNight(isStill),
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
    onArrival: hearTheNews,
  });
  inhabitants = people;
  people.goToDay(festivalOf(goal));

  if (building) {
    entrance = createEntrance({
      scene,
      camera,
      drawing: building.drawing,
      screen: () => ({ width: size.width, height: size.screen }),
      over: () => frame.over,
      isTall,
      goal: () => sightOf(undefined),
      offset: frame.offset,
      isHere: arrival.has,
      letters: building.letters,
      onBuilders: building.onBuilders,
    });
    // They build by day or by night, as the page is. The real hour comes with the light
    hours.choose({ hour: building.hour, weather: 'clear' });
  }
  if (were) hours.choose(were.sky);

  function lookFromHere(): void {
    if (!entrance) {
      const { view } = helm;
      const { x, y, z } = cameraPosition(view);
      camera.position.set(x, y, z);
      camera.lookAt(view.x, view.y, view.z);
    }
    elements.follow();
  }
  const painter = createPainter({ renderer, scene, camera, sun, many, company });
  const opening = createOpening({
    renderer,
    scene,
    camera,
    frame,
    painter,
    pace,
    hours,
    due,
    // On a computer, who comes to see a place can start looking round before
    isWanted: isBuilding || isInHand,
    look: lookFromHere,
    arrival: () => ({
      isEnough: arrival.isEnough,
      isAllHere: arrival.isAllHere,
      isMeasured: relief.isDone,
    }),
    onReady() {
      onState('ready');
    },
  });

  function finishEntrance(): void {
    hours.choose({ hour: null, weather: null });
    entrance?.finish();
    entrance = null;
    helm.flyTo(sightOf(undefined), true);
    residents.appear();
    due.picture = true;
    tell();
    building?.onBuilt();
    if (complete) beginWhenItIsKnown();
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
    people.come(arrival.homes);
    if (isWelcome) helm.flyTo(welcome);
  }

  /** It is complete when it has been drawn, and not before: with no graphics card that takes seconds. */
  function finish(): void {
    complete = true;
    onState('complete');
    // Who lives here comes moving or still for the whole visit, and the last thing that is known of this machine is of
    // when it had more work
    pace.askAgain();
    if (!entrance) beginWhenItIsKnown();
  }
  let isAboutToBegin = false;
  function beginWhenItIsKnown(): void {
    isAboutToBegin = pace.isInDoubt;
    if (!isAboutToBegin) begin();
  }

  const card = renderer.getContext();
  // A film set has a clock of its own, that goes on without the card: there it would always be behind
  const backlog = !isSetOpen && card instanceof WebGL2RenderingContext ? createBacklog(card) : null;
  let isSimple = false;
  /** It has been drawn with every layer. */
  let isAllDrawn = false;
  /** Seconds since the last drawing. What lives on the map has to live all of them. */
  let unlived = 0;
  let last = performance.now();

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
      due.stir(now);
    } else if (helm.update(elapsed)) {
      due.stir(now);
      pointing.disturb();
      tell();
    }
    if (cinema.isOn || cinema.zoom !== 1) due.stir(now);
  }

  /** What lands, what falls and what is being built: big enough to be drawn on its own account. */
  function moveWhatIsBig(now: number, elapsed: number): void {
    if (landing.isOn) {
      if (landing.move(elapsed)) due.shadows = true;
      due.stir(now);
    }
    const stones = secrets.move(elapsed);
    if (stones.picture) due.stir(now);
    if (stones.shadows) due.shadows = true;
    residents.build(elapsed);
  }

  /** Who lives here, and the camera after them: before, it would always be a drawing late, and they would tremble. */
  function moveWhoLivesHere(step: number, seconds: number): void {
    if (!calm) {
      const wasGrowing = people.isGrowing;
      people.move(step, seconds);
      if (wasGrowing) {
        due.picture = true;
        due.shadows ||= !people.isGrowing;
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
    elements.follow();
  }

  /** Only what is in the picture is drawn, and with the detail that is seen from here. */
  function chooseWhatIsDrawn(): void {
    const isAnother = lookout.look(camera, canvas.height);
    many.look(lookout.sight, versions.look(lookout.sight, cameraPosition(helm.goal)) || isAnother);
    if (calm && isAnother) people.look();
    if (complete && !entrance) versions.bring(arrival.bringWhole);
  }

  renderer.setAnimationLoop((now) => {
    const turnBegan = performance.now();
    const passed = (now - last) / 1000;
    last = now;
    unlived += passed;
    // One heavy thing in each frame: this one, or a look at what has just arrived
    if (!opening.isLooking) relief.work(opening.isGathering ? 7 : 4);
    if (opening.isOn) {
      opening.goOn(now);
      return;
    }
    if (!opening.isWarm) return;
    if (isAllDrawn && !complete && relief.isDone) finish();
    else if (isAboutToBegin) beginWhenItIsKnown();
    const elapsed = pace.step(passed);
    if (pace.hopeless && !isSimple) {
      isSimple = true;
      elements.simplify();
    }
    if (elements.goOn(now, passed, elapsed)) arrival.showByHour();
    moveTheView(now, passed, elapsed);
    moveWhatIsBig(now, elapsed);
    const situation = {
      loading: !arrival.isAllHere,
      changed: due.picture,
      quiet: complete && now - due.lastMove > restsAfter,
      isBehind: backlog?.isBehind(now) ?? false,
    };
    if (!pace.shouldDraw(passed, situation)) return;
    due.picture = false;
    const step = Math.min(0.1, unlived);
    unlived = 0;
    // Turning a phone says it several times. It is done once, with its drawing, and nobody sees an empty canvas
    if (frame.isOld || renderer.getPixelRatio() !== pace.sharpness) frame.fit(pace.sharpness);
    moveWhoLivesHere(step, now / 1000);
    placeTheCamera(step);
    chooseWhatIsDrawn();
    elements.move(now, step, entrance?.lamp ?? 1);
    if (calm) residents.hold();
    else residents.live(step, now / 1000, camera.position);
    // Shadows draw the whole map again. A machine that cannot keep up waits for the last piece
    const isWithShadows = due.shadows && (arrival.isAllHere || !pace.overwhelmed);
    if (isWithShadows) due.shadows = false;
    painter.draw(isWithShadows);
    backlog?.asked(now);
    pace.worked((performance.now() - turnBegan) / 1000);
    isAllDrawn = arrival.isAllHere;
  });

  // Nobody waits for it: if it comes when the map is already seen, its sky changes little by little
  void (async () => {
    const forecast = await loadForecast();
    if (!stopped) hours.learn(forecast);
  })();

  // What arrives has to know from the beginning if it is dark
  hours.arrive();
  void (async () => {
    try {
      if (!(await arrival.bring())) onState('failed');
    } catch (error) {
      // When the visit has ended, what was on its way has nowhere to go
      if (stopped) return;
      console.warn('The map cannot be finished', error);
      onState('failed');
    }
  })();

  secrets.summon(whoComes(goal));
  hearTheNews();
  frame.fit(unseen);
  tell();

  if (isSetOpen) {
    operator = openFilmSet(
      {
        look(view) {
          helm.flyTo(view, true);
        },
        sky(choice) {
          hours.choose(choice);
          due.picture = true;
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
        cost: () => painter.drawAndWait(false),
      },
      scene,
      camera,
      renderer,
    );
  }

  function stop(): void {
    if (stopped) return;
    stopped = true;
    people.leave();
    hearing?.stop();
    entrance?.finish();
    backlog?.forget();
    renderer.setAnimationLoop(null);
    frame.stop();
    helm.stop();
    pointing.stop();
    nightMaterials.clear();
    forgetPictures();
    if (open) letGo(open);
  }

  const here = createListener({
    camera,
    view: () => helm.view,
    goal: () => helm.goal,
    isTall,
    calm,
    hours,
    inhabitants: people,
    secrets,
    cinema,
  });
  return {
    steering: createSteering(helm, (x, z) => ground.at(x, z)),
    chooseSky(choice) {
      hours.choose(choice);
      due.picture = true;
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
      people.goToDay(festivalOf(next));
      secrets.summon(whoComes(next));
      helm.flyTo(sightOf(next));
    },
    goToOverview() {
      cinema.leave();
      place = undefined;
      isBorjaWanted = false;
      people.goToDay(null);
      secrets.summon(null);
      helm.flyTo(sightOf(undefined));
    },
    cover(next) {
      if (helm.isInHand && !entrance) {
        // The card folds because somebody is dragging the map: it must not slip from their finger
        helm.steady(() => {
          frame.cover(next);
        });
        return;
      }
      // Whoever has not moved keeps seeing the same, with more room or with less
      const isWatching = helm.isStill && isSameView(helm.view, sightOf(place));
      frame.cover(next);
      if (isWatching && !entrance) helm.flyTo(sightOf(place), true);
    },
    celebrate() {
      elements.celebrate();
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
