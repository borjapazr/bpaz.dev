---
title: 'Blood: el lenguaje de Anomaly que nació con prisa'
summary: Qué es Blood, quién lo hace, en qué se distingue de Rust, Go y Zig, qué hay ya hecho con él y qué le falta. Con Bloodshot, el estudio de cine que monta el tráiler de esta web.
published: 2027-01-02
topic: systems
emblem: cursor
draft: true
---

El primer compilador de Blood salió en doce horas. Lo escribieron unos agentes de inteligencia artificial y, un par de semanas después, se había quedado casi parado, sepultado por el código que esos mismos agentes le iban echando encima. Así que lo volvieron a escribir entero, esta vez en el lenguaje que acababan de inventar.[^interview]

Desde el 22 de diciembre lo puede descargar cualquiera. En once días ha juntado más de 35.000 estrellas en GitHub, casi cuatro mil avisos abiertos y discusiones para todos los gustos.[^repo] Aquí van por separado tres cosas que estos días se cuentan juntas: lo que hay, lo que promete quien lo hace y lo que han medido los demás.

:::warning
**Todo esto es del 2 de enero de 2027.** Blood saca versión casi a diario, y alguna cifra de este artículo ya será vieja cuando la leas. Cada una lleva su fuente y su fecha.
:::

## Qué es

Un lenguaje de propósito general. Compila a programas nativos para Mac y Linux, para Windows todavía a modo de prueba, y también a [WebAssembly](https://developer.mozilla.org/es/docs/WebAssembly), que es lo que ejecuta un navegador. Su lema promete «un lenguaje estúpidamente rápido para construir cualquier cosa». Unas líneas más abajo, un aviso dice que está en una fase muy temprana y que, hasta la versión 1.0, lo que escribas hoy puede no compilar mañana.[^readme]

Lo dirige **Kit Langton**, de Anomaly, la empresa que hace [OpenCode](https://opencode.ai). Lo anunció el 7 de noviembre como una mezcla de sus partes favoritas de otros diez lenguajes, de Haskell a Swift, removidas con cariño.[^announce] El código es libre, con licencia MIT, y más de cinco mil de sus cambios llevan su firma.[^repo]

Un programa entero cabe en una servilleta:

```rust title="main.blood"
namespace lighthouse

fn lamp_is_on() -> bool needs { std.sys.Clock } {
    let hour = std.sys.Clock.now() / 3_600_000_000_000 % 24
    hour < 7 || hour >= 20
}

test "it is on at midnight" {
    provide { std.sys.Clock.Fixed } {
        assert lamp_is_on()
    }
}

pub fn main() needs { std.sys.Stdio, std.sys.Clock } fails { std.sys.IoError } {
    std.sys.Stdio.write_out("${lamp_is_on()}\n")?
}
```

Es un faro que mira la hora y dice si le toca estar encendido. Si vienes de Rust te sonará casi todo. Lo que no te sonará es ese `needs`, y es la mitad de la gracia. Ahora vamos con él.

:::note
**Ojo con el nombre.** En GitHub hay [otro Blood](https://github.com/jkindrix/blood), de otra persona, escrito en Rust y sin nada que ver con este. También hay webs de aficionados que parecen oficiales. Las de verdad son [blood-lang.org](https://blood-lang.org) y [github.com/anomalyco](https://github.com/anomalyco).
:::

## La cola del supermercado

¿Para qué hace falta otro lenguaje? La respuesta de Langton es que escribir código ya no es lo lento. Un agente escribe deprisa y luego espera: a que compile, a que pasen las pruebas, a que lo suyo se mezcle con lo de los demás. Y si pones más agentes, lo que crece es la cola.[^interview]

La salida la coge prestada de [Unison](https://www.unison-lang.org), un lenguaje bastante más viejo. Cada función se guarda con una huella de lo que significa. Si nada de lo que usa una prueba ha cambiado de huella, su resultado tampoco puede haber cambiado, así que :light[no se repite]. Con el faro de arriba, la primera vez `blood test` tarda un segundo. La segunda, :circle[53 milisegundos], porque no la ejecuta: se acuerda.[^ours]

Anomaly cuenta que, en sus propios 3,6 millones de líneas, comprobar un cambio de una sola cuesta unas dos décimas de segundo.[^readme] Y JP Caparas, que escribe en el medio Sulat, enfrentó la idea con la original, haciendo los mismos cambios en los dos lenguajes. Empataron en casi todo. Al cambiar el nombre de una función, Unison no repitió ninguna prueba y Blood repitió dos.[^interview]

## En qué se diferencia de Rust, Go y Zig

La pregunta que separa a los lenguajes de este barrio es quién limpia la memoria cuando se deja de usar.

| Lenguaje  | Quién la cuida                               | Qué te pide a cambio                                |
| --------- | -------------------------------------------- | --------------------------------------------------- |
| **Rust**  | El compilador, con reglas de propiedad       | Escribir, a veces, cuánto vive cada referencia      |
| **Go**    | Un recolector de basura, mientras todo corre | Parte del procesador y de la memoria                |
| **Zig**   | Tú                                           | No equivocarte                                      |
| **Blood** | El compilador, sin apuntar cuánto vive nada  | Fiarte de un comprobador que aún deja pasar errores |

Lo de la última casilla no es mala intención: lo dice su propia página de seguridad.[^security] Las otras tres filas salen de la documentación de cada lenguaje.[^memory]

La segunda diferencia es el `needs`. Cada función dice en su primera línea qué toca del mundo de fuera: el reloj, los archivos, la red. `fails` dice cómo puede salir mal. En los otros tres eso se consigue con disciplina, pasando el reloj como un parámetro más y confiando en que nadie lo llame por detrás. Aquí lo vigila el compilador. Si al faro le quitas el `needs`, no compila, y lo que contesta se entiende:

```text title="blood check"
this call needs `std.sys.Clock`, which the enclosing definition does not hold
 --> main.blood:4:16
  hint: add `needs { std.sys.Clock }` after the return type
```

A cambio, en una prueba puedes dar el cambiazo. `provide` le pone al faro un reloj parado a medianoche, y el faro ni se entera.

La tercera es lo que trae de serie. Un ejemplo de su portada: una función que cuenta cuántas páginas hacen falta para enseñar unas filas, de 25 en 25, y una prueba que dice «todas las filas tienen que caber» sin dar ningún número. Blood los pone él. Falló con 535 filas y, en vez de quedarse ahí, fue probando con menos hasta dar con el caso más tonto posible: una fila, cero páginas.[^ours]

Nada de esto es nuevo por separado. Lo raro es encontrarlo junto, y en un lenguaje que quiere jugar en la liga de Rust.[^tests]

## ¿Es tan rápido?

Depende de quién sujete el cronómetro, y de qué mida.

- **Buscando texto, casi siempre.** `bgrep`, su versión de [ripgrep](https://github.com/BurntSushi/ripgrep), recorrió el código de Linux con los mismos resultados y un 10 % más deprisa en lo corriente. En una búsqueda rebuscada, 27 veces más. En otra perdió.[^bgrep]
- **En lo pequeño, no.** Solo en arrancar se le iban 37 milisegundos, y ripgrep arranca en uno. Con un archivo de 50 megas ganaba ripgrep; con uno de 472, Blood.[^bitdoze]
- **Comprobando, sí. Construyendo, no.** En un proyecto de un millón de líneas, tras tocar una, avisa de los errores en 0,08 segundos, y Rust en medio segundo. Pero para tener un programa que se pueda abrir tarda 9,5 segundos, y Rust 0,7. Son cuentas de la propia Anomaly, con una versión de antes del estreno.[^benchmarks]
- **A veces el mérito es de otro.** Caparas pidió a seis modelos que pasaran a Blood una biblioteca muy rápida escrita en Rust. Dos ganaron al original, y el mejor lo dobló. Luego les pidió que devolvieran esos dos diseños a Rust, y allí corrían igual o más. Casi toda la mejora estaba en el diseño.[^tests]

Hay que reconocerles una cosa: publican también las que pierden. En su repositorio de pruebas, Blood va por detrás en 10 de 41.[^benchmarks] Y hay que escuchar a quien sabe de esto. El autor de ripgrep vio las cifras del lanzamiento y respondió que cualquiera hace un ripgrep más rápido en pruebas tan cortas: basta con dejarlo en un solo hilo.[^hn]

## Qué hay ya hecho con él

Mucho para tan pocos días, y casi todo de la casa. Lo más fácil de probar son las herramientas de terminal, porque para usarlas no hay que escribir ni una línea de Blood:

| Herramienta     | Qué hace                                  | Se parece a |
| --------------- | ----------------------------------------- | ----------- |
| `bgrep`         | Busca texto en carpetas enteras           | ripgrep     |
| `bfd`           | Encuentra archivos por su nombre          | fd          |
| `bjq`           | Filtra y agrupa JSON                      | jq          |
| `bdu`           | Dice qué ocupa el disco                   | du          |
| `bbat`          | Enseña un archivo con colores             | bat         |
| `bawk2`, `bsed` | Cortan y cambian texto, como toda la vida | awk y sed   |

Hay una docena larga más.[^apps] Aparte van los programas con repositorio propio, todos de Anomaly:

- **[Switchblade](https://github.com/anomalyco/switchblade)** es un lanzador: aprietas una tecla y abres, buscas o preguntas.
- **[Crypt](https://github.com/anomalyco/crypt)** es un lector de correo que presume de no llevar inteligencia artificial dentro. Viniendo de quien viene, tiene su punto.
- **[Thorn](https://github.com/anomalyco/thorn)** instala herramientas, cada versión en su carpeta.
- **[blood-sound](https://github.com/anomalyco/blood-sound)** hace música e instrumentos sin una sola grabación.
- **BLOOM** es Doom. Siempre hay uno.

Y dentro del propio Blood vienen bibliotecas para dibujar ventanas, hablar con bases de datos o servir webs. Lo que no hay es un almacén central de paquetes como el de Rust o el de JavaScript. Un paquete que te descargas no puede tocar tus archivos ni la red hasta que le des permiso.[^security] Fuera de la casa, lo más vistoso es [Bloodpress](https://news.sulat.com/2026/12/24/kit-langton-blood-interview/), un WordPress que un agente reescribió entero para Caparas.

## Bloodshot, cine sin ratón

De todo lo que han hecho, lo que más se sale del molde es un estudio de cine. En **[Bloodshot](https://github.com/anomalyco/bloodshot)** una película es un programa. Modelas en 3D, iluminas, animas letras, montas y mezclas el sonido, todo con código y en el mismo archivo. Al compilar sale un ejecutable, y ese ejecutable :light[es la película]: le pides un fotograma y te lo da, siempre idéntico.[^bloodshot]

Para verlo sin perderse, una de dos segundos. Un farol a oscuras, un clic y se enciende. Este trozo decide cuánta luz hay en cada instante:

```rust title="lantern.blood"
// 120 pulsos por minuto: el pulso 2 cae en el segundo uno
priv fn clock() -> bloodshot.BeatGrid { bloodshot.BeatGrid.new(120.0) }

// de 0 a 1 en 80 milisegundos, a partir de ese pulso
let on = l.warmth * bloodshot.ramp(sample.t_ns, clock().beat_ns(2), bloodshot.ms(80))

// el cristal pasa de apagado a encendido
block(mut v, "glass", ui.Rect.new(450.0, 160.0, 60.0, 84.0), 6.0, bloodshot.mix_color(GLASS, LIGHT, on))
```

Y este, el sonido, que cuelga del mismo pulso:

```rust title="lantern.blood"
let track = audio.sfx.Track.new(beat.beat_ns(4), 48000u32)
track.add_harmonic_tick(beat.beat_s(2), 660.0, 0.0, -10.0)
```

Ahí está la idea entera. La luz y el clic no están sincronizados a mano: leen el mismo reloj. Si cambias el ritmo, se mueven los dos.

<figure class="pair"><div><strong>Antes del clic</strong><img src="/articles/blood-programming-language/lantern-off.avif" alt="Un farol apagado, dibujado con cuatro rectángulos grises sobre un fondo azul de noche" width="1240" height="698" loading="lazy" decoding="async" /></div><div><strong>Después</strong><img src="/articles/blood-programming-language/lantern-on.avif" alt="El mismo farol con el cristal encendido y seis círculos de luz amarilla alrededor" width="1240" height="698" loading="lazy" decoding="async" /></div><figcaption>Dos fotogramas de la película. De uno a otro van ocho, y un clic que aquí no se oye.</figcaption></figure>

La película completa son [63 líneas](/articles/blood-programming-language/lantern.blood). Con ese archivo, un Mac con Apple Silicon y un rato, la haces tú:

```sh
git clone --branch v0.1.1 https://github.com/anomalyco/bloodshot && cd bloodshot
./scripts/bloodshot setup
curl -o src/examples/flagship/lantern.blood https://bpaz.dev/articles/blood-programming-language/lantern.blood
./scripts/bloodshot render lantern
```

Compilarla la primera vez costó 43 segundos; después de un cambio, cuatro. Revisar sus 120 fotogramas, por si algo se sale del cuadro o parpadea, 7 milisegundos, porque no los dibuja: los calcula.[^ours] Esa revisión está pensada para los agentes, que no tienen ojos pero sí prisa.

:::figures

- **63** líneas, la película entera
- **43 s** compilarla la primera vez
- **7 ms** revisar sus 120 fotogramas

:::

Con Bloodshot se monta también [el tráiler de esta web](/es/making). Los planos no los dibuja él: se ruedan en el mapa, fotograma a fotograma, y Bloodshot los corta, les pone los títulos, el grano y el color, y les suma el sonido. Hubo que amoldarse en una cosa: abre treinta y dos vídeos a la vez como mucho, y había más planos, así que primero se pegan todos en uno. Y su detector de destellos sirvió para más de lo previsto. Encontró una cámara que se movía demasiado deprisa cerca de la costa, y eso se arregló también en la web. Todo está [en el repositorio](https://github.com/borjapazr/bpaz.dev/blob/main/docs/design/trailer.md).

¿Lo malo? Que va por la versión 0.1, que avisan de que va a cambiar mucho y que el 3D, a buena velocidad, pide un Mac con Apple Silicon. Y que mover un plano medio segundo es editar un archivo, no arrastrar una caja. Está hecho para quien prefiere lo primero.

## Quién es Anomaly

Dos compañeros de la primera semana de universidad en Waterloo, **Jay V** y **Frank Wang**. En 2021 pasaron por Y Combinator con [SST](https://github.com/anomalyco/sst), una herramienta para montar aplicaciones en la nube. Después llegaron **Dax Raad** y **Adam Elmore**. También venden [café desde la terminal](https://www.terminal.shop), y es literal: te conectas por SSH y pides una bolsa. El primer año fueron más de cien mil dólares de café.[^tfn]

En 2025 sacaron **OpenCode**, un agente de programación abierto que funciona con el modelo que quieras, y hoy es de los proyectos más populares de GitHub, con casi 239.000 estrellas.[^orgs] Alrededor ha ido creciendo una familia:

- **[OpenTUI](https://github.com/anomalyco/opentui)**, para hacer interfaces de terminal.
- **[models.dev](https://github.com/anomalyco/models.dev)**, un catálogo abierto de modelos de inteligencia artificial.
- **[OpenAuth](https://github.com/anomalyco/openauth)**, para el inicio de sesión.
- **[Hex](https://github.com/anomalyco/hex)**, la aplicación de Langton para dictarle al ordenador, y **[Rune](https://github.com/anomalyco/rune)**, con lo que se dibujan sus ventanas. Los dos, por ahora, en Rust.

Viven de dar acceso a modelos: créditos que se gastan según uso y una suscripción, [Go](https://opencode.ai/docs/go/), desde 10 dólares al mes. En julio contaban unos 160.000 suscriptores.[^aie] En su [página de inicio](https://anoma.ly) ni lo mencionan. Enseñan un concurso de preguntas y una travesía en bici por la Antártida.

## Qué quieren con esto

Lo que han dicho ellos:

- **Que es para usarlo.** «Esto no es un proyecto experimental que lanzamos por ahí», escribió Dax Raad el día del estreno. Todo lo que construyan, de los servicios a los videojuegos, irá en Blood.[^tests]
- **Que va a ser pronto.** Langton quiere casi todo el software de la empresa reescrito en seis meses, contados desde noviembre.[^announce]
- **Que el cambio es de costumbres.** «Ahora ni leemos el código ni escribimos el código, más o menos», dice en una entrevista. Si el que aprende es el agente, un lenguaje se puede permitir ser más raro, y depender menos de bibliotecas de otros.[^interview]

Lo que no han dicho, o al menos no aparece en ninguna de estas fuentes: cuándo llegará la 1.0, si piensan ganar dinero con el lenguaje y por qué se llama así.

Lo que se puede deducir, y ya es deducir: a una empresa que vende herramientas para agentes le viene muy bien un lenguaje en el que los agentes esperen menos. Y le viene bien que lo usen otros, porque cada uno de esos cuatro mil avisos es una prueba que no ha tenido que hacer en casa.

## Qué deja a los demás

Aunque Blood se quedara en nada, hay cosas que ya se pueden copiar:

1. **Un banco de pruebas a la vista.** Ideas que llevaban años en lenguajes minoritarios, juntas y con mucha gente intentando romperlas.
2. **Un compilador que explica qué hacer.** Un mensaje que dice qué falta y dónde ponerlo le sirve a una máquina, y a una persona un viernes por la tarde.
3. **La costumbre de enseñar las derrotas.** Una tabla con lo que pierdes vale más que otra con lo que ganas.
4. **La pregunta.** Cuando quien escribe no se cansa, ¿qué parte del trabajo estorba? No hace falta cambiar de lenguaje para mirarlo. Basta con cronometrar las pruebas.

## Lo que puede salir mal

- **La memoria no está a salvo del todo.** Su comprobador «todavía acepta algunos programas inseguros». Es la promesa principal, y aún no se cumple.[^security]
- **La criptografía no la ha revisado nadie de fuera.** Ellos mismos piden no usarla en producción y poner delante un servidor de los de siempre.[^security]
- **Hay que fiarse de un archivo.** Blood se compila con Blood, así que para empezar desde cero necesitas un ejecutable suyo de 49 megas. En Hacker News pidieron otro camino el primer día.[^hn]
- **Se puede copiar, pero no ayudar.** El código es abierto, y aun así no aceptan cambios de fuera. Solo avisos.[^readme]
- **Depende de una sola empresa.** Y casi dos de cada tres cambios los firma la misma persona.[^repo]
- **El anuncio fue más lejos que los datos.** «Más rápido que Rust» es una frase muy corta para todo lo que has leído más arriba. También se lo dijeron el primer día, y con menos paciencia.[^hn]

> Un lenguaje se escribe en doce horas. La confianza no.

## Entonces, ¿lo pruebo?

Para una herramienta pequeña, un juego o un sábado de lluvia, sí. Se instala con una línea y el compilador se explica bien. Para algo de lo que dependa otra gente, todavía no. En eso coinciden quienes lo han probado y quienes lo hacen.[^tests] Rust, Go y Zig siguen donde estaban.

Si solo quieres quedarte con una cosa, que sea la pregunta de la cola. Mide cuánto tardan tus pruebas, mira cuáles se repiten sin que haya cambiado nada, y empieza por ahí. Para eso no hace falta ningún lenguaje nuevo.

[^interview]: JP Caparas, [Seven takeaways from Kit Langton's interview on Blood](https://news.sulat.com/2026/12/24/kit-langton-blood-interview/), 24 de diciembre de 2026, sobre la entrevista de Joel Hooks. Lo de las dos semanas lo cuenta Langton en X el 22 de diciembre, y lo recoge [el mismo medio](https://news.sulat.com/2026/12/23/blood-compiler/).

[^repo]: [anomalyco/blood](https://github.com/anomalyco/blood) en GitHub, mirado el 2 de enero de 2027: 35.861 estrellas, 3.865 avisos y cambios abiertos, y 5.180 de sus 7.983 cambios firmados por Kit Langton.

[^readme]: Anomaly, [la portada de Blood](https://github.com/anomalyco/blood#readme), 2 de enero de 2027.

[^announce]: JP Caparas, [Blood programming language ships its first program](https://news.sulat.com/2026/12/11/blood-language/), 11 de diciembre de 2026, que cita a Langton. Los diez: Unison, Haskell, Scala, Rust, Zig, TypeScript, Koka, Elm, Swift y Lean.

[^ours]: Ejecutado para este artículo el 2 de enero de 2027 en un Mac con Apple Silicon, con Blood 0.0.23 y Bloodshot 0.1.1. El ejemplo de las páginas es de la portada de Blood.

[^security]: Anomaly, [la política de seguridad de Blood](https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md), 2 de enero de 2027.

[^memory]: [El libro de Rust](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html), [la guía del recolector de Go](https://go.dev/doc/gc-guide) y [la referencia de Zig](https://ziglang.org/documentation/master/#Lifetime-and-Ownership), 2 de enero de 2027.

[^bgrep]: JP Caparas, [Blood programming language ships its first program](https://news.sulat.com/2026/12/11/blood-language/), con bgrep 0.1.5 y ripgrep 16, 11 de diciembre de 2026.

[^bitdoze]: Bitdoze, [Blood programming language](https://www.bitdoze.com/blood-programming-language/), con bgrep 0.1.9 y ripgrep 15.1, 24 de diciembre de 2026.

[^tests]: JP Caparas, [Testing Blood, the new language from OpenCode's makers](https://news.sulat.com/2026/12/23/blood-compiler/), con Blood 0.0.19, 23 de diciembre de 2026. Recoge también lo que publicaron Langton y Raad.

[^benchmarks]: Anomaly, [las pruebas de Blood](https://github.com/anomalyco/blood-benchmarks), con la versión 0.0.17. Ellos mismos las llaman exploratorias.

[^hn]: Hilo de [Hacker News](https://news.ycombinator.com/item?id=51013015) del 22 de diciembre de 2026. Hablan burntsushi, que es el autor de ripgrep, stabbles y emnudge.

[^apps]: Anomaly, [la carpeta de programas de Blood](https://github.com/anomalyco/blood/tree/dev/apps), 2 de enero de 2027.

[^bloodshot]: Anomaly, [la portada de Bloodshot](https://github.com/anomalyco/bloodshot#readme), 2 de enero de 2027.

[^tfn]: Akansha Dimri, [OpenCode: the background story](https://techfundingnews.com/opencode-the-background-story-on-the-most-popular-open-source-coding-agent-in-the-world/), Tech Funding News, 13 de enero de 2026.

[^aie]: [Ficha de OpenCode en AI Engineer](https://ai.engineer/orgs/opencode), revisada el 28 de agosto de 2026. Recoge lo que contó la empresa.

[^orgs]: [Los repositorios de Anomaly](https://github.com/anomalyco), 2 de enero de 2027.
