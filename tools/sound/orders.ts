import {
  comesBackAt,
  eightyEight,
  scoreTakes,
} from '../../apps/web/src/world/domain/life/tractor.ts';
import type { MomentId, ScoreId, SoundId } from '../../apps/web/src/world/domain/soundscape.ts';
import type { Stretch } from './elevenlabs.ts';

/** What is asked to whoever makes a sound. In English, which is what those models understand best. */
export interface Order {
  readonly text: string;
  readonly seconds: number;
  /** From 0 to 1: how much it has to keep to the words. */
  readonly close: number;
  /** How loud it has to be, in LUFS. The loud ones of the map are made louder there, not here. */
  readonly loudness: number;
  /** Several ways of saying the same, for what is heard often. */
  readonly takes?: number;
  /** If it is music, what it has to be from one moment to the next, instead of `text`. */
  readonly music?: readonly Stretch[];
  /** What is done to it before anything else, in the words of FFmpeg: the part that is good, without its hum. */
  readonly cut?: string;
  /** What is done to it at the end, in the words of FFmpeg: a part that has to be heard more. */
  readonly touch?: string;
  /** It is put together again, with others, instead of only being made as loud as it has to be. */
  readonly mix?: Mix;
  /**
   * What is heard until it has a take of its own: a part of another piece of this same site, cut for what is seen. When
   * the studio gives it one, this is taken away from here.
   */
  readonly until?: Borrowed;
}

export interface Borrowed {
  /** From the root of the repository. They are takes that nobody else has: what the website plays is already made. */
  readonly file: string;
  /** From where to where, in seconds of that piece. */
  readonly from: number;
  readonly to: number;
  /** Seconds that it takes to go. */
  readonly fades: number;
  /** What is done to that part before anything else, in the words of FFmpeg. */
  readonly touch?: string;
}

export interface Mix {
  /** Other recordings that take part, by their names. They come after the one of the order. */
  readonly with: readonly string[];
  /** The whole of it in the words of FFmpeg, from `[0:a]`, `[1:a]`… to `[out]`. */
  readonly filter: string;
}

const field =
  'Clean field recording, natural, no music, no voice over, steady level from beginning to end.';

const merengue = [
  'fast Dominican merengue',
  '150 bpm',
  'tambora drum',
  'metal guira scraper',
  'syncopated piano montuno',
  'saxophone riffs',
  'bouncing bass',
  'joyful summer night dance',
  'live',
  'instrumental',
];
const notAtTheFair = ['paso doble', 'marching band', 'vocals', 'slow', 'fade out', 'fade in'];

/** Places: they go on and on, so nothing in them may be recognised when it comes back. */
export const ambiences: Readonly<Record<SoundId, Order>> = {
  sea: {
    text: `Atlantic waves on a rocky Galician shore below a lighthouse, slow swell that breaks and withdraws over pebbles. ${field}`,
    seconds: 30,
    close: 0.5,
    loudness: -24,
  },
  wind: {
    text: `Steady coastal wind over a grassy headland, soft gusts, no rain, no birds. ${field}`,
    seconds: 30,
    close: 0.5,
    loudness: -26,
  },
  rain: {
    text: `Steady rain on leaves and slate roofs in a small village, no thunder. ${field}`,
    seconds: 30,
    close: 0.5,
    loudness: -24,
  },
  gulls: {
    text: `A few seagulls over a small fishing harbour, calls spaced out and at different distances. ${field}`,
    seconds: 30,
    close: 0.5,
    loudness: -27,
  },
  birds: {
    text: `Morning birds in an oak and eucalyptus wood in northern Spain: blackbird, robin and chaffinch, far apart. ${field}`,
    seconds: 30,
    close: 0.5,
    loudness: -28,
  },
  crickets: {
    text: `Summer night in a meadow, a few crickets close by and many far away, very quiet. ${field}`,
    seconds: 30,
    close: 0.5,
    loudness: -30,
  },
  fountain: {
    text: `An old stone village fountain with four thin spouts falling into an octagonal granite basin. ${field}`,
    seconds: 22,
    close: 0.6,
    loudness: -25,
  },
  party: {
    text: 'An original merengue for a summer night',
    seconds: 64,
    close: 1,
    loudness: -22,
    music: [
      {
        text: '[Groove] {everybody dances from the first bar} {no introduction and no ending, it could go on all night}',
        seconds: 32,
        styles: merengue,
        avoid: notAtTheFair,
      },
      {
        text: '[Mambo] {the saxophones answer each other} {the tambora and the guira do not stop}',
        seconds: 32,
        styles: merengue,
        avoid: notAtTheFair,
      },
    ],
  },
  club: {
    text: 'A nineties dance club heard through its walls from the street: muffled four on the floor kick and bass line at 124 beats per minute, no recognisable song.',
    seconds: 30,
    close: 0.5,
    loudness: -22,
  },
  fire: {
    text: `A big midsummer bonfire on a beach, deep roar, wood that cracks and small sparks. ${field}`,
    seconds: 22,
    close: 0.5,
    loudness: -24,
  },
  christmas: {
    text: 'A shopping street in December at night: sleigh bells that trot, a small fairground organ far away that plays Jingle Bells, a big wheel and happy people without any word that can be understood.',
    seconds: 30,
    close: 0.5,
    loudness: -24,
  },
  cowbells: {
    text: 'Traditional carnival masks running with big copper cowbells round the waist, dry and uneven clanging, outdoors in a village square. No music, no voices.',
    seconds: 22,
    close: 0.5,
    loudness: -24,
  },
  foghorn: {
    text: 'A deep lighthouse foghorn, one long blast every fifteen seconds, with its echo over the sea and quiet water between them.',
    seconds: 30,
    close: 0.6,
    loudness: -24,
  },
  welding: {
    text: 'Close stick arc welding on steel without a pause: electric buzz of the transformer, crackling and spitting sparks, inside an open farm shed. Continuous, no voices, no hammer.',
    seconds: 22,
    close: 0.7,
    loudness: -22,
  },
  cows: {
    text: `A few dairy cows grazing in a small meadow: tearing grass, breathing, a bell now and then and a calm moo every ten seconds. ${field}`,
    seconds: 30,
    close: 0.5,
    loudness: -27,
  },
  harbour: {
    text: `A small fishing harbour at rest: water lapping against a stone quay, wooden boats that creak, ropes, and halyards that tap against masts. ${field}`,
    seconds: 30,
    close: 0.6,
    loudness: -26,
  },
  shipyard: {
    text: `A shipyard heard from across the dock: hammers on steel plates with the echo of a hull, a gantry crane that moves, a far grinder. ${field}`,
    seconds: 30,
    close: 0.5,
    loudness: -26,
  },
  traffic: {
    text: `A street of a small city by day from a balcony: a few cars that pass, tyres on asphalt, far hum, no horns, no sirens. ${field}`,
    seconds: 30,
    close: 0.5,
    loudness: -27,
  },
  people: {
    text: 'A wide stone square full of walkers and pilgrims at midday: unintelligible murmur, footsteps on granite, a laugh far away, sticks that touch the ground. No music, no clear words in any language.',
    seconds: 30,
    close: 0.5,
    loudness: -26,
  },
  furancho: {
    text: 'Four friends at an outdoor tavern table under a vine: low unintelligible chatter, laughter, ceramic wine bowls that meet, a chair on stone. No music, no clear words in any language.',
    seconds: 30,
    close: 0.5,
    loudness: -26,
  },
  bagpipe: {
    text: 'A Galician bagpipe, gaita, playing alone an original cheerful muiñeira in six eight in a stone square, some natural reverb. No recognisable tune, no drums, no voices.',
    seconds: 30,
    close: 0.5,
    loudness: -24,
  },
  stadium: {
    text: 'A football stadium during a match heard from the top row: a crowd that swells and sighs, a far whistle, a drum. No announcer, no clear chants, no words.',
    seconds: 30,
    close: 0.5,
    loudness: -25,
  },
  mill: {
    text: `A wooden waterwheel turning slowly in a small river: paddles that enter the water one after another, a wet axle that creaks, running water. ${field}`,
    seconds: 22,
    close: 0.6,
    loudness: -25,
  },
  antenna: {
    text: 'A big radio telescope at night: low electric hum of its motors, slow servo, and very soft mysterious tones as if a signal arrived from far away. Calm, no melody.',
    seconds: 30,
    close: 0.4,
    loudness: -28,
  },
  // The dryer is apart: it is turned on and off, and she decides when
  salon: {
    text: `A small village hairdresser's, close: quick scissors that snip hair in short bursts, with pauses between them, a comb, and a spray bottle now and then. No hair dryer, no motor, no voices, no radio. ${field}`,
    seconds: 22,
    close: 0.7,
    loudness: -31,
    cut: 'atrim=start=5.75:end=15.5,asetpts=PTS-STARTPTS,highpass=f=1100:p=2,highpass=f=1100:p=2',
  },
  workshop: {
    text: 'A tiny workshop where somebody builds a friendly robot: typing on a mechanical keyboard, a small servo, a screwdriver, and soft curious robot beeps now and then. No music.',
    seconds: 30,
    close: 0.5,
    loudness: -27,
  },
};

/** What is heard once, when it happens. */
export const effects: Readonly<Record<MomentId, Order>> = {
  stone: {
    text: 'A granite monolith of twelve tons falls flat on grass: a deep heavy thud that is felt in the chest, then small pebbles.',
    seconds: 2.5,
    close: 0.7,
    loudness: -16,
    takes: 3,
  },
  breath: {
    text: 'A big whale comes up and blows: a powerful hollow breath and a rain of drops that falls on the sea.',
    seconds: 3.5,
    close: 0.7,
    loudness: -18,
    takes: 2,
  },
  splash: {
    text: 'A dolphin dives back into the sea after a jump: one clean splash and foam.',
    seconds: 1.6,
    close: 0.7,
    loudness: -18,
    takes: 3,
  },
  firework: {
    text: 'One firework far away over a village: a dull boom, its echo in the hills and a soft crackle.',
    seconds: 3,
    close: 0.7,
    loudness: -16,
    takes: 3,
  },
  takeOff: {
    text: 'Four bicycles that leave the ground: chains, a whoosh of air that goes up and a shimmer of magic, light and warm. No melody.',
    seconds: 4,
    close: 0.6,
    loudness: -18,
  },
  ball: {
    text: 'One soft kick of a leather football with a sneaker, on the grass of a meadow, close and dry. No voices.',
    seconds: 0.6,
    close: 0.8,
    loudness: -18,
    takes: 3,
  },
  clash: {
    text: 'Two glowing energy blades that clash once: an electric crack and a short hum that fades. Original design.',
    seconds: 1.1,
    close: 0.6,
    // They clash every second, and nobody wants to be shouted at every second
    loudness: -22,
    takes: 3,
  },
  roar: {
    text: 'A huge dinosaur made of leaves wakes up and roars: deep, long, with branches that shake.',
    seconds: 3.5,
    close: 0.6,
    loudness: -14,
    takes: 2,
  },
  step: {
    text: 'One heavy step of a wooden granary on tall stone legs: a thud on grass and planks that creak.',
    seconds: 1.2,
    close: 0.7,
    loudness: -17,
    takes: 3,
  },
  shoot: {
    text: 'A toy cannon that shoots an ear of corn: a round pop with air, and popcorn that bursts where it falls.',
    seconds: 1.8,
    close: 0.6,
    loudness: -17,
    takes: 2,
  },
  kick: {
    text: 'A fast martial arts kick in the air: the snap of a cotton sleeve and a whoosh. No voice.',
    seconds: 0.8,
    close: 0.7,
    loudness: -18,
    takes: 2,
  },
  outboards: {
    text: 'Four big outboard engines of a speedboat at full power, close, as it goes by over the waves. Continuous roar, one second and a half, no fade at the start.',
    seconds: 1.5,
    close: 0.7,
    loudness: -17,
    takes: 3,
  },
  dryer: {
    text: 'A hand hair dryer in a small room: it is switched on with a click, blows for three seconds and is switched off, with its motor that winds down. Nothing else.',
    seconds: 5,
    close: 0.75,
    loudness: -25,
    takes: 2,
  },
  saucer: {
    text: 'A small flying saucer of a fifties film comes from far away and brakes softly over a meadow: a round whirr that wobbles and goes down in pitch until it hangs in the air. Charming, not scary.',
    seconds: 4,
    close: 0.6,
    loudness: -20,
  },
  beam: {
    text: 'A flying saucer takes somebody up in its beam of light: a playful little theremin tune that climbs step by step, over a warm hum that wobbles and small sparkles, and at the end a soft pop. Original tune, funny and magical, not scary.',
    seconds: 5,
    close: 0.6,
    loudness: -17,
    takes: 2,
  },
  rumble: {
    text: 'A sea cave that wakes up: a deep rumble that grows, and stones that come loose and fall into the water.',
    seconds: 5,
    close: 0.7,
    loudness: -17,
  },
  sails: {
    text: 'An old wooden sailing ship sets off: timber that creaks, ropes that run through their blocks, and big sails that open one after another with a clap of the wind.',
    seconds: 6,
    close: 0.7,
    loudness: -18,
  },
  thunder: {
    text: 'Thunder over the sea a few seconds after the lightning: one heavy crack that tears the air, and a long deep roll that goes round the hills and fades. No rain, no wind, no music.',
    seconds: 7,
    close: 0.7,
    loudness: -16,
    takes: 3,
  },
  found: {
    text: 'Somebody finds a hidden treasure in a video game: one short, warm and gentle flourish of harp and celesta that climbs four notes and rings in a wooden hall. Soft, elegant, not shrill, no drums, no voices.',
    seconds: 2.2,
    close: 0.7,
    // It says that it has been seen, and asks for nothing
    loudness: -24,
  },
};

const adventure = [
  'original orchestral film score',
  '1980s family adventure',
  'warm strings',
  'french horns',
  'celesta',
  'instrumental',
];
const roadTrip = [
  '1980s synth rock',
  'pulsing synth bass',
  'big gated drums',
  'open road at sunset',
  'romantic and carefree',
  'instrumental',
];
const notOurs = ['vocals', 'famous melody', 'dubstep', 'dark', 'horror'];

/** What takes part in something else and is never heard alone, so the website does not have it. */
export const ingredients: Readonly<Record<string, Order>> = {
  tractor: {
    text: 'An old tractor that accelerates impossibly fast, electricity that charges, and then a flash and a sonic boom as it disappears.',
    seconds: 5,
    close: 0.6,
    loudness: -15,
  },
};

/** From seconds to what `adelay` wants, for both ears. */
const after = (seconds: number) => `adelay=${Math.round(seconds * 1000)}:all=1`;
/** From where to where a part of a recording is taken. */
const part = (from: number, to: number) => `atrim=${from}:${to},asetpts=PTS-STARTPTS`;
/** What the model gave: bars of 2.23 seconds, the first one at 0.49, and a great chord in A at the end. */
const taken = { begins: 0.49, bar: 2.23, chord: 13.55 } as const;
/** In the recording of the engine, when it breaks the barrier. */
const breaks = 3.33;

/**
 * The music and the engine of the tractor, in one file, so that nothing can come late. What the model gave was right and
 * said nothing of what is seen: it ran as loud as it flew. Its last chord is the best blow that it has, so it is also the
 * one of eighty-eight. The times are the ones of the scene, and nothing is ever cut: each part begins under the last one.
 */
const tractorMix: Mix = {
  with: ['tractor'],
  filter: [
    '[0:a]asplit=3[a][b][c]',
    '[1:a]asplit=2[d][e]',
    // It runs, and the orchestra runs with it: from far to near, with no steps
    `[a]${part(taken.begins, taken.begins + eightyEight + 0.05)},volume='pow(10,(-8+8.5*pow(t/${eightyEight},1.5))/20)':eval=frame,afade=t=in:d=0.3,afade=t=out:st=${eightyEight - 0.03}:d=0.08[run]`,
    `[d]${part(0, 1.6)},volume=0.24,afade=t=in:d=0.2,afade=t=out:st=1.1:d=0.5[wakes]`,
    `[e]${part(0, 5)},volume='0.24+0.5*clip((t-3.1)/0.2,0,1)':eval=frame,afade=t=in:d=0.5,${after(eightyEight - breaks)}[engine]`,
    // Eighty-eight: the chord, a drum, a cymbal and the barrier, all at once
    `[b]${part(taken.chord, 18.4)},afade=t=in:d=0.01,volume=1.25,${after(eightyEight)}[blow]`,
    `aevalsrc='0.75*sin(2*PI*(46*t+4*(1-exp(-8*t))))*exp(-2.6*t)':d=2.2:s=48000,aformat=channel_layouts=stereo,asplit=2[drum1][drum2]`,
    `[drum1]${after(eightyEight)}[drumA]`,
    `[drum2]volume=0.6,${after(comesBackAt)}[drumB]`,
    `anoisesrc=d=3.4:c=white:a=0.4:r=48000:seed=88,highpass=f=5200,volume='0.5*exp(-1.7*t)':eval=frame,aformat=channel_layouts=stereo,asplit=2[c1][c2]`,
    `[c1]${after(eightyEight)}[cymbalA]`,
    `[c2]volume=0.6,${after(comesBackAt)}[cymbalB]`,
    // Where is it? The orchestra is already there, very far, under what is left of the blow, and brings it back
    `[c]${part(taken.chord - (comesBackAt - eightyEight - 0.7), 18.4)},volume='pow(10,(-9.5+9.5*pow(min(1,t/${(comesBackAt - eightyEight - 0.7).toFixed(2)}),0.8))/20)':eval=frame,afade=t=in:d=0.8,${after(eightyEight + 0.7)}[comes]`,
    '[run][wakes][engine][blow][drumA][drumB][cymbalA][cymbalB][comes]amix=inputs=9:normalize=0:duration=longest',
    `volume=-3.5dB,alimiter=limit=0.72:attack=3:release=180:level=false,atrim=0:${scoreTakes.toFixed(2)},afade=t=out:st=${(scoreTakes - 1).toFixed(2)}:d=1[out]`,
  ]
    .join(';')
    .replace('duration=longest;', 'duration=longest,'),
};

/** He looks at the gold with the music box of the galleon, and the orchestra comes when he jumps. The model left it silent. */
const chaseMix: Mix = {
  with: ['galleon'],
  filter: [
    `[1:a]${part(2.7, 5.4)},volume=9dB,afade=t=in:d=0.3,afade=t=out:st=2.2:d=0.5[gold]`,
    '[gold][0:a]amix=inputs=2:normalize=0:duration=longest,loudnorm=I=-18:TP=-2:LRA=11,atrim=0:22.4,afade=t=out:st=20.4:d=2[out]',
  ].join(';'),
};

const takeOf = (name: string) => `.private/sounds/takes/${name}.mp3`;
/** The two that were made for the trailer: `tools/film/music.ts`. */
const ofTheTrailer = (file: string) => `art/build/film/music/${file}`;

/** The music of the scenes, with the same seconds as what is seen. */
export const scores: Readonly<Record<ScoreId, Order>> = {
  // Four bikes, a basket, a full moon and a farewell: `domain/life/ride.ts` says when each thing happens
  ride: {
    text: 'Four friends on their bikes',
    seconds: 42,
    close: 1,
    loudness: -18,
    // The farewell came almost in silence, and it is what one remembers
    touch: "volume='1+0.95*clip((t-26)/3,0,1)':eval=frame,alimiter=limit=0.8:level=false",
    music: [
      {
        text: '[Intro] {pizzicato strings that hurry, small and playful} {it grows as they pedal downhill}',
        seconds: 8.3,
        styles: [...adventure, 'pizzicato', 'curious', 'accelerating'],
        avoid: notOurs,
      },
      {
        text: '[Take off] {they leave the ground: full orchestra, a wide melody that flies} {harp glissando at the start}',
        seconds: 10.7,
        styles: ['soaring', 'full orchestra', 'exhilarating', ...adventure],
        avoid: notOurs,
      },
      {
        text: '[The moon] {time stops: high strings, celesta and a soft choir without words} {pure wonder}',
        seconds: 5.5,
        styles: ['magical', 'weightless', 'wonder', ...adventure],
        avoid: notOurs,
      },
      {
        text: '[Home] {the melody again, going down gently until it touches the ground}',
        seconds: 7,
        styles: ['tender', 'descending', 'warm', ...adventure],
        avoid: notOurs,
      },
      {
        text: '[Farewell] {one french horn says goodbye} {it swells once and ends on a long bright chord}',
        seconds: 10.5,
        styles: ['bittersweet', 'moving', 'resolved', ...adventure],
        avoid: notOurs,
      },
    ],
  },
  // A galleon that has waited for three hundred years: `domain/life/galleon.ts` says when each thing happens
  galleon: {
    text: 'A galleon comes out of its cave',
    seconds: 32,
    close: 1,
    loudness: -18,
    music: [
      {
        text: '[The coin] {a music box and low strings that hold their breath: somebody has found something}',
        seconds: 5,
        styles: [...adventure, 'mysterious', 'curious', 'hushed'],
        avoid: notOurs,
      },
      {
        text: '[The cave] {timpani far away, basses that tremble and climb} {something big is coming}',
        seconds: 5,
        styles: ['suspense', 'growing', 'timpani roll', ...adventure],
        avoid: notOurs,
      },
      {
        text: '[The ship] {the whole orchestra opens at once: a swashbuckling theme in the horns, cymbals and snare} {a theme of its own}',
        seconds: 14,
        styles: ['swashbuckling', 'triumphant', 'full orchestra', 'seafaring', ...adventure],
        avoid: notOurs,
      },
      {
        text: '[Farewell] {the theme again, far away, on a solo horn over soft strings} {it ends on a long warm chord}',
        seconds: 8,
        styles: ['nostalgic', 'sunset', 'resolved', ...adventure],
        avoid: notOurs,
      },
    ],
  },
  // A tractor that at eighty-eight is not there any more: `domain/life/tractor.ts` says when each thing happens
  eightyeight: {
    text: 'A tractor goes at eighty-eight',
    seconds: 18.4,
    close: 1,
    loudness: -18,
    mix: tractorMix,
    music: [
      {
        text: '[The run] {snare drum and fast repeated strings that climb and climb, brass stabs} {a machine that goes faster and faster, up to one single point}',
        seconds: 4.4,
        styles: [...adventure, 'accelerating', 'urgent', 'snare drum', 'time travel'],
        avoid: notOurs,
      },
      {
        text: '[Eighty-eight] {a huge cymbal crash at once and a heroic fanfare in the trumpets and horns, wide and bright, in a lydian mode} {a theme of its own}',
        seconds: 7,
        styles: ['heroic fanfare', 'triumphant', 'full orchestra', 'exhilarating', ...adventure],
        avoid: notOurs,
      },
      {
        text: '[Where is it] {everything stops: a clock that ticks, harp and celesta, a question} {and then one last bright chord of the whole orchestra: it is back}',
        seconds: 7,
        styles: ['playful', 'ticking clock', 'wonder', 'resolved', ...adventure],
        avoid: notOurs,
      },
    ],
  },
  // Somebody with a hat, gold, and a stone that was very quiet: `domain/life/chase.ts` says when each thing happens
  chase: {
    text: 'Somebody runs away from a stone along a wall',
    seconds: 23,
    close: 1,
    loudness: -18,
    mix: chaseMix,
    music: [
      {
        text: '[The gold] {it begins at once: strings that hold their breath and one glint of celesta} {he should not have touched it: a low brass blow at the end}',
        seconds: 3,
        styles: [...adventure, 'suspense', 'tiptoe', 'hushed'],
        avoid: notOurs,
      },
      {
        text: '[Run] {the whole orchestra gallops at once: racing strings, snare drum, trumpets that call and answer} {a brave and funny theme of its own, faster and faster}',
        seconds: 6,
        styles: [
          'breathless chase',
          'heroic brass',
          'galloping rhythm',
          'full orchestra',
          ...adventure,
        ],
        avoid: notOurs,
      },
      {
        text: '[The hat] {everything stops: a bassoon and pizzicato strings that look for something on the ground, comical and tender}',
        seconds: 5.6,
        styles: ['playful', 'pizzicato', 'bassoon', 'sneaky', ...adventure],
        avoid: notOurs,
      },
      {
        text: '[He walks away] {the theme again, wide and proud, in the horns and trumpets with the whole orchestra} {it ends on one bright chord}',
        seconds: 8.4,
        styles: ['triumphant', 'swagger', 'full orchestra', 'resolved', ...adventure],
        avoid: notOurs,
      },
    ],
  },
  // Two brothers, two lights and a meadow at night
  duel: {
    text: 'Two brothers and two swords of light',
    seconds: 27,
    close: 1,
    loudness: -19,
    until: { file: takeOf('eightyeight-1'), from: 0.5, to: 17.4, fades: 1.6 },
    music: [
      {
        text: '[Face to face] {it begins at once: a wordless choir over low strings that beat like a heart}',
        seconds: 5,
        styles: [
          'epic duel',
          'wordless choir',
          'low strings ostinato',
          'original orchestral film score',
        ],
        avoid: ['lyrics', 'famous melody', 'dubstep', 'electric guitar'],
      },
      {
        text: '[They fight] {choir, timpani and racing strings, brass that hits with the blades} {huge and serious, as a child imagines it} {a theme of its own}',
        seconds: 14,
        styles: [
          'epic',
          'furious strings',
          'timpani',
          'wordless choir',
          'full orchestra',
          'original orchestral film score',
        ],
        avoid: ['lyrics', 'famous melody', 'dubstep', 'electric guitar'],
      },
      {
        text: '[Brothers] {it opens into a warm and noble melody of horns: they are only playing} {it ends on a long chord}',
        seconds: 8,
        styles: ['noble', 'warm', 'french horns', 'resolved', 'original orchestral film score'],
        avoid: ['lyrics', 'famous melody', 'dubstep', 'electric guitar'],
      },
    ],
  },
  // A hedge that wakes up in a bad mood: `domain/life/dinoseto.ts`
  awakening: {
    text: 'A dinosaur made of leaves wakes up',
    seconds: 13,
    close: 1,
    loudness: -18,
    // Its great blow falls when it roars
    until: { file: takeOf('galleon-1'), from: 15.23, to: 28.2, fades: 3 },
    music: [
      {
        text: '[Steps] {it begins at once: three far blows of a bass drum and strings that tremble} {something very big is near}',
        seconds: 3.7,
        styles: [...adventure, 'awe', 'tremolo strings', 'growing'],
        avoid: notOurs,
      },
      {
        text: '[It is alive] {the whole orchestra opens in a wide majestic hymn, horns and strings, pure wonder} {a theme of its own}',
        seconds: 5.3,
        styles: ['majestic', 'wonder', 'full orchestra', 'prehistoric', ...adventure],
        avoid: notOurs,
      },
      {
        text: '[It goes back to sleep] {a clarinet and soft strings go down, tender and a bit funny, until they rest}',
        seconds: 4,
        styles: ['tender', 'lullaby', 'resolved', ...adventure],
        avoid: notOurs,
      },
    ],
  },
  // An hórreo that stands up and walks: `domain/life/granary.ts`
  march: {
    text: 'A stone granary goes for a walk',
    seconds: 27,
    close: 1,
    loudness: -19,
    // The one of the trailer, in which it also walks: far away while it wakes up, and all of it with its first step
    until: {
      file: ofTheTrailer('fiesta-bass.wav'),
      from: 0,
      to: 22,
      fades: 0.6,
      touch:
        "asplit=2[near][far];[far]atrim=0:4,lowpass=f=260,volume='0.1+0.7*t/4':eval=frame[wakes];[wakes][near]concat=n=2:v=0:a=1",
    },
    music: [
      {
        text: '[It wakes up] {it begins at once: a contrabassoon and low strings that stretch, wood that creaks, timpani that grow}',
        seconds: 4,
        styles: [...adventure, 'heavy', 'awakening', 'contrabassoon'],
        avoid: notOurs,
      },
      {
        text: '[It walks] {a huge, pompous and funny march: tubas and trombones on each step, side drum, piccolo and a Galician bagpipe that answer} {a theme of its own}',
        seconds: 18,
        styles: [
          'pompous march',
          'mock epic',
          'tuba',
          'side drum',
          'Galician gaita',
          'full orchestra',
          'original orchestral film score',
        ],
        avoid: notOurs,
      },
      {
        text: '[It sits down] {the march gets tired and slower, a bassoon yawns, and one last soft blow}',
        seconds: 5,
        styles: ['comical', 'slowing down', 'resolved', ...adventure],
        avoid: notOurs,
      },
    ],
  },
  // On one leg, on top of a post: `domain/life/crane.ts`
  balance: {
    text: 'Somebody on one leg, on top of a post, at the beach',
    seconds: 9,
    close: 1,
    loudness: -19,
    // The orchestra comes in with the kick
    until: { file: takeOf('chase-1'), from: 14.22, to: 20.6, fades: 1.2 },
    music: [
      {
        text: '[On one leg] {it begins at once: a bamboo flute alone over a warm pad and a soft koto, and one drum as he kicks}',
        seconds: 4,
        styles: [
          'bamboo flute',
          'warm analog pads',
          '1980s martial arts film',
          'calm and focus',
          'instrumental',
        ],
        avoid: notOurs,
      },
      {
        text: '[He lands] {strings and horns open with the flute, wide and victorious} {it ends on a long bright chord}',
        seconds: 5,
        styles: [
          'inspiring',
          'victorious',
          'strings and horns',
          '1980s martial arts film',
          'resolved',
          'instrumental',
        ],
        avoid: notOurs,
      },
    ],
  },
  // Four engines and a pie that cannot get there cold: `domain/life/speedboat.ts`
  race: {
    text: 'A speedboat at full speed',
    seconds: 28,
    close: 1,
    loudness: -19,
    // Its drums come in when the engines do
    until: { file: ofTheTrailer('night-1.mp3'), from: 14.19, to: 42.2, fades: 2 },
    music: [
      {
        text: '[Engines] {it begins at once: a synth bass that pulses and climbs, electronic toms at the end}',
        seconds: 4,
        styles: ['1980s police series', 'synth bass', 'neon', 'tension that grows', 'instrumental'],
        avoid: notOurs,
      },
      {
        text: '[Full speed] {big gated drums, racing synth arpeggio, electric guitar and a bright synth lead} {fast, cool and sunny} {a theme of its own}',
        seconds: 24,
        styles: [
          '1980s police series',
          'fast synthwave',
          'gated drums',
          'electric guitar',
          'exhilarating',
          'instrumental',
        ],
        avoid: notOurs,
      },
    ],
  },
  // Three breaths and a tail
  deep: {
    text: 'A whale comes up to breathe',
    seconds: 24,
    close: 1,
    loudness: -20,
    until: { file: takeOf('ride-1'), from: 19, to: 42, fades: 1.5 },
    music: [
      {
        text: '[It comes up] {it begins at once: very low strings and a cello that sings like a whale, wide as the sea}',
        seconds: 10,
        styles: [
          'majestic',
          'ocean',
          'solo cello',
          'slow swell',
          'original orchestral film score',
          'instrumental',
        ],
        avoid: notOurs,
      },
      {
        text: '[Its tail] {horns, harp and strings open like a horizon, and then everything sinks slowly into silence}',
        seconds: 14,
        styles: [
          'awe',
          'full orchestra',
          'harp',
          'resolved',
          'ocean',
          'original orchestral film score',
          'instrumental',
        ],
        avoid: notOurs,
      },
    ],
  },
  // Captain Nemo had one on board
  organ: {
    text: 'A submarine of another century goes by',
    seconds: 26,
    close: 1,
    loudness: -20,
    music: [
      {
        text: '[It comes up] {it begins at once: a great pipe organ, solemn and mysterious, over water} {a theme of its own}',
        seconds: 8,
        styles: [
          'pipe organ',
          'victorian adventure',
          'mysterious',
          'original orchestral film score',
          'instrumental',
        ],
        avoid: ['vocals', 'famous melody', 'dubstep', 'horror'],
      },
      {
        text: '[It sails] {the orchestra joins the organ: noble strings, brass and a clockwork of small metal sounds} {it goes away under the sea}',
        seconds: 18,
        styles: [
          'noble',
          'pipe organ',
          'steampunk clockwork',
          'full orchestra',
          'resolved',
          'original orchestral film score',
          'instrumental',
        ],
        avoid: ['vocals', 'famous melody', 'dubstep', 'horror'],
      },
    ],
  },
  // First the water boils
  kraken: {
    text: 'An octopus as big as a lighthouse',
    seconds: 22,
    close: 1,
    loudness: -19,
    until: { file: takeOf('galleon-1'), from: 9.4, to: 31.4, fades: 2 },
    music: [
      {
        text: '[Eight arms] {it begins at once: heavy drums, low brass and cellos that twist, a sea monster of an old adventure film} {a theme of its own}',
        seconds: 14,
        styles: [
          'sea monster',
          'heavy drums',
          'low brass',
          'swashbuckling',
          'full orchestra',
          'original orchestral film score',
          'instrumental',
        ],
        avoid: ['vocals', 'famous melody', 'dubstep', 'horror'],
      },
      {
        text: '[It sinks] {it goes down with a tuba and a harp, and a last wink of pizzicato}',
        seconds: 8,
        styles: [
          'sinking',
          'playful',
          'tuba',
          'resolved',
          'original orchestral film score',
          'instrumental',
        ],
        avoid: ['vocals', 'famous melody', 'dubstep', 'horror'],
      },
    ],
  },
  // Five jumps
  pod: {
    text: 'Three dolphins that jump',
    seconds: 13,
    close: 1,
    loudness: -20,
    music: [
      {
        text: '[They jump] {it begins at once: harp, flutes and quick strings that leap and fall, bright as sun on the water} {it ends on a small splash of harp}',
        seconds: 13,
        styles: ['joyful', 'leaping', 'flutes', 'sparkling', ...adventure],
        avoid: notOurs,
      },
    ],
  },
  // They have not come for you
  visitors: {
    text: 'A flying saucer has come for a cow',
    seconds: 16,
    close: 1,
    loudness: -20,
    music: [
      {
        text: '[Visitors] {it begins at once: a theremin over trembling strings and a vibraphone, a science fiction film of the fifties, grand and funny} {it ends with a pop}',
        seconds: 16,
        styles: [
          '1950s science fiction film',
          'theremin',
          'vibraphone',
          'big band brass',
          'mock epic',
          'original score',
          'instrumental',
        ],
        avoid: ['vocals', 'famous melody', 'dubstep', 'horror'],
      },
    ],
  },
  // It goes by once
  moonlight: {
    text: 'A bicycle crosses the moon',
    seconds: 10,
    close: 1,
    loudness: -20,
    until: { file: takeOf('ride-1'), from: 9.6, to: 19.6, fades: 2.4 },
    music: [
      {
        text: '[The moon] {it begins at once: strings that take off with a harp, a wide and tender melody that flies and goes away} {a theme of its own}',
        seconds: 10,
        styles: ['soaring', 'magical', 'wonder', 'tender', ...adventure],
        avoid: notOurs,
      },
    ],
  },
  // Seven of them, and nobody knows who carries them
  procession: {
    text: 'Seven lanterns cross a bridge alone',
    seconds: 26,
    close: 1,
    loudness: -20,
    music: [
      {
        text: '[Seven lights] {it begins at once: a low wordless choir, one far church bell and a hurdy-gurdy, solemn and slow, a legend told by the fire}',
        seconds: 14,
        styles: [
          'ancient legend',
          'wordless choir',
          'hurdy-gurdy',
          'Galician folk',
          'mysterious',
          'instrumental',
        ],
        avoid: ['lyrics', 'famous melody', 'dubstep', 'horror', 'screams'],
      },
      {
        text: '[They go] {the choir opens over warm strings, sad and beautiful, and goes away with the last bell}',
        seconds: 12,
        styles: [
          'ancient legend',
          'wordless choir',
          'warm strings',
          'beautiful',
          'resolved',
          'instrumental',
        ],
        avoid: ['lyrics', 'famous melody', 'dubstep', 'horror', 'screams'],
      },
    ],
  },
  // Two of them on a motorbike, at sunset
  road: {
    text: 'Two of them on a motorbike',
    seconds: 60,
    close: 1,
    loudness: -18,
    music: [
      {
        text: '[Intro] {a warm synth chord and a far bagpipe, light as a bird that flies}',
        seconds: 9,
        styles: [...roadTrip, 'dreamy', 'Galician gaita'],
        avoid: notOurs,
      },
      {
        text: '[Ride] {the drums and the bass start at once, and the road opens} {a riff that anybody can hum}',
        seconds: 26,
        styles: ['driving', 'euphoric', ...roadTrip],
        avoid: notOurs,
      },
      {
        text: '[Chorus] {the gaita plays the riff an octave higher over the whole band} {it ends on a long chord}',
        seconds: 25,
        styles: ['triumphant', 'Galician gaita lead', ...roadTrip],
        avoid: notOurs,
      },
    ],
  },
};
