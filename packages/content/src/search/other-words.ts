import type { Localised } from '@bpaz/contracts';

/** Words people use to ask for something when its own text says it in another way. */
export const otherWords: Readonly<Record<string, Localised<string>>> = {
  'place:harbour': {
    es: 'contacto contactar escribir escribirle correo email mensaje',
    gl: 'contacto contactar escribir escribirlle correo email mensaxe',
    en: 'contact write reach email message',
  },
  'place:stones': {
    es: 'contacto redes sociales GitHub LinkedIn perfil',
    gl: 'contacto redes sociais GitHub LinkedIn perfil',
    en: 'contact social networks GitHub LinkedIn profile',
  },
  'place:frades': {
    es: 'Borja nació origen natural pueblo aldea',
    gl: 'Borja naceu orixe natural aldea',
    en: 'Borja born origin hometown village',
  },
  'stage:Inditex': {
    es: 'trabaja trabajar trabajo ahora hoy actualmente empresa puesto',
    gl: 'traballa traballar traballo agora hoxe actualmente empresa posto',
    en: 'works working job now today currently company position',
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
    es: 'tecnologías lenguajes programación programa herramientas stack frameworks usa sabe',
    gl: 'tecnoloxías linguaxes programación programa ferramentas stack frameworks usa sabe',
    en: 'technologies languages programming programs tools stack frameworks uses knows',
  },
  'making:website': {
    es: 'web sitio página tecnología construida programada hecha',
    gl: 'web sitio páxina tecnoloxía construída programada feita',
    en: 'web site page technology stack built made',
  },
  'making:models': {
    es: 'modelos modelado 3D perro Copita quién hizo',
    gl: 'modelos modelado 3D can Copita quen fixo',
    en: 'models modelled 3D dog Copita who made',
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
