---
title: Cómo se hizo esta web
summary: Diecinueve bocetos, una Galicia en 3D, una urraca que contesta y un agente que escribe código. Las herramientas, el repositorio por dentro y lo que salió mal.
published: 2026-12-27
topic: web
emblem: windows
draft: true
---

Yo quería un blog. El primer boceto era un faro que iba iluminando artículos en la oscuridad. Me gustó, y pregunté qué había alrededor. De esa pregunta salió todo lo demás: un mar, una costa, una catedral, una señora que vende grelos y, ya puestos, Galicia entera.

<figure><img src="/articles/how-this-site-was-made/home.avif" alt="El plano de la portada, con un círculo de luz en el que se ve el faro y la costa a todo color" width="1400" height="875" loading="lazy" decoding="async"><figcaption>La portada. Las líneas son el mapa dibujado y, donde cae la luz del faro, el mapa de verdad.</figcaption></figure>

## Dos webs en una

La regla más importante es del sexto boceto: aquí hay **dos webs en una**. La normal es rápida, se lee sin JavaScript y pesa unos 240 KB por página. La otra es el mapa, y solo se descarga si entras. Mientras lees esto no ha llegado a tu aparato ni un triángulo, y hay una prueba automática que lo vigila.

La tierra cuenta quién soy y el mar, lo que escribo. Cada baliza que flota junto al faro es un artículo. Este también tiene la suya.

## Diecinueve bocetos antes de la primera línea

Antes de empezar hubo diecinueve versiones de prueba, hechas deprisa y para tirar. Yo contaba lo que quería, muchas veces de viva voz. Claude lo dibujaba en una página que se podía abrir y tocar, y yo decía qué estaba mal. Salieron 188 comentarios, todos con su número.

Tres costumbres de aquellos días han aguantado:

- **Enseñar en vez de explicar.** Cada decisión se tomó mirando algo que se movía.
- **Apuntar también lo que gusta.** Hay una lista de lo que no se toca, y ha salvado más cosas que ninguna prueba.
- **Ninguna versión puede ser peor que la anterior.** Cada boceto se comparaba con el de antes, efecto por efecto.

## Quién escribe el código

La idea y las decisiones son mías. El código lo escribe un agente, **Claude Code**, y muchos de los textos nacen también ahí y se corrigen después. Sería raro contar cómo se hizo esto y callarse esa parte.

Trabajar así cambia de sitio el esfuerzo. Escribir ya no es lo caro: lo caro es explicar bien lo que quieres y comprobar lo que te dan. Por eso el repositorio está lleno de cosas que no son código:

- **Un `AGENTS.md`** de una página, con las órdenes, dónde va cada cosa y lo que no se hace nunca.
- **Veintidós decisiones de arquitectura**, con sus motivos y con lo que se descartó.
- **Un cuaderno de lecciones.** Cada error que enseña algo se apunta en el mismo cambio que lo arregla. Ya pasa de cien.
- **Cambios pequeños.** Unos treinta, uno detrás de otro, cada uno con su explicación.

Y como quien escribe es una máquina, la revisan otras: formato, reglas, tipos, fronteras entre módulos, código sin usar, datos privados y más de seiscientas pruebas. Después, un navegador de verdad recorre la web como si fuera una visita, en ordenador, en móvil y con el motor de Safari.

## El repositorio por dentro

Es un monorepo, con pnpm y Turborepo:

```text title="bpaz.dev"
apps/
  web/          la web y el mapa: TanStack Start, React
  assistant/    Jen: Mastra y Hono
packages/
  contracts/    idiomas, sitios y acciones de todos
  content/      los textos, los artículos y el buscador
  map-data/     dónde está cada sitio y cómo se mira
art/            las piezas del mapa, para Blender
tools/          prepara archivos, y no llega a la web
infra/          Docker y Caddy
docs/           producto, diseño, arquitectura y lecciones
```

Dentro de cada aplicación no hay una carpeta de componentes y otra de servicios, sino **rebanadas verticales**: `home`, `writing`, `world`, `assistant`. Todo lo de una cosa está junto, y ninguna rebanada puede importar a otra. El dominio, además, no depende de nada de fuera. No es una recomendación: si alguien salta la valla, la comprobación falla.

Y hay una idea que sostiene el resto: **cada acción se define una sola vez**. Ir a un sitio, abrir un artículo o poner el mapa de noche son la misma pieza para un botón, para una dirección, para Jen y para el agente de otra persona. Por eso todo lo que ella puede hacer lo puedes hacer tú con el ratón.

## Las herramientas

| Para qué                  | Con qué                                            |
| ------------------------- | -------------------------------------------------- |
| La web                    | TanStack Start, React 19, TypeScript y Vite        |
| El mapa                   | Three.js, con sombreadores propios                 |
| Las piezas y la luz       | Blender, manejado con Python                       |
| Jen                       | Mastra, sobre un servidor de Hono y SQLite         |
| Las pruebas               | Vitest y Playwright                                |
| El orden                  | Oxlint, Oxfmt, lefthook, knip y dependency-cruiser |
| Que todos tengan lo mismo | mise y pnpm                                        |
| Publicarla                | Docker, Caddy y GitHub Actions                     |

Dos manías que recomiendo. Todas las herramientas salen de un solo archivo, así que un ordenador nuevo está listo con una orden. Y ninguna versión se instala hasta que lleva siete días publicada: en mayo de 2026 alguien coló código malicioso en 42 paquetes de TanStack, y se retiraron en cuestión de horas. A veces la mejor defensa es llegar tarde.

## Un país hecho de datos abiertos

La costa, los ríos, el relieve y las carreteras salen de OpenStreetMap y Terrain Tiles. Las distancias hacen trampa para que quepa todo. Los rumbos, no.

Las piezas son programas. El muelle, la cueva o Copita, que es una perra, se escriben en Python y Blender los construye, así que Git enseña qué ha cambiado en una piedra igual que en una función. Blender calcula también la luz: cuánto cielo ve cada rincón de Galicia. Eso viaja guardado en cada punto, y la web solo tiene que multiplicar.

<figure><img src="/articles/how-this-site-was-made/night.avif" alt="Santiago de noche, con la catedral iluminada, la plaza y un edificio con letras verdes" width="1400" height="788" loading="lazy" decoding="async"><figcaption>De noche, cada farola y cada ventana alumbran lo que tienen delante. Se calcula una vez y cabe en una imagen de 15 KB.</figcaption></figure>

Esa es casi toda la receta para que vaya rápido: **hacer antes, y una sola vez, todo lo que no depende de quien mira**. No hay efectos sobre la imagen ni segundas pasadas. En el boceto, un fotograma de noche pasó de 27 milisegundos a 4,2 cuando se rehízo con esa idea. El mapa llega por capas, y con 1,5 MB ya se puede pasear mientras el resto va aterrizando.

## Un dibujo hecho de mapa

El plano de la portada no es una ilustración aparte. Son once mil trazos sacados de las aristas del propio mapa, desde la misma cámara, en 79 KB. Por eso, cuando pasa la luz del faro, el color cae justo encima de las líneas.

## Una urraca que enseña sus fuentes

Jen es una urraca porque las urracas guardan lo que brilla. Por dentro es una agente hecha con Mastra, y tiene una norma que no se le pide por favor, sino que comprueba el código: si no nombra una fuente que de verdad le hayan dado, su respuesta no sale. Y si no hay modelo, o se acaba el presupuesto del día, sigue encontrando cosas con un buscador de los de siempre.

Los agentes de los demás también son bienvenidos. Cada página tiene su versión en Markdown, y se puede preguntar por MCP y por A2A.

## Lo que salió mal

Es la parte del repositorio que más me gusta. Una selección:

- **El campus de Inditex estuvo girado noventa grados** durante varias versiones. Nadie lo vio hasta ponerlo al lado del plano de verdad.
- **El servidor no usaba las páginas que tenía preparadas.** Eran setenta y cinco, hechas con todo el cuidado. Las volvía a dibujar en cada visita, y desde fuera parecía que todo iba bien.
- **Copita corría con las patas descolocadas.** Un día entero. Iba demasiado deprisa para que alguien lo notase.
- **El Nautilus no salía casi nunca.** Compartía ruta con un pesquero, y una simulación dijo que encontraba hueco el 4 % del tiempo.
- **Cientos de navegadores de prueba dejaron el ordenador sin memoria.** Comprobar también gasta.

<figure><img src="/articles/how-this-site-was-made/octopus.avif" alt="Un pulpo gigante rojo sale del mar delante del faro" width="1400" height="788" loading="lazy" decoding="async"><figcaption>Uno de los trece secretos del mapa. Si el mar hierve delante del faro, no es el agua.</figcaption></figure>

## Lo que me llevo

1. **Que el código salga barato no abarata el criterio.** Decidir qué no se hace sigue siendo la mitad del trabajo.
2. **Un límite que comprueba una máquina vale más que diez promesas.** El peso de la web, las vallas entre módulos y las fuentes de Jen tienen cada uno su prueba.
3. **Lo que no está escrito se pierde.** Un agente empieza cada día de cero, y solo sabe lo que el repositorio le cuenta. Con las personas pasa algo parecido, pero se nota más tarde.

El código está en [GitHub](https://github.com/borjapazr/bpaz.dev), con sus decisiones y sus errores. Y la puerta al resto está en [el mapa](/es/world).
