import { describe, expect, it } from 'vitest';

import { inHerVoice } from './voice.ts';

describe('how Jen speaks (AST-24)', () => {
  it.each([
    ['¡Hola, vecino! ¿Qué tal?', 'Hola, vecino. ¿Qué tal?'],
    ['Boas! Que hai de novo?', 'Boas. Que hai de novo?'],
    ['Claro que sí!!!', 'Claro que sí.'],
    ['De verdad?!', 'De verdad?'],
    ['Look at this 🐦‍⬛👋🏽', 'Look at this '],
    ['Estudió en Vigo.', 'Estudió en Vigo.'],
  ])('says "%s" without raising her voice', (written, said) => {
    expect(inHerVoice(written)).toBe(said);
  });

  it('never takes back what she has already said', () => {
    const written = '¡Hola!! 👋🏽 ¿De verdad?! Vamos a Vigo, ¡venga!';
    const whole = inHerVoice(written);
    for (let length = 0; length <= written.length; length++) {
      expect(whole.startsWith(inHerVoice(written.slice(0, length)))).toBe(true);
    }
  });
});
