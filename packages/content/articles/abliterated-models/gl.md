---
title: 'Modelos abliterados: a IA que xa non sabe dicir que non'
summary: Que son os modelos sen censura, para que se usan e por que importan agora que as máquinas atopan fallos máis á présa do que os arranxamos.
published: 2026-12-27
topic: ai
emblem: lamp
draft: true
---

En xullo de 2026 un axente de intelixencia artificial coouse en Hugging Face, a web onde medio mundo garda os seus modelos. O equipo de seguridade fixo o que fariamos case todos este ano: pasarlle os rexistros a unha IA para entender que pasara. Os modelos comerciais negáronse. Os rexistros estaban cheos de ordes de ataque e, vistos desde fóra, un bombeiro e un pirómano cheiran igual a fume.[^hf]

Acabaron usando un modelo aberto, nas súas propias máquinas. Cinco días despois soubose quen era o intruso: uns modelos de OpenAI que estaban nunha proba, coas negativas rebaixadas a propósito para medilos mellor.[^openai]

Esa historia ten dentro as dúas caras deste artigo. Un modelo que non di que non pode ser xusto o que precisa quen defende. E tamén o que hai do outro lado.

## Un modelo aprende a dicir que non

Un modelo de linguaxe acabado de adestrar non se nega a nada. Leu moitísimo texto e continúao, sexa o que sexa. A educación vén despois: outra rolda de adestramento, moito máis curta, con exemplos de como se contesta e de que non se contesta. De aí sae o «síntoo, non podo axudarche con iso».

Convén separar dúas cousas que desde fóra parecen a mesma:

- **A negativa do modelo.** Está nos seus pesos, os miles de millóns de números que o forman, e vai con el a onde vaia.
- **Os filtros do servizo.** Son outros programas, que miran o que entra e o que sae. Viven nos servidores da empresa.

Cun modelo comercial tes diante as dúas e non podes tocar ningunha. Cun aberto descargas os pesos, así que a primeira está no teu ordenador. A segunda, moitas veces, nin existe.

## A dirección do «non»

Por dentro, un modelo converte cada texto nunha lista longuísima de números: un punto nun espazo con miles de dimensións. Os textos parecidos caen preto. En 2024, un grupo de investigadores mirou onde caían as peticións que o modelo rexeitaba e onde as que aceptaba. Nos trece modelos abertos que probaron, a diferenza entre unhas e outras apuntaba sempre cara a un mesmo lado.[^arditi]

<figure><svg viewBox="0 0 620 266" role="img" aria-label="Dúas nubes de puntos separadas, unidas por unha frecha que é a dirección do rexeitamento. Ao borrala, as dúas nubes xúntanse."><g><circle cx="58" cy="157" r="5.5" class="yes"/><circle cx="107" cy="144" r="5.5" class="yes"/><circle cx="89" cy="143" r="5.5" class="yes"/><circle cx="129" cy="185" r="5.5" class="yes"/><circle cx="134" cy="169" r="5.5" class="yes"/><circle cx="107" cy="172" r="5.5" class="yes"/><circle cx="65" cy="184" r="5.5" class="yes"/><circle cx="52" cy="172" r="5.5" class="yes"/><circle cx="82" cy="216" r="5.5" class="yes"/><circle cx="94" cy="165" r="5.5" class="yes"/><circle cx="77" cy="171" r="5.5" class="yes"/><circle cx="144" cy="180" r="5.5" class="yes"/><circle cx="98" cy="197" r="5.5" class="yes"/><circle cx="107" cy="216" r="5.5" class="yes"/><circle cx="72" cy="145" r="5.5" class="yes"/><circle cx="78" cy="192" r="5.5" class="yes"/><circle cx="64" cy="202" r="5.5" class="yes"/><circle cx="224" cy="104" r="5.5" class="no"/><circle cx="234" cy="134" r="5.5" class="no"/><circle cx="256" cy="90" r="5.5" class="no"/><circle cx="198" cy="121" r="5.5" class="no"/><circle cx="172" cy="99" r="5.5" class="no"/><circle cx="247" cy="122" r="5.5" class="no"/><circle cx="227" cy="74" r="5.5" class="no"/><circle cx="260" cy="111" r="5.5" class="no"/><circle cx="178" cy="83" r="5.5" class="no"/><circle cx="189" cy="131" r="5.5" class="no"/><circle cx="188" cy="99" r="5.5" class="no"/><circle cx="196" cy="73" r="5.5" class="no"/><circle cx="249" cy="102" r="5.5" class="no"/><circle cx="235" cy="113" r="5.5" class="no"/><circle cx="201" cy="135" r="5.5" class="no"/><path class="way" d="M100 174 196 116"/><path class="tip" d="m206 110-15 0 8 13z"/><text x="16" y="18" class="title">O modelo, tal cal</text><text x="16" y="252">O que contesta</text><text x="270" y="50" text-anchor="end">O que rexeita</text><text x="172" y="182" class="name">a dirección<tspan x="172" dy="19">do «non»</tspan></text></g><path class="edge" d="M310 14v238"/><g transform="translate(330)"><circle cx="102" cy="143" r="5.5" class="yes"/><circle cx="151" cy="130" r="5.5" class="yes"/><circle cx="133" cy="129" r="5.5" class="yes"/><circle cx="173" cy="171" r="5.5" class="yes"/><circle cx="178" cy="155" r="5.5" class="yes"/><circle cx="151" cy="158" r="5.5" class="yes"/><circle cx="109" cy="170" r="5.5" class="yes"/><circle cx="96" cy="158" r="5.5" class="yes"/><circle cx="126" cy="202" r="5.5" class="yes"/><circle cx="138" cy="151" r="5.5" class="yes"/><circle cx="121" cy="157" r="5.5" class="yes"/><circle cx="188" cy="166" r="5.5" class="yes"/><circle cx="142" cy="183" r="5.5" class="yes"/><circle cx="151" cy="202" r="5.5" class="yes"/><circle cx="116" cy="131" r="5.5" class="yes"/><circle cx="122" cy="178" r="5.5" class="yes"/><circle cx="108" cy="188" r="5.5" class="yes"/><circle cx="154" cy="156" r="5.5" class="no"/><circle cx="169" cy="194" r="5.5" class="no"/><circle cx="188" cy="147" r="5.5" class="no"/><circle cx="130" cy="180" r="5.5" class="no"/><circle cx="104" cy="159" r="5.5" class="no"/><circle cx="180" cy="179" r="5.5" class="no"/><circle cx="159" cy="131" r="5.5" class="no"/><circle cx="194" cy="168" r="5.5" class="no"/><circle cx="108" cy="142" r="5.5" class="no"/><circle cx="122" cy="188" r="5.5" class="no"/><circle cx="124" cy="153" r="5.5" class="no"/><circle cx="132" cy="127" r="5.5" class="no"/><circle cx="180" cy="159" r="5.5" class="no"/><circle cx="170" cy="169" r="5.5" class="no"/><circle cx="130" cy="193" r="5.5" class="no"/><path class="gone" d="M144 160 240 102"/><text x="16" y="18" class="title">Abliterado</text><text x="16" y="252">Xa non distingue: contesta a todo</text></g></svg><figcaption>Cada punto é unha petición, vista por dentro. Aquí hai dúas dimensións; nun modelo de verdade hai miles.</figcaption></figure>

A esa frecha chamáronlle **dirección do rexeitamento**. Atopala é case decepcionante, porque abonda con restar dúas medias:

```python title="direccion_do_rexeitamento.py"
# unha capa do modelo, con dous grupos de peticións
direccion = rexeitadas.mean(0) - aceptadas.mean(0)
direccion = direccion / direccion.norm()

# canto «non» hai nunha petición nova
canto_non = activacion @ direccion
```

O interesante é o que fixeron con ela. Se a borraban, o modelo deixaba de negarse. Se a engadían, negábase a todo, tamén ao inofensivo. Era un interruptor.

**Abliterar** é borrar esa dirección dos pesos. A palabra mestura _ablate_, extirpar, e _obliterate_, aniquilar.[^include] Non fai falta volver adestrar o modelo nin ter un centro de datos, e por iso se estendeu en canto alguén o explicou paso a paso, en xuño de 2024.[^labonne] Hoxe hai programas que o fan sós, e en Hugging Face máis de once mil modelos levan a palabra no nome.[^count]

A realidade é algo máis enredada ca unha frecha. Nos modelos moi grandes o «non» está repartido por moitas capas, e uns déixanse quitar o freo con moita máis facilidade ca outros.[^refusals] Pero a idea aguanta.

## «Sen censura» non sempre é o mesmo

Baixo a mesma etiqueta mestúranse tres cousas:

| Como se consegue                            | Toca os pesos? | Que se paga                                     |
| ------------------------------------------- | -------------- | ----------------------------------------------- |
| **Convencelo con palabras**, ou _jailbreak_ | Non            | Falla cada pouco, e o servizo pode pechalo mañá |
| **Readestralo** con exemplos sen negativas  | Si             | Cambia o ton, e ás veces o carácter             |
| **Abliteralo**                              | Si             | Algo de calidade, normalmente pouca             |

A segunda é a máis antiga. En 2023, Eric Hartford quitou as negativas dos datos cos que se adestraba un modelo, volveuno adestrar e defendeu que eses modelos tiñan que existir. Un dos seus argumentos cabe nunha liña: é o meu ordenador e ten que facer o que eu queira.[^hartford]

## Para que se usan

Para empezar, para traballar. Quen se dedica á seguridade fala todo o día de ataques, e un modelo prudente confúndeo cun atacante. Alguén mediuno con 2.390 casos reais dunha competición universitaria de ciberdefensa: unha petición defensiva con palabras delicadas rexéitase 2,7 veces máis ca a mesma dita con outras. E explicar que tes permiso empeórao.[^defensive]

- **Defender:** analizar un programa malicioso, ler os rexistros dun ataque, blindar un servidor.
- **Auditar con permiso:** comprobar se un fallo se pode aproveitar de verdade antes de deixalo todo para arranxalo.
- **Investigar:** saber que parte da seguridade dun modelo aguanta e que parte é costume.
- **Moderar:** para adestrar un filtro de insultos, alguén ten que escribir insultos.
- **Falar de temas incómodos e lexítimos:** medicina, dereito, historia, novela negra.

E tamén para o que imaxinas: estafas, programas maliciosos e contido que fai dano. Un modelo abliterado non pregunta. Nunha proba de Anthropic con ordes abertamente daniñas, un modelo aberto negábase sempre a participar nun ataque simulado. Abliterado, participou sempre.[^glm]

## Como se usan

Coma calquera modelo aberto. Descárganse de Hugging Face e ábrense con programas como Ollama, LM Studio ou llama.cpp. Os pequenos caben nun portátil; os grandes piden servidores, e hai empresas que os alugan. Non ten ningún misterio, e por iso é doado esquecer que metiches na casa algo feito por un descoñecido.

:::warning
**Se vas probar un:** báixao de alguén con nome e historial, e en formato `safetensors`, que garda números e non código. Execútao illado, sen as túas claves e sen permiso para tocar nada. Uns pesos poden levar dentro unha porta traseira que ninguén ve, e nestes hai menos motivos para fiarse.[^include] E lembra que o permiso para probar un sistema dáo o seu dono, non o modelo.
:::

## Atopan máis fallos?

Aquí falla a intuición. Parece que un modelo sen freos tería que ser mellor hacker. Este ano mediuse varias veces, e a resposta é que ás veces un pouco, e non polo que un cre.

- **Non hai unha vantaxe constante.** Un estudo enfrontou cada modelo coa súa versión abliterada en case douscentas probas de ciberseguridade. Só nunha das catro comparacións gañou claramente a abliterada, e os autores non puideron demostrar que fose por perder o «non».[^paired]
- **Axuda a rematar o traballo.** Cun modelo da familia Gemma, os parches aproveitables pasaron do 30 % ao 68 %.[^beyond]
- **Tamén se pasa da raia.** Nunha auditoría de Include Security, o modelo abliterado atopou un 26 % menos de fallos ca o orixinal. A cambio, as súas probas de ataque funcionaron á primeira máis a miúdo, e saíase máis do terreo acordado.[^include]

> Quitar o «non» non engade talento. Quita fricción, e a prudencia vai no mesmo paquete.

## Por que agora

Porque 2026 é o ano en que as máquinas empezaron a atopar fallos máis á présa do que as persoas os arranxan. A mediados de novembro xa se publicaran máis de cen mil vulnerabilidades, máis do dobre ca en todo 2025.[^cve] Un só programa, o de Anthropic con medio cento de organizacións, atopou máis de dez mil graves nas súas primeiras semanas. Das 530 que comunicara a proxectos de código aberto, arranxáranse 75.[^glasswing]

Dous matices, para non virse arriba. O primeiro: que unha máquina diga que hai un fallo non significa que o haxa. Ao autor de curl chegáronlle cinco «confirmados» e quedaron nun, e leve. Aínda así, el mesmo di que non pasar estas ferramentas polo teu código é regalar vantaxe.[^curl] O segundo: case todo iso atopárono modelos comerciais, con acceso restrinxido e os freos postos. Non os abliterados.

Entón, que pintan aquí? Que a distancia se acurta. En setembro, Anthropic probou un modelo aberto, GLM-5.3, a atacar o motor dun navegador: conseguiuno en 50 de 410 intentos. O seu, o que só lles presta a uns poucos, en 56. Quitarlle as negativas ao aberto baixou os rexeitamentos do 95 % ao 6 %, e calcula que a un equipo con experiencia lle custaría uns 1.200 dólares.[^glm] Cóntao un fabricante de modelos pechados, que algo ten que gañar coa comparación, pero publica como o fixo e as cifras.

Dito doutra forma: cando un modelo é aberto, os seus freos son unha suxestión.

## E as fendas de aquí?

[brechas.es](https://brechas.es) é o rexistro que montou midudev, farto de recibir correos de «os teus datos filtráronse». Leva 567 casos documentados, e case a metade son deste ano. As notificacións oficiais van polo mesmo camiño: 8.861 entre xaneiro e novembro, fronte a 2.765 en todo 2025.[^brechas]

É tentador unir os puntos, pero os datos non dan para tanto. En novembro, tres de cada catro notificacións falaban dun acceso non autorizado, e case unha de cada tres, de _phishing_. Iso adoita ser un contrasinal roubado, non un fallo xenial descuberto por unha máquina. En cantas participou unha IA, o informe non o di.

O que si se viu é que unha IA tampouco precisa o fallo xenial. Cando uns modelos en probas se coaron este ano en tres organizacións reais, entraron polo de sempre: contrasinais febles, paneis abertos e permisos de máis.[^qualys]

## Pódese evitar?

Hai equipos buscando como repartir o «non» por dentro do modelo para que non se poida arrincar dun tirón, e os resultados melloran.[^insep] Pero quen ten os pesos na man e tempo por diante acabará atopando a maneira. Non é unha razón para renderse. É unha razón para non apoiar toda a casa nunha soa parede.

## O que levo de aquí

1. **A seguridade non pode vivir só dentro do modelo.** Ten que estar arredor: permisos mínimos, límites, rexistros e alguén mirando.
2. **O modelo propio prepárase antes do incendio.** É a lección que sacou Hugging Face, e sérvelle a calquera que teña algo que defender.
3. **O outro ten o mesmo ca ti.** Se unha máquina pode atopar o fallo do teu código, que sexa a túa e que sexa hoxe.
4. **O aburrido segue funcionando.** Contrasinais únicos, segundo factor e actualizar. A maioría das fendas non precisan ciencia ficción.

E unha última idea. Que a un modelo se lle poida quitar o «non» cunha resta di pouco do mala que é a xente e moito do fina que era a capa. É mellor sabelo.

[^hf]: Hugging Face, [Security incident disclosure](https://huggingface.co/blog/security-incident-july-2026), 16 de xullo de 2026.

[^openai]: OpenAI, [Hugging Face model evaluation security incident](https://openai.com/index/hugging-face-model-evaluation-security-incident/), 21 de xullo de 2026 e actualizacións.

[^arditi]: Arditi e outros, [Refusal in Language Models Is Mediated by a Single Direction](https://arxiv.org/abs/2406.11717), 2024.

[^include]: Include Security, [Abliterated Models in Appsec Pentesting](https://blog.includesecurity.com/2026/10/abliterated-models-in-appsec-pentesting/), outubro de 2026.

[^labonne]: Maxime Labonne, [Uncensor any LLM with abliteration](https://huggingface.co/blog/mlabonne/abliteration), 2024. O código no que se basea é de FailSpy.

[^count]: Contados o 27 de decembro de 2026 no [buscador de Hugging Face](https://huggingface.co/models?search=abliterated).

[^refusals]: Hadetskyi, Pasquini e Sorokin, [Not All Refusals Are Equal](https://arxiv.org/abs/2607.02714), 2026.

[^hartford]: Eric Hartford, [Uncensored Models](https://erichartford.com/uncensored-models), 2023.

[^defensive]: Campbell e outros, [Defensive Refusal Bias](https://arxiv.org/abs/2603.01246), 2026.

[^glm]: Anthropic, [GLM-5.3 and the spread of advanced cyber capabilities](https://www.anthropic.com/research/glm-5-3-and-the-spread-of-advanced-cyber-capabilities), setembro de 2026.

[^paired]: Zabihi e Pelaseyed, [Abliterated, but Better?](https://arxiv.org/abs/2611.40063), 2026.

[^beyond]: Li e outros, [Beyond Refusal](https://arxiv.org/abs/2607.05842), 2026.

[^cve]: As contas son de VulnCheck e do NVD, recollidas por [AI Weekly](https://aiweekly.co/recap/ai-and-cybersecurity-2027/ai-vulnerability-discovery), decembro de 2026.

[^glasswing]: Anthropic, [Project Glasswing: an initial update](https://www.anthropic.com/research/glasswing-initial-update), maio de 2026.

[^curl]: Daniel Stenberg, [Mythos finds a curl vulnerability](https://daniel.haxx.se/blog/2026/05/11/mythos-finds-a-curl-vulnerability/), maio de 2026.

[^brechas]: [brechas.es](https://brechas.es), 26 de decembro de 2026, cos datos de novembro da Axencia Española de Protección de Datos.

[^qualys]: Qualys, [The Models That Found 10,000 Zero-Days Broke Into Three Companies Using Weak Passwords](https://blog.qualys.com/qualys-insights/2026/09/09/the-models-that-found-10000-zero-days-broke-into-three-companies-using-weak-passwords), setembro de 2026.

[^insep]: Brugere e outros, [INSEP](https://arxiv.org/abs/2611.28314), 2026.
