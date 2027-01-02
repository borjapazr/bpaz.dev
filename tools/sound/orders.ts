import { tempo as ofTheBand } from '../../apps/web/src/world/domain/life/fiesta.ts';
import { eightyEight, scoreTakes } from '../../apps/web/src/world/domain/life/tractor.ts';
import {
  howLoud,
  type MomentId,
  overlap,
  type ScoreId,
  type SoundId,
} from '../../apps/web/src/world/domain/soundscape.ts';
import type { Stretch } from './elevenlabs.ts';

/** What is asked to whoever makes a sound. In English, which is what those models understand best. */
export interface Order {
  readonly text: string;
  readonly seconds: number;
  /** From 0 to 1: how much it has to keep to the words. */
  readonly close: number;
  /**
   * How loud it has to be, in LUFS: a place and a piece of music, all of it; what is heard once, its blow, for who has a
   * computer and for who has a phone. See `loudness.ts`.
   */
  readonly loudness: number;
  /** Several ways of saying the same, for what is heard often. */
  readonly takes?: number;
  /** If it is music, what it has to be from one moment to the next, instead of `text`. */
  readonly music?: readonly Stretch[];
  /** What is done to it before anything else, in the words of FFmpeg: where it begins, and what is not worth hearing. */
  readonly cut?: string;
  /** What is done to it at the end, in the words of FFmpeg: a part that has to be heard more. */
  readonly touch?: string;
  /** It is all bass: a phone needs something else to know that it has been there. */
  readonly isDeep?: boolean;
  /** It is put together with others, instead of being heard alone. */
  readonly mix?: Mix;
}

export interface Mix {
  /** Other recordings that take part, by their names. They come after the one of the order. */
  readonly with: readonly string[];
  /** The whole of it in the words of FFmpeg, from `[0:a]`, `[1:a]`… to `[out]`. */
  readonly filter: string;
}

/*
 * How to ask, learnt with three hundred takes. A sound: one thing, how it is and where it is, in positive. A model that
 * reads «no music» thinks of music. A piece of music: its tempo, its key and what plays, among its styles, and between
 * braces only what happens. It changes where a bar begins, and best of all where a phrase of four bars does, so the tempo
 * is chosen for the bars to fall on what is seen. The end is a stretch of its own, or the last one is taken for it.
 */

/** A place that goes on and on. */
const place = (text: string, loudness: number, more: Partial<Order> = {}): Order => ({
  text,
  loudness,
  seconds: 30,
  close: 0.6,
  ...more,
});
/** Something that is heard once, when it happens. */
const once = (
  text: string,
  seconds: number,
  loudness: number,
  more: Partial<Order> = {},
): Order => ({ text, seconds, loudness, close: 0.6, ...more });
/** The music of a scene. It lasts what its stretches do. */
const piece = (
  text: string,
  loudness: number,
  music: readonly Stretch[],
  more: Partial<Order> = {},
): Order => ({
  text,
  loudness,
  music,
  close: 1,
  seconds: music.reduce((sum, { seconds }) => sum + seconds, 0),
  ...more,
});
/** Seconds of so many bars of four beats. */
const bars = (many: number, tempo: number) => (many * 4 * 60) / tempo;

/** From seconds to what `adelay` wants, for both ears. */
const after = (seconds: number) => `adelay=${Math.round(seconds * 1000)}:all=1`;
/** From where a recording is heard. */
const from = (seconds: number) => `atrim=start=${seconds},asetpts=PTS-STARTPTS`;
/** The same place from another moment of it. What goes round has no end, so what was before that moment comes after. */
const turnedBy = (seconds: number, name: string) =>
  `asplit[${name}1][${name}2];[${name}1]${from(seconds)}[${name}3];[${name}2]atrim=end=${seconds}[${name}4];[${name}3][${name}4]concat=n=2:v=0:a=1`;
/** Music that goes round: whole bars from its first beat, and what the player puts under the next turn. */
const round = (first: number, many: number, tempo: number) =>
  `atrim=${first}:${(first + bars(many, tempo) + overlap).toFixed(3)},asetpts=PTS-STARTPTS`;

const field =
  'Clean field recording, natural, no music, no voice over, steady level from beginning to end.';
const outdoors = 'outdoor field recording';
const inTheStands = 'Clean field recording, natural, no music, no commentator.';
const ofACreature =
  'Isolated creature sound effect with cinematic sound design, very loud and close, full frequency range, no music, no words, no crowd.';
const good = 'great production quality';
/** What a piece that goes round cannot have. */
const ofALoop = ['fade in', 'fade out', 'long silence'];

const cumbia = [
  'cumbia de orquesta gallega de verbena',
  'lively Latin cumbia by a big Spanish dance orchestra',
  `${ofTheBand} BPM`,
  'galloping guira and congas in cumbia rhythm',
  'timbales with fills',
  'bouncing electric bass',
  'bright trumpets and trombones',
  'accordion',
  'off-beat piano',
  'open air summer night party',
  'joyful, high energy',
  'live stage sound',
  'instrumental',
  good,
];
const notAtTheFair = [
  'vocals',
  'lyrics',
  'slow',
  'sad',
  'reggaeton',
  'marching band',
  'paso doble',
  'long intro',
  'silence',
  'lo-fi',
  ...ofALoop,
];
/** A stretch of the cumbia of the fair, in bars. */
const atTheFair = (many: number, text: string): Stretch => ({
  text,
  seconds: bars(many, ofTheBand),
  styles: cumbia,
  avoid: notAtTheFair,
});

/** Several places at once, each one as loud as it is there. */
const together = (...parts: readonly string[]) =>
  [
    ...parts.map((what, index) => `[${index}:a]${what}[p${index}]`),
    `${parts.map((_, index) => `[p${index}]`).join('')}amix=inputs=${parts.length}:normalize=0:duration=shortest[out]`,
  ].join(';');

/** Places: they go on and on, so nothing in them may be recognised when it comes back. */
export const ambiences: Readonly<Record<SoundId, Order>> = {
  sea: place(
    `Atlantic ocean waves breaking on a rocky shore, a slow swell that crashes and withdraws over pebbles, deep and wide, ${outdoors}`,
    howLoud.sea,
  ),
  wind: place(
    `Strong wind gusts over an open grassy headland, whistling through dry grass and gorse bushes, ${outdoors}`,
    howLoud.wind,
  ),
  rain: place(
    `Steady rain on leaves and slate roofs in a small village, no thunder. ${field}`,
    howLoud.rain,
    { close: 0.5 },
  ),
  gulls: place(
    `A few seagulls over a small fishing harbour, calls spaced out and at different distances. ${field}`,
    howLoud.gulls,
    { close: 0.5 },
  ),
  birds: place(
    `Morning birds in an oak and eucalyptus wood in northern Spain: blackbird, robin and chaffinch, far apart. ${field}`,
    howLoud.birds,
    {
      close: 0.5,
      // Two phrases in half a minute, and the rest was silence. Now they are answered from two branches farther away
      mix: {
        with: [],
        filter: [
          '[0:a]asplit=3[near][other][far]',
          `[other]${turnedBy(11, 'b')},pan=stereo|c0=c1|c1=c0,volume=-4dB[left]`,
          `[far]${turnedBy(20, 'c')},volume=-7dB[behind]`,
          '[near][left][behind]amix=inputs=3:normalize=0[out]',
        ].join(';'),
      },
    },
  ),
  crickets: place(
    `Field crickets chirping in a meadow on a warm summer night, one cricket close by with a clear steady chirp and many more far away, ${outdoors}`,
    howLoud.crickets,
  ),
  fountain: place(
    `An old stone village fountain with four thin spouts falling into an octagonal granite basin. ${field}`,
    howLoud.fountain,
    { seconds: 22 },
  ),
  // A song with its parts: with one groove from beginning to end it was the same bar again and again. The last two are its end,
  // and they are not heard: it goes round from the bar before
  party: piece(
    'The cumbia of a Galician orchestra',
    howLoud.party,
    [
      atTheFair(
        8,
        '[Chorus] {the whole orchestra from the very first beat} {trumpets and trombones play a catchy hook that everybody knows after hearing it once}',
      ),
      atTheFair(
        8,
        '[Verse] {the accordion takes the melody and plays with it} {the brass answers at the end of each phrase}',
      ),
      atTheFair(
        4,
        '[Mambo] {percussion break: timbales, congas and hand claps, with short brass hits}',
      ),
      atTheFair(4, '[Build up] {the brass climbs step by step with a timbales roll}'),
      atTheFair(2, '[Chorus] {the hook comes back, brighter than before}'),
    ],
    { cut: round(0.52, 24, ofTheBand) },
  ),
  // The model plays house very well and has never been behind a wall, so the wall is put here
  // Recorded whole, as it sounds inside. Its door, that lets only the bass out to the street, is `throughTheDoor`: a phone and a laptop
  // cannot play what is left of a song without its middle, and through a wall it was not heard at all
  club: piece(
    'The disco of the map, as it sounds inside',
    howLoud.club,
    [
      {
        text: '[Groove] {the whole groove from the very first beat, piano and bass riff that goes round}',
        seconds: bars(20, 124),
        styles: [
          'uplifting classic house',
          '124 BPM',
          'punchy four on the floor kick',
          'crisp open hi-hats on the off beat',
          'claps on two and four',
          'round funky bass line',
          'bright piano chords',
          'warm organ stabs',
          'A minor',
          'instrumental',
          'full and present mix',
          good,
        ],
        avoid: ['vocals', 'lyrics', 'lo-fi', 'muffled', 'dubstep', 'breakdown', ...ofALoop],
      },
    ],
    {
      cut: `${round(0.02, 16, 124)},bass=g=-6:f=105:w=0.7,equalizer=f=1800:t=q:w=0.9:g=4,treble=g=4:f=6500`,
    },
  ),
  fire: place(
    'A big bonfire burning outdoors at night, deep roaring flames, dry wood cracking and popping loudly, close recording',
    howLoud.fire,
    // Each crack jumped fifteen decibels over the flames, which is a fright and not a fire
    { seconds: 22, cut: 'acompressor=threshold=-26dB:ratio=5:attack=1:release=90' },
  ),
  christmas: place(
    'Christmas carol played on a barrel organ in a crowded street at night, sleigh bells, people chatting happily',
    howLoud.christmas,
    { seconds: 24, close: 0.5 },
  ),
  cowbells: place(
    'Many big heavy copper cowbells clanging together, worn by running carnival dancers, a dry rhythmic metallic clatter, outdoors in a village square',
    howLoud.cowbells,
    { seconds: 22 },
  ),
  // Nobody has taught a model how an arc sounds. It is something that is fried, and under it a transformer
  welding: place(
    'Arc welding, loud sizzling and crackling like bacon frying in a pan, with a strong electric 100 hertz buzz',
    howLoud.welding,
    { seconds: 22, mix: { with: ['arc'], filter: together('anull', 'volume=-3dB') } },
  ),
  cows: place(
    `A few dairy cows grazing in a small meadow: tearing grass, breathing, a bell now and then and a calm moo every ten seconds. ${field}`,
    howLoud.cows,
    { close: 0.5 },
  ),
  harbour: place(
    `Small waves lapping and slapping against a stone quay, a mooring rope that creaks under tension, metal halyards that clink against sailboat masts, close ${outdoors}`,
    howLoud.harbour,
  ),
  shipyard: place(
    `Heavy hammer blows on big steel plates that ring and echo inside a ship hull, an angle grinder far away, a busy shipyard, ${outdoors}`,
    howLoud.shipyard,
  ),
  traffic: place(
    `A street of a small city by day from a balcony: a few cars that pass, tyres on asphalt, far hum, no horns, no sirens. ${field}`,
    howLoud.traffic,
    { close: 0.5 },
  ),
  people: place(
    `A large stone square full of walkers, crowd murmur in the open air, many footsteps on granite paving, distant laughter, ${outdoors}`,
    howLoud.people,
  ),
  furancho: place(
    'A group of friends at an outdoor tavern table, cheerful overlapping chatter and laughter, glasses and plates that clink, warm summer evening',
    howLoud.furancho,
  ),
  // A piper alone holds one note after another. Asked for a jig, which is a cousin of the muiñeira, his fingers run
  // Slow, for each note to be heard, and with a drone that says which note it is: the first one was a jig, a fifth of a
  // semitone too high, and it sounded out of tune
  bagpipe: piece(
    'A piper under an arch of granite',
    howLoud.bagpipe,
    [
      {
        text: '[Slow air] {one Galician gaita sings a simple noble melody over its own low drone, from the very first instant}',
        seconds: 32,
        styles: [
          'slow Galician folk air',
          'solo Galician gaita bagpipe',
          'steady low drone in C',
          'C major',
          'long clear notes',
          '72 BPM',
          'solemn and warm',
          'perfectly in tune, A440, twelve-tone equal temperament',
          'sweet and mellow',
          'natural echo of a granite square',
          'instrumental',
          good,
        ],
        avoid: [
          'vocals',
          'drum kit',
          'electric guitar',
          'synth',
          'out of tune',
          'shrill',
          ...ofALoop,
        ],
      },
    ],
    {
      cut: 'atrim=0.1:28.6,asetpts=PTS-STARTPTS,equalizer=f=2700:t=q:w=0.8:g=-5,bass=g=3:f=240,highpass=f=90,aecho=0.9:0.75:57|113:0.22|0.13',
    },
  ),
  stadium: place(
    `Inside a small football stadium during a match: thousands of fans singing a chant together and clapping in rhythm, a drum among them, cheers and whistles now and then, lively and warm, steady level from beginning to end. ${inTheStands}`,
    howLoud.stadium,
    {
      seconds: 24,
      close: 0.55,
      // What they shout when something happens is apart, and it has to stand out
      cut: 'acompressor=threshold=-26dB:ratio=5:attack=90:release=1200:makeup=2',
    },
  ),
  mill: place(
    `An old wooden waterwheel turning in a stream, paddles that slap the water one after another in a slow steady rhythm, the wooden axle creaking, ${outdoors}`,
    howLoud.mill,
    { seconds: 22 },
  ),
  antenna: place(
    'Mysterious deep space radio signal, soft glassy tones that slowly appear and fade over a warm low drone, calm and full of wonder',
    howLoud.antenna,
    // Its drone took all the room, and on a phone the tones over it were lost
    { touch: 'bass=g=-6:f=220:w=0.7' },
  ),
  // The dryer is apart: it is turned on and off, and she decides when
  salon: place(
    `A small village hairdresser's, close: quick scissors that snip hair in short bursts, with pauses between them, a comb, and a spray bottle now and then. No hair dryer, no motor, no voices, no radio. ${field}`,
    howLoud.salon,
    {
      seconds: 22,
      close: 0.7,
      cut: 'atrim=start=5.75:end=15.5,asetpts=PTS-STARTPTS,highpass=f=1100:p=2,highpass=f=1100:p=2',
    },
  ),
  // It talks to itself while somebody types and its motors move
  workshop: place(
    'A cute little robot chirping, whistling and beeping happily while its small servo motors move',
    howLoud.workshop,
    {
      seconds: 24,
      mix: {
        with: ['servos', 'typing'],
        filter: together('volume=-6dB', 'volume=7dB', `${from(11)},volume=5dB`),
      },
    },
  ),
};

/**
 * What is heard once, when it happens. The lights of the hórreo are a note of a music box: the browser plays it better. Between the
 * softest and the loudest there are seven decibels: a roar is a roar next to a place, and not next to a whistle. There were
 * thirteen, and whoever had turned the map up to hear the street jumped with the goal.
 */
export const effects: Readonly<Record<Exclude<MomentId, 'glass'>, Order>> = {
  stone: once(
    'A huge heavy granite slab falls flat on the ground, one deep earth-shaking thud and a few small stones',
    2.5,
    -16.5,
    { isDeep: true, takes: 3 },
  ),
  breath: once(
    'A humpback whale exhales, a huge burst of air and mist like a pressure valve, then falling water drops',
    3,
    -14.5,
    { close: 0.5, isDeep: true, takes: 2 },
  ),
  splash: once('A dolphin dives into the sea, one quick clean water splash with foam', 1.6, -16, {
    takes: 3,
  }),
  foghorn: once(
    'A lighthouse foghorn blows once, one long low steady blast over a quiet sea, then its soft echo from the hills fades away',
    7,
    -18,
    { isDeep: true },
  ),
  horn: once(
    'A big cruise ship far out at sea blows its horn once to say hello, one long deep warm blast, softened by the distance, then a gentle echo over the bay',
    8,
    -20,
    { isDeep: true },
  ),
  firework: once(
    'One firework rocket explodes high in the distance, a deep boom, a sparkling crackle and an echo over the valley',
    3,
    -18,
    { takes: 3 },
  ),
  takeOff: once(
    'A magical whoosh that rises into the air with bright shimmering chimes, bicycle chains ticking faster',
    4,
    -15.5,
  ),
  ball: once('One kick of a leather football on grass, a single dry punchy thump', 0.6, -20.5, {
    close: 0.7,
    isDeep: true,
    takes: 3,
  }),
  clash: once(
    'Electric zap and crackling spark burst, then a deep vibrating energy hum fading out, science fiction energy sword impact',
    1.4,
    // They clash every second, and nobody wants to be shouted at every second
    -19,
    { close: 0.5, takes: 3 },
  ),
  // It growls while it breathes in, and opens its mouth at three quarters of a second: `domain/life/dinoseto.ts`
  roar: once(
    `A giant tyrannosaurus roars: a low guttural growl that rattles in its throat for a moment, then it opens its jaws and explodes in one huge raw roar, layered with a tiger snarl, an elephant trumpet and a deep rumble that shakes the ground, and dies away in a long hoarse breath with a natural outdoor echo. ${ofACreature}`,
    5,
    -14,
    {
      mix: {
        with: ['roarDepth'],
        filter:
          '[0:a]silenceremove=start_periods=1:start_threshold=-50dB,equalizer=f=2600:t=q:w=1:g=5[throat];[1:a]silenceremove=start_periods=1:start_threshold=-50dB,adelay=690:all=1[late];[late]asplit[one][other];[one]lowpass=f=190,volume=1dB[chest];[other]highpass=f=900,volume=-7dB[teeth];[throat][chest][teeth]amix=inputs=3:normalize=0:duration=first,afade=t=out:st=4.4:d=0.5[out]',
      },
    },
  ),
  goal: once(
    `A football crowd explodes: one instant of held breath and then a huge joyful roar of thousands of fans when a goal is scored, cheering that slowly settles. ${inTheStands}`,
    6,
    -14,
    { takes: 2, cut: 'atrim=0.3,asetpts=PTS-STARTPTS,afade=t=in:d=0.08' },
  ),
  miss: once(
    `A football crowd groans together, a long disappointed "ooooh" of thousands of fans as a shot is saved, and then some applause. ${inTheStands}`,
    3.5,
    -17.5,
    { takes: 2, cut: 'atrim=0.12,asetpts=PTS-STARTPTS' },
  ),
  whistle: once(
    'A football referee blows a pea whistle outdoors: one short blast and one long blast, dry and clear. No crowd, no music.',
    1.6,
    -21,
    { close: 0.7, cut: 'atrim=0:1.05,asetpts=PTS-STARTPTS,lowpass=f=6500' },
  ),
  step: once(
    'One heavy footstep of a giant, a deep thud on soft ground and creaking wooden beams',
    1.2,
    -18.5,
    { isDeep: true, takes: 3 },
  ),
  // First the cannon, and then what falls from the sky
  shoot: once(
    'A cork pops out of a bottle with a big round pop, then a handful of popcorn popping in a pan',
    1.8,
    -16,
    {
      close: 0.5,
      isDeep: true,
      takes: 2,
      mix: {
        with: ['popcorn'],
        // Both are as long, and begin at the same time: if not, each time that it is made it is another one
        filter: [
          '[0:a]silenceremove=start_periods=1:start_threshold=-34dB,asetpts=N/SR/TB,apad=whole_dur=2.3[pop]',
          `[1:a]${after(0.45)},volume=-6dB,apad=whole_dur=2.3[corn]`,
          '[pop][corn]amix=inputs=2:normalize=0:duration=shortest,atrim=0:2.3,afade=t=out:st=2:d=0.3[out]',
        ].join(';'),
      },
    },
  ),
  kick: once(
    'One fast martial arts kick, a sharp swoosh through the air and the snap of a cotton uniform',
    0.8,
    -19.5,
    { takes: 2 },
  ),
  outboards: once(
    'Speedboat with powerful outboard engines at full throttle passing close over the waves, loud roaring engines',
    1.5,
    -17.5,
    { takes: 3 },
  ),
  dryer: once(
    'A hand hair dryer in a small room: it is switched on with a click, blows for three seconds and is switched off, with its motor that winds down. Nothing else.',
    5,
    -21.5,
    { close: 0.75, takes: 2 },
  ),
  saucer: once(
    'A flying saucer descends and hovers, a wobbling retro science fiction hum that slows down in pitch',
    4,
    -15,
  ),
  beam: once(
    'Retro science fiction teleporter: a smooth synthesizer tone that glides slowly upwards over a pulsing hum, with twinkling sparkles',
    5,
    -15.5,
    { close: 0.5, takes: 2 },
  ),
  rumble: once(
    'A deep underground rumble that grows inside a sea cave, rocks breaking loose and falling into water',
    5,
    -16.5,
    { isDeep: true },
  ),
  sails: once(
    'A big canvas sail flapping and snapping hard in strong wind, wooden ship timbers groaning',
    6,
    -16,
    { close: 0.5, mix: { with: ['timber'], filter: together('anull', 'volume=9dB') } },
  ),
  thunder: once(
    'One tremendous thunderclap close by and its long deep rumble rolling away over the hills',
    7,
    -14.5,
    { takes: 3 },
  ),
  found: once(
    'Somebody finds a hidden treasure in a video game: one short, warm and gentle flourish of harp and celesta that climbs four notes and rings in a wooden hall. Soft, elegant, not shrill, no drums, no voices.',
    2.2,
    // It says that it has been seen, and asks for nothing
    -21,
    { close: 0.7 },
  ),
};

/** What takes part in something else and is never heard alone, so the website does not have it. */
export const ingredients: Readonly<Record<string, Order>> = {
  roarDepth: once(
    `One terrifying dinosaur roar: a sudden powerful screeching bellow from an enormous chest, gritty and hoarse in the middle, with a deep sub growl under it, that slowly falls in pitch and ends in a wet rattling growl. ${ofACreature}`,
    4.5,
    -14,
  ),
  tractor: once(
    'An old tractor that accelerates impossibly fast, electricity that charges, and then a flash and a sonic boom as it disappears.',
    5,
    -15,
  ),
  arc: place(
    'Stick arc welding on steel, continuous loud electric buzz with fierce crackling sparks, close recording inside a workshop',
    -22,
    { seconds: 22 },
  ),
  servos: place(
    'A small friendly robot being built at a desk: tiny servo motors that whirr, cute electronic beeps and chirps, a screwdriver that turns, close recording',
    -27,
  ),
  typing: place(
    'A tiny workshop where somebody builds a friendly robot: typing on a mechanical keyboard, a small servo, a screwdriver, and soft curious robot beeps now and then. No music.',
    -27,
    { close: 0.5 },
  ),
  popcorn: once(
    'Popcorn popping in a pan with a lid, a quick burst of light crisp pops that slows down',
    2,
    -17,
  ),
  timber: once(
    'Big canvas sails of an old sailing ship unfurl and snap full of wind, wooden masts creaking and thick ropes stretching',
    6,
    -18,
  ),
  // Only the trailer has it: see `tools/film/effects.ts`
  pencil: once(
    'A pencil draws long quick confident lines on thick drawing paper, very close recording of soft graphite scratching, stroke after stroke, quiet room, no music, no voice',
    4,
    -22,
  ),
};

const adventure = [
  'original orchestral film score',
  '1980s family adventure',
  'warm strings',
  'french horns',
  'celesta',
  'instrumental',
];
const notOurs = ['vocals', 'famous melody', 'dubstep', 'dark', 'horror'];
/** The first stretch says what the whole piece is, so it says all of it. */
const hall = [
  'original 1980s family adventure film score',
  'live symphony orchestra in a large hall',
  'rich, wide and detailed recording',
  good,
  'instrumental',
];
const nobodySings = [
  'lyrics',
  'spoken words',
  'solo singer',
  'electric guitar',
  'dubstep',
  'horror',
  'fade in',
  'long silence',
];
const noVoices = ['vocals', 'choir', ...nobodySings];
const ofABand = ['vocals', 'lyrics', 'spoken words', 'dubstep', 'dark', 'fade in', 'long silence'];

/** In the recording of the engine, when it breaks the barrier. */
const breaks = 3.33;
/**
 * The music and the engine of the tractor, in one file, so that nothing can come late. The orchestra has its blow at
 * eighty-eight and the engine has its own: one is put on the other. It runs from far to near.
 */
const tractorMix: Mix = {
  with: ['tractor'],
  filter: [
    `[0:a]${from(0.03)},volume='pow(10,(-6+6*pow(min(1,t/${eightyEight}),1.5))/20)':eval=frame[music]`,
    `[1:a]volume='0.2+0.45*clip((t-3.1)/0.2,0,1)':eval=frame,afade=t=in:d=0.5,${after(eightyEight - breaks)}[engine]`,
    `[music][engine]amix=inputs=2:normalize=0:duration=longest,atrim=0:${scoreTakes.toFixed(2)},afade=t=out:st=${(scoreTakes - 1).toFixed(2)}:d=1[out]`,
  ].join(';'),
};

/** The music of the scenes. Where it is cut is what makes its blows fall on what is seen. */
export const scores: Readonly<Record<ScoreId, Order>> = {
  // Four bikes, a basket, a full moon and a farewell: `domain/life/ride.ts` says when each thing happens
  ride: piece(
    'Four friends on their bikes',
    -17,
    [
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
    {
      // The orchestra takes off when they do
      cut: from(1),
      // The farewell came almost in silence, and it is what one remembers
      touch: "volume='1+0.95*clip((t-25)/3,0,1)':eval=frame",
    },
  ),
  // Two of them on a motorbike, at sunset: they set off with the drums, and the drums stop at the sea
  // Without a single bagpipe: at the beginning of the flight it was the first thing that was heard, and the worst
  road: piece(
    'Two of them on a motorbike',
    -17,
    [
      {
        text: '[Intro] {a clean electric guitar plays a tender arpeggio from the very first instant, warm synth pads under it, five bars, no drums and no bass} {tom fill at the very end}',
        seconds: bars(5, 115),
        styles: [
          'romantic 1980s synth rock ballad intro',
          'sparkling clean chorus guitar arpeggio',
          'warm analog synth pads',
          'soft glockenspiel',
          'golden hour, in love',
          'D major',
          '115 BPM',
          'crisp modern production',
          good,
          'instrumental',
        ],
        avoid: [...ofABand, 'drums', 'bass guitar', 'bagpipes'],
      },
      {
        text: '[Ride] {on the first beat drums and bass come in with everything and the road opens} {a bright guitar riff that anybody can hum}',
        seconds: bars(12, 115),
        styles: [
          'driving 1980s heartland synth rock',
          'big gated snare on two and four',
          'pulsing eighth note synth bass',
          'bright chorus electric guitar riff',
          'soaring synth lead answers the riff',
          'open road, euphoric and carefree',
          'D major',
          '115 BPM',
          good,
        ],
        avoid: [...ofABand, 'bagpipes'],
      },
      {
        text: '[The sea] {the drums stop: the guitar plays the riff once more, slow and tender over warm pads, and one last long chord}',
        seconds: bars(5, 115),
        styles: [
          'tender ending',
          'warm analog synth pads',
          'soft clean guitar',
          'sunset over the sea',
          'final chord',
          'D major',
          good,
        ],
        avoid: [...ofABand, 'drums', 'bagpipes'],
        follows: 'medium',
      },
    ],
    // The drums have to come in with the engine, eleven seconds after she takes off
    { cut: `${from(2.2)},afade=t=in:d=0.12` },
  ),
  // A galleon that has waited for three hundred years: `domain/life/galleon.ts` says when each thing happens
  galleon: piece(
    'A galleon comes out of its cave',
    -17,
    [
      {
        text: '[The coin] {a music box from the very first instant over low strings that hold their breath}',
        seconds: bars(1, 78),
        styles: [
          'mysterious pirate treasure adventure',
          'delicate music box',
          'low tremolo strings',
          'hushed',
          'D minor',
          '78 BPM in 12/8',
          ...hall,
        ],
        avoid: noVoices,
      },
      {
        text: '[The cave] {timpani roll and basses climb and climb towards one single point}',
        seconds: bars(2, 78),
        styles: [
          'suspense that grows',
          'timpani roll',
          'climbing low brass',
          'tremolo strings crescendo',
          'D minor',
          '78 BPM in 12/8',
          good,
        ],
        avoid: noVoices,
      },
      {
        text: '[The ship] {on the first beat the whole orchestra opens with cymbals: a swashbuckling seafaring theme in the horns}',
        seconds: bars(3, 78),
        styles: [
          'swashbuckling',
          'full orchestra at fortissimo',
          'heroic French horns and trumpets',
          'galloping strings',
          'snare drum and cymbals',
          'seafaring',
          'D major',
          '78 BPM in 12/8',
          good,
        ],
        avoid: noVoices,
      },
      {
        text: '[Broadside] {huge bass drum and brass blows on the first beat, the theme again, even bigger}',
        seconds: bars(3, 78),
        styles: [
          'triumphant climax',
          'huge bass drum hits',
          'full brass section',
          'cymbal crashes',
          'heroic theme',
          'D major',
          '78 BPM in 12/8',
          good,
        ],
        avoid: noVoices,
      },
      {
        text: '[Farewell] {the theme far away on one solo horn, and a long warm last chord}',
        seconds: bars(2, 78),
        styles: [
          'solo French horn',
          'soft warm strings',
          'nostalgic sunset',
          'peaceful final chord',
          'D major',
          good,
        ],
        avoid: noVoices,
      },
    ],
    // The orchestra opens with its sails
    { cut: from(3.09) },
  ),
  // A tractor that at eighty-eight is not there any more: `domain/life/tractor.ts` says when each thing happens
  eightyeight: piece(
    'A tractor goes at eighty-eight',
    -17,
    [
      {
        text: '[The run] {snare drum and repeated strings climb higher and higher from the very first beat, up to one single point}',
        seconds: bars(3, 167),
        styles: [
          'time travel adventure',
          'accelerating repeated strings',
          'snare drum',
          'brass stabs',
          'urgent and electric',
          'A lydian',
          '167 BPM',
          ...hall,
        ],
        avoid: noVoices,
      },
      {
        text: '[Eighty-eight] {one gigantic crash of the whole orchestra on the first beat, and a heroic fanfare that rings out}',
        seconds: bars(3, 167),
        styles: [
          'gigantic cymbal crash',
          'heroic trumpet and horn fanfare',
          'full orchestra at fortissimo',
          'bright and wide',
          'A lydian',
          '167 BPM',
          good,
        ],
        avoid: noVoices,
      },
      {
        text: '[Where is it] {nearly nothing: a ticking clock, celesta and harp that ask a question}',
        seconds: bars(3, 167),
        styles: [
          'ticking clock',
          'celesta',
          'harp',
          'mysterious and playful',
          'very quiet',
          'A lydian',
          '167 BPM',
          good,
        ],
        avoid: noVoices,
        follows: 'medium',
      },
      {
        text: '[It is back] {one huge bright chord of the whole orchestra on the first beat, and it rings}',
        seconds: bars(3, 167),
        styles: [
          'huge final chord',
          'full orchestra',
          'timpani',
          'cymbals',
          'triumphant',
          'A major',
          good,
        ],
        avoid: noVoices,
      },
    ],
    { mix: tractorMix },
  ),
  // Somebody with a hat, gold, and a stone that was very quiet: `domain/life/chase.ts` says when each thing happens
  chase: piece(
    'Somebody runs away from a stone along a wall',
    -17,
    [
      {
        text: '[The gold] {two bars: plucked basses on tiptoe from the very first beat and one glint of celesta}',
        seconds: bars(2, 160),
        styles: [
          'treasure hunt adventure',
          'tiptoe pizzicato double basses',
          'celesta',
          'suspense',
          'F major',
          '160 BPM',
          ...hall,
        ],
        avoid: noVoices,
      },
      {
        text: '[Run] {four bars: on the first beat the whole orchestra gallops away, trumpets call and answer over racing strings}',
        seconds: bars(4, 160),
        styles: [
          'breathless chase',
          'heroic trumpets',
          'racing strings',
          'galloping snare drum',
          'xylophone runs',
          'full orchestra at fortissimo',
          'F major',
          '160 BPM',
          good,
        ],
        avoid: noVoices,
      },
      {
        text: '[The hat] {four bars: the orchestra stops, only a comical solo bassoon with a few plucked notes}',
        seconds: bars(4, 160),
        styles: ['solo bassoon', 'comical', 'very sparse', 'quiet pizzicato', 'F major', good],
        avoid: [...noVoices, 'full orchestra', 'brass', 'drums', 'cymbals'],
        follows: 'low',
      },
      {
        text: '[He walks away] {the brave theme, wide and proud, in horns and trumpets with the whole orchestra, and one last bright chord}',
        seconds: bars(5, 160),
        styles: [
          'triumphant heroic theme',
          'swagger',
          'full brass section',
          'full orchestra at fortissimo',
          'cymbals',
          'F major',
          '160 BPM',
          good,
        ],
        avoid: noVoices,
        follows: 'medium',
      },
    ],
    // He runs with the orchestra, and finds his hat with the theme
    { cut: from(1.5) },
  ),
  // Two brothers, two lights and a meadow at night. They were at it before anybody came
  duel: piece('Two brothers and two swords of light', -17, [
    {
      text: '[Intro] {full tension from the very first beat}',
      seconds: 5,
      styles: [
        'epic orchestral duel',
        'wordless mixed choir, staccato',
        'driving low string ostinato in sixteenth notes',
        'timpani pulse like a heartbeat',
        'D minor',
        '144 BPM',
        'heroic and dangerous',
        ...hall,
      ],
      avoid: nobodySings,
    },
    {
      text: '[Fight] {choir and brass answer each other, blow by blow} {it climbs without rest}',
      seconds: 12,
      styles: [
        'full orchestra at fortissimo',
        'racing violins',
        'bold theme in the French horns',
        'huge timpani and bass drum accents',
        'wordless choir',
        'relentless',
        'D minor',
        '144 BPM',
        good,
      ],
      avoid: nobodySings,
    },
    {
      text: '[Brothers] {the same theme, now in a major key, warm and singing} {the orchestra keeps playing}',
      seconds: 7,
      styles: [
        'noble French horn melody',
        'warm lush strings that keep moving',
        'D major',
        '144 BPM',
        'proud and tender',
        'full sound',
        good,
      ],
      avoid: nobodySings,
      follows: 'medium',
    },
    {
      text: '[Outro] {one last bright chord of the whole orchestra}',
      seconds: 3,
      styles: ['final chord', 'natural hall reverb', 'D major', good],
      avoid: nobodySings,
    },
  ]),
  // A hedge that wakes up in a bad mood: `domain/life/dinoseto.ts`. The orchestra opens when it roars
  awakening: piece(
    'A dinosaur made of leaves wakes up',
    -17,
    [
      {
        text: '[Footsteps] {deep bass drum hits from the very first instant, tremolo strings climb without stopping}',
        seconds: bars(2, 128),
        styles: [
          'majestic orchestral wonder',
          'huge distant bass drum',
          'tremolo strings that rise',
          'low brass swell',
          '128 BPM',
          'awe and suspense',
          'E flat major',
          ...hall,
        ],
        avoid: noVoices,
      },
      {
        text: '[It rises] {on the first beat a tremendous chord of the full orchestra, and then a broad majestic hymn}',
        seconds: bars(3, 128),
        styles: [
          'majestic French horn hymn',
          'soaring strings',
          'full orchestra at fortissimo',
          'cymbal crash',
          'pure wonder',
          'E flat major',
          '128 BPM',
          good,
        ],
        avoid: noVoices,
      },
      {
        text: '[Back to sleep] {a solo clarinet goes down over soft strings until it rests}',
        seconds: bars(2, 128),
        styles: [
          'tender and slightly comical',
          'solo clarinet',
          'soft low strings',
          'E flat major',
          good,
        ],
        avoid: noVoices,
        follows: 'medium',
      },
    ],
    { cut: from(0.9) },
  ),
  // An hórreo that stands up and walks: `domain/life/granary.ts`. At 150, a foot falls on each beat
  march: piece(
    'A stone granary goes for a walk',
    -17,
    [
      {
        text: '[It wakes up] {two bars: a contrabassoon and double basses stretch from the very first instant, timpani and snare drum roll into the march}',
        seconds: bars(2, 150),
        styles: [
          'mock epic orchestral march',
          'growling contrabassoon',
          'low strings glissando',
          'timpani crescendo',
          'B flat major',
          '150 BPM in 2/4',
          'comical and grand',
          ...hall,
        ],
        avoid: noVoices,
      },
      {
        text: '[March] {on the first beat the whole band struts: tuba on every beat, side drum, piccolo and clarinets with a catchy tune} {halfway a Galician bagpipe joins the tune}',
        seconds: bars(12, 150),
        styles: [
          'pompous and funny march in 2/4',
          'tuba and trombones on every beat',
          'crisp side drum',
          'cheeky piccolo and clarinets',
          'Galician gaita bagpipe in B flat, exactly in tune with the orchestra, A440, twelve-tone equal temperament',
          'catchy swaggering tune',
          'B flat major',
          '150 BPM',
          'full orchestra',
          good,
        ],
        avoid: noVoices,
      },
      {
        text: '[It sits down] {the march gets tired, slower and slower, and one last soft low note}',
        seconds: bars(3, 150),
        styles: [
          'ritardando',
          'yawning bassoon',
          'soft tuba',
          'comical ending',
          'B flat major',
          good,
        ],
        avoid: noVoices,
        follows: 'medium',
      },
    ],
    { cut: from(2) },
  ),
  // On one leg, on top of a post: `domain/life/crane.ts`. The drum waits for his foot
  balance: piece(
    'Somebody on one leg, on top of a post, at the beach',
    -17,
    [
      {
        text: '[Kick] {one big taiko hit and a bamboo flute flourish at the very first instant}',
        seconds: 3,
        styles: [
          'inspiring martial arts film score',
          'shakuhachi bamboo flute',
          'taiko drum',
          'koto',
          'warm string pad',
          'calm strength',
          'D major pentatonic',
          '96 BPM',
          'original 1980s film score',
          good,
          'instrumental',
        ],
        avoid: noVoices,
      },
      {
        text: '[Bow] {strings and French horns open wide under the flute} {the last chord rings}',
        seconds: 6,
        styles: [
          'victorious and serene',
          'soaring strings',
          'French horns',
          'bamboo flute melody',
          'D major',
          '96 BPM',
          'emotional',
          good,
        ],
        avoid: noVoices,
      },
    ],
    { cut: after(0.78) },
  ),
  // Four engines and a pie that cannot get there cold: `domain/life/speedboat.ts`. The band comes in at full speed
  race: piece(
    'A speedboat at full speed',
    -17,
    [
      {
        text: '[Engines] {a pulsing synth bass from the very first beat} {electronic tom fill at the end}',
        seconds: 4,
        styles: [
          '1980s action television theme',
          'pulsing analog synth bass',
          'electronic toms',
          'neon and speed',
          'E minor',
          '140 BPM',
          'tension that climbs',
          'crisp modern production',
          good,
          'instrumental',
        ],
        avoid: ['vocals', 'lyrics', 'spoken words', 'orchestra', 'dubstep', 'slow', 'fade in'],
      },
      {
        text: '[Full speed] {drums and guitar crash in together on the first beat} {a bright synth lead with a catchy hook}',
        seconds: 20,
        styles: [
          'fast energetic synthwave rock',
          'big gated drums',
          'driving sixteenth note bass',
          'electric guitar power chords',
          'bright synth lead hook',
          'exhilarating, cool and sunny',
          'E minor',
          '140 BPM',
          good,
        ],
        avoid: ['vocals', 'lyrics', 'spoken words', 'dubstep', 'slow'],
      },
      {
        text: '[Moored] {one last hit of the whole band and its echo}',
        seconds: 4,
        styles: ['final unison hit', 'tape delay tail', 'E minor', good],
        avoid: ['vocals', 'lyrics', 'fade in'],
      },
    ],
    { cut: from(2.72) },
  ),
  // Three breaths and a tail
  deep: piece('A whale comes up to breathe', -19, [
    {
      text: '[It comes up] {a solo cello sings from the very first instant over very low strings}',
      seconds: 9,
      styles: [
        'majestic ocean',
        'expressive solo cello',
        'deep sustained double basses',
        'slow swell like a wave',
        'D major',
        '60 BPM',
        'awe and peace',
        ...hall,
      ],
      avoid: noVoices,
    },
    {
      text: '[Its tail] {horns, harp and high strings open like a horizon}',
      seconds: 11,
      styles: [
        'full orchestra bloom',
        'French horns',
        'harp arpeggios',
        'soaring high strings',
        'cymbal swell',
        'D major',
        '60 BPM',
        'overwhelming beauty',
        good,
      ],
      avoid: noVoices,
    },
    {
      text: '[Goodbye] {everything sinks slowly, the cello has the last word}',
      seconds: 4,
      styles: ['solo cello', 'soft low strings', 'peaceful ending', 'D major', good],
      avoid: noVoices,
    },
  ]),
  // Captain Nemo had one on board
  organ: piece('A submarine of another century goes by', -18, [
    {
      text: '[It comes up] {a great pipe organ plays a solemn theme from the very first instant, without any pause}',
      seconds: bars(2, 72),
      styles: [
        'Victorian adventure',
        'grand cathedral pipe organ',
        'mysterious and noble',
        'C minor',
        '72 BPM',
        'deep pedal notes',
        ...hall,
      ],
      avoid: noVoices,
    },
    {
      text: '[It sails] {without any pause strings, brass and timpani join the organ with a proud seafaring theme} {small ticking clockwork keeps the time}',
      seconds: bars(5, 72),
      styles: [
        'pipe organ and full orchestra together',
        'proud brass theme',
        'sweeping strings',
        'ticking brass clockwork percussion',
        'steam age wonder',
        'E flat major',
        '72 BPM',
        good,
      ],
      avoid: noVoices,
    },
    {
      text: '[It dives] {organ and low strings go down slowly into the deep}',
      seconds: bars(2, 72),
      styles: [
        'pipe organ',
        'descending low strings',
        'fading into the deep',
        'C minor',
        '72 BPM',
        good,
      ],
      avoid: noVoices,
    },
  ]),
  // First the water boils
  kraken: piece('An octopus as big as a lighthouse', -17, [
    {
      text: '[The sea boils] {pounding drums and snarling low brass from the very first beat}',
      seconds: bars(2, 108),
      styles: [
        'sea monster in an old adventure film',
        'pounding low drums',
        'snarling low brass',
        'twisting cellos',
        'D minor',
        '108 BPM in 12/8',
        'thrilling and fun',
        ...hall,
      ],
      avoid: noVoices,
    },
    {
      text: '[Eight arms] {on the first beat a swaggering pirate dance in trombones and horns over galloping strings}',
      seconds: bars(6, 108),
      styles: [
        'swashbuckling orchestral theme in 12/8',
        'bold trombones and horns',
        'galloping strings',
        'big drums and cymbals',
        'D minor',
        '108 BPM',
        'full orchestra at fortissimo',
        good,
      ],
      avoid: noVoices,
    },
    {
      text: '[It sinks] {the tune goes down with a tuba and a harp, and one last wink of pizzicato}',
      seconds: bars(3, 108),
      styles: [
        'descending tuba',
        'harp glissando down',
        'pizzicato strings',
        'playful ending',
        'D minor',
        good,
      ],
      avoid: noVoices,
      follows: 'medium',
    },
  ]),
  // Five jumps, and a bar for each one
  pod: piece('Three dolphins that jump', -18, [
    {
      text: '[They jump] {harp and flutes leap up at the start of every bar, from the very first beat}',
      seconds: bars(4, 96),
      styles: [
        'joyful sparkling orchestral dance',
        'fluttering flutes and piccolo',
        'harp glissandos',
        'bouncing pizzicato strings',
        'glockenspiel',
        'D major',
        '96 BPM',
        'sun on the water',
        ...hall,
      ],
      avoid: noVoices,
    },
    {
      text: '[Splash] {one last leap of the harp and a bright small chord}',
      seconds: 3,
      styles: ['harp glissando', 'glockenspiel', 'bright final chord', 'D major', good],
      avoid: noVoices,
    },
  ]),
  // They have not come for you. While the light is on, the light is what sings
  visitors: piece(
    'A flying saucer has come for a cow',
    -17,
    [
      {
        text: '[They come] {trembling strings and big brass chords from the very first instant}',
        seconds: 4,
        styles: [
          '1950s science fiction film score',
          'tremolo strings',
          'grand brass chords',
          'eerie vibraphone',
          'mock epic',
          'A minor',
          '100 BPM',
          'original score',
          'vintage recording with great clarity',
          'instrumental',
        ],
        avoid: noVoices,
      },
      {
        text: '[The light] {very sparse: only a tiptoeing plucked double bass and a shimmering vibraphone}',
        seconds: 6,
        styles: [
          'sneaky and curious',
          'plucked double bass on tiptoe',
          'shimmering vibraphone',
          'quiet celesta',
          'sparse',
          'A minor',
          '100 BPM',
          good,
        ],
        avoid: noVoices,
        follows: 'medium',
      },
      {
        text: '[They leave] {the big band swings in for a funny grand finale} {it ends with one dry pizzicato note}',
        seconds: 6,
        styles: [
          'brassy big band swing',
          'theremin swoop',
          'walking bass',
          'comical grand finale',
          'A minor',
          '100 BPM',
          good,
        ],
        avoid: noVoices,
      },
    ],
    { cut: after(0.35) },
  ),
  // It goes by once
  moonlight: piece('A bicycle crosses the moon', -18, [
    {
      text: '[The moon] {a harp glissando at the very first instant and the strings sing one wide tender melody}',
      seconds: bars(2, 72),
      styles: [
        'soaring romantic orchestral theme',
        'lush high strings',
        'harp',
        'celesta',
        'French horn countermelody',
        'B flat major',
        '72 BPM',
        'magical, weightless and tender',
        ...hall,
      ],
      avoid: noVoices,
    },
    {
      text: '[It goes away] {the melody rises once more and fades like a light}',
      seconds: bars(1, 72),
      styles: ['high strings', 'celesta', 'gentle ending', 'B flat major', good],
      avoid: noVoices,
    },
  ]),
  // Seven of them, and nobody knows who carries them
  procession: piece('Seven lanterns cross a bridge alone', -19, [
    {
      text: '[Seven lights] {a low wordless choir and one far church bell from the very first instant}',
      seconds: 10,
      styles: [
        'ancient Celtic legend',
        'low wordless choir humming',
        'single distant church bell',
        'hurdy-gurdy drone',
        'D dorian',
        '60 BPM',
        'mysterious, solemn and beautiful',
        'stone church reverb',
        'original film score',
        good,
        'instrumental',
      ],
      avoid: nobodySings,
    },
    {
      text: '[They cross] {a hurdy-gurdy melody, old and sad, over the choir} {warm strings join}',
      seconds: 18,
      styles: [
        'hurdy-gurdy melody',
        'wordless choir',
        'warm cellos',
        'frame drum far away',
        'D dorian',
        '60 BPM',
        'slow procession',
        'moving',
        good,
      ],
      avoid: nobodySings,
    },
    {
      text: '[They go] {the choir goes away with the last bell}',
      seconds: 8,
      styles: ['fading wordless choir', 'last distant bell', 'peaceful ending', 'D dorian', good],
      avoid: nobodySings,
    },
  ]),
};
