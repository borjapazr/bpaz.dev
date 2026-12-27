import type { PrivacyText } from './privacy-text.ts';

export const privacy: PrivacyText = {
  title: 'Privacidad',
  lead: 'Esta web no te sigue ni te mide. Te cuento lo poco que pasa con tus datos, sin letra pequeña.',
  sections: {
    nothing: {
      title: 'Lo que no hay',
      text: 'Ni cookies, ni analítica, ni publicidad, ni botones de redes que te vigilen. Las letras, los dibujos y el mapa salen de este mismo servidor: tu navegador no le pide nada a nadie más.',
    },
    device: {
      title: 'Lo que se queda en tu aparato',
      text: 'Cuatro apuntes, para no preguntarte lo mismo dos veces: si prefieres la web en claro o en oscuro, si ya has visto cómo se monta el mapa, si ya te he ofrecido la visita guiada y lo que vas descubriendo. Los guarda tu navegador, a mí no me llegan, y desaparecen cuando borras los datos del sitio.',
    },
    jen: {
      title: 'Lo que le escribes a Jen',
      text: 'Tu pregunta, las últimas de la conversación y la página en la que estás viajan al servidor para poder contestarte. Cuando Jen piensa con un modelo de inteligencia artificial, también pasan por la empresa que lo ofrece. Aquí no se guarda nada: la conversación vive en tu pestaña y se olvida con ella. Aun así, no le cuentes secretos.',
    },
    limits: {
      title: 'Para que nadie abuse',
      text: 'Jen contesta un número de preguntas al día por persona, y para contarlas hay que saber si eres tú otra vez. Tu dirección de internet se convierte en una clave que cambia cada día y no se puede deshacer. Se apuntan la clave y la hora, nunca la dirección ni la pregunta, y al día siguiente se borran.',
    },
    network: {
      title: 'Por dónde pasa',
      text: 'Para traerte una página alguien tiene que saber a dónde mandarla. Aquí son dos: Cloudflare, que va delante y frena los ataques, y el servidor donde vive la web, que no apunta quién entra.',
    },
    contact: {
      title: 'Quién responde',
      text: 'Yo, Borja Paz Rodríguez. Como no guardo nada con tu nombre, poco tengo que enseñarte o borrarte, pero si te queda una duda, pregúntame por LinkedIn, GitHub o X. Y si mi respuesta no te convence, está la Agencia Española de Protección de Datos.',
    },
  },
};
