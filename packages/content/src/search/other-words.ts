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
};
