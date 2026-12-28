import type { VisitTexts } from './visit-text.ts';

export const visit: VisitTexts['gl'] = {
  name: 'Visita guiada',
  invitation:
    'É a túa primeira vez aquí? Ensínocho: dezasete paradas, uns catro minutos, e podes baixar en calquera.',
  start: 'Comezar a visita',
  alone: 'Prefiro ir ao meu aire',
  again: (stops) => `Visita guiada, en ${stops} paradas`,
  chapters: {
    land: 'De aquí son',
    path: 'O meu camiño',
    words: 'O que escribo',
    wander: 'Para perderse',
  },
  where: (chapter, number, total) => `${chapter}, ${number} de ${total}`,
  goTo: (chapter) => `Ir a «${chapter}»`,
  stops: {
    frades:
      'Empezamos na casa. De aquí son: o da praza son eu, e a que corre arredor é Copita. Ás veces anda polo prado meu irmán Mauro, e entón hai partido. Reutilizar compoñentes inventouse no rural: busca a bañeira que lles dá de beber ás vacas.',
    farm: 'A granxa de meu pai. De día coida as vacas, e en canto pode ponse a soldar: agora anda cunha pega de ferro. Del aprendín que case todo ten amaño, e que o que non existe faise.',
    hairdressers:
      'A perruquería de miña nai, detrás da casa. Aquí aprendín a escoitar antes de contestar, que é medio traballo dun arquitecto.',
    house:
      'E a casa, coa palmeira. No banco de pedra adoita estar meu padriño facendo contas no seu caderno. Sempre lle saen, e sempre estivo aí.',
    horreo:
      'Un hórreo garda a colleita a salvo dos ratos. Este garda os meus proxectos de código aberto, e por iso escintila. O que máis xente levou é un modelo para empezar unha API.',
    ordes:
      'Aquí vivo agora. A praza do concello, a Alameda cos seus plátanos podados e murais polas paredes. Pasear por Ordes é facer scroll cos pés.',
    workshop:
      'Deste taller saen os axentes. O cable do tellado cruza medio mapa baixo terra e acaba no faro: cando lle preguntas algo a Jen, ves pasar os datos.',
    vigo: 'Aquí empeza o camiño. Estudei Teleco no campus, de 2011 a 2016, e no mesmo monte empecei a traballar, en Gradiant. O dinosauro do centro é un erro que a cidade decidiu quedar.',
    santiago:
      'De 2016 a 2026, Plexus, o edificio branco das letras verdes. Entrei de desenvolvedor e saín de arquitecto. A catedral non é miña, pero quedaba feo non poñela.',
    inditex:
      'E desde maio de 2026, Inditex: Software Architect e AI Builder. O campus está enteiro, edificio a edificio, como se ve desde o aire.',
    lighthouse:
      'O mar é o blog. Cada baliza é un artigo, e canto máis lonxe aboia, máis vello é. No faro vive Jen, unha pega que leu todo o que escribín: pregúntalle na barra de abaixo. Din os ingleses que unha pega trae pena e dúas, alegría. Eu quedo coa segunda parte.',
    harbour:
      'Se queres dicirme algo, amarra aquí. Na ficha están LinkedIn, GitHub e X. A lancha trae peixe e paquetes, todo coa súa versión.',
    hillfort:
      'Dous mil anos en produción e nin unha liña de documentación. De pedras antigas sei un pouco: con dous historiadores puxen en internet as inscricións romanas de Ourense.',
    furancho:
      'Cae a tarde, que é a hora do furancho: unha casa que vende o viño que lle sobra, con cinco tapas como moito. A carta deste é o que sei facer.',
    antenna:
      'De noite enténdese mellor. En 2016 un astrofísico inventou unha mensaxe extraterrestre e retou o mundo a descifrala. Fun o número 53 dos 66 que o conseguiron.',
    fiesta:
      'Non hai Galicia sen verbena. A orquestra chámase Latencia Cero e o seu escenario enteiro cabe nun camión. Preme o altofalante, a carón da lúa, e oirala.',
    coruna:
      'E faise de día ao pé da Torre de Hércules, o faro romano máis antigo que segue aceso. Case dous mil anos sen caer. Iso si que é alta dispoñibilidade.',
  },
  more: 'Ler a ficha enteira',
  leave: 'Deixar a visita',
  resume: 'Seguir coa visita',
  finish: 'Rematar',
  end: {
    title: 'E agora, ao teu aire',
    text: 'Quedan sitios sen ensinar e cousas que non saen en ningunha ficha: o mapa cambia coa hora, co tempo e co día do ano, e agocha máis segredos dos que vas atopar hoxe.',
    explore: 'Explorar o mapa',
  },
};
