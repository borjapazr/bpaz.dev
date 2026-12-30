import type { PrivacyText } from './privacy-text.ts';

export const privacy: PrivacyText = {
  title: 'Privacidade',
  lead: 'Esta web non te segue. Conto visitas, non persoas, e aquí tes todo o que pasa cos teus datos, que é pouco, contado sen letra pequena.',
  sections: {
    nothing: {
      title: 'O que non hai',
      text: [
        'Nin cookies, nin publicidade, nin botóns de redes que te vixíen, nin ventás pedíndoche permiso, porque non hai nada para o que pedilo. Tampouco hai rexistro: non podes darme o teu correo nin aínda que queiras.',
        'As letras, os debuxos, os sons e o mapa saen deste mesmo servidor. O único que vén doutra casa é o contador de visitas, e telo xusto debaixo.',
      ],
    },
    visits: {
      title: 'Como conto as visitas',
      text: [
        'Quero saber se alguén le isto. Cóntao Cloudflare, que xa vai diante da web: que páxinas se abren, desde que país, con que tipo de aparello e desde que outra web se chega.',
        'Non usa cookies, non garda nada no teu navegador e non conserva o teu enderezo de internet. Eu vexo números, non a ti: sei que un artigo o abriron trinta veces, pero non quen. Se o teu bloqueador o corta, a web funciona igual e non se queixa.',
      ],
    },
    device: {
      title: 'O que queda no teu aparello',
      text: [
        'Seis notas, para non preguntarche o mesmo dúas veces: se prefires a web en claro ou en escuro, se o mapa soa ou está en silencio, se xa viches como se monta, se xa che ofrecín a visita guiada, o que vas descubrindo e se o mapa puido co teu aparello, para abrircho máis lixeiro. E dúas máis que duran o que a lapela: por onde ías en cada páxina e se o mapa estaba aberto.',
        'Gárdaas o teu navegador e a min non me chegan. Desaparecen cando borras os datos do sitio, e se non che deixa gardalas, non pasa nada: a web esquécese de ti e xa está.',
      ],
    },
    jen: {
      title: 'O que lle escribes a Jen',
      text: [
        'A túa pregunta, as últimas da conversa e a páxina na que estás viaxan ao servidor para poder contestarche. Aquí non se garda nada diso: a conversa vive na túa lapela e esquécese con ela.',
        'Cando Jen pensa cun modelo de intelixencia artificial, a túa pregunta pasa tamén pola empresa que o ofrece, que ten as súas propias normas. Non leva o teu nome nin o teu enderezo, só o que escribises. Así que non lle contes segredos, nin a ela nin a ningunha outra.',
        'As ordes sinxelas, como «lévame a Vigo» ou «pono de noite», enténdeas sen saír do teu navegador. Esas non viaxan a ningunha parte.',
      ],
    },
    agents: {
      title: 'Se vés co teu asistente',
      text: [
        'Pódese entrar aquí cun asistente propio, e as normas son as mesmas ca para unha persoa: o que pregunta non se garda, e conta para os mesmos límites.',
        'O que ese asistente faga despois co que leu xa non depende de min, senón de quen cho ofrece.',
      ],
    },
    limits: {
      title: 'Para que ninguén abuse',
      text: [
        'Jen contesta un número de preguntas ao día por persoa, e para contalas hai que saber se es ti outra vez. O teu enderezo de internet convértese nunha clave que cambia cada día e non se pode desfacer. Apúntanse a clave, a hora e o que custou contestarche, nunca o enderezo nin a pregunta, e ao día seguinte bórranse.',
        'Tamén se conta cantas veces chama cada un á porta nun minuto, para que ninguén a deixe bloqueada. Iso nin sequera se escribe: vive na memoria e esquécese ao acabar o minuto.',
      ],
    },
    network: {
      title: 'Por onde pasa',
      text: [
        'Para traerche unha páxina alguén ten que saber a onde mandala. Aquí son dous: Cloudflare, que vai diante e frea os ataques, e o servidor onde vive a web, que non apunta quen entra.',
        'Todo vai cifrado polo camiño. E se algo falla, o servidor escribe que fallou, non a quen lle pasou.',
        'O tempo que vai no mapa pregúntallo o servidor a Open-Meteo unhas poucas veces ao día, e a resposta vale para todos. Nesa pregunta só vai onde está Santiago: nin sequera se sabe se viñeches.',
      ],
    },
    links: {
      title: 'Cando saes de aquí',
      text: [
        'Os artigos enlazan a moitas páxinas doutros. Ao premer vaste á súa casa, coas súas normas, e eu non levo nada por iso: ningunha ligazón é publicidade.',
        'Se abres as miñas redes, serán elas as que saiban que fuches. Por iso aquí só hai ligazóns, e non os seus botóns.',
      ],
    },
    rights: {
      title: 'Os teus dereitos',
      text: [
        'A lei déixache preguntar que se sabe de ti, corrixilo, borralo ou levalo. Aquí hai pouco co que exercelo, porque non gardo nada co teu nome, e esa era a idea.',
        'O que hai bórrase só: os contadores, ao día seguinte; a conversa, ao pechar a lapela; e as notas do teu navegador, cando ti queiras.',
      ],
    },
    contact: {
      title: 'Quen responde',
      text: [
        'Eu, Borja Paz Rodríguez. Se che queda unha dúbida, pregúntame por LinkedIn, GitHub ou X. E se a miña resposta non te convence, está a Axencia Española de Protección de Datos.',
        'Todo o que liches pódese comprobar: o código está aberto. Se un día cambia algo do que pasa cos teus datos, cambia esta páxina no mesmo momento, e queda escrito que se cambiou e cando.',
      ],
    },
  },
};
