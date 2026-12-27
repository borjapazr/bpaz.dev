import type { SecretTexts } from './secret-text.ts';

export const secrets: SecretTexts['es'] = {
  letters: {
    name: 'Las letras',
    riddle: 'Las ocho piedras del alto parecen firmes. Empújalas.',
    says: [
      'Pesa doce toneladas y se cae con un dedo. Como algunos sistemas en producción.',
      'Todas al suelo. Ahora las levantas tú. Es broma: se levantan solas.',
    ],
  },
  copita: {
    name: 'Copita',
    riddle: 'Es blanca, corre mucho y nunca está donde la dejaste.',
    says: ['Mírala. Esta es Copita. No para quieta.'],
  },
  bikes: {
    name: 'Cuatro bicis',
    riddle: 'Al lado del castro alguien dejó cuatro bicis tiradas.',
    says: ['Cuatro bicis y nadie alrededor. En una cesta hay algo que respira.'],
  },
};
