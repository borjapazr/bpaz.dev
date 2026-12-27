/** From where the camera looks at one moment of a shot. In metres of the map. */
export interface Key {
  /** Seconds from the beginning of the shot. */
  readonly at: number;
  readonly eye: Place;
  readonly look: Place;
  /** Of the whole picture, from top to bottom, in degrees. 30 is what a visitor sees. */
  readonly fov?: number;
  readonly roll?: number;
}
/** On the map: east, up and south. On something that moves: ahead, up and to its right. */
export type Place = readonly [number, number, number];

/** How the camera moves in a shot. It is worked out in the page, many times in each frame. */
export interface Rig {
  readonly keys: readonly Key[];
  /** The camera goes with something. With `look`, it stays, and only follows it with its eyes. */
  readonly on?: {
    readonly who: string;
    /** Which of its axes looks ahead: cars were modelled to the east, and people to the south. */
    readonly ahead: 'east' | 'south';
    readonly only?: 'look';
    /** Seconds that the camera takes to notice. */
    readonly soft?: number;
  };
  /** The pulse of whoever carries it: 1 is somebody who runs. */
  readonly shake?: number;
  /** How much it comes and leaves turning, in radians: a cut that is not seen. */
  readonly whip?: readonly [enters: number, leaves: number];
}

export interface FilmRig {
  begin(rig: Rig | null, seconds: number): void;
  /** The second of the shot, that is not the one of the world when it goes slower. */
  now: number;
}

/**
 * Runs in the page, before anything else. It cannot use anything from outside of itself.
 */
export function installRig(): void {
  type Vector = [number, number, number];
  interface Base {
    place: Vector;
    turn: number;
  }
  let rig: Rig | null = null;
  let lasts = 1;
  let base: Base | null = null;
  let seen = 0;
  const whipTakes = 0.2;

  // It has to be in here: nothing from outside of this function gets to the page
  // eslint-disable-next-line unicorn/consistent-function-scoping
  function through(keys: readonly Key[], seconds: number, read: (key: Key) => number): number {
    const [first, last] = [keys[0], keys.at(-1)];
    if (!first || !last) return 0;
    if (keys.length === 1 || seconds <= first.at) return read(first);
    if (seconds >= last.at) return read(last);
    if (keys.length === 2) {
      const t = (seconds - first.at) / (last.at - first.at);
      // Slow at both ends, but never still: a camera that stops dead looks like a mistake
      const glides = 0.7 * t * t * (3 - 2 * t) + 0.3 * t;
      return read(first) + (read(last) - read(first)) * glides;
    }
    const next = keys.findIndex((key) => key.at > seconds);
    const [b, c] = [keys[next - 1] ?? first, keys[next] ?? last];
    const [a, d] = [keys[next - 2] ?? b, keys[next + 1] ?? c];
    const long = c.at - b.at;
    const t = (seconds - b.at) / long;
    const leaves = a === b ? 0 : ((read(c) - read(a)) / (c.at - a.at)) * long;
    const arrives = d === c ? 0 : ((read(d) - read(b)) / (d.at - b.at)) * long;
    const [t2, t3] = [t * t, t * t * t];
    return (
      (2 * t3 - 3 * t2 + 1) * read(b) +
      (t3 - 2 * t2 + t) * leaves +
      (3 * t2 - 2 * t3) * read(c) +
      (t3 - t2) * arrives
    );
  }

  function follow({ who, ahead, soft = 0 }: NonNullable<Rig['on']>, seconds: number): Base {
    const thing = window.filmSet.where(who);
    if (!thing) throw new Error(`There is no ${who} on the map`);
    const axis = thing[ahead];
    const now: Base = { place: [thing.x, thing.y, thing.z], turn: Math.atan2(axis.x, axis.z) };
    if (!base || soft === 0) return now;
    const much = 1 - Math.exp(-Math.max(0, seconds - seen) / soft);
    const turn = Math.atan2(Math.sin(now.turn - base.turn), Math.cos(now.turn - base.turn));
    const [x, y, z] = base.place;
    return {
      place: [
        x + (now.place[0] - x) * much,
        y + (now.place[1] - y) * much,
        z + (now.place[2] - z) * much,
      ],
      turn: base.turn + turn * much,
    };
  }
  const onIt = ({ place, turn }: Base, [far, up, right]: Vector): Vector => [
    place[0] + Math.sin(turn) * far - Math.cos(turn) * right,
    place[1] + up,
    place[2] + Math.cos(turn) * far + Math.sin(turn) * right,
  ];

  function lens() {
    const { now } = window.filmRig;
    if (!rig) throw new Error('Nobody has said where the camera is');
    const { keys, on, shake = 0, whip } = rig;
    const read = (part: 'eye' | 'look'): Vector => [
      through(keys, now, (key) => key[part][0]),
      through(keys, now, (key) => key[part][1]),
      through(keys, now, (key) => key[part][2]),
    ];
    let [eye, look] = [read('eye'), read('look')];
    if (on) {
      base = follow(on, now);
      seen = now;
      look = onIt(base, look);
      if (on.only !== 'look') eye = onIt(base, eye);
    }
    const [dx, dy, dz] = [look[0] - eye[0], look[1] - eye[1], look[2] - eye[2]];
    const flat = Math.hypot(dx, dz);
    const far = Math.hypot(flat, dy);
    let yaw = Math.atan2(dx, dz);
    let pitch = Math.atan2(dy, flat);
    // A hand is never still, and it does not tremble either: it wanders
    yaw += shake * (Math.sin(now * 7.1) * 0.006 + Math.sin(now * 12.7 + 1) * 0.003);
    pitch += shake * (Math.sin(now * 8.3 + 2) * 0.006 + Math.sin(now * 15.1) * 0.003);
    let roll = through(keys, now, (key) => key.roll ?? 0) + shake * Math.sin(now * 5.3) * 0.008;
    if (whip) {
      const enters = Math.max(0, 1 - now / whipTakes);
      const leaves = Math.max(0, 1 - (lasts - now) / whipTakes);
      yaw += whip[0] * enters ** 2 + whip[1] * leaves ** 2;
      roll += (whip[0] * enters ** 2 - whip[1] * leaves ** 2) * 0.12;
    }
    return {
      eye: { x: eye[0], y: eye[1], z: eye[2] },
      at: {
        x: eye[0] + Math.sin(yaw) * Math.cos(pitch) * far,
        y: eye[1] + Math.sin(pitch) * far,
        z: eye[2] + Math.cos(yaw) * Math.cos(pitch) * far,
      },
      fov: through(keys, now, (key) => key.fov ?? 30),
      roll,
    };
  }

  window.filmRig = {
    now: 0,
    begin(next, seconds) {
      rig = next;
      lasts = seconds;
      base = null;
      window.filmRig.now = 0;
      window.filmSet.lens(next ? lens : null);
    },
  };
}
