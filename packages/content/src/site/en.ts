import type { SiteText } from './site-text.ts';

export const site: SiteText = {
  meta: {
    title: 'Borja Paz, software architect and AI builder',
    description:
      'It all starts with curiosity. Sometimes it ends in software. The site of Borja Paz, with his articles and a miniature Galicia to explore.',
  },
  navigation: {
    label: 'Main',
    home: 'Home',
    writing: 'Writing',
    about: 'About',
    world: 'Enter my world',
    worldShort: 'My world',
    language: 'Language',
    skip: 'Skip to content',
    newTab: 'opens in a new tab',
  },
  theme: { toDark: 'Dark theme', toLight: 'Light theme' },
  home: {
    lead: 'It all starts with curiosity. Sometimes it ends in software. Once, in a decoded alien message.',
    trade: {
      role: 'Software architect and AI builder',
      at: 'at',
      from: 'From Frades, Galicia',
    },
    enter: 'Enter my world',
    read: 'Read what I write',
    latest: 'The latest I have put to sea',
    allArticles: 'All the articles',
    curiosity: 'Where curiosity has taken me',
    facts: [
      {
        year: '2016',
        title: 'I decoded an alien message',
        text: 'An astrophysicist from the Max Planck Institute made it up to see who could find the key. 66 of us did, worldwide.',
        place: 'antenna',
      },
      {
        year: '2018',
        title: 'I get locked in rooms with three friends',
        text: 'We are Skape Squad. We play escape rooms all over Spain and tell people which ones are worth it.',
        place: 'hillfort',
      },
      {
        year: '2019',
        title: 'I put Roman stones on the internet',
        text: 'Epigraphica 3.0 brings together the Roman inscriptions of Ourense, with a map and a 3D viewer. Made by a team of historians and me.',
        place: 'hillfort',
      },
      {
        year: '2020',
        title: 'I built a server at home and gave it away',
        text: 'mars-server and my project templates are open, for anybody who wants them.',
        place: 'horreo',
      },
    ],
    problem: 'First, understand the problem',
    problemText:
      'Today I design systems at Inditex and take AI from the experiment to the product. Before that I spent almost ten years at Plexus Tech, from engineer to architect, with a stop in its R&D team.',
    principles: [
      {
        title: 'Make it last',
        text: 'The business in the centre and the frameworks at the door. Simple things live longer.',
      },
      {
        title: 'Help the team decide well',
        text: 'As a tech lead I give context, I listen and I clear stones from the road.',
      },
      {
        title: 'With AI, and reviewed',
        text: 'I use it to think, code, test and document. Everything goes through the same checks as if a person had written it.',
      },
    ],
    myWay: 'My way here, in detail',
    askJen: 'Ask Jen',
    askJenText: [
      'Jen is a magpie. Magpies keep everything that shines, and this one has also read everything I have written: tell her what you are after and she brings it in her beak.',
      'And when she does not know something, she says so, which is no small thing for an assistant.',
    ],
    climb: 'Climb the lighthouse',
  },
  writing: {
    title: 'What I write',
    lead: 'Every article is a buoy at sea. New ones float next to the lighthouse; old ones drift away.',
    empty: 'There are no buoys at sea yet. The first one is in the shipyard.',
    draft: 'Draft',
    contents: 'In this article',
    notes: 'Notes',
    back: 'All the articles',
    minutes: (count) => (count === 1 ? '1 minute' : `${count} minutes`),
    onlyIn: 'This article is only in Spanish.',
  },
  about: {
    title: 'Hi, I am Borja',
    lead: 'Telecommunications engineer by training, architect by trade and curious by default. I design and build systems from start to finish, and these days mostly products with AI.',
    drive:
      'What drives me is understanding the problem before choosing the solution. I like taking a business need, giving it the shape of an architecture, building it, putting it in production and improving it with what use teaches.',
    way: 'My way here',
    stages: [
      {
        title: 'Inditex',
        when: 'Since May 2026, Arteixo',
        text: 'Software architect and AI builder. My job is to get AI out of the experiment and into the product.',
        place: 'arteixo',
        current: true,
      },
      {
        title: 'Plexus Tech',
        when: '2016 to 2026, Santiago',
        text: 'I designed and built solutions for the finance area of Inditex, on its open platform, and was part of the R&D team. Java and Spring, TypeScript, microservices and Kafka. I joined as an engineer and left as an architect.',
        place: 'santiago',
      },
      {
        title: 'Gradiant',
        when: '2015 to 2016, Vigo',
        text: 'An application that measured network quality on Linux and a web editor to draw large amounts of data.',
        place: 'vigo',
      },
      {
        title: 'Universidade de Vigo',
        when: '2011 to 2016',
        text: 'Telecommunications engineering. I studied multi-agent systems there, quite a few years before everybody was talking about agents.',
        place: 'vigo',
      },
      {
        title: 'Frades',
        when: 'The beginning',
        text: 'In the Ordes area, with the river Tambre as its border. Cows, corn and a lot of hills.',
        place: 'frades',
      },
    ],
    forFun: 'For fun',
    projects: [
      {
        title: 'Epigraphica 3.0',
        href: 'https://epigraphica30.marsmachine.space',
        text: 'The digital corpus of the Roman inscriptions of the province of Ourense: database, map and 3D viewer. With the Universidade de Santiago and the Consello da Cultura Galega.',
      },
      {
        title: 'Skape Squad',
        href: 'https://skapesquad.com',
        text: 'Four friends, escape rooms all over Spain and a site to tell the story.',
      },
      {
        title: 'express-typescript-skeleton',
        href: 'https://github.com/borjapazr/express-typescript-skeleton',
        text: 'A template to start an API with Node.js without setting everything up again.',
      },
      {
        title: 'mars-server',
        href: 'https://github.com/borjapazr/mars-server',
        text: 'My server at home, with Docker, Make and Bash.',
      },
      {
        title: 'SETI Decrypt Challenge',
        href: 'https://github.com/borjapazr/seti-decrypt-challenge',
        text: 'The code I used to decode the message. Number 53 of 66.',
      },
    ],
    quote: {
      text: 'The most dangerous phrase in the language is: we have always done it this way.',
      author: 'Grace Hopper',
    },
    toolbox: 'What I work with',
    tools: [
      { title: 'AI', text: 'Agents, MCP and A2A. AI in the whole development cycle.' },
      { title: 'Design', text: 'DDD, hexagonal architecture, TDD.' },
      { title: 'Server', text: 'Java, Spring Boot, Node.js, TypeScript, Python, Kafka.' },
      { title: 'Interface', text: 'React, Angular, Next.js, D3.' },
      { title: 'Platform', text: 'Docker, Kubernetes, AWS, Azure, Ansible.' },
    ],
    talk: 'Let’s talk',
    talkText: 'In Galician, Spanish or English.',
  },
  world: {
    title: 'My world',
    lead: 'Galicia in miniature: the land tells who I am and the sea, what I write.',
    places: 'The places on the map',
    loading: (percent) => `Building Galicia: ${percent}%`,
    failed: 'Your browser cannot show the 3D map. Here are all the places, in writing.',
    overview: 'Overview',
    close: 'Close',
    hint: 'Drag to move, zoom with the wheel or two fingers, and press any place.',
  },
  jen: {
    name: 'Jen, the magpie',
    hello: 'Hi, I am Jen. What can I bring you?',
    placeholder: 'Ask Jen',
    send: 'Ask',
    thinking: 'Let me look…',
    nothing: 'I have nothing about that. Try another word.',
    found: 'This is what I found:',
    sources: 'Where it comes from',
    tap: 'Magpies keep what shines. I keep articles.',
  },
  notFound: {
    title: 'Nothing here',
    text: 'Not even a buoy. Either the address is wrong or the tide took the page.',
    back: 'Back to the start',
  },
  credits: 'The world map uses data from OpenStreetMap and Terrain Tiles.',
};
