import type { PrivacyText } from './privacy-text.ts';

export const privacy: PrivacyText = {
  title: 'Privacidade',
  lead: 'Esta web non te segue. Conto visitas, non persoas, e dígoche o pouco que pasa cos teus datos, sen letra pequena.',
  sections: {
    nothing: {
      title: 'O que non hai',
      text: 'Nin cookies, nin publicidade, nin botóns de redes que te vixíen. As letras, os debuxos e o mapa saen deste mesmo servidor. O único que vén doutra casa é o contador de visitas, e telo xusto debaixo.',
    },
    visits: {
      title: 'Como conto as visitas',
      text: 'Quero saber se alguén le isto. Cóntao Cloudflare, que xa vai diante da web: que páxinas se abren, desde que país, con que tipo de aparello e desde que outra web se chega. Non usa cookies, non garda nada no teu navegador e non conserva o teu enderezo de internet. Eu vexo números, non a ti. Se o teu bloqueador o corta, a web funciona igual.',
    },
    device: {
      title: 'O que queda no teu aparello',
      text: 'Cinco notas, para non preguntarche o mesmo dúas veces: se prefires a web en claro ou en escuro, se o mapa soa ou está en silencio, se xa viches como se monta o mapa, se xa che ofrecín a visita guiada e o que vas descubrindo. Gárdaas o teu navegador, a min non me chegan, e desaparecen cando borras os datos do sitio.',
    },
    jen: {
      title: 'O que lle escribes a Jen',
      text: 'A túa pregunta, as últimas da conversa e a páxina na que estás viaxan ao servidor para poder contestarche. Cando Jen pensa cun modelo de intelixencia artificial, tamén pasan pola empresa que o ofrece. Aquí non se garda nada: a conversa vive na túa lapela e esquécese con ela. Aínda así, non lle contes segredos.',
    },
    limits: {
      title: 'Para que ninguén abuse',
      text: 'Jen contesta un número de preguntas ao día por persoa, e para contalas hai que saber se es ti outra vez. O teu enderezo de internet convértese nunha clave que cambia cada día e non se pode desfacer. Apúntanse a clave e a hora, nunca o enderezo nin a pregunta, e ao día seguinte bórranse.',
    },
    network: {
      title: 'Por onde pasa',
      text: 'Para traerche unha páxina alguén ten que saber a onde mandala. Aquí son dous: Cloudflare, que vai diante e frea os ataques, e o servidor onde vive a web, que non apunta quen entra.',
    },
    contact: {
      title: 'Quen responde',
      text: 'Eu, Borja Paz Rodríguez. Como non gardo nada co teu nome, pouco teño que ensinarche ou borrarche, pero se che queda unha dúbida, pregúntame por LinkedIn, GitHub ou X. E se a miña resposta non te convence, está a Axencia Española de Protección de Datos.',
    },
  },
};
