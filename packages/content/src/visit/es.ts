import type { VisitTexts } from './visit-text.ts';

export const visit: VisitTexts['es'] = {
  name: 'Visita guiada',
  invitation:
    '¿Es tu primera vez aquí? Te lo enseño: diecisiete paradas, unos cuatro minutos, y te puedes bajar en cualquiera.',
  start: 'Empezar la visita',
  alone: 'Prefiero ir a mi aire',
  again: (stops) => `Visita guiada, en ${stops} paradas`,
  chapters: {
    land: 'De aquí soy',
    path: 'Mi camino',
    words: 'Lo que escribo',
    wander: 'Para perderse',
  },
  where: (chapter, number, total) => `${chapter}, ${number} de ${total}`,
  goTo: (chapter) => `Ir a «${chapter}»`,
  stops: {
    frades:
      'Empezamos en casa. De aquí soy: el de la plaza soy yo, y la que corre alrededor es Copita. A veces anda por el prado mi hermano Mauro, y entonces hay partido. Reutilizar componentes se inventó en el rural: busca la bañera que da de beber a las vacas.',
    farm: 'La granja de mi padre. De día cuida las vacas, y en cuanto puede se pone a soldar: ahora anda con una pega de hierro. De él aprendí que casi todo tiene arreglo, y que lo que no existe se hace.',
    hairdressers:
      'La peluquería de mi madre, detrás de casa. Aquí aprendí a escuchar antes de contestar, que es medio trabajo de un arquitecto.',
    house:
      'Y la casa, con la palmera. En el banco de piedra suele estar mi padrino haciendo cuentas en su cuaderno. Siempre le salen, y siempre ha estado ahí.',
    horreo:
      'Un hórreo guarda la cosecha a salvo de los ratones. Este guarda mis proyectos de código abierto, y por eso parpadea. El que más gente se ha llevado es una plantilla para empezar una API.',
    ordes:
      'Aquí vivo ahora. La plaza del ayuntamiento, la Alameda con sus plátanos podados y murales por las paredes. Pasear por Ordes es hacer scroll con los pies.',
    workshop:
      'De este taller salen los agentes. El cable del tejado cruza medio mapa bajo tierra y acaba en el faro: cuando le preguntas algo a Jen, ves pasar los datos.',
    vigo: 'Aquí empieza el camino. Estudié Teleco en el campus, de 2011 a 2016, y en el mismo monte empecé a trabajar, en Gradiant. El dinosaurio del centro es un error que la ciudad decidió quedarse.',
    santiago:
      'De 2016 a 2026, Plexus, el edificio blanco de las letras verdes. Entré de desarrollador y salí de arquitecto. La catedral no es mía, pero quedaba feo no ponerla.',
    inditex:
      'Y desde mayo de 2026, Inditex: Software Architect y AI Builder. El campus está entero, edificio a edificio, como se ve desde el aire.',
    lighthouse:
      'El mar es el blog. Cada baliza es un artículo, y cuanto más lejos flota, más antiguo es. En el faro vive Jen, una urraca que ha leído todo lo que he escrito: pregúntale en la barra de abajo. Dicen los ingleses que una urraca trae pena y dos, alegría. Yo me quedo con la segunda parte.',
    harbour:
      'Si quieres decirme algo, amarra aquí. En la ficha están LinkedIn, GitHub y X. La lancha trae pescado y paquetes, todo con su versión.',
    hillfort:
      'Dos mil años en producción y ni una línea de documentación. De piedras antiguas sé un poco: con dos historiadores puse en internet las inscripciones romanas de Ourense.',
    furancho:
      'Cae la tarde, que es la hora del furancho: una casa que vende el vino que le sobra, con cinco tapas como mucho. La carta de este es lo que sé hacer.',
    antenna:
      'De noche se entiende mejor. En 2016 un astrofísico se inventó un mensaje extraterrestre y retó al mundo a descifrarlo. Fui el número 53 de los 66 que lo consiguieron.',
    fiesta:
      'No hay Galicia sin verbena. La orquesta se llama Latencia Cero y su escenario entero cabe en un camión. Pulsa el altavoz, junto a la luna, y la oirás.',
    coruna:
      'Y se hace de día al pie de la Torre de Hércules, el faro romano más antiguo que sigue encendido. Casi dos mil años sin caerse. Eso sí que es alta disponibilidad.',
  },
  more: 'Leer la ficha entera',
  leave: 'Dejar la visita',
  resume: 'Seguir con la visita',
  finish: 'Terminar',
  end: {
    title: 'Y ahora, a tu aire',
    text: 'Quedan sitios sin enseñar y cosas que no salen en ninguna ficha: el mapa cambia con la hora, con el tiempo y con el día del año, y esconde más secretos de los que vas a encontrar hoy.',
    explore: 'Explorar el mapa',
  },
};
