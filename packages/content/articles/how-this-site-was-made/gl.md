---
title: Quería un blog e saíume Galicia
summary: Dezanove bosquexos, un país en miniatura escrito en Python, unha pega que contesta e un tráiler. Como se fixo esta web, con que, e o que saíu mal polo camiño.
published: 2026-12-28
topic: web
emblem: windows
---

Eu quería un blog. Dos normais, cos seus artigos e o seu fondo branco.

O primeiro bosquexo foi un faro que ía iluminando os textos na escuridade. Gustoume, e cometín o erro de preguntar que había arredor. Desa pregunta saíron un mar, unha costa, unha catedral, unha señora que vende grelos e, uns días máis tarde, un hórreo que se ergue e camiña.

Esta é a historia de como se fixo, coas ferramentas, as contas e os fallos. :light[Os fallos son o mellor.]

<figure><img src="/articles/how-this-site-was-made/home.avif" alt="O plano da portada, cun círculo de luz no que se ve o faro e a costa a toda cor" width="1400" height="875" loading="lazy" decoding="async"><figcaption>A portada. As liñas son o mapa debuxado e, onde cae a luz do faro, o mapa de verdade.</figcaption></figure>

## Dúas webs nunha

A decisión que o ordenou todo chegou no sexto bosquexo: aquí hai dúas webs. Unha é normal, ábrese ao momento e lese ata sen JavaScript. A outra é o mapa, e non se pon en marcha ata que entras. Mentres les isto, se a túa rede vai sobrada, as súas primeiras pezas van chegando por detrás e sen facer ruído. Hai unha proba automática que vixía que non molesten.

Dentro do mapa manda outra norma, aínda máis antiga: a terra conta quen son e o mar, o que escribo. Cada baliza que aboia a carón do faro é un artigo. Este tamén ten a súa.

## Tirar dezanove webs ao lixo

Antes de escribir a primeira liña houbo dezanove versións de proba, feitas á présa e pensadas para tirar. Eu contaba o que quería, moitas veces de viva voz. **[Claude](https://claude.com/product/overview)** convertíao nunha páxina que se podía abrir e tocar. Eu mirábaa e dicía que estaba mal.

Saíron :circle[188 comentarios], cada un co seu número. Moitos son hoxe requisitos do proxecto.

Daqueles días quedaron tres costumes:

- **Discutir sobre algo que se move.** «Que a cámara vaia máis suave» non significa nada ata que hai unha cámara.
- **Apuntar tamén o que gusta.** Hai unha lista do que non se toca: as letras do monte, a luz da portada, a cadela. Salvou máis cousas ca ningunha proba.
- **Comparar sempre coa versión de antes.** Mellorar unha cousa e estragar dúas sen decatarse é facilísimo.

## Entón, fíxoa unha IA?

O código escríbeo un axente, **[Claude Code](https://code.claude.com/docs/es/overview)**, e unha boa parte dos textos tamén nace aí e corríxese despois. A idea, as decisións e as teimas son miñas. Sería raro contar como se fixo isto e calar esa parte.

Traballar así cambia de sitio o esforzo. Escribir código sae case de balde. O caro é :light[saber que queres], explicalo sen deixar ocos e comprobar que che dan o que pediches. Aseméllase bastante a levar un equipo, coa diferenza de que este compañeiro empeza cada mañá sen lembrar nada.

Por iso o repositorio está cheo de cousas que non son código:

- **Un [`AGENTS.md`](https://agents.md)** dunha páxina, coas ordes, onde vai cada cousa e o que non se fai nunca.
- **Case trinta decisións de arquitectura**, cos seus motivos e co que se descartou.
- **Un caderno de leccións.** Cada erro que ensina algo apúntase no mesmo cambio que o arranxa. Pasa das catrocentas, e é do primeiro que le o axente ao chegar.
- **Cambios pequenos.** Máis de cen, un detrás doutro, cada un coa súa explicación.

E como quen escribe é unha máquina, vixíana outras. Hai máis de mil probas. Hai regras de formato, de tipos e de fronteiras entre módulos. Hai un garda que busca datos privados antes de cada cambio, porque o repositorio é público. Ao final, un navegador de verdade percorre a web coma se fose unha visita: en sete navegadores e aparellos distintos, e tamén con mala cobertura.

:::figures

- **19** bosquexos para tirar
- **188** comentarios, cada un co seu número
- **+1.000** probas automáticas
- **7** navegadores e aparellos

:::

## O repositorio por dentro

É un monorepo, con [pnpm](https://pnpm.io/es) e [Turborepo](https://turborepo.dev/docs):

```text title="bpaz.dev"
apps/
  web/          a web e o mapa: TanStack Start, React
  assistant/    Jen: Mastra e Hono
packages/
  contracts/    linguas, sitios e accións de todos
  content/      os textos, os artigos e o buscador
  map-data/     onde está cada sitio e como se mira
art/            as pezas do mapa, para Blender
tools/          a rodaxe, os sons e as pezas
infra/          Docker e Caddy
docs/           produto, deseño, arquitectura e leccións
```

Os cartafoles chámanse como o que pode facer unha visita: `home`, `writing`, `world`, `assistant`. Todo o dunha cousa vive xunto, e ningunha pode importar outra. Se alguén salta o valado, a comprobación falla e non se discute máis.

Hai unha idea que sostén o resto: cada acción defínese :light[unha soa vez]. Ir a un sitio, abrir un artigo ou poñer o mapa de noite é a mesma peza para un botón, para un enderezo, para a asistente e para o axente que teñas ti no teu navegador.

| Para que                | Con que                                                                                                                                                                                                                                 |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A web                   | [TanStack Start](https://tanstack.com/start/latest/docs/framework/react/overview), [React 19](https://es.react.dev), [TypeScript](https://www.typescriptlang.org/docs/) e [Vite](https://es.vite.dev/guide/)                            |
| O mapa                  | [Three.js](https://threejs.org/docs/), con sombreadores propios                                                                                                                                                                         |
| As pezas e a luz        | [Blender](https://docs.blender.org/api/current/), manexado con [Python](https://docs.python.org/es/3/)                                                                                                                                  |
| Jen                     | [Mastra](https://mastra.ai/docs), sobre un servidor de [Hono](https://hono.dev/docs) e [SQLite](https://sqlite.org/docs.html)                                                                                                           |
| O son e a música        | [ElevenLabs](https://elevenlabs.io/docs)                                                                                                                                                                                                |
| O tráiler               | Un plató propio, [Bloodshot](https://github.com/anomalyco/bloodshot) e [FFmpeg](https://ffmpeg.org/documentation.html)                                                                                                                  |
| As probas               | [Vitest](https://vitest.dev/guide/) e [Playwright](https://playwright.dev/docs/intro)                                                                                                                                                   |
| A orde                  | [Oxlint](https://oxc.rs/docs/guide/usage/linter), [Oxfmt](https://oxc.rs/docs/guide/usage/formatter), [lefthook](https://lefthook.dev), [knip](https://knip.dev) e [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) |
| Que todos teñan o mesmo | [mise](https://mise.jdx.dev) e [pnpm](https://pnpm.io/es)                                                                                                                                                                               |
| Publicala               | [Docker](https://docs.docker.com), [Caddy](https://caddyserver.com/docs/), [GitHub Actions](https://docs.github.com/es/actions) e [semantic-release](https://semantic-release.org)                                                      |

:::note

**Dúas teimas que recomendo.** Todas as ferramentas saen dun só ficheiro, así que un ordenador novo está listo cunha orde. E ningunha versión se instala ata que leva sete días publicada: en maio de 2026 alguén coou código malicioso en 42 paquetes de TanStack, e retiráronse en cuestión de horas. Chegar unha semana tarde, ás veces, é a mellor defensa.

:::

## Un país escrito en Python

A costa, os ríos, o relevo e as estradas saen de [OpenStreetMap](https://www.openstreetmap.org/about) e [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). As distancias fan trampa para que caiba todo. Os rumbos, non.

O ceo tampouco é de mentira. A hora é a de Galicia e o tempo, o que vai en Santiago, hora a hora, segundo [Open-Meteo](https://open-meteo.com/). Se alí chove, aquí móllanse as vacas.

Ninguén modelou nada co rato. Cada peza é un programa: o peirao, a cova, a catedral ou Copita, que é unha cadela. Escríbense en [Python](https://docs.python.org/es/3/) e [Blender](https://docs.blender.org/api/current/) constrúeas, así que [Git](https://git-scm.com/doc) ensina que cambiou nunha pedra igual que o ensina nunha función.

Blender tamén fai unha conta longuísima: canto ceo ve cada recuncho do mapa. Ese dato viaxa gardado en cada punto, e o teu ordenador só ten que multiplicar. É o truco de case todo o demais: **facer antes, e unha soa vez, o que non depende de quen mira**. Nos bosquexos, un fotograma de noite pasou de 27 milisegundos a :circle[4,2] ao refacelo con esa idea.

<figure><img src="/articles/how-this-site-was-made/night.avif" alt="Santiago de noite, coa catedral iluminada, a praza e un edificio con letras verdes" width="1400" height="788" loading="lazy" decoding="async"><figcaption>De noite, cada farol e cada ventá alumean o que teñen diante. Calcúlase unha vez e cabe nunha imaxe de 15 KB.</figcaption></figure>

O plano da portada sae do mesmo sitio. Son miles de trazos sacados das arestas do propio mapa, vistas desde a mesma cámara. Por iso, cando pasa a luz do faro, a cor cae xusto enriba das liñas.

## Unha pega que ensina as súas fontes

As pegas gardan o que brilla. Jen garda o que escribín, e pódesllo preguntar.

Por dentro é unha axente feita con [Mastra](https://mastra.ai/docs). Ten unha norma que non se lle pide por favor, porque un modelo pode non facer caso: se non nomea unha fonte que de verdade lle desen, o código non deixa saír a súa resposta. E se non hai modelo, ou se acaba o orzamento do día, segue atopando cousas cun buscador dos de toda a vida.

Tamén ten mans. Dislle «lévame a Santiago e ponlle a noite» e move o mapa. Pídeslle unha pista e ensínache onde mirar.

## Escribir para quen non ten ollos

Nesta web entran persoas, buscadores e, cada vez máis, axentes que len en nome de alguén. Aos tres válelles o mesmo: que cada páxina diga que é.

Cada unha ten o seu título, a súa descrición, a súa imaxe para compartir e os seus datos ordenados segundo [schema.org](https://schema.org), nas tres linguas e ligadas entre si. Todas están escritas de antemán, así que chegan enteiras. E se a un enderezo lle engades `.md`, recíbelo en texto limpo, sen debuxos.

Para os axentes hai unha porta máis, **[WebMCP](https://webmachinelearning.github.io/webmcp/)**. É unha proposta recente para que unha páxina lle diga ao navegador que sabe facer. Se o teu a entende, o teu asistente pode buscar aquí, abrir un artigo ou pasear polo mapa sen ir adiviñando onde está cada botón. Son as mesmas accións que usa Jen, e as mesmas que usas ti co rato.

E se o teu non vive nun navegador, pode preguntarlle a Jen directamente. Entende os idiomas nos que xa falan as máquinas: [MCP](https://modelcontextprotocol.io) para prestarlle as súas ferramentas a outro asistente, [A2A](https://a2a-protocol.org) para conversar de axente a axente e [AG-UI](https://docs.ag-ui.com) para contestar palabra a palabra nunha pantalla. O que debuxa, como unha lista de sitios ou a miña traxectoria, descríbeo con [A2UI](https://a2ui.org), e cada pantalla píntao á súa maneira.

## O tráiler

Co mapa case rematado, tocaba ensinalo. Coma os videoxogos grandes: un silencio, un golpe e un corte en cada compás.

<figure><a href="/gl/making"><img src="/articles/how-this-site-was-made/trailer.avif" alt="Catro amigos cruzan en bici por diante da lúa chea, cunha pega voando diante" width="1400" height="788" loading="lazy" decoding="async"></a><figcaption>Un fotograma do tráiler. Está enteiro na páxina que conta como está feita a web.</figcaption></figure>

Está rodado na propia web. Un programa fai de plató: para o reloxo da páxina, coloca unha cámara coa súa lente e o seu pulso, e saca os fotogramas dun en un. Cada un mestura doce instantes, para que o movemento se vexa coma no cine. O guión é un ficheiro de [TypeScript](https://www.typescriptlang.org/docs/) con trinta planos, e móntao **[Bloodshot](https://github.com/anomalyco/bloodshot)**, un estudio de vídeo que se manexa con código.

A música compúxoa un modelo de [ElevenLabs](https://elevenlabs.io/docs) a partir dunha partitura escrita con palabras: aquí soa ao lonxe, aquí entran todos, aquí que respire. A primeira vez tocou vinte e dous segundos, e un programa repetíaos ata chegar ao minuto. Ía a tempo, e soaba a máquina. Así que a segunda vez escoitou eses vinte e dous segundos e tocou a peza enteira, parte por parte e con toda a banda. Agora o programa colócaa, por compases enteiros, para que cada golpe caia no seu plano, e ponlle debaixo un baixo que galopa: o da banda tocaba demasiado formal.

Os sons do mapa veñen da mesma casa: o mar, as gaivotas, a gaita e a soldadura. Están pedidos un a un, coa súa duración e o seu volume. Cada escena agochada ten ademais a súa propia melodía, pedida por compases para que os seus golpes caian no que se ve: o hórreo pon unha pata en cada pulso.

E mirar a web fotograma a fotograma serviu para algo máis ca presumir. Ao rodar a portada apareceu un pestanexo dunha soa imaxe que levaba días aí: o debuxo borrábase e volvíase pintar cada vez que cambiaba a altura da páxina. A simple vista era unha molestia sen nome. Na película era un fotograma en branco.

## Que caiba nun móbil

Un portátil pode con case todo. Un móbil ten batería, quéntase e, se unha páxina lle pide de máis, péchaa sen dar explicacións. Aquí vive un país enteiro, e ao principio non cabía.

**O primeiro foi deixar de adiviñar.** O mapa ía a tiróns e botámoslles a culpa aos píxeles. Debuxado coa décima parte, tardaba exactamente o mesmo. O problema eran os triángulos: dous millóns en cada imaxe, case todos máis pequenos ca un punto. Había árbores con todas as súas follas que, desde onde se miraban, medían dez píxeles. Agora cada vila ten dúas versións, unha de lonxe e outra de preto, e cada árbore escolle a súa. Quedan menos de :circle[setecentos mil] e a imaxe é a mesma.

**O segundo, a memoria.** No meu iPhone o mapa púñase negro, logo quedaba quieto e logo non estaba. Un iPhone debuxa cada páxina nun proceso á parte, e péchao cando ocupa de máis. Pesado co motor de Safari, o noso pasaba dos dous xigas á cuarta visita. Dentro había de todo:

- **A mesma foto en tres sitios.** Na gráfica, aberta en memoria e repetida nas luces da noite, que se cargaban ao mediodía.
- **Un lenzo novo en cada visita.** Ao saír devolvíase todo, e aínda así quedaban cincuenta megas: Safari non recolle mentres algo se move na páxina, e aquí sempre se move algo. Agora hai un lenzo para todas as visitas, e a sexta pesa coma a primeira.
- **Un debuxo que se fotocopiaba.** Se baixabas pola portada mentres se debuxaba, facía 165 copias de si mesmo en tres segundos.
- **Unha pega carísima.** A Jen cambiáballe a cor do ollo moi aos poucos, e por ese detalle o móbil debuxábaa enteira sesenta veces por segundo, en todas as páxinas. Agora está feita de recortables, e o que se move é o papel.

:::figures

- **2,2 GB** o máximo que chegou a ocupar
- **0,6 GB** o máximo agora
- **−66 %** de triángulos en cada imaxe

:::

Tamén houbo que renunciar a algo. Nun ordenador, a primeira vez que entras, cinco axentes montan Galicia peza a peza diante de ti. Nun móbil eran doce segundos de espera e cento cincuenta megas máis, xusto na visita na que menos sitio hai. Agora aí éntrase directo á praza de Frades, e eu saúdote.

E como un móbil non promete nada, hai un plan para o día que falle. Se o sistema lle quita a gráfica ao mapa, o mapa volve só nun par de segundos, ao mesmo sitio e con menos equipaxe.

Por que tanto traballo por algo que ninguén vai ver? Xusto por iso. :light[Cando unha web vai fina, ninguén se acorda da web.] Acórdase do hórreo.

## O que saíu mal

Unha selección. O caderno enteiro está no repositorio.

- **O campus de Inditex estivo xirado noventa graos** durante varias versións. Ninguén o viu ata poñelo a carón do plano de verdade.
- **O servidor non usaba as páxinas que tiña preparadas.** Eran setenta e cinco, feitas con todo o coidado. Volvíaas debuxar en cada visita, e desde fóra parecía que todo ía ben.
- **Copita correu un día enteiro coas patas descolocadas.** Ía demasiado á présa para que alguén o notase.
- **O Nautilus non saía case nunca.** Compartía ruta cun pesqueiro, e unha simulación dixo que atopaba oco o 4 % do tempo.
- **Unha proba non probaba nada.** Vixiaba as fronteiras entre módulos e saía sempre en verde, porque o que buscaba non existía. Desde entón, cada vixiante novo ten que morder unha vez antes de que alguén se fíe del.
- **Un coche aparcou debaixo dunha vaca.** Os coches freaban diante do rabaño, pero só coñecían a do medio. Viuse no tráiler, e agora coñecen as tres.
- **Co navegador máis novo, a web saía en branco.** Pediámoslle algo que os papeis dicían que tiña, e non o tiña. As probas usaban outra versión. Agora tamén pasan polo navegador que ten todo o mundo.
- **Os paxaros non marchaban nunca.** Cada son do mapa, unha vez aberto, ocupa once megas, e ninguén os pechaba. Quen o paseaba enteiro acababa con catrocentos megas de gaivotas, campás e coches que xa non oía.

<figure><img src="/articles/how-this-site-was-made/octopus.avif" alt="Un polbo xigante vermello sae do mar diante do faro" width="1400" height="788" loading="lazy" decoding="async"><figcaption>Un dos segredos do mapa. Se o mar ferve diante do faro, non é a auga.</figcaption></figure>

## O que levo comigo

**Decidir que non se fai segue sendo a metade do traballo.** Que o código saia barato empeórao: todo parece posible, e case todo sobra.

**Un límite que comproba unha máquina vale máis ca dez promesas.** O peso da web, os valados entre módulos e as fontes de Jen teñen cadansúa proba.

**O que non está escrito pérdese.** Un axente empeza cada día de cero e só sabe o que o repositorio lle conta. Coas persoas pasa algo parecido, só que se nota máis tarde.

O código está en [GitHub](https://github.com/borjapazr/bpaz.dev), coas súas decisións e os seus erros. E a señora dos grelos, no [mapa](/gl/world). Son :circle[dous euros].
