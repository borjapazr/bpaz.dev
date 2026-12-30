import type { Localised } from '@bpaz/contracts';

/** Words people use to ask for something when its own text says it in another way. */
export const otherWords: Readonly<Record<string, Localised<string>>> = {
  'place:harbour': {
    es: 'contacto contactar escribir escribirle correo email mensaje redes sociales perfil',
    gl: 'contacto contactar escribir escribirlle correo email mensaxe redes sociais perfil',
    en: 'contact write reach email message social networks profile',
  },
  'place:inditex': {
    es: 'dónde trabaja trabajo ahora empresa Zara oficinas sede',
    gl: 'onde traballa traballo agora empresa Zara oficinas sede',
    en: 'where works job now company Zara offices headquarters',
  },
  'place:frades': {
    es: 'de dónde Borja nació origen natural pueblo aldea',
    gl: 'de onde Borja naceu orixe natural aldea',
    en: 'where from Borja born origin hometown village',
  },
  'place:house': {
    es: 'casa familia hogar palmera cuadra padrino José cuentas cuaderno',
    gl: 'casa familia fogar palmeira corte padriño José contas caderno',
    en: 'home family palm tree stable godfather José sums notebook',
  },
  'place:hairdressers': {
    es: 'madre padres familia peluquera pelo María Jesús',
    gl: 'nai pais familia perruqueira pelo María Jesús',
    en: 'mother parents family hairdresser hair María Jesús',
  },
  'place:brother': {
    es: 'hermano Mauro familia',
    gl: 'irmán Mauro familia',
    en: 'brother Mauro family siblings',
  },
  'place:farm': {
    es: 'padre padres familia Lucho ganadero suelda soldando soldador soldadura hierro escultura pega urraca vacas silo',
    gl: 'pai pais familia Lucho gandeiro solda soldando soldador soldadura ferro escultura pega vacas silo',
    en: 'father parents family Lucho farmer welder welding iron sculpture magpie cows silo',
  },
  'place:plexus': {
    es: 'Santiago trabajó consultora diez años edificio letras verdes',
    gl: 'Santiago traballou consultora dez anos edificio letras verdes',
    en: 'Santiago worked consultancy ten years building green letters',
  },
  'place:gradiant': {
    es: 'primer trabajo becario Vigo redes',
    gl: 'primeiro traballo bolseiro Vigo redes',
    en: 'first job intern Vigo networks',
  },
  'place:teleco': {
    es: 'estudió carrera universidad ingeniería estudios facultad',
    gl: 'estudou carreira universidade enxeñaría estudos facultade',
    en: 'studied degree university telecommunications engineering studies school',
  },
  'place:tower': {
    es: 'faro romano Hércules Gerión A Coruña',
    gl: 'faro romano Hércules Xerión A Coruña',
    en: 'Roman lighthouse Hercules Geryon A Coruña',
  },
  'place:riazor': {
    es: 'fútbol estadio Deportivo Dépor playa surf',
    gl: 'fútbol estadio Deportivo Dépor praia surf',
    en: 'football soccer stadium Deportivo beach surf',
  },
  'stage:Inditex': {
    es: 'dónde trabaja trabajar trabajo ahora hoy actualmente empresa puesto',
    gl: 'onde traballa traballar traballo agora hoxe actualmente empresa posto',
    en: 'where works working job now today currently company position',
  },
  'stage:Plexus Tech': {
    es: 'big data antes anterior empresa Inditex proyecto',
    gl: 'big data antes anterior empresa Inditex proxecto',
    en: 'big data before previous company Inditex project',
  },
  'place:ordes': {
    es: 'Borja vive vivir reside',
    gl: 'Borja vive vivir reside',
    en: 'Borja lives live town',
  },
  'place:borja': {
    es: 'perro perra Copita quién es familia',
    gl: 'can cadela Copita quen é familia',
    en: 'dog Copita who is he',
  },
  'tool:all': {
    es: 'tecnologías lenguajes programación programa herramientas stack frameworks usa sabe certificaciones certificados títulos formación',
    gl: 'tecnoloxías linguaxes programación programa ferramentas stack frameworks usa sabe certificacións certificados títulos formación',
    en: 'technologies languages programming programs tools stack frameworks uses knows certifications certificates training',
  },
  'tool:how': {
    es: 'cómo principios buenas prácticas calidad metodología equipo lidera',
    gl: 'como principios boas prácticas calidade metodoloxía equipo lidera',
    en: 'how principles good practices quality methodology team leads',
  },
  'project:express-typescript-skeleton': {
    es: 'proyecto más popular estrellas open source código abierto GitHub plantilla backend',
    gl: 'proxecto máis popular estrelas open source código aberto GitHub modelo backend',
    en: 'most popular project stars open source GitHub template backend',
  },
  'project:Epigraphica 3.0': {
    es: 'romano romanos piedras inscripciones historia arqueología investigación',
    gl: 'romano romanos pedras inscricións historia arqueoloxía investigación',
    en: 'roman stones inscriptions history archaeology research',
  },
  'making:website': {
    es: 'web sitio página tecnología construida programada hecha',
    gl: 'web sitio páxina tecnoloxía construída programada feita',
    en: 'web site page technology stack built made',
  },
  'making:world': {
    es: 'cómo mapa mundo 3D hecho construido datos terreno relieve',
    gl: 'como mapa mundo 3D feito construído datos terreo relevo',
    en: 'how map world 3D made built data terrain relief',
  },
  'making:models': {
    es: 'modelos modelado 3D Blender perro Copita quién hizo',
    gl: 'modelos modelado 3D Blender can Copita quen fixo',
    en: 'models modelled 3D Blender dog Copita who made',
  },
  'making:jen': {
    es: 'asistente agente chat bot urraca inteligencia artificial modelo de lenguaje',
    gl: 'asistente axente chat bot pega intelixencia artificial modelo de linguaxe',
    en: 'assistant agent chat bot magpie artificial intelligence language model',
  },
  'making:agents': {
    es: 'MCP A2A WebMCP protocolo conectar agente',
    gl: 'MCP A2A WebMCP protocolo conectar axente',
    en: 'MCP A2A WebMCP protocol connect agent',
  },
  'making:help': {
    es: 'quién programó escribió código autor Claude Code',
    gl: 'quen programou escribiu código autor Claude Code',
    en: 'who wrote programmed code author Claude Code',
  },
  'guide:secrets': {
    es: 'secreto secretos escondido esconde huevos pascua easter eggs trucos pista pistas pergamino tesoro ballena ovni trasno',
    gl: 'segredo segredos agochado agocha ovos pascua easter eggs trucos pista pistas pergameo tesouro balea ovni trasno',
    en: 'secret secrets hidden hides easter eggs tricks clue clues parchment treasure whale ufo saucer goblin',
  },
  'privacy:nothing': {
    es: 'privacidad cookies rastreo seguimiento anuncios analítica usa web',
    gl: 'privacidade cookies rastrexo seguimento anuncios analítica usa web',
    en: 'privacy cookies tracking ads analytics use site',
  },
  'privacy:device': {
    es: 'privacidad datos navegador almacenamiento preferencias',
    gl: 'privacidade datos navegador almacenamento preferencias',
    en: 'privacy data browser storage preferences',
  },
  'privacy:jen': {
    es: 'privacidad datos guarda guardas escribo conversación preguntas quién lee',
    gl: 'privacidade datos garda gardas escribo conversa preguntas quen le',
    en: 'privacy data kept keep store write conversation questions who reads',
  },
  'privacy:limits': {
    es: 'privacidad IP dirección límite cuántas preguntas',
    gl: 'privacidade IP enderezo límite cantas preguntas',
    en: 'privacy IP address limit how many questions',
  },
};
