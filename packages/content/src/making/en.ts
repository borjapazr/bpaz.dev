import type { MakingText } from './making-text.ts';

export const making: MakingText = {
  title: 'How it is made',
  lead: 'It is two sites in one: a website that reads fast, and a miniature Galicia that does not start until you go in. Everything is open, for whoever wants to look.',
  sections: {
    website: {
      title: 'The website',
      text: 'TanStack Start, React 19 and TypeScript. Each page is written once, when building, in Spanish, Galician and English, and reads without JavaScript too. While you read, not a single triangle of the map moves: its first pieces arrive once the page is quiet, and never if you are saving data. A test keeps an eye on that.',
    },
    drawing: {
      title: 'The drawing',
      text: 'The blueprint of the front page is more than ten thousand strokes taken from the map itself, in 74 KB. It draws itself, starting from the lighthouse, and where its light falls the real world shows through.',
    },
    world: {
      title: 'The map',
      text: 'Coast, rivers, relief and roads come from open data: OpenStreetMap and Terrain Tiles. Distances cheat a little; bearings do not. The weather is what Santiago has, hour by hour, according to Open-Meteo. Three.js moves it, and it arrives by layers: with 1 MB you can already walk around while the rest keeps landing. On a computer it has more detail; on a phone, as much as fits.',
    },
    models: {
      title: 'The pieces',
      text: 'The cave, the cliffs, the trees, Copita and the grelos seller are Python programs that Blender runs. It works out the light too: how much sky each corner sees, for the whole of Galicia, in a minute.',
    },
    fits: {
      title: 'Fitting in a phone',
      text: 'A phone gets warm, and closes what weighs too much. So the map reaches it with a third of the triangles, the lights of the night stay shut until it gets dark and, on the way out, everything is given back. Each page and the map itself have a top weight, and what goes over it does not go out. And if one day it does not fit, it comes back by itself, and lighter.',
    },
    jen: {
      title: 'Jen',
      text: 'She is an agent made with Mastra. Before answering she searches everything written here, and if she does not name a source that was really given to her, her answer does not go out: the code checks it, not a polite request to the model. She works without a model too, with her search.',
    },
    agents: {
      title: 'For other agents',
      text: 'Machines can use this website as well. It speaks MCP, A2A, AG-UI and WebMCP, draws with A2UI, and every page has a version in Markdown. If you have an agent, it can come and ask Jen.',
    },
    sketches: {
      title: 'Nineteen sketches',
      text: 'Before the first line there were nineteen trial versions and 188 numbered comments. It started as a lighthouse and ended up as a country.',
    },
    help: {
      title: 'With help',
      text: 'The idea and the decisions are mine. An agent, Claude Code, writes the code with me, and what we learn on the way is written down in the repository.',
    },
  },
  article: 'The article, with the whole story',
  code: 'The code, on GitHub',
  story: 'How it was made',
  lessons: 'What went wrong',
};
