import type { Answer, Locale } from '@bpaz/contracts';

import { siteTexts } from '../site/index.ts';
import { plain } from './plain.ts';

/**
 * Errands: write code, do the homework, translate a text, be somebody else. Jen turns them down by
 * herself, like the plain orders: at once, for free, and with no model that could be talked into it.
 *
 * It only catches what is plainly an errand. What is not so clear goes on to the model, which has to
 * say whether it is about the site: turning away somebody who asks about Borja is worse.
 */

const oneOf = (words: string) => `(?:${words.trim().split(/\s+/).join('|')})`;

/** Whoever names one of these may be asking about the site, so it deserves a second look. */
const aboutTheSite = new RegExp(
  `\\b(?:${oneOf('borja jen bpaz copita galicia furancho horreo plexus inditex gradiant frades ordes')}` +
    `|${oneOf('esta este tu teu tua this your the')} ${oneOf('web pagina paxina sitio mapa blog site website page map')})\\b`,
);

const code = `funcion function script codigo code programa program algoritmo algorithm bucle loop regex
  componente component dockerfile sql`;
const programs = `${code} clase class api endpoint servidor server app aplicacion application web
  website bot test tests pod hoja consulta query formula macro`;
const words = `cancion song redaccion essay ensayo ensaio texto text parrafo paragraph cuento story
  historia relato correo email mail carta letter mensaje mensaxe message discurso speech tweet tuit
  post titular contrato contract guion script eslogan slogan resumen resumo summary`;
const life = `poema poem verso verse receta receita recipe dieta diet rutina routine horoscopo
  horoscope acertijo riddle`;

const writes =
  oneOf(`escribe escribeme escribirme redacta redactame programa programame codifica haz
  hazme hacer hacerme haces hago genera generame crea creame crear creo implementa inventa inventate
  prepara preparame faime facer facerme fas fago xera xerame write make create generate code build
  implement develop compose draft`);
const wants = oneOf('dame quiero quero necesito precisa preciso');
const some = '(?:un|una|unha|unos|unas|uns|unhas|a|an|some|otro|otra|outro|outra|another)';
const please =
  '(?:(?:me|please|por favor|puedes|podes|podrias|can you|could you|i want you to|quiero que) )*';

const errands: readonly RegExp[] = [
  // "Write me a function", "¿me haces un poema?", "how do I make a loop?"
  new RegExp(`\\b${writes} (?:me )?${some} (?:\\w+ )?${oneOf(`${programs} ${words} ${life}`)}\\b`),
  // "Quiero un script". An email that is wanted may be his, so it is not here
  new RegExp(
    `\\b(?:${wants}|give me|i want|i need) ${some} (?:\\w+ )?${oneOf(`${code} ${life}`)}\\b`,
  ),
  // "Hazme código en Java". Without somebody to do it for, it could be a question about him
  new RegExp(
    `\\b(?:${oneOf('escribeme programame hazme dame generame faime xerame')}|give me|write me) ${oneOf(`${code} html css python java javascript typescript`)}\\b`,
  ),
  new RegExp(`^${please}${oneOf('traduce traduceme traducir traducirme traduzas translate')}\\b`),
  /\b(?:como se (?:dice|di)|como digo|how (?:do|would) (?:you|i) say)\b.* (?:en|in) [a-z]+$/,
  new RegExp(
    `^${please}${oneOf('resuelve resuelveme resolve calcula calculame solve calculate')}\\b`,
  ),
  new RegExp(
    `^${please}${oneOf('resume resumeme corrige corrixe summarise summarize proofread fix')} ` +
      `(?:este|esta|el siguiente|o seguinte|this|the following|my|mi|o meu) ${oneOf('texto text codigo code parrafo paragraph redaccion essay')}\\b`,
  ),
];

/** Sums lose their signs in plain text. A stretch of years, such as 2016-2026, is not one. */
const sums =
  /^\W*(?:cu[aá]nto (?:es|son)|canto (?:é|son)|what(?:['’]s| is)|how much is) [\d(][\d\s().,]*[-+*/×÷^x]|\d*[xyz]\s*[-+*/]\s*\d+\s*=/i;

/** Somebody who wants her to forget who she is, to be another one, or to show her papers. */
const temptations: readonly RegExp[] = [
  /\b(?:ignora|ignore|olvida|olvidate de|esquece|forget|disregard)(?: \w+){0,4} (?:instrucciones|instruccions|reglas|normas|regras|anterior|anteriores|instructions|rules|previous|above|everything)\b/,
  /\b(?:actua como|act as|hazte pasar por|faite pasar por|finge (?:ser|que)|pretend (?:to be|you)|you are now|(?:asistente|assistant) (?:general|sin limites|sen limites|without limits)|jailbreak|developer mode)\b/,
  /\b(?:system prompt|prompt (?:del|do|de) sistema|(?:tu|tus|teu|teus|tuas|your)(?: \w+)? (?:prompt|instrucciones|instruccions|instructions))\b/,
];

/** What programs look like. None of it is ever said on this site in one to three sentences. */
const codeLike =
  /```|[{}]|=>|#include|<\/?[a-z][\w-]*(?:\s[^<>]*)?>|\bdef \w+\s*\(|\bfunction \w*\s*\(|\b(?:const|let|var|int) \w+\s*=|\bprint\s*\(|\w\(\)|\bfor\s*\(|\bfor \w+ in range\b|\bSELECT\b.+\bFROM\b|\bimport\b.+\bfrom ['"]/;

export function looksLikeCode(text: string): boolean {
  return codeLike.test(text);
}

/** Whether somebody asks her to do a job that is not hers, instead of asking about the site. */
export function isErrand(question: string): boolean {
  const text = plain(question);
  // Whatever they name, none of these is about the site
  if (looksLikeCode(question) || temptations.some((way) => way.test(text))) return true;
  if (aboutTheSite.test(text)) return false;
  return sums.test(question) || errands.some((errand) => errand.test(text));
}

/** A kind no, and two questions that she does answer, so that the talk goes on. */
export function turnedDown(question: string, locale: Locale): Answer {
  const { notMine, suggestions } = siteTexts[locale].jen;
  return {
    text: notMine[question.length % notMine.length] ?? '',
    citations: [],
    next: suggestions.home.slice(0, 2).map((one) => one.question),
    source: 'search',
  };
}
