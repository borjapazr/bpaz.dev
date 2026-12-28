import type { PrivacyText } from './privacy-text.ts';

export const privacy: PrivacyText = {
  title: 'Privacidad',
  lead: 'Esta web no te sigue. Cuento visitas, no personas, y te digo lo poco que pasa con tus datos, sin letra pequeña.',
  sections: {
    nothing: {
      title: 'Lo que no hay',
      text: 'Ni cookies, ni publicidad, ni botones de redes que te vigilen. Las letras, los dibujos y el mapa salen de este mismo servidor. Lo único que viene de otra casa es el contador de visitas, y lo tienes justo debajo.',
    },
    visits: {
      title: 'Cómo cuento las visitas',
      text: 'Quiero saber si alguien lee esto. Lo cuenta Cloudflare, que ya va delante de la web: qué páginas se abren, desde qué país, con qué tipo de aparato y desde qué otra web se llega. No usa cookies, no guarda nada en tu navegador y no conserva tu dirección de internet. Yo veo números, no a ti. Si tu bloqueador lo corta, la web funciona igual.',
    },
    device: {
      title: 'Lo que se queda en tu aparato',
      text: 'Cinco apuntes, para no preguntarte lo mismo dos veces: si prefieres la web en claro o en oscuro, si el mapa suena o está en silencio, si ya has visto cómo se monta el mapa, si ya te he ofrecido la visita guiada y lo que vas descubriendo. Los guarda tu navegador, a mí no me llegan, y desaparecen cuando borras los datos del sitio.',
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
