import type { MomentId, SoundId } from '../../apps/web/src/world/domain/soundscape.ts';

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
}

const field =
  'Clean field recording, natural, no music, no voice over, steady level from beginning to end.';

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
    text: 'A summer night village fair heard from its field: a live orchestra with brass, accordion and drums playing a cheerful original paso doble, crowd chatter and clapping. Instrumental, no recognisable song.',
    seconds: 30,
    close: 0.4,
    loudness: -22,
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
  salon: {
    text: `A small village hairdresser's: a hand dryer that starts and stops, quick scissors, a spray, water in a basin. No voices, no radio. ${field}`,
    seconds: 30,
    close: 0.6,
    loudness: -26,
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
  tractor: {
    text: 'An old tractor that accelerates impossibly fast, electricity that charges, and then a flash and a sonic boom as it disappears.',
    seconds: 5,
    close: 0.6,
    loudness: -15,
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
    loudness: -16,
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
};
