import { plain } from './plain.ts';

/** What neighbours say to each other. Nobody has to look for an answer to it. */
export type Manner = 'hello' | 'howAreYou' | 'thanks' | 'goodbye' | 'kind';

const name = '(?: (?:jen|jennifer|urraca|pega|magpie|guapa|vecina|vecino))?';
const hello =
  '(?:hola+|ola+|buenas|bos dias|boas(?: tardes| noites)?|buenos dias|buenas (?:tardes|noches)|hello|hi|hey|good (?:morning|afternoon|evening))';

const ways: readonly (readonly [Manner, RegExp])[] = [
  [
    'howAreYou',
    new RegExp(
      `^(?:${hello}${name} )?(?:que tal(?: (?:estas|andas|todo|vas))?|como (?:estas|andas|te va|vas)|todo bien|how are you(?: doing| today)?|how is it going)${name}$`,
    ),
  ],
  ['hello', new RegExp(`^${hello}${name}(?: ${hello})?$`)],
  [
    'thanks',
    /^(?:muchas |moitas |mil )?(?:gracias|grazas|thanks|thank you)(?: (?:jen|guapa|por todo|a lot|so much|very much|de verdad))?$/,
  ],
  [
    'goodbye',
    /^(?:adios|chao|chau|deica(?: logo)?|ata (?:logo|manana)|hasta (?:luego|manana|pronto|otra)|nos vemos|bye(?: bye)?|goodbye|see you(?: later| soon)?|good night)(?: jen)?$/,
  ],
  [
    'kind',
    /^(?:(?:que|eres|es|you are|what a) )?(?:muy |moi |very |so )?(?:maja|genial|guapa|crack|simpatica|great|nice|lovely|funny|cute|la mejor|a mellor|the best)$/,
  ],
];

/** Which one it is, if there is nothing else in what they say. */
export function mannerIn(question: string): Manner | null {
  const said = plain(question);
  return ways.find(([, way]) => way.test(said))?.[0] ?? null;
}
