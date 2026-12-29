import type { ParchmentTexts } from './parchment-text.ts';

export const parchment: ParchmentTexts['es'] = {
  title: 'Lo que esconde el mapa',
  lead: 'Secretos que nadie anuncia, con una pista de cada uno. Si te rindes, dale la vuelta: dice dónde está, cuándo sale y te lleva.',
  open: 'Lo que esconde el mapa',
  close: 'Enrollar el pergamino',
  turn: '¿Dónde está?',
  turnBack: 'Volver a la pista',
  turnAll: 'Darles la vuelta a todas',
  take: 'Llévame',
  doIt: 'Hazlo por mí',
  found: 'Encontrado',
  back: 'Volver al pergamino',
  still:
    'Tu aparato pide menos movimiento, así que lo que solo existe moviéndose no va a salir. Lo demás está todo.',
  notesTitle: 'Y lo que cambia sin tocarlo',
  notes: {
    night: {
      title: 'De noche',
      text: 'Se encienden las farolas y las ventanas, y la luna sale con la fase que toca. En un solar de Ordes se monta sola una discoteca que ya no existe.',
    },
    weather: {
      title: 'Con mal tiempo',
      text: 'Si llueve, la gente abre el paraguas y aprieta el paso. Con niebla suena la bocina del faro, y con temporal caen rayos, el mar se pica y los molinos giran el triple de rápido.',
    },
    year: {
      title: 'A lo largo del año',
      text: 'El maíz crece con el calendario, y hay siete fechas en las que el mapa se viste para la ocasión. No hace falta esperar:',
    },
    sound: {
      title: 'Con los oídos',
      text: 'El altavoz está junto a la luna. Cada sitio suena a lo suyo: la fuente, las olas, la verbena y, en LP45, la música a través de las paredes.',
    },
    stamps: {
      title: 'La credencial',
      text: 'Cada lugar te pone su sello. Hay tres que no son de ningún lugar, y los tres salen de la lista de arriba.',
    },
    outside: {
      title: 'Fuera del mapa',
      text: 'Jen obedece: prueba con «ponlo de noche» o «llévame a Vigo». Y si eres de terminal, escribe curl bpaz.dev.',
    },
  },
  seeNight: 'Ver LP45 de noche',
  seeStorm: 'Ver un temporal',
};
