import type { SiteText } from './site-text.ts';

export const site: SiteText = {
  meta: {
    title: 'Borja Paz, arquitecto de software e AI builder',
    description:
      'Todo empeza por curiosidade. Ás veces acaba en software. A web de Borja Paz, cos seus artigos e unha Galicia en miniatura para percorrer.',
  },
  navigation: {
    label: 'Principal',
    home: 'Inicio',
    writing: 'Escritos',
    about: 'Quen son',
    world: 'Entrar no meu mundo',
    worldShort: 'O meu mundo',
    language: 'Lingua',
    skip: 'Saltar ao contido',
    newTab: 'ábrese noutra lapela',
  },
  theme: { toDark: 'Ver en escuro', toLight: 'Ver en claro' },
  home: {
    lead: 'Todo empeza por curiosidade. Ás veces acaba en software. Unha vez, nunha mensaxe extraterrestre descifrada.',
    trade: {
      role: 'Arquitecto de software e AI builder',
      at: 'en',
      from: 'De Frades, Galicia',
    },
    enter: 'Entrar no meu mundo',
    read: 'Ler o que escribo',
    latest: 'O último que botei ao mar',
    allArticles: 'Todos os artigos',
    curiosity: 'Onde me levou a curiosidade',
    facts: [
      {
        year: '2016',
        title: 'Descifrei unha mensaxe extraterrestre',
        text: 'Inventouna un astrofísico do Instituto Max Planck para ver quen daba coa clave. Conseguímolo 66 en todo o mundo.',
        place: 'antenna',
      },
      {
        year: '2018',
        title: 'Péchome en cuartos con tres amigos',
        text: 'Somos Skape Squad. Xogamos a salas de escape por toda España e contamos cales pagan a pena.',
        place: 'hillfort',
      },
      {
        year: '2019',
        title: 'Puxen pedras romanas en internet',
        text: 'Epigraphica 3.0 reúne as inscricións romanas de Ourense, con mapa e visor 3D. Fixémolo entre historiadores e mais eu.',
        place: 'hillfort',
      },
      {
        year: '2020',
        title: 'Montei un servidor na casa e regaleino',
        text: 'mars-server e os meus modelos para empezar proxectos están abertos, para quen os queira.',
        place: 'horreo',
      },
    ],
    problem: 'Primeiro, entender o problema',
    problemText:
      'Hoxe deseño sistemas en Inditex e levo a IA do experimento ao produto. Antes pasei case dez anos en Plexus Tech, de enxeñeiro a arquitecto e con parada no seu equipo de I+D.',
    principles: [
      {
        title: 'Que aguante',
        text: 'O negocio no centro e os frameworks na porta. O simple dura máis.',
      },
      {
        title: 'Que o equipo decida ben',
        text: 'Como tech lead dou contexto, escoito e quito pedras do camiño.',
      },
      {
        title: 'Con IA, e revisado',
        text: 'Úsoa para idear, programar, probar e documentar. Todo pasa o mesmo control ca se o escribise unha persoa.',
      },
    ],
    myWay: 'O meu camiño, con detalle',
    askJen: 'Pregúntalle a Jen',
    askJenText: [
      'Jen é unha pega. As pegas gardan todo o que brilla, e esta ademais leu todo o que escribín: dislle o que buscas e tráecho no peteiro.',
      'E se algo non o sabe, dío, que non é pouco para un asistente.',
    ],
    climb: 'Subir ao faro',
  },
  writing: {
    title: 'O que escribo',
    lead: 'Cada artigo é unha baliza no mar. As novas aboian a carón do faro; as vellas vanse afastando.',
    empty: 'Aínda non hai ningunha baliza no mar. A primeira está no estaleiro.',
    draft: 'Borrador',
    contents: 'Neste artigo',
    notes: 'Notas',
    back: 'Todos os artigos',
    minutes: (count) => (count === 1 ? '1 minuto' : `${count} minutos`),
    onlyIn: 'Este artigo só está en castelán.',
  },
  about: {
    title: 'Ola, son Borja',
    lead: 'Teleco de formación, arquitecto de oficio e curioso de serie. Deseño e constrúo sistemas de principio a fin, e agora sobre todo produtos con IA.',
    drive:
      'O que me move é entender o problema antes de escoller a solución. Gústame coller unha necesidade de negocio, darlle forma de arquitectura, construíla, poñela en produción e mellorala co que ensina o uso.',
    way: 'O meu camiño',
    stages: [
      {
        title: 'Inditex',
        when: 'Desde maio de 2026, Arteixo',
        text: 'Software Architect e AI Builder. O meu traballo é que a IA saia do experimento e chegue ao produto.',
        place: 'arteixo',
        current: true,
      },
      {
        title: 'Plexus Tech',
        when: '2016 a 2026, Santiago',
        text: 'Deseñei e programei solucións para a área financeira de Inditex, sobre a súa plataforma aberta, e formei parte do equipo de I+D. Java e Spring, TypeScript, microservizos e Kafka. Entrei de enxeñeiro e saín de arquitecto.',
        place: 'santiago',
      },
      {
        title: 'Gradiant',
        when: '2015 a 2016, Vigo',
        text: 'Unha aplicación que medía a calidade da rede en Linux e un editor web para debuxar grandes volumes de datos.',
        place: 'vigo',
      },
      {
        title: 'Universidade de Vigo',
        when: '2011 a 2016',
        text: 'Enxeñaría de Tecnoloxías de Telecomunicación. Alí estudei sistemas multiaxente, bastantes anos antes de que todo o mundo falase de axentes.',
        place: 'vigo',
      },
      {
        title: 'Frades',
        when: 'O principio',
        text: 'Comarca de Ordes, co Tambre facendo de linde. Vacas, millo e moito monte.',
        place: 'frades',
      },
    ],
    forFun: 'Por gusto',
    projects: [
      {
        title: 'Epigraphica 3.0',
        href: 'https://epigraphica30.marsmachine.space',
        text: 'O corpus dixital das inscricións romanas da provincia de Ourense: base de datos, mapa e visor 3D. Coa Universidade de Santiago e o Consello da Cultura Galega.',
      },
      {
        title: 'Skape Squad',
        href: 'https://skapesquad.com',
        text: 'Catro amigos, salas de escape por toda España e unha web para contalo.',
      },
      {
        title: 'express-typescript-skeleton',
        href: 'https://github.com/borjapazr/express-typescript-skeleton',
        text: 'Un modelo para empezar unha API con Node.js sen configuralo todo outra vez.',
      },
      {
        title: 'mars-server',
        href: 'https://github.com/borjapazr/mars-server',
        text: 'O meu servidor da casa, con Docker, Make e Bash.',
      },
      {
        title: 'SETI Decrypt Challenge',
        href: 'https://github.com/borjapazr/seti-decrypt-challenge',
        text: 'O código co que descifrei a mensaxe. Número 53 de 66.',
      },
    ],
    quote: {
      text: 'A frase máis perigosa do idioma é: sempre o fixemos así.',
      author: 'Grace Hopper',
    },
    toolbox: 'Con que traballo',
    tools: [
      { title: 'IA', text: 'Axentes, MCP e A2A. IA en todo o ciclo de desenvolvemento.' },
      { title: 'Deseño', text: 'DDD, arquitectura hexagonal, TDD.' },
      { title: 'Servidor', text: 'Java, Spring Boot, Node.js, TypeScript, Python, Kafka.' },
      { title: 'Interface', text: 'React, Angular, Next.js, D3.' },
      { title: 'Plataforma', text: 'Docker, Kubernetes, AWS, Azure, Ansible.' },
    ],
    talk: 'Falamos',
    talkText: 'En galego, en castelán ou en inglés.',
  },
  world: {
    title: 'O meu mundo',
    lead: 'Galicia en miniatura: a terra conta quen son e o mar, o que escribo.',
    places: 'Os sitios do mapa',
    loading: (percent) => `Montando Galicia: ${percent} %`,
    failed: 'O teu navegador non pode amosar o mapa en 3D. Aquí tes todos os sitios, por escrito.',
    overview: 'Vista xeral',
    close: 'Pechar',
    hint: 'Arrastra para moverte, achégate coa roda ou con dous dedos e preme en calquera sitio.',
  },
  jen: {
    name: 'Jen, a pega',
    hello: 'Ola, son Jen. Que che traio?',
    placeholder: 'Pregúntalle a Jen',
    send: 'Preguntar',
    thinking: 'Vou mirar…',
    nothing: 'Diso non teño nada gardado. Proba con outra palabra.',
    found: 'Isto é o que atopei:',
    sources: 'De onde sae',
    tap: 'As pegas gardamos o que brilla. Eu gardo artigos.',
  },
  notFound: {
    title: 'Aquí non hai nada',
    text: 'Nin unha baliza. Ou o enderezo está mal escrito ou a marea levou a páxina.',
    back: 'Volver ao inicio',
  },
  credits: 'O mapa do mundo usa datos de OpenStreetMap e Terrain Tiles.',
};
