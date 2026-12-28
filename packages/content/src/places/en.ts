import type { PlaceTexts } from './place-text.ts';

export const places: PlaceTexts = {
  borja: {
    name: 'Borja',
    paragraphs: [
      'Software Architect and AI Builder at Inditex. A telecommunications engineer by training and, before that, almost ten years at Plexus Tech. I speak Galician, Spanish and English, and in all three I ask the same thing before starting: what problem are we solving?',
      'Curiosity moves me. First understand, then choose, and in the end take AI from the experiment to a product that somebody really uses.',
      'This map tells both stories at once: where I come from and what I do.',
      'The one who never stops is Copita. She comes back every now and then, to check that I am still here.',
    ],
  },
  lighthouse: {
    name: 'The lighthouse',
    paragraphs: [
      'Every buoy is an article. The light visits them one by one, from the newest to the oldest: pick one and off we go.',
      'Jen lives here, the magpie who has read everything I have written.',
    ],
  },
  harbour: {
    name: 'The harbour',
    paragraphs: [
      'Moor whenever you like: to talk about architecture, agents or a half-finished idea. The best ones usually arrive like that, half finished.',
      'The boat brings fresh fish and versioned packages. Everything properly labelled.',
    ],
    links: [
      { label: 'LinkedIn', href: 'https://linkedin.com/in/borjapazr' },
      { label: 'GitHub', href: 'https://github.com/borjapazr' },
      { label: 'X', href: 'https://x.com/borjapazr' },
    ],
  },
  frades: {
    name: 'Frades',
    paragraphs: [
      'This is where I am from. Frades is inland, in the Ordes area, with the river Tambre as its border. To leave for Santiago you cross at Ponte Carreira, over a stone bridge.',
      'The house, my mother’s hair salon, my father’s farm and the bus stop all fit in one bend of the road. Press whatever you like: each thing has its story.',
    ],
  },
  house: {
    name: 'The house',
    paragraphs: [
      'This is my house. Stone below, salmon above, a palm tree in the garden and the date written on the chimney: 1967. A good habit, versioning.',
      "The stable stands against it, and my mother's hairdresser's is behind. Here nobody ever needed a meeting to know how things were going.",
    ],
  },
  hairdressers: {
    name: "The hairdresser's",
    paragraphs: [
      'It belongs to my mother, María Jesús, and it is behind the house. A shop window, two chairs and towels that are always out to dry. When it is fine, one of the chairs goes out too.',
      "In a village, the hairdresser's is the first message broker. Everything comes in, everything goes out, and not one message is lost.",
    ],
  },
  farm: {
    name: 'The farm',
    paragraphs: [
      'My father, Lucho, has a dairy farm, and welding is his passion. Under that roof he is at work on a magpie made of iron, still short of one wing. Welding is integration: joining two pieces that were not born together, and making it hold.',
      'The black thing beside him is the silo. Pressed grass, a plastic sheet and old tyres on top to keep the air out: that is what cows eat in winter. It is a cache, but it smells more.',
    ],
  },
  horreo: {
    name: 'The hórreo',
    paragraphs: [
      'It has always kept the harvest away from damp and mice: it stands on stone legs, with a round slab on each one so that nobody climbs up. Access control, granite edition.',
      'This one keeps open source, and that is why it blinks.',
    ],
    links: [
      {
        label: 'express-typescript-skeleton',
        href: 'https://github.com/borjapazr/express-typescript-skeleton',
        text: 'To start an API with Node.js. Over five hundred people have starred it.',
      },
      {
        label: 'angular-skeleton',
        href: 'https://github.com/borjapazr/angular-skeleton',
        text: 'The same, for web applications with Angular.',
      },
      {
        label: 'mars-server',
        href: 'https://github.com/borjapazr/mars-server',
        text: 'The server at home, each thing in its container.',
      },
      {
        label: 'awesome-adventjs',
        href: 'https://github.com/borjapazr/awesome-adventjs',
        text: 'Resources for the December challenges of midudev.',
      },
      {
        label: 'dotfiles',
        href: 'https://github.com/borjapazr/dotfiles',
        text: 'My terminal and my shortcuts.',
      },
    ],
  },
  cornfield: {
    name: 'The cornfield',
    paragraphs: [
      'Corn is sown between April and May and harvested in September. Here it grows with the calendar, so it will look different every time you come back.',
      'It came from America, and it began to matter in Galicia at the start of the 17th century. The hórreo has not had a day off since.',
    ],
  },
  meadow: {
    name: 'The meadow',
    paragraphs: [
      'Nothing gets thrown away here. An old bed spring closes the meadow and a bathtub waters the cows. Reusing components was invented in the countryside, many years before npm.',
      'At night, if the sky is clear, it is worth counting the cows twice.',
    ],
  },
  brother: {
    name: 'My brother',
    paragraphs: [
      'Mauro is my brother. On this meadow we play with a ball and two jumpers for a goal. He swears that he is always winning.',
      'What he does depends on the hour and on the weather: a kite if there is wind, a puddle if it rains, or swords of light at night. Some days he does not show up. Brothers are like that: not always in sight, but there.',
    ],
  },
  'bus-stop': {
    name: 'The bus stop',
    paragraphs: [
      'Line 1 leaves from here, and it is my own path: Vigo, where I studied; Santiago, where I spent almost ten years at Plexus; and Arteixo, where I work now.',
      'The bus does come: wait a little and you will see it. Next to it there is a stone cross, as at so many crossroads in Galicia.',
    ],
  },
  mill: {
    name: 'Ponte Carreira',
    paragraphs: [
      'This is where you cross the Tambre to go from Frades to Santiago. A stone bridge and, by the water, a mill.',
      'A mill is the closest thing to a serverless service: the river brings the power, the wheel never stops and nobody asks who maintains it. Until the day it gets stuck.',
    ],
  },
  fiesta: {
    name: 'The fiesta',
    paragraphs: [
      'The orchestra is a lorry that opens up and becomes a stage. This one is called Latencia Cero, Zero Latency, and plays from half past nine until three: every night in summer, Saturdays the rest of the year. Come on any other day and you will catch them rehearsing.',
      'If it rains, it is called off. High availability, within reason.',
    ],
  },
  ordes: {
    name: 'Ordes',
    paragraphs: [
      'Where I live now. This is the town hall square, with its clock and its flags. In front of it is the Alameda and, on the walls, the murals.',
      'It is halfway between Santiago and A Coruña, so from here you can go anywhere. What I build comes out of the workshop, down the street.',
    ],
  },
  alameda: {
    name: 'The Alameda',
    paragraphs: [
      'Pollarded plane trees, a bandstand, benches and the fountain. It is the living room of Ordes.',
      'A good square works like a good interface: nobody explains how to use it, and everybody knows where to sit.',
    ],
  },
  murals: {
    name: 'The murals',
    paragraphs: [
      'Since 2008 Ordes has hosted DesOrdes Creativas, the festival that has been painting the town: more than a hundred works. Walking around here is scrolling, but with your feet.',
      'The ones on this model are made up: none of them copies a real one. To see the real ones you have to come.',
    ],
  },
  workshop: {
    name: 'The workshop',
    paragraphs: [
      'This is where the agents are built. The cable that leaves the roof runs under the town, crosses the Tambre valley and reaches the lighthouse: when you ask something from the bar, you can see the data go by.',
      'There is a bit of everything on the table: models, tools, protocols and coffee. The robot cannot make coffee yet. It is on the list.',
    ],
  },
  greens: {
    name: 'The turnip greens',
    paragraphs: [
      'Between Ordes and Santiago, along the N-550, women sell from a cart on the hard shoulder. In winter, grelos, our turnip greens: a bunch for two euros or a little more. In summer, whatever the garden gives.',
      'No website, no app, no reviews. Cars stop anyway. It is the local business with the best conversion rate I know.',
    ],
  },
  lp45: {
    name: 'LP45',
    paragraphs: [
      'The nightclub of Ordes. It opened in 1997, with two floors, four bars and ten-metre ceilings, and half the area learned to dance there.',
      'It no longer exists. That is why on this map it builds itself when night falls and the fiesta starts. By day only the plot is left, with a piece of dance floor in the grass. Ephemeral deployment, they call it now.',
    ],
  },
  santiago: {
    name: 'Santiago',
    paragraphs: [
      'Santiago de Compostela, where the Camino ends. The pilgrim lying down is fine: that is what everybody does on arrival. And the two ladies in bright colours are the Two Marías, who went out for a walk at two o’clock sharp.',
      'The stone is granite and has been in the rain for centuries: the green and the gold are its own work. At night the floodlights come on, and the square is left to whoever has just arrived.',
      'My work here was at Plexus, the white building next door.',
    ],
  },
  plexus: {
    name: 'Plexus',
    paragraphs: [
      'Plexus Tech, 2016 to 2026. Almost ten years: I joined as a developer, left as an architect and spent time in the R&D team.',
      'It is the white building with the green letters, in Santiago. Line 1 stops at the door, on its way to Arteixo. I made that journey too.',
    ],
    list: {
      after: 1,
      rows: [
        {
          term: 'From 2019',
          text: 'Inditex as a client, in its finance area. I was an analyst, tech lead of a team of six at Plexus, and an architect.',
        },
        {
          term: '2018',
          text: 'Big data. A platform that analysed wifi networks, taken to Spark, Hadoop and Kafka.',
        },
        { term: '2016', text: 'Full stack. From the database to the web, and its deployment.' },
      ],
    },
  },
  inditex: {
    name: 'Inditex',
    paragraphs: [
      'This is where I have worked since May 2026: Software Architect and AI Builder, in Finance Tech. I turn ideas into real products, with software architecture, product engineering and artificial intelligence.',
      'I knew the house before I arrived. Since 2019 I had been working for its finance area, but from Plexus.',
      'The campus is here building by building: the one of Zara with its white bands, the one of zara.com, the blue cube, the workshops and the new offices among trees.',
    ],
  },
  arteixo: {
    name: 'Arteixo',
    paragraphs: [
      'Long before the clothes, people were already coming from far away: its hot springs have been a cure since the 18th century. The spa is the building with the palm tree.',
      'On the coast, a fifteen-metre steel spyglass has been staring at the sea since 2006. It is called O Mirón, the Peeping Tom, and nobody has complained to data protection.',
    ],
  },
  coruna: {
    name: 'A Coruña',
    paragraphs: [
      'It is not a stop on line 1, but it is where it should be: in the north, next to Arteixo and with the sea on three sides.',
      'The glass galleries of the Marina, the promenade with its red lamps, the harbour full of sailing boats and the Tower in the background. When the sun is on it, all of it shines: they do not call it the crystal city for nothing.',
    ],
  },
  tower: {
    name: 'Tower of Hercules',
    paragraphs: [
      'The oldest Roman lighthouse still working: 234 steps and four flashes every twenty seconds. Almost two thousand years of service and not a single release note.',
      'Its author signed it on a rock, at the foot: Gaius Sevius Lupus, architect, from what is now Coimbra. The granite suit is from 1791. Inside, the Roman code is still the original one.',
      'Legend has it that Hercules beat the giant Geryon here, buried his head and put the tower on top. A World Heritage Site since 2009.',
    ],
  },
  riazor: {
    name: 'Riazor',
    paragraphs: [
      'The stadium of Deportivo, opened in 1944, with the beach on the other side of the street. Few goals have the Atlantic so close.',
      'Three matches of the 1982 World Cup were played here. On this map there is a match whenever the storm allows it, nine a side and as tall as a thumb. Across the road, three surfers are waiting for a wave.',
    ],
  },
  'san-anton': {
    name: 'San Antón Castle',
    paragraphs: [
      'It was begun in 1587, on an islet, so that nobody could come into the harbour without permission. The first firewall of A Coruña.',
      'In the 18th century it became a prison, and one of its prisoners was Malaspina, the navigator. It has been the archaeological museum of the city since 1968. The sailing boats next to it come and go as they please.',
    ],
  },
  vigo: {
    name: 'Vigo',
    paragraphs: [
      'Vigo, the largest city of Galicia, that lives looking at its ría: the harbour, the crane of the shipyard, boats that come and go. At Christmas it fills with lights, with a big wheel and all.',
      'The dinosaur is the Dinoseto. In 2015 it ended up in the wrong street by mistake, and the city adopted it. Some bugs become features.',
      'I studied here and I started to work here, from 2011 to 2016. All of that is on the campus, up the hill.',
    ],
  },
  cuvi: {
    name: 'The campus of Vigo',
    paragraphs: [
      'On top of the hill, in the fog for half of the year. The square and the walkways are by the studio of Enric Miralles and Benedetta Tagliabue, and in 2024 they were given a prize for how well they have aged.',
      'I spent five years here, from 2011 to 2016. What I studied is at the School of Telecommunications, and my first job, down the slope, at Gradiant.',
    ],
  },
  teleco: {
    name: 'The School of Telecommunications',
    paragraphs: [
      'Telecommunications engineering, specialised in Telematics, from 2011 to 2016. Wireless networks, security, embedded systems and concurrent programming.',
      'And multi-agent systems and agent-oriented programming, quite a few years before they were fashionable. I was also a mentor to four first-year students: we met once a month to make the jump easier for them.',
    ],
  },
  gradiant: {
    name: 'Gradiant',
    paragraphs: [
      'My first job, from September 2015 to September 2016, at the telecommunications technology centre of Galicia. First as an intern, and then on my own.',
      'I made a Linux application that measured a network and estimated its quality, and a web editor to draw large amounts of data.',
    ],
  },
  rande: {
    name: 'Rande Bridge',
    paragraphs: [
      'It crosses the ría of Vigo hanging from its cables, with a span of four hundred metres. When it was too small they added a lane on each side without closing it: it was the first cable-stayed bridge in the world to be widened. In production, too.',
      'In 1702 a fleet that came from America full of silver sank here. Verne sent the Nautilus to fetch it. Sometimes it can still be seen going by.',
    ],
  },
  cies: {
    name: 'The Cíes',
    paragraphs: [
      'Three islands that keep the Atlantic out of the ría of Vigo, and a national park since 2002. There are no cars, and your rubbish goes back with you on the boat.',
      'The ancients called them the islands of the gods. In 2007 an English newspaper said that their beach of Rodas was the best in the world, and now one has to book to go. Not here.',
    ],
  },
  furancho: {
    name: 'The furancho',
    paragraphs: [
      'There is a laurel branch at the door: it is open. A furancho is a house that sells its spare wine with a handful of tapas. The rules let it open three months a year and serve five tapas at most. Closed scope: that is how good things get done.',
      'These are the five of the house.',
    ],
    list: {
      after: 2,
      rows: [
        { term: 'House special', text: 'Agents, MCP, A2A and applications with LLMs.' },
        { term: 'The classics', text: 'Java, Spring Boot, DDD, hexagonal architecture and Kafka.' },
        { term: 'To share', text: 'TypeScript, Node.js, Python, React and Angular.' },
        { term: 'From the cellar', text: 'Docker, Kubernetes, AWS, Azure and GitHub Actions.' },
        {
          term: 'For dessert',
          text: 'JUnit, Jest, Playwright and Cypress. Nothing leaves the kitchen untasted.',
        },
      ],
    },
  },
  hillfort: {
    name: 'The hillfort',
    paragraphs: [
      'Two thousand years in production. Nobody remembers who wrote it, there is no documentation and nobody dares to touch it. Every project has one.',
      'I know a bit about old stones. In 2019 I put the Roman inscriptions of the province of Ourense online, with a database, a map and a 3D viewer. It is called Epigraphica 3.0 and three of us made it: a doctor in Ancient History, another in Prehistory and me.',
      'We presented it in July 2019 at the Consello da Cultura Galega, with a round table and a debate. The stones took the questions well.',
    ],
  },
  terraces: {
    name: 'The terraces',
    paragraphs: [
      'In the Ribeira Sacra the vines climb from the river on terraces, on slopes so steep that everything is done by hand. They call it heroic winegrowing, and that is putting it mildly.',
      'My own way has gone by levels too. The one at the top is where I am now.',
    ],
    list: {
      after: 2,
      rows: [
        { term: '2026', text: 'Inditex. Software Architect and AI Builder.' },
        {
          term: '2019',
          text: 'The finance area of Inditex, from Plexus. Tech lead and architect.',
        },
        { term: '2016', text: 'Plexus Tech. Full stack, and then big data.' },
        { term: '2015', text: 'Gradiant. R&D and networks.' },
        { term: '2011', text: 'Universidade de Vigo. Telecommunications.' },
      ],
    },
  },
  antenna: {
    name: 'The antenna',
    paragraphs: [
      'In 2016 the astrophysicist René Heller, of the Max Planck Institute, published a supposed alien message and challenged anybody to decode it. Only 66 people or teams did.',
      'I came across it online and curiosity won. I sent my solution, in Python, on 14 May: I am number 53 on the list.',
      'The antenna is in Trevinca, which has some of the darkest skies in Galicia. If somebody answers, we want to be looking.',
    ],
    links: [
      {
        label: 'Official list of the 66',
        href: 'http://www2.mps.mpg.de/homes/heller/downloads/files/SETI_crackers.txt',
      },
      { label: 'The scientific paper', href: 'https://arxiv.org/abs/1706.00653' },
      { label: 'My code', href: 'https://github.com/borjapazr/seti-decrypt-challenge' },
    ],
  },
  'mr-mars': {
    name: 'Mr. Mars',
    paragraphs: [
      'My alter ego. He lives at the foot of the antenna, on the only piece of Mars with planning permission in Galicia, and signs the projects that come out at night.',
      'His is mars-server, the server at home: each application in its container, with Docker, Make and Bash, and the code open to anybody who wants to build theirs. Over a hundred people have starred it on GitHub.',
      'The vehicle is his too. Six wheels, zero fines.',
    ],
    links: [{ label: 'mars-server', href: 'https://github.com/borjapazr/mars-server' }],
  },
};
