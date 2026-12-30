import { type Action, locales, pageSchema } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { siteTexts } from '../site/index.ts';
import { libraryFor } from './library.ts';
import { answerToOrder, orderIn } from './orders.ts';
import { search } from './search.ts';

describe('orders Jen understands without a model (AST-04)', () => {
  it.each<[string, Action]>([
    ['Llévame a Vigo', { type: 'go-to-place', place: 'vigo' }],
    ['Quiero ver el hórreo', { type: 'go-to-place', place: 'horreo' }],
    ['¿Vamos a A Coruña?', { type: 'go-to-place', place: 'coruna' }],
    ['Lévame ao faro', { type: 'go-to-place', place: 'lighthouse' }],
    ['Take me to the antenna', { type: 'go-to-place', place: 'antenna' }],
    ['Pon el modo oscuro', { type: 'set-theme', theme: 'dark' }],
    ['Too bright, change it', { type: 'set-theme', theme: 'dark' }],
    ['Demasiado oscuro', { type: 'set-theme', theme: 'light' }],
    ['Quero ler isto en inglés', { type: 'set-language', language: 'en' }],
    ['En gallego', { type: 'set-language', language: 'gl' }],
    ['Enséñame los artículos', { type: 'open-page', page: 'writing' }],
    ['Volve ao inicio', { type: 'open-page', page: 'home' }],
    ['Open the page about him', { type: 'open-page', page: 'about' }],
    ['Llévame al mapa', { type: 'open-page', page: 'world' }],
    ['Ponme un atardecer', { type: 'set-sky', moment: 'sunset', weather: null }],
    ['Que chova', { type: 'set-sky', moment: null, weather: 'rain' }],
    ['Show me the sunrise', { type: 'set-sky', moment: 'sunrise', weather: null }],
    ['Enséñame la Navidad de Vigo', { type: 'show-festival', festival: 'christmas' }],
    ['Quero ver o entroido', { type: 'show-festival', festival: 'carnival' }],
    ['Show me the bonfires', { type: 'show-festival', festival: 'san-juan' }],
    ['Abre a páxina de privacidade', { type: 'open-page', page: 'privacy' }],
    ['Enséñame el tráiler', { type: 'open-page', page: 'making' }],
    ['Dame una ruta', { type: 'start-tour', stops: [] }],
    ['Show me around', { type: 'start-tour', stops: [] }],
    ['Enséñame lo mejor del mapa', { type: 'start-tour', stops: [] }],
  ])('%s', (question, action) => {
    expect(orderIn(question)).toEqual(action);
  });

  it.each([
    '¿Qué hizo en Vigo?',
    '¿Sabe hablar inglés Borja en el trabajo?',
    'Why is there a dinosaur in Vigo?',
    'Quiero saber qué estudió',
    'Llévame a la luna',
    'Llévame a Vigo, pon lluvia y acércate un poco',
    'Take me to the lighthouse and make it night',
    'Enséñame Vigo con lluvia',
    'Llévame a Santiago de noche',
    'Show me the lighthouse at sunset',
    '¿Llueve mucho en Galicia?',
    '¿Cuándo es el magosto?',
    'Hazme una ruta por los sitios donde trabajó',
    'Enséñame lo mejor que ha escrito',
  ])('%s is a question, not an order', (question) => {
    expect(orderIn(question)).toBeNull();
  });

  it('says where it goes in the language of the page', () => {
    expect(answerToOrder({ type: 'go-to-place', place: 'horreo' }, 'gl')).toContain('O hórreo');
    expect(answerToOrder({ type: 'open-page', page: 'world' }, 'en')).toContain('My world');
  });
});

describe('what Jen suggests', () => {
  const suggested = locales.flatMap((locale) =>
    pageSchema.options.flatMap((page) =>
      siteTexts[locale].jen.suggestions[page].map(({ question }) => ({ locale, question })),
    ),
  );

  it('is about the same in the three languages', () => {
    for (const page of pageSchema.options) {
      const about = locales.map((locale) =>
        siteTexts[locale].jen.suggestions[page].map((one) => one.about),
      );
      expect(new Set(about.map(String)).size).toBe(1);
    }
  });

  it.each(suggested)('has an answer without a model: $question', ({ locale, question }) => {
    const found = search(question, libraryFor(locale, { drafts: false }));
    expect(orderIn(question) ?? found[0]).toBeDefined();
  });
});
