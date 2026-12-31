import type { MakingText } from './making-text.ts';

export const making: MakingText = {
  title: 'Como está feita',
  lead: 'Son dous sitios nun: unha web que se le axiña e unha Galicia en miniatura que non se pon en marcha ata que entras. Está todo aberto, para quen queira mirar.',
  sections: {
    website: {
      title: 'A web',
      text: 'TanStack Start, React 19 e TypeScript. Cada páxina escríbese unha soa vez, ao construíla, en galego, castelán e inglés, e lese tamén sen JavaScript. Mentres les non se move nin un triángulo do mapa: as súas primeiras pezas chegan cando a páxina xa está queda, e nunca se aforras datos. Hai unha proba que o vixía.',
    },
    drawing: {
      title: 'O debuxo',
      text: 'O plano da portada son máis de dez mil trazos sacados do propio mapa, en 72 KB. Debúxase só, comezando polo faro, e onde cae a súa luz asoma o mundo de verdade.',
    },
    world: {
      title: 'O mapa',
      text: 'A costa, os ríos, o relevo e as estradas saen de datos abertos: OpenStreetMap e Terrain Tiles. As distancias fan un pouco de trampa; os rumbos, non. O tempo é o que vai en Santiago, hora a hora, segundo Open-Meteo. Móveo Three.js, e chega por capas: con 1 MB xa podes pasear mentres o resto vai aterrando. Nun ordenador vese con máis detalle; nun móbil, co que lle cabe.',
    },
    models: {
      title: 'As pezas',
      text: 'A cova, os cantís, as árbores, Copita e a señora dos grelos son programas en Python que Blender executa. Tamén calcula a luz: canto ceo ve cada recuncho, para toda Galicia, nun minuto.',
    },
    fits: {
      title: 'Que caiba nun móbil',
      text: 'Un móbil quéntase, e pecha o que pesa de máis. Por iso o mapa chégalle coa terceira parte dos triángulos, as luces da noite non se abren ata que anoitece e, ao saír, devólveo todo. Cada páxina e o propio mapa teñen un peso máximo, e se se pasan non saen. E se un día non cabe, volve só e máis lixeiro.',
    },
    jen: {
      title: 'Jen',
      text: 'É unha axente feita con Mastra. Antes de contestar busca en todo o que hai escrito aquí, e se non nomea unha fonte que de verdade lle desen, a súa resposta non sae: compróbao o código, non unha petición educada ao modelo. Sen modelo tamén traballa, co seu buscador.',
    },
    agents: {
      title: 'Para outros axentes',
      text: 'Esta web tamén se deixa usar por máquinas. Fala MCP, A2A, AG-UI e WebMCP, debuxa con A2UI, e cada páxina ten a súa versión en Markdown. Se tes un axente, pode vir preguntarlle a Jen.',
    },
    sketches: {
      title: 'Dezanove bosquexos',
      text: 'Antes da primeira liña houbo dezanove versións de proba e 188 comentarios numerados. Comezou sendo un faro e acabou sendo un país.',
    },
    help: {
      title: 'Con axuda',
      text: 'A idea e as decisións son miñas. O código escríbeo comigo un axente, Claude Code, e o que aprendemos polo camiño queda apuntado no repositorio.',
    },
  },
  article: 'O artigo, con toda a historia',
  code: 'O código, en GitHub',
  story: 'Como se fixo',
  lessons: 'O que saíu mal',
};
