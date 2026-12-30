import type { PrivacyText } from './privacy-text.ts';

export const privacy: PrivacyText = {
  title: 'Privacidad',
  lead: 'Esta web no te sigue. Cuento visitas, no personas, y aquí tienes todo lo que pasa con tus datos, que es poco, contado sin letra pequeña.',
  sections: {
    nothing: {
      title: 'Lo que no hay',
      text: [
        'Ni cookies, ni publicidad, ni botones de redes que te vigilen, ni ventanas pidiéndote permiso, porque no hay nada para lo que pedirlo. Tampoco hay registro: no puedes darme tu correo ni aunque quieras.',
        'Las letras, los dibujos, los sonidos y el mapa salen de este mismo servidor. Lo único que viene de otra casa es el contador de visitas, y lo tienes justo debajo.',
      ],
    },
    visits: {
      title: 'Cómo cuento las visitas',
      text: [
        'Quiero saber si alguien lee esto. Lo cuenta Cloudflare, que ya va delante de la web: qué páginas se abren, desde qué país, con qué tipo de aparato y desde qué otra web se llega.',
        'No usa cookies, no guarda nada en tu navegador y no conserva tu dirección de internet. Yo veo números, no a ti: sé que un artículo lo han abierto treinta veces, pero no quién. Si tu bloqueador lo corta, la web funciona igual y no se queja.',
      ],
    },
    device: {
      title: 'Lo que se queda en tu aparato',
      text: [
        'Seis apuntes, para no preguntarte lo mismo dos veces: si prefieres la web en claro o en oscuro, si el mapa suena o está en silencio, si ya has visto cómo se monta, si ya te he ofrecido la visita guiada, lo que vas descubriendo y si el mapa ha podido con tu aparato, para abrírtelo más ligero. Y dos más que duran lo que la pestaña: por dónde ibas en cada página y si el mapa estaba abierto.',
        'Los guarda tu navegador y a mí no me llegan. Desaparecen cuando borras los datos del sitio, y si no te deja guardarlos, no pasa nada: la web se olvida de ti y ya está.',
      ],
    },
    jen: {
      title: 'Lo que le escribes a Jen',
      text: [
        'Tu pregunta, las últimas de la conversación y la página en la que estás viajan al servidor para poder contestarte. Aquí no se guarda nada de eso: la conversación vive en tu pestaña y se olvida con ella.',
        'Cuando Jen piensa con un modelo de inteligencia artificial, tu pregunta pasa también por la empresa que lo ofrece, que tiene sus propias normas. No lleva tu nombre ni tu dirección, solo lo que hayas escrito. Así que no le cuentes secretos, ni a ella ni a ninguna otra.',
        'Las órdenes sencillas, como «llévame a Vigo» o «ponlo de noche», las entiende sin salir de tu navegador. Esas no viajan a ninguna parte.',
      ],
    },
    agents: {
      title: 'Si vienes con tu asistente',
      text: [
        'Se puede entrar aquí con un asistente propio, y las normas son las mismas que para una persona: lo que pregunta no se guarda, y cuenta para los mismos límites.',
        'Lo que ese asistente haga después con lo que ha leído ya no depende de mí, sino de quien te lo ofrece.',
      ],
    },
    limits: {
      title: 'Para que nadie abuse',
      text: [
        'Jen contesta un número de preguntas al día por persona, y para contarlas hay que saber si eres tú otra vez. Tu dirección de internet se convierte en una clave que cambia cada día y no se puede deshacer. Se apuntan la clave, la hora y lo que ha costado contestarte, nunca la dirección ni la pregunta, y al día siguiente se borran.',
        'También se cuenta cuántas veces llama cada uno a la puerta en un minuto, para que nadie la deje bloqueada. Eso ni siquiera se escribe: vive en la memoria y se olvida al acabar el minuto.',
      ],
    },
    network: {
      title: 'Por dónde pasa',
      text: [
        'Para traerte una página alguien tiene que saber a dónde mandarla. Aquí son dos: Cloudflare, que va delante y frena los ataques, y el servidor donde vive la web, que no apunta quién entra.',
        'Todo va cifrado por el camino. Y si algo falla, el servidor escribe qué ha fallado, no a quién le ha pasado.',
        'El tiempo que hace en el mapa lo pregunta el servidor a Open-Meteo unas pocas veces al día, y la respuesta vale para todos. En esa pregunta solo va dónde está Santiago: ni siquiera se sabe si has venido.',
      ],
    },
    links: {
      title: 'Cuando sales de aquí',
      text: [
        'Los artículos enlazan a muchas páginas de otros. Al pulsar te vas a su casa, con sus normas, y yo no me llevo nada por ello: ningún enlace es publicidad.',
        'Si abres mis redes, serán ellas las que sepan que has ido. Por eso aquí solo hay enlaces, y no sus botones.',
      ],
    },
    rights: {
      title: 'Tus derechos',
      text: [
        'La ley te deja preguntar qué se sabe de ti, corregirlo, borrarlo o llevártelo. Aquí hay poco con lo que ejercerlo, porque no guardo nada con tu nombre, y esa era la idea.',
        'Lo que hay se borra solo: los contadores, al día siguiente; la conversación, al cerrar la pestaña; y los apuntes de tu navegador, cuando tú quieras.',
      ],
    },
    contact: {
      title: 'Quién responde',
      text: [
        'Yo, Borja Paz Rodríguez. Si te queda una duda, pregúntame por LinkedIn, GitHub o X. Y si mi respuesta no te convence, está la Agencia Española de Protección de Datos.',
        'Todo lo que has leído se puede comprobar: el código está abierto. Si un día cambia algo de lo que pasa con tus datos, cambia esta página en el mismo momento, y queda escrito qué se cambió y cuándo.',
      ],
    },
  },
};
