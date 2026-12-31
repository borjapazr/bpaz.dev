---
title: Quería un blog y me salió Galicia
summary: Diecinueve bocetos, un país en miniatura escrito en Python, una urraca que contesta y un tráiler. Cómo se hizo esta web, con qué, y lo que salió mal por el camino.
published: 2026-12-28
topic: web
emblem: windows
---

Yo quería un blog. De los normales, con sus artículos y su fondo blanco.

El primer boceto fue un faro que iba iluminando los textos en la oscuridad. Me gustó, y cometí el error de preguntar qué había alrededor. De esa pregunta salieron un mar, una costa, una catedral, una señora que vende grelos y, unos días más tarde, un hórreo que se levanta y camina.

Esta es la historia de cómo se hizo, con las herramientas, las cuentas y los fallos. :light[Los fallos son lo mejor.]

<figure><img src="/articles/how-this-site-was-made/home.avif" alt="El plano de la portada, con un círculo de luz en el que se ve el faro y la costa a todo color" width="1400" height="875" loading="lazy" decoding="async"><figcaption>La portada. Las líneas son el mapa dibujado y, donde cae la luz del faro, el mapa de verdad.</figcaption></figure>

## Dos webs en una

La decisión que lo ordenó todo llegó en el sexto boceto: aquí hay dos webs. Una es normal, se abre al momento y se lee hasta sin JavaScript. La otra es el mapa, y no se pone en marcha hasta que entras. Mientras lees esto, si tu red va sobrada, sus primeras piezas van llegando por detrás y sin hacer ruido. Hay una prueba automática que vigila que no molesten.

Dentro del mapa manda otra norma, más antigua todavía: la tierra cuenta quién soy y el mar, lo que escribo. Cada baliza que flota junto al faro es un artículo. Este también tiene la suya.

## Tirar diecinueve webs a la basura

Antes de escribir la primera línea hubo diecinueve versiones de prueba, hechas deprisa y pensadas para tirar. Yo contaba lo que quería, muchas veces de viva voz. **[Claude](https://claude.com/product/overview)** lo convertía en una página que se podía abrir y tocar. Yo la miraba y decía qué estaba mal.

Salieron :circle[188 comentarios], cada uno con su número. Muchos son hoy requisitos del proyecto.

De aquellos días quedaron tres costumbres:

- **Discutir sobre algo que se mueve.** «Que la cámara vaya más suave» no significa nada hasta que hay una cámara.
- **Apuntar también lo que gusta.** Hay una lista de lo que no se toca: las letras del monte, la luz de la portada, la perra. Ha salvado más cosas que ninguna prueba.
- **Comparar siempre con la versión de antes.** Mejorar una cosa y estropear dos sin darse cuenta es facilísimo.

## ¿Entonces la hizo una IA?

El código lo escribe un agente, **[Claude Code](https://code.claude.com/docs/es/overview)**, y una buena parte de los textos también nace ahí y se corrige después. La idea, las decisiones y las manías son mías. Sería raro contar cómo se hizo esto y callarse esa parte.

Trabajar así cambia de sitio el esfuerzo. Escribir código sale casi gratis. Lo caro es :light[saber qué quieres], explicarlo sin dejar huecos y comprobar que te dan lo que pediste. Se parece bastante a llevar un equipo, con la diferencia de que este compañero empieza cada mañana sin recordar nada.

Por eso el repositorio está lleno de cosas que no son código:

- **Un [`AGENTS.md`](https://agents.md)** de una página, con las órdenes, dónde va cada cosa y lo que no se hace nunca.
- **Casi treinta decisiones de arquitectura**, con sus motivos y con lo que se descartó.
- **Un cuaderno de lecciones.** Cada error que enseña algo se apunta en el mismo cambio que lo arregla. Pasa de las cuatrocientas, y es de lo primero que lee el agente al llegar.
- **Cambios pequeños.** Más de cien, uno detrás de otro, cada uno con su explicación.

Y como quien escribe es una máquina, la vigilan otras. Hay más de mil pruebas. Hay reglas de formato, de tipos y de fronteras entre módulos. Hay un guardia que busca datos privados antes de cada cambio, porque el repositorio es público. Al final, un navegador de verdad recorre la web como si fuera una visita: en siete navegadores y aparatos distintos, y también con mala cobertura.

:::figures

- **19** bocetos para tirar
- **188** comentarios, cada uno con su número
- **+1.000** pruebas automáticas
- **7** navegadores y aparatos

:::

## El repositorio por dentro

Es un monorepo, con [pnpm](https://pnpm.io/es) y [Turborepo](https://turborepo.dev/docs):

```text title="bpaz.dev"
apps/
  web/          la web y el mapa: TanStack Start, React
  assistant/    Jen: Mastra y Hono
packages/
  contracts/    idiomas, sitios y acciones de todos
  content/      los textos, los artículos y el buscador
  map-data/     dónde está cada sitio y cómo se mira
art/            las piezas del mapa, para Blender
tools/          el rodaje, los sonidos y las piezas
infra/          Docker y Caddy
docs/           producto, diseño, arquitectura y lecciones
```

Las carpetas se llaman como lo que puede hacer una visita: `home`, `writing`, `world`, `assistant`. Todo lo de una cosa vive junto, y ninguna puede importar a otra. Si alguien salta la valla, la comprobación falla y no se discute más.

Hay una idea que sostiene el resto: cada acción se define :light[una sola vez]. Ir a un sitio, abrir un artículo o poner el mapa de noche es la misma pieza para un botón, para una dirección, para la asistente y para el agente que tengas tú en tu navegador.

| Para qué                  | Con qué                                                                                                                                                                                                                                 |
| ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| La web                    | [TanStack Start](https://tanstack.com/start/latest/docs/framework/react/overview), [React 19](https://es.react.dev), [TypeScript](https://www.typescriptlang.org/docs/) y [Vite](https://es.vite.dev/guide/)                            |
| El mapa                   | [Three.js](https://threejs.org/docs/), con sombreadores propios                                                                                                                                                                         |
| Las piezas y la luz       | [Blender](https://docs.blender.org/api/current/), manejado con [Python](https://docs.python.org/es/3/)                                                                                                                                  |
| Jen                       | [Mastra](https://mastra.ai/docs), sobre un servidor de [Hono](https://hono.dev/docs) y [SQLite](https://sqlite.org/docs.html)                                                                                                           |
| El sonido y la música     | [ElevenLabs](https://elevenlabs.io/docs)                                                                                                                                                                                                |
| El tráiler                | Un plató propio, [Bloodshot](https://github.com/anomalyco/bloodshot) y [FFmpeg](https://ffmpeg.org/documentation.html)                                                                                                                  |
| Las pruebas               | [Vitest](https://vitest.dev/guide/) y [Playwright](https://playwright.dev/docs/intro)                                                                                                                                                   |
| El orden                  | [Oxlint](https://oxc.rs/docs/guide/usage/linter), [Oxfmt](https://oxc.rs/docs/guide/usage/formatter), [lefthook](https://lefthook.dev), [knip](https://knip.dev) y [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) |
| Que todos tengan lo mismo | [mise](https://mise.jdx.dev) y [pnpm](https://pnpm.io/es)                                                                                                                                                                               |
| Publicarla                | [Docker](https://docs.docker.com), [Caddy](https://caddyserver.com/docs/), [GitHub Actions](https://docs.github.com/es/actions) y [semantic-release](https://semantic-release.org)                                                      |

:::note

**Dos manías que recomiendo.** Todas las herramientas salen de un solo archivo, así que un ordenador nuevo está listo con una orden. Y ninguna versión se instala hasta que lleva siete días publicada: en mayo de 2026 alguien coló código malicioso en 42 paquetes de TanStack, y se retiraron en cuestión de horas. Llegar una semana tarde, a veces, es la mejor defensa.

:::

## Un país escrito en Python

La costa, los ríos, el relieve y las carreteras salen de [OpenStreetMap](https://www.openstreetmap.org/about) y [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Las distancias hacen trampa para que quepa todo. Los rumbos, no.

El cielo tampoco es de mentira. La hora es la de Galicia y el tiempo, el que hace en Santiago, hora a hora, según [Open-Meteo](https://open-meteo.com/). Si allí llueve, aquí se mojan las vacas.

Nadie ha modelado nada con el ratón. Cada pieza es un programa: el muelle, la cueva, la catedral o Copita, que es una perra. Se escriben en [Python](https://docs.python.org/es/3/) y [Blender](https://docs.blender.org/api/current/) los construye, así que [Git](https://git-scm.com/doc) enseña qué ha cambiado en una piedra igual que lo enseña en una función.

Blender también hace una cuenta larguísima: cuánto cielo ve cada rincón del mapa. Ese dato viaja guardado en cada punto, y tu ordenador solo tiene que multiplicar. Es el truco de casi todo lo demás: **hacer antes, y una sola vez, lo que no depende de quien mira**. En los bocetos, un fotograma de noche pasó de 27 milisegundos a :circle[4,2] al rehacerlo con esa idea.

<figure><img src="/articles/how-this-site-was-made/night.avif" alt="Santiago de noche, con la catedral iluminada, la plaza y un edificio con letras verdes" width="1400" height="788" loading="lazy" decoding="async"><figcaption>De noche, cada farola y cada ventana alumbran lo que tienen delante. Se calcula una vez y cabe en una imagen de 15 KB.</figcaption></figure>

El plano de la portada sale del mismo sitio. Son miles de trazos sacados de las aristas del propio mapa, vistas desde la misma cámara. Por eso, cuando pasa la luz del faro, el color cae justo encima de las líneas.

## Una urraca que enseña sus fuentes

Las urracas guardan lo que brilla. Jen guarda lo que he escrito, y se lo puedes preguntar.

Por dentro es una agente hecha con [Mastra](https://mastra.ai/docs). Tiene una norma que no se le pide por favor, porque un modelo puede no hacer caso: si no nombra una fuente que de verdad le hayan dado, el código no deja salir su respuesta. Y si no hay modelo, o se acaba el presupuesto del día, sigue encontrando cosas con un buscador de los de toda la vida.

También tiene manos. Le dices «llévame a Santiago y ponlo de noche» y mueve el mapa. Le pides una pista y te enseña dónde mirar.

## Escribir para quien no tiene ojos

En esta web entran personas, buscadores y, cada vez más, agentes que leen en nombre de alguien. A los tres les sirve lo mismo: que cada página diga qué es.

Cada una tiene su título, su descripción, su imagen para compartir y sus datos ordenados según [schema.org](https://schema.org), en los tres idiomas y enlazadas entre sí. Todas están escritas de antemano, así que llegan enteras. Y si a una dirección le añades `.md`, la recibes en texto limpio, sin dibujos.

Para los agentes hay una puerta más, **[WebMCP](https://webmachinelearning.github.io/webmcp/)**. Es una propuesta reciente para que una página le diga al navegador qué sabe hacer. Si el tuyo la entiende, tu asistente puede buscar aquí, abrir un artículo o pasear por el mapa sin ir adivinando dónde está cada botón. Son las mismas acciones que usa Jen, y las mismas que usas tú con el ratón.

Y si el tuyo no vive en un navegador, puede preguntarle a Jen directamente. Entiende los idiomas en los que ya hablan las máquinas: [MCP](https://modelcontextprotocol.io) para prestarle sus herramientas a otro asistente, [A2A](https://a2a-protocol.org) para charlar de agente a agente y [AG-UI](https://docs.ag-ui.com) para contestar palabra a palabra en una pantalla. Lo que dibuja, como una lista de sitios o mi trayectoria, lo describe con [A2UI](https://a2ui.org), y cada pantalla lo pinta a su manera.

## El tráiler

Con el mapa casi terminado, tocaba enseñarlo. Como los videojuegos grandes: un silencio, un golpe y un corte en cada compás.

<figure><a href="/es/making"><img src="/articles/how-this-site-was-made/trailer.avif" alt="Cuatro amigos cruzan en bici por delante de la luna llena, con una urraca volando delante" width="1400" height="788" loading="lazy" decoding="async"></a><figcaption>Un fotograma del tráiler. Está entero en la página que cuenta cómo está hecha la web.</figcaption></figure>

Está rodado en la propia web. Un programa hace de plató: para el reloj de la página, coloca una cámara con su lente y su pulso, y saca los fotogramas de uno en uno. Cada uno mezcla doce instantes, para que el movimiento se vea como en el cine. El guion es un archivo de [TypeScript](https://www.typescriptlang.org/docs/) con treinta planos, y lo monta **[Bloodshot](https://github.com/anomalyco/bloodshot)**, un estudio de vídeo que se maneja con código.

La música la compuso un modelo de [ElevenLabs](https://elevenlabs.io/docs) a partir de una partitura escrita con palabras: aquí suena a lo lejos, aquí entran todos, aquí que respire. La primera vez tocó veintidós segundos, y un programa los repetía hasta llegar al minuto. Iba a tiempo, y sonaba a máquina. Así que la segunda vez escuchó esos veintidós segundos y tocó la pieza entera, parte por parte y con toda la banda. Ahora el programa la coloca, por compases enteros, para que cada golpe caiga en su plano, y le pone debajo un bajo que galopa: el de la banda tocaba demasiado formal.

Los sonidos del mapa vienen de la misma casa: el mar, las gaviotas, la gaita y la soldadura. Están pedidos uno a uno, con su duración y su volumen. Cada escena escondida tiene además su propia melodía, pedida por compases para que sus golpes caigan en lo que se ve: el hórreo pone una pata en cada pulso.

Y mirar la web fotograma a fotograma sirvió para algo más que presumir. Al rodar la portada apareció un parpadeo de una sola imagen que llevaba días ahí: el dibujo se borraba y se volvía a pintar cada vez que cambiaba el alto de la página. A simple vista era una molestia sin nombre. En la película era un fotograma en blanco.

## Que quepa en un móvil

Un portátil puede con casi todo. Un móvil tiene batería, se calienta y, si una página le pide demasiado, la cierra sin dar explicaciones. Aquí vive un país entero, y al principio no cabía.

**Lo primero fue dejar de adivinar.** El mapa iba a tirones y le echamos la culpa a los píxeles. Dibujado con la décima parte, tardaba exactamente lo mismo. El problema eran los triángulos: dos millones en cada imagen, casi todos más pequeños que un punto. Había árboles con todas sus hojas que, desde donde se miraban, medían diez píxeles. Ahora cada pueblo tiene dos versiones, una de lejos y otra de cerca, y cada árbol elige la suya. Quedan menos de :circle[setecientos mil] y la imagen es la misma.

**Lo segundo, la memoria.** En mi iPhone el mapa se ponía negro, luego se quedaba quieto y luego no estaba. Un iPhone dibuja cada página en un proceso aparte, y lo cierra cuando ocupa demasiado. Pesado con el motor de Safari, el nuestro pasaba de los dos gigas a la cuarta visita. Dentro había de todo:

- **La misma foto en tres sitios.** En la gráfica, abierta en memoria y repetida en las luces de la noche, que se cargaban a mediodía.
- **Un lienzo nuevo en cada visita.** Al salir se devolvía todo, y aun así quedaban cincuenta megas: Safari no recoge mientras algo se mueve en la página, y aquí siempre se mueve algo. Ahora hay un lienzo para todas las visitas, y la sexta pesa como la primera.
- **Un dibujo que se fotocopiaba.** Si bajabas por la portada mientras se dibujaba, hacía 165 copias de sí mismo en tres segundos.
- **Una urraca carísima.** A Jen le cambiaba el color del ojo muy poco a poco, y por ese detalle el móvil la dibujaba entera sesenta veces por segundo, en todas las páginas. Ahora está hecha de recortables, y lo que se mueve es el papel.

:::figures

- **2,2 GB** lo máximo que llegó a ocupar
- **0,6 GB** lo máximo ahora
- **−66 %** de triángulos en cada imagen

:::

También hubo que renunciar a algo. En un ordenador, la primera vez que entras, cinco agentes montan Galicia pieza a pieza delante de ti. En un móvil eran doce segundos de espera y ciento cincuenta megas más, justo en la visita en la que menos sitio hay. Ahora ahí se entra directo a la plaza de Frades, y yo te saludo.

Y como un móvil no promete nada, hay un plan para el día que falle. Si el sistema le quita la gráfica al mapa, el mapa vuelve solo en un par de segundos, al mismo sitio y con menos equipaje.

¿Por qué tanto trabajo por algo que nadie va a ver? Justo por eso. :light[Cuando una web va fina, nadie se acuerda de la web.] Se acuerda del hórreo.

## Lo que salió mal

Una selección. El cuaderno entero está en el repositorio.

- **El campus de Inditex estuvo girado noventa grados** durante varias versiones. Nadie lo vio hasta ponerlo al lado del plano de verdad.
- **El servidor no usaba las páginas que tenía preparadas.** Eran setenta y cinco, hechas con todo el cuidado. Las volvía a dibujar en cada visita, y desde fuera parecía que todo iba bien.
- **Copita corrió un día entero con las patas descolocadas.** Iba demasiado deprisa para que alguien lo notase.
- **El Nautilus no salía casi nunca.** Compartía ruta con un pesquero, y una simulación dijo que encontraba hueco el 4 % del tiempo.
- **Una prueba no probaba nada.** Vigilaba las fronteras entre módulos y salía siempre en verde, porque lo que buscaba no existía. Desde entonces, cada vigilante nuevo tiene que morder una vez antes de que alguien se fíe de él.
- **Un coche aparcó debajo de una vaca.** Los coches frenaban ante el rebaño, pero solo conocían a la del medio. Se vio en el tráiler, y ahora conocen a las tres.
- **Con el navegador más nuevo, la web salía en blanco.** Le pedíamos algo que los papeles decían que tenía, y no lo tenía. Las pruebas usaban otra versión. Ahora también pasan por el navegador que tiene todo el mundo.
- **Los pájaros no se iban nunca.** Cada sonido del mapa, una vez abierto, ocupa once megas, y nadie los cerraba. Quien lo paseaba entero acababa con cuatrocientos megas de gaviotas, campanas y coches que ya no oía.

<figure><img src="/articles/how-this-site-was-made/octopus.avif" alt="Un pulpo gigante rojo sale del mar delante del faro" width="1400" height="788" loading="lazy" decoding="async"><figcaption>Uno de los secretos del mapa. Si el mar hierve delante del faro, no es el agua.</figcaption></figure>

## Lo que me llevo

**Decidir qué no se hace sigue siendo la mitad del trabajo.** Que el código salga barato lo empeora: todo parece posible, y casi todo sobra.

**Un límite que comprueba una máquina vale más que diez promesas.** El peso de la web, las vallas entre módulos y las fuentes de Jen tienen cada uno su prueba.

**Lo que no está escrito se pierde.** Un agente empieza cada día de cero y solo sabe lo que el repositorio le cuenta. Con las personas pasa algo parecido, solo que se nota más tarde.

El código está en [GitHub](https://github.com/borjapazr/bpaz.dev), con sus decisiones y sus errores. Y la señora de los grelos, en [el mapa](/es/world). Son :circle[dos euros].
