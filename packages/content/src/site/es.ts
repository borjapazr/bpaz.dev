import type { SiteText } from './site-text.ts';

export const site: SiteText = {
  meta: {
    title: 'Borja Paz, arquitecto de software y AI builder',
    description:
      'Todo empieza por curiosidad. A veces acaba en software. La web de Borja Paz, con sus artículos y una Galicia en miniatura para recorrer.',
  },
  navigation: {
    label: 'Principal',
    home: 'Inicio',
    writing: 'Escritos',
    about: 'Quién soy',
    world: 'Entrar en mi mundo',
    worldShort: 'Mi mundo',
    language: 'Idioma',
    skip: 'Saltar al contenido',
    newTab: 'se abre en otra pestaña',
  },
  theme: { toDark: 'Ver en oscuro', toLight: 'Ver en claro' },
  home: {
    lead: 'Todo empieza por curiosidad. A veces acaba en software. Una vez, en un mensaje extraterrestre descifrado.',
    trade: {
      role: 'Arquitecto de software y AI builder',
      at: 'en',
      from: 'De Frades, Galicia',
    },
    enter: 'Entrar en mi mundo',
    read: 'Leer lo que escribo',
    latest: 'Lo último que he botado al mar',
    allArticles: 'Todos los artículos',
    curiosity: 'A dónde me ha llevado la curiosidad',
    facts: [
      {
        year: '2016',
        title: 'Descifré un mensaje extraterrestre',
        text: 'Lo inventó un astrofísico del Instituto Max Planck para ver quién daba con la clave. Lo conseguimos 66 en todo el mundo.',
        place: 'antenna',
      },
      {
        year: '2018',
        title: 'Me encierro en habitaciones con tres amigos',
        text: 'Somos Skape Squad. Jugamos a salas de escape por toda España y contamos cuáles merecen la pena.',
        place: 'hillfort',
      },
      {
        year: '2019',
        title: 'Puse piedras romanas en internet',
        text: 'Epigraphica 3.0 reúne las inscripciones romanas de Ourense, con mapa y visor 3D. Lo hicimos entre historiadores y yo.',
        place: 'hillfort',
      },
      {
        year: '2020',
        title: 'Monté un servidor en casa y lo regalé',
        text: 'mars-server y mis plantillas para empezar proyectos están abiertos, para quien los quiera.',
        place: 'horreo',
      },
    ],
    problem: 'Primero, entender el problema',
    problemText:
      'Hoy diseño sistemas en Inditex y llevo la IA del experimento al producto. Antes pasé casi diez años en Plexus Tech, de ingeniero a arquitecto y con parada en su equipo de I+D.',
    principles: [
      {
        title: 'Que aguante',
        text: 'El negocio en el centro y los frameworks en la puerta. Lo simple dura más.',
      },
      {
        title: 'Que el equipo decida bien',
        text: 'Como tech lead doy contexto, escucho y quito piedras del camino.',
      },
      {
        title: 'Con IA, y revisado',
        text: 'La uso para idear, programar, probar y documentar. Todo pasa el mismo control que si lo hubiera escrito una persona.',
      },
    ],
    myWay: 'Mi camino, con detalle',
    askJen: 'Pregúntale a Jen',
    askJenText: [
      'Jen es una urraca. Las urracas guardan todo lo que brilla, y esta además se ha leído todo lo que he escrito: le dices qué buscas y te lo trae en el pico.',
      'Y si algo no lo sabe, lo dice, que no es poco para un asistente.',
    ],
    climb: 'Subir al faro',
  },
  writing: {
    title: 'Lo que escribo',
    lead: 'Cada artículo es una baliza en el mar. Las nuevas flotan junto al faro; las antiguas se van alejando.',
    empty: 'Aún no hay ninguna baliza en el mar. La primera está en el astillero.',
    draft: 'Borrador',
    contents: 'En este artículo',
    notes: 'Notas',
    back: 'Todos los artículos',
    minutes: (count) => (count === 1 ? '1 minuto' : `${count} minutos`),
    onlyIn: 'Este artículo solo está en español.',
  },
  about: {
    title: 'Hola, soy Borja',
    lead: 'Teleco de formación, arquitecto de oficio y curioso de serie. Diseño y construyo sistemas de principio a fin, y ahora sobre todo productos con IA.',
    drive:
      'Lo que me mueve es entender el problema antes de elegir la solución. Me gusta coger una necesidad de negocio, darle forma de arquitectura, construirla, ponerla en producción y mejorarla con lo que enseña el uso.',
    way: 'Mi camino',
    stages: [
      {
        title: 'Inditex',
        when: 'Desde mayo de 2026, Arteixo',
        text: 'Software Architect y AI Builder. Mi trabajo es que la IA salga del experimento y llegue al producto.',
        place: 'arteixo',
        current: true,
      },
      {
        title: 'Plexus Tech',
        when: '2016 a 2026, Santiago',
        text: 'Diseñé y programé soluciones para el área financiera de Inditex, sobre su plataforma abierta, y formé parte del equipo de I+D. Java y Spring, TypeScript, microservicios y Kafka. Entré de ingeniero y salí de arquitecto.',
        place: 'santiago',
      },
      {
        title: 'Gradiant',
        when: '2015 a 2016, Vigo',
        text: 'Una aplicación que medía la calidad de la red en Linux y un editor web para dibujar grandes volúmenes de datos.',
        place: 'vigo',
      },
      {
        title: 'Universidade de Vigo',
        when: '2011 a 2016',
        text: 'Ingeniería de Tecnologías de Telecomunicación. Allí estudié sistemas multiagente, bastantes años antes de que todo el mundo hablase de agentes.',
        place: 'vigo',
      },
      {
        title: 'Frades',
        when: 'El principio',
        text: 'Comarca de Ordes, con el Tambre haciendo de linde. Vacas, maíz y mucho monte.',
        place: 'frades',
      },
    ],
    forFun: 'Por gusto',
    projects: [
      {
        title: 'Epigraphica 3.0',
        href: 'https://epigraphica30.marsmachine.space',
        text: 'El corpus digital de las inscripciones romanas de la provincia de Ourense: base de datos, mapa y visor 3D. Con la Universidade de Santiago y el Consello da Cultura Galega.',
      },
      {
        title: 'Skape Squad',
        href: 'https://skapesquad.com',
        text: 'Cuatro amigos, salas de escape por toda España y una web para contarlo.',
      },
      {
        title: 'express-typescript-skeleton',
        href: 'https://github.com/borjapazr/express-typescript-skeleton',
        text: 'Una plantilla para empezar una API con Node.js sin configurarlo todo otra vez.',
      },
      {
        title: 'mars-server',
        href: 'https://github.com/borjapazr/mars-server',
        text: 'Mi servidor de casa, con Docker, Make y Bash.',
      },
      {
        title: 'SETI Decrypt Challenge',
        href: 'https://github.com/borjapazr/seti-decrypt-challenge',
        text: 'El código con el que descifré el mensaje. Número 53 de 66.',
      },
    ],
    quote: {
      text: 'La frase más peligrosa del idioma es: siempre lo hemos hecho así.',
      author: 'Grace Hopper',
    },
    toolbox: 'Con qué trabajo',
    tools: [
      { title: 'IA', text: 'Agentes, MCP y A2A. IA en todo el ciclo de desarrollo.' },
      { title: 'Diseño', text: 'DDD, arquitectura hexagonal, TDD.' },
      { title: 'Servidor', text: 'Java, Spring Boot, Node.js, TypeScript, Python, Kafka.' },
      { title: 'Interfaz', text: 'React, Angular, Next.js, D3.' },
      { title: 'Plataforma', text: 'Docker, Kubernetes, AWS, Azure, Ansible.' },
    ],
    talk: 'Hablamos',
    talkText: 'En gallego, en castellano o en inglés.',
  },
  world: {
    title: 'Mi mundo',
    lead: 'Galicia en miniatura: la tierra cuenta quién soy y el mar, lo que escribo.',
    places: 'Los sitios del mapa',
    loading: (percent) => `Montando Galicia: ${percent} %`,
    failed:
      'Tu navegador no puede mostrar el mapa en 3D. Aquí tienes todos los sitios, por escrito.',
    overview: 'Vista general',
    close: 'Cerrar',
    hint: 'Arrastra para moverte, acércate con la rueda o con dos dedos y pulsa cualquier sitio.',
  },
  jen: {
    name: 'Jen, la urraca',
    hello: 'Hola, soy Jen. ¿Qué te traigo?',
    placeholder: 'Pregúntale a Jen',
    send: 'Preguntar',
    thinking: 'Voy a mirar…',
    nothing: 'De eso no tengo nada guardado. Prueba con otra palabra.',
    found: 'Esto es lo que he encontrado:',
    sources: 'De dónde sale',
    tap: 'Las urracas guardamos lo que brilla. Yo guardo artículos.',
  },
  notFound: {
    title: 'Aquí no hay nada',
    text: 'Ni una baliza. O la dirección está mal escrita o la marea se llevó la página.',
    back: 'Volver al inicio',
  },
  credits: 'El mapa del mundo usa datos de OpenStreetMap y Terrain Tiles.',
};
