import type { ParchmentTexts } from './parchment-text.ts';

export const parchment: ParchmentTexts['gl'] = {
  title: 'O que agocha o mapa',
  lead: 'Segredos que ninguén anuncia, cunha pista de cada un. Se te rendes, dálle a volta: di onde está, cando sae e lévate.',
  open: 'O que agocha o mapa',
  close: 'Enrolar o pergameo',
  turn: 'Onde está?',
  turnBack: 'Volver á pista',
  turnAll: 'Darlles a volta a todas',
  take: 'Lévame',
  doIt: 'Faino por min',
  found: 'Atopado',
  back: 'Volver ao pergameo',
  still:
    'O teu aparello pide menos movemento, así que o que só existe movéndose non vai saír. O demais está todo.',
  notesTitle: 'E o que cambia sen tocalo',
  notes: {
    night: {
      title: 'De noite',
      text: 'Acéndense os farois e as ventás, e a lúa sae coa fase que toca. Nun soar de Ordes móntase soa unha discoteca que xa non existe.',
    },
    weather: {
      title: 'Con mal tempo',
      text: 'Se chove, a xente abre o paraugas e apura o paso. Con néboa soa a bucina do faro, e con temporal caen raios, o mar pícase e os muíños xiran o triplo de rápido.',
    },
    year: {
      title: 'Ao longo do ano',
      text: 'O millo medra co calendario, e hai sete datas nas que o mapa se viste para a ocasión. Non fai falta agardar:',
    },
    sound: {
      title: 'Cos oídos',
      text: 'O altofalante está a carón da lúa. Cada sitio soa ao seu: a fonte, as ondas, a verbena e, en LP45, a música a través das paredes.',
    },
    stamps: {
      title: 'A credencial',
      text: 'Cada lugar ponche o seu selo. Hai tres que non son de ningún lugar, e os tres saen da lista de arriba.',
    },
    outside: {
      title: 'Fóra do mapa',
      text: 'Jen obedece: proba con «pono de noite» ou «lévame a Vigo». E se es de terminal, escribe curl bpaz.dev.',
    },
  },
  seeNight: 'Ver LP45 de noite',
  seeStorm: 'Ver un temporal',
};
