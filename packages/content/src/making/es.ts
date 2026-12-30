import type { MakingText } from './making-text.ts';

export const making: MakingText = {
  title: 'Cómo está hecha',
  lead: 'Son dos sitios en uno: una web que se lee deprisa y una Galicia en miniatura que no se pone en marcha hasta que entras. Está todo abierto, para quien quiera mirar.',
  sections: {
    website: {
      title: 'La web',
      text: 'TanStack Start, React 19 y TypeScript. Cada página se escribe una sola vez, al construirla, en español, gallego e inglés, y se lee también sin JavaScript. Mientras lees no se mueve ni un triángulo del mapa: sus primeras piezas llegan cuando la página ya está quieta, y nunca si ahorras datos. Hay una prueba que lo vigila.',
    },
    drawing: {
      title: 'El dibujo',
      text: 'El plano de la portada son más de diez mil trazos sacados del propio mapa, en 74 KB. Se dibuja solo, empezando por el faro, y donde cae su luz asoma el mundo de verdad.',
    },
    world: {
      title: 'El mapa',
      text: 'La costa, los ríos, el relieve y las carreteras salen de datos abiertos: OpenStreetMap y Terrain Tiles. Las distancias hacen un poco de trampa; los rumbos, no. El tiempo es el que hace en Santiago, hora a hora, según Open-Meteo. Lo mueve Three.js, y llega por capas: con 1 MB ya puedes pasearte mientras el resto va aterrizando. En un ordenador se ve con más detalle; en un móvil, con el que le cabe.',
    },
    models: {
      title: 'Las piezas',
      text: 'La cueva, los acantilados, los árboles, Copita y la señora de los grelos son programas en Python que Blender ejecuta. También calcula la luz: cuánto cielo ve cada rincón, para toda Galicia, en un minuto.',
    },
    fits: {
      title: 'Que quepa en un móvil',
      text: 'Un móvil se calienta, y cierra lo que pesa demasiado. Por eso el mapa le llega con la tercera parte de los triángulos, las luces de la noche no se abren hasta que anochece y, al salir, lo devuelve todo. Cada página y el propio mapa tienen un peso máximo, y si se pasan no salen. Y si un día no cabe, vuelve solo y más ligero.',
    },
    jen: {
      title: 'Jen',
      text: 'Es una agente hecha con Mastra. Antes de contestar busca en todo lo que hay escrito aquí, y si no nombra una fuente que de verdad le hayan dado, su respuesta no sale: lo comprueba el código, no una petición educada al modelo. Sin modelo también trabaja, con su buscador.',
    },
    agents: {
      title: 'Para otros agentes',
      text: 'Esta web también se deja usar por máquinas. Habla MCP, A2A, AG-UI y WebMCP, dibuja con A2UI, y cada página tiene su versión en Markdown. Si tienes un agente, puede venir a preguntarle a Jen.',
    },
    sketches: {
      title: 'Diecinueve bocetos',
      text: 'Antes de la primera línea hubo diecinueve versiones de prueba y 188 comentarios numerados. Empezó siendo un faro y acabó siendo un país.',
    },
    help: {
      title: 'Con ayuda',
      text: 'La idea y las decisiones son mías. El código lo escribe conmigo un agente, Claude Code, y lo que aprendemos por el camino queda apuntado en el repositorio.',
    },
  },
  article: 'El artículo, con toda la historia',
  code: 'El código, en GitHub',
  story: 'Cómo se hizo',
  lessons: 'Lo que salió mal',
};
