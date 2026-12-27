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
  whale: {
    name: 'La ballena',
    riddle: 'Respira tres veces y se despide con la cola.',
    says: ['Una ballena. No cabe en la ría, ni en memoria.'],
  },
  dolphins: {
    name: 'Los arroaces',
    riddle: 'Van de tres en tres y saltan sin avisar.',
    says: ['Arroaces. Vienen a la ría desde siempre y nunca han pedido una API.'],
  },
  octopus: {
    name: 'El pulpo',
    riddle: 'Si el mar hierve delante del faro, no es el agua.',
    says: ['Ocho brazos y un solo hilo principal. Por eso se bloquea.'],
  },
  nautilus: {
    name: 'El Nautilus',
    riddle: 'Verne lo mandó a la ría de Vigo a por oro.',
    says: ['El Nautilus. Verne lo trajo a la ría de Vigo a por el oro de Rande.'],
  },
  bottle: {
    name: 'Mensaje en una botella',
    riddle: 'Algo pequeño flota delante de la playa.',
    says: [
      'Dentro hay un papel: «Si lees esto, el wifi de la isla no llega.»',
      'Dentro hay otro papel: «Llevo tres meses esperando un code review. Náufrago.»',
      'Dentro hay otro papel: «404: isla no encontrada.»',
      'Dentro hay otro papel: «Funciona en mi isla.»',
    ],
  },
};
