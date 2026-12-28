import { expect, it } from 'vitest';

import { languageOf } from './language.ts';

it.each([
  ['hazme una ruta por los sitios donde ha trabajado', 'gl', 'es'],
  ['¿Qué hizo en Vigo?', 'en', 'es'],
  ['Que fixo en Vigo?', 'es', 'gl'],
  ['Lévame ao faro', 'es', 'gl'],
  ['Onde traballa agora?', 'en', 'gl'],
  ['Where does he work?', 'es', 'en'],
  ['And who models the dog?', 'gl', 'en'],
  ['Como se chama a nai de Borja?', 'es', 'gl'],
  ['¿Cómo se llama su madre?', 'gl', 'es'],
  // Words that two of them share, and once decided for the wrong one
  ['Como podo contactar con Borja?', 'gl', 'gl'],
  ['¿Me recomiendas un restaurante en Santiago?', 'es', 'es'],
  ['Vigo', 'gl', 'gl'],
  ['Kubernetes?', 'en', 'en'],
] as const)('%s, on a page in %s, is %s', (question, site, language) => {
  expect(languageOf(question, site)).toBe(language);
});
