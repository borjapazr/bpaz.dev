---
title: 'Blood: a linguaxe de Anomaly que naceu con présa'
summary: Que é Blood, quen a fai, en que se distingue de Rust, Go e Zig, que hai xa feito con ela e que lle falta. Con Bloodshot, o estudio que monta o tráiler desta web.
published: 2027-01-02
topic: systems
emblem: cursor
draft: true
---

O primeiro compilador de Blood saíu en doce horas. Escribírono uns axentes de intelixencia artificial e, un par de semanas despois, quedara case parado, sepultado polo código que eses mesmos axentes lle ían botando enriba. Así que o volveron escribir enteiro, esta vez na linguaxe que acababan de inventar.[^interview]

Desde o 22 de decembro pódea descargar calquera. En once días xuntou máis de 35.000 estrelas en GitHub, case catro mil avisos abertos e discusións para todos os gustos.[^repo] Aquí van por separado tres cousas que estes días se contan xuntas: o que hai, o que promete quen a fai e o que mediron os demais.

:::warning
**Todo isto é do 2 de xaneiro de 2027.** Blood saca versión case a diario, e algunha cifra deste artigo xa será vella cando a leas. Cada unha leva a súa fonte e a súa data.
:::

## Que é

Unha linguaxe de propósito xeral. Compila a programas nativos para Mac e Linux, para Windows aínda a modo de proba, e tamén a [WebAssembly](https://developer.mozilla.org/es/docs/WebAssembly), que é o que executa un navegador. O seu lema promete «unha linguaxe estupidamente rápida para construír calquera cousa». Unhas liñas máis abaixo, un aviso di que está nunha fase moi temperá e que, ata a versión 1.0, o que escribas hoxe pode non compilar mañá.[^readme]

Diríxea **Kit Langton**, de Anomaly, a empresa que fai [OpenCode](https://opencode.ai). Anunciouna o 7 de novembro como unha mestura das súas partes favoritas doutras dez linguaxes, de Haskell a Swift, remexidas con agarimo.[^announce] O código é libre, con licenza MIT, e máis de cinco mil dos seus cambios levan a súa sinatura.[^repo]

Un programa enteiro cabe nun pano de mesa de papel:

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

É un faro que mira a hora e di se lle toca estar aceso. Se vés de Rust, soarache case todo. O que non che soará é ese `needs`, e é a metade da graza. Agora imos con el.

:::note
**Ollo co nome.** En GitHub hai [outro Blood](https://github.com/jkindrix/blood), doutra persoa, escrito en Rust e sen nada que ver con este. Tamén hai webs de afeccionados que parecen oficiais. As de verdade son [blood-lang.org](https://blood-lang.org) e [github.com/anomalyco](https://github.com/anomalyco).
:::

## A cola do supermercado

Para que fai falta outra linguaxe? A resposta de Langton é que escribir código xa non é o lento. Un axente escribe á présa e despois agarda: a que compile, a que pasen as probas, a que o seu se mesture co dos demais. E se pos máis axentes, o que medra é a cola.[^interview]

A saída cóllea prestada de [Unison](https://www.unison-lang.org), unha linguaxe bastante máis vella. Cada función gárdase cunha pegada do que significa. Se nada do que usa unha proba cambiou de pegada, o seu resultado tampouco pode ter cambiado, así que :light[non se repite]. Co faro de arriba, a primeira vez `blood test` tarda un segundo. A segunda, :circle[53 milisegundos], porque non a executa: lémbrase.[^ours]

Anomaly conta que, nos seus propios 3,6 millóns de liñas, comprobar un cambio dunha soa custa unhas dúas décimas de segundo.[^readme] E JP Caparas, que escribe no medio Sulat, enfrontou a idea coa orixinal, facendo os mesmos cambios nas dúas linguaxes. Empataron en case todo. Ao cambiar o nome dunha función, Unison non repetiu ningunha proba e Blood repetiu dúas.[^interview]

## En que se diferencia de Rust, Go e Zig

A pregunta que separa as linguaxes deste barrio é quen limpa a memoria cando se deixa de usar.

| Linguaxe  | Quen a coida                              | Que che pide a cambio                              |
| --------- | ----------------------------------------- | -------------------------------------------------- |
| **Rust**  | O compilador, con regras de propiedade    | Escribir, ás veces, canto vive cada referencia     |
| **Go**    | Un recolledor de lixo, mentres todo corre | Parte do procesador e da memoria                   |
| **Zig**   | Ti                                        | Non te equivocar                                   |
| **Blood** | O compilador, sen apuntar canto vive nada | Fiarte dun comprobador que aínda deixa pasar erros |

O do último recadro non é mala intención: dino a súa propia páxina de seguridade.[^security] As outras tres filas saen da documentación de cada linguaxe.[^memory]

A segunda diferenza é o `needs`. Cada función di na súa primeira liña que toca do mundo de fóra: o reloxo, os ficheiros, a rede. `fails` di como pode saír mal. Nas outras tres iso conséguese con disciplina, pasando o reloxo como un parámetro máis e confiando en que ninguén o chame por detrás. Aquí vixíao o compilador. Se ao faro lle quitas o `needs`, non compila, e o que contesta enténdese:

```text title="blood check"
this call needs `std.sys.Clock`, which the enclosing definition does not hold
 --> main.blood:4:16
  hint: add `needs { std.sys.Clock }` after the return type
```

A cambio, nunha proba podes dar o cambiazo. `provide` ponlle ao faro un reloxo parado na medianoite, e o faro nin se decata.

A terceira é o que trae de serie. Un exemplo da súa portada: unha función que conta cantas páxinas fan falta para ensinar unhas filas, de 25 en 25, e unha proba que di «todas as filas teñen que caber» sen dar ningún número. Os números ponos Blood. Fallou con 535 filas e, no canto de quedar aí, foi probando con menos ata dar co caso máis parvo posible: unha fila, cero páxinas.[^ours]

Nada disto é novo por separado. O raro é atopalo xunto, e nunha linguaxe que quere xogar na liga de Rust.[^tests]

## É tan rápida?

Depende de quen suxeite o cronómetro, e de que mida.

- **Buscando texto, case sempre.** `bgrep`, a súa versión de [ripgrep](https://github.com/BurntSushi/ripgrep), percorreu o código de Linux cos mesmos resultados e un 10 % máis rápido no corrente. Nunha busca rebuscada, 27 veces máis. Noutra perdeu.[^bgrep]
- **No pequeno, non.** Só en arrincar íanselle 37 milisegundos, e ripgrep arrinca nun. Cun ficheiro de 50 megas gañaba ripgrep; cun de 472, Blood.[^bitdoze]
- **Comprobando, si. Construíndo, non.** Nun proxecto dun millón de liñas, tras tocar unha, avisa dos erros en 0,08 segundos, e Rust en medio segundo. Pero para ter un programa que se poida abrir tarda 9,5 segundos, e Rust 0,7. Son contas da propia Anomaly, cunha versión de antes da estrea.[^benchmarks]
- **Ás veces o mérito é doutro.** Caparas pediulles a seis modelos que pasasen a Blood unha biblioteca moi rápida escrita en Rust. Dous gañáronlle á orixinal, e o mellor dobrouna. Despois pediulles que devolvesen eses dous deseños a Rust, e alí corrían igual ou máis. Case toda a mellora estaba no deseño.[^tests]

Hai que recoñecerlles unha cousa: publican tamén as que perden. No seu repositorio de probas, Blood vai por detrás en 10 de 41.[^benchmarks] E hai que escoitar a quen sabe disto. O autor de ripgrep viu as cifras do lanzamento e respondeu que calquera fai un ripgrep máis rápido en probas tan curtas: abonda con deixalo nun só fío.[^hn]

## Que hai xa feito con ela

Moito para tan poucos días, e case todo da casa. O máis doado de probar son as ferramentas de terminal, porque para usalas non hai que escribir nin unha liña de Blood:

| Ferramenta      | Que fai                                  | Parécese a |
| --------------- | ---------------------------------------- | ---------- |
| `bgrep`         | Busca texto en cartafoles enteiros       | ripgrep    |
| `bfd`           | Atopa ficheiros polo seu nome            | fd         |
| `bjq`           | Filtra e agrupa JSON                     | jq         |
| `bdu`           | Di que ocupa o disco                     | du         |
| `bbat`          | Ensina un ficheiro con cores             | bat        |
| `bawk2`, `bsed` | Cortan e cambian texto, como toda a vida | awk e sed  |

Hai unha ducia longa máis.[^apps] Á parte van os programas con repositorio propio, todos de Anomaly:

- **[Switchblade](https://github.com/anomalyco/switchblade)** é un lanzador: premes unha tecla e abres, buscas ou preguntas.
- **[Crypt](https://github.com/anomalyco/crypt)** é un lector de correo que presume de non levar intelixencia artificial dentro. Vindo de quen vén, ten o seu punto.
- **[Thorn](https://github.com/anomalyco/thorn)** instala ferramentas, cada versión no seu cartafol.
- **[blood-sound](https://github.com/anomalyco/blood-sound)** fai música e instrumentos sen unha soa gravación.
- **BLOOM** é Doom. Sempre hai un.

E dentro do propio Blood veñen bibliotecas para debuxar fiestras, falar con bases de datos ou servir webs. O que non hai é un almacén central de paquetes coma o de Rust ou o de JavaScript. Un paquete que descargas non pode tocar os teus ficheiros nin a rede ata que lle deas permiso.[^security] Fóra da casa, o máis rechamante é [Bloodpress](https://news.sulat.com/2026/12/24/kit-langton-blood-interview/), un WordPress que un axente reescribiu enteiro para Caparas.

## Bloodshot, cine sen rato

De todo o que fixeron, o que máis se sae do molde é un estudio de cine. En **[Bloodshot](https://github.com/anomalyco/bloodshot)** unha película é un programa. Modelas en 3D, iluminas, animas letras, montas e mesturas o son, todo con código e no mesmo ficheiro. Ao compilar sae un executable, e ese executable :light[é a película]: pídeslle un fotograma e dácho, sempre idéntico.[^bloodshot]

Para velo sen se perder, unha de dous segundos. Un farol ás escuras, un clic e acéndese. Este anaco decide canta luz hai en cada instante:

```rust title="lantern.blood"
// 120 pulsos por minuto: o pulso 2 cae no segundo un
priv fn clock() -> bloodshot.BeatGrid { bloodshot.BeatGrid.new(120.0) }

// de 0 a 1 en 80 milisegundos, a partir dese pulso
let on = l.warmth * bloodshot.ramp(sample.t_ns, clock().beat_ns(2), bloodshot.ms(80))

// o cristal pasa de apagado a aceso
block(mut v, "glass", ui.Rect.new(450.0, 160.0, 60.0, 84.0), 6.0, bloodshot.mix_color(GLASS, LIGHT, on))
```

E este, o son, que colga do mesmo pulso:

```rust title="lantern.blood"
let track = audio.sfx.Track.new(beat.beat_ns(4), 48000u32)
track.add_harmonic_tick(beat.beat_s(2), 660.0, 0.0, -10.0)
```

Aí está a idea enteira. A luz e o clic non están sincronizados a man: len o mesmo reloxo. Se cambias o ritmo, móvense os dous.

<figure class="pair"><div><strong>Antes do clic</strong><img src="/articles/blood-programming-language/lantern-off.avif" alt="Un farol apagado, debuxado con catro rectángulos grises sobre un fondo azul de noite" width="1240" height="698" loading="lazy" decoding="async" /></div><div><strong>Despois</strong><img src="/articles/blood-programming-language/lantern-on.avif" alt="O mesmo farol co cristal aceso e seis círculos de luz amarela arredor" width="1240" height="698" loading="lazy" decoding="async" /></div><figcaption>Dous fotogramas da película. Dun ao outro van oito, e un clic que aquí non se oe.</figcaption></figure>

A película completa son [63 liñas](/articles/blood-programming-language/lantern.blood). Con ese ficheiro, un Mac con Apple Silicon e un anaco, pódela facer ti:

```sh
git clone --branch v0.1.1 https://github.com/anomalyco/bloodshot && cd bloodshot
./scripts/bloodshot setup
curl -o src/examples/flagship/lantern.blood https://bpaz.dev/articles/blood-programming-language/lantern.blood
./scripts/bloodshot render lantern
```

Compilala a primeira vez custou 43 segundos; despois dun cambio, catro. Revisar os seus 120 fotogramas, por se algo se sae do cadro ou palpebrexa, 7 milisegundos, porque non os debuxa: calcúlaos.[^ours] Esa revisión está pensada para os axentes, que non teñen ollos pero si présa.

:::figures

- **63** liñas, a película enteira
- **43 s** compilala a primeira vez
- **7 ms** revisar os seus 120 fotogramas

:::

Con Bloodshot móntase tamén [o tráiler desta web](/gl/making). Os planos non os debuxa el: ródanse no mapa, fotograma a fotograma, e Bloodshot córtaos, ponlles os títulos, o gran e a cor, e súmalles o son. Houbo que amoldarse nunha cousa: abre trinta e dous vídeos á vez como moito, e había máis planos, así que primeiro se pegan todos nun. E o seu detector de escintileos serviu para máis do previsto. Atopou unha cámara que se movía demasiado á présa preto da costa, e iso arranxouse tamén na web. Está todo [no repositorio](https://github.com/borjapazr/bpaz.dev/blob/main/docs/design/trailer.md).

O malo? Que vai pola versión 0.1, que avisan de que vai cambiar moito e que o 3D, a boa velocidade, pide un Mac con Apple Silicon. E que mover un plano medio segundo é editar un ficheiro, non arrastrar unha caixa. Está feito para quen prefire o primeiro.

## Quen é Anomaly

Dous compañeiros da primeira semana de universidade en Waterloo, **Jay V** e **Frank Wang**. En 2021 pasaron por Y Combinator con [SST](https://github.com/anomalyco/sst), unha ferramenta para montar aplicacións na nube. Despois chegaron **Dax Raad** e **Adam Elmore**. Tamén venden [café desde a terminal](https://www.terminal.shop), e é literal: conéctaste por SSH e pides unha bolsa. O primeiro ano foron máis de cen mil dólares de café.[^tfn]

En 2025 sacaron **OpenCode**, un axente de programación aberto que funciona co modelo que queiras, e hoxe é dos proxectos máis populares de GitHub, con case 239.000 estrelas.[^orgs] Arredor foi medrando unha familia:

- **[OpenTUI](https://github.com/anomalyco/opentui)**, para facer interfaces de terminal.
- **[models.dev](https://github.com/anomalyco/models.dev)**, un catálogo aberto de modelos de intelixencia artificial.
- **[OpenAuth](https://github.com/anomalyco/openauth)**, para o inicio de sesión.
- **[Hex](https://github.com/anomalyco/hex)**, a aplicación de Langton para ditarlle ao ordenador, e **[Rune](https://github.com/anomalyco/rune)**, co que se debuxan as súas fiestras. Os dous, polo de agora, en Rust.

Viven de dar acceso a modelos: créditos que se gastan segundo o uso e unha subscrición, [Go](https://opencode.ai/docs/go/), desde 10 dólares ao mes. En xullo contaban uns 160.000 subscritores.[^aie] Na súa [páxina de inicio](https://anoma.ly) nin o mencionan. Ensinan un concurso de preguntas e unha travesía en bici pola Antártida.

## Que queren con isto

O que dixeron eles:

- **Que é para usalo.** «Isto non é un proxecto experimental que lanzamos por aí», escribiu Dax Raad o día da estrea. Todo o que constrúan, dos servizos aos videoxogos, irá en Blood.[^tests]
- **Que vai ser pronto.** Langton quere case todo o software da empresa reescrito en seis meses, contados desde novembro.[^announce]
- **Que o cambio é de costumes.** «Agora nin lemos o código nin escribimos o código, máis ou menos», di nunha entrevista. Se o que aprende é o axente, unha linguaxe pode permitirse ser máis rara, e depender menos de bibliotecas doutros.[^interview]

O que non dixeron, ou polo menos non aparece en ningunha destas fontes: cando chegará a 1.0, se pensan gañar cartos coa linguaxe e por que se chama así.

O que se pode deducir, e xa é deducir: a unha empresa que vende ferramentas para axentes vénlle moi ben unha linguaxe na que os axentes agarden menos. E vénlle ben que a usen outros, porque cada un deses catro mil avisos é unha proba que non tivo que facer na casa.

## Que lles deixa aos demais

Aínda que Blood quedase en nada, hai cousas que xa se poden copiar:

1. **Un banco de probas á vista.** Ideas que levaban anos en linguaxes minoritarias, xuntas e con moita xente intentando rompelas.
2. **Un compilador que explica que facer.** Unha mensaxe que di que falta e onde poñelo sérvelle a unha máquina, e a unha persoa un venres pola tarde.
3. **O costume de ensinar as derrotas.** Unha táboa co que perdes vale máis ca outra co que gañas.
4. **A pregunta.** Cando quen escribe non se cansa, que parte do traballo estorba? Non fai falta cambiar de linguaxe para miralo. Abonda con cronometrar as probas.

## O que pode saír mal

- **A memoria non está a salvo de todo.** O seu comprobador «aínda acepta algúns programas inseguros». É a promesa principal, e aínda non se cumpre.[^security]
- **A criptografía non a revisou ninguén de fóra.** Eles mesmos piden non a usar en produción e poñer diante un servidor dos de sempre.[^security]
- **Hai que fiarse dun ficheiro.** Blood compílase con Blood, así que para empezar desde cero precisas un executable seu de 49 megas. En Hacker News pediron outro camiño o primeiro día.[^hn]
- **Pódese copiar, pero non axudar.** O código é aberto, e aínda así non aceptan cambios de fóra. Só avisos.[^readme]
- **Depende dunha soa empresa.** E case dous de cada tres cambios asínaos a mesma persoa.[^repo]
- **O anuncio foi máis lonxe ca os datos.** «Máis rápida que Rust» é unha frase moi curta para todo o que liches máis arriba. Tamén llelo dixeron o primeiro día, e con menos paciencia.[^hn]

> Unha linguaxe escríbese en doce horas. A confianza non.

## Entón, próboa?

Para unha ferramenta pequena, un xogo ou un sábado de chuvia, si. Instálase cunha liña e o compilador explícase ben. Para algo do que dependa outra xente, aínda non. Niso coinciden quen a probou e quen a fai.[^tests] Rust, Go e Zig seguen onde estaban.

Se só queres quedar cunha cousa, que sexa a pregunta da cola. Mide canto tardan as túas probas, mira cales se repiten sen que cambiase nada, e empeza por aí. Para iso non fai falta ningunha linguaxe nova.

[^interview]: JP Caparas, [Seven takeaways from Kit Langton's interview on Blood](https://news.sulat.com/2026/12/24/kit-langton-blood-interview/), 24 de decembro de 2026, sobre a entrevista de Joel Hooks. O das dúas semanas cóntao Langton en X o 22 de decembro, e recólleo [o mesmo medio](https://news.sulat.com/2026/12/23/blood-compiler/).

[^repo]: [anomalyco/blood](https://github.com/anomalyco/blood) en GitHub, mirado o 2 de xaneiro de 2027: 35.861 estrelas, 3.865 avisos e cambios abertos, e 5.180 dos seus 7.983 cambios asinados por Kit Langton.

[^readme]: Anomaly, [a portada de Blood](https://github.com/anomalyco/blood#readme), 2 de xaneiro de 2027.

[^announce]: JP Caparas, [Blood programming language ships its first program](https://news.sulat.com/2026/12/11/blood-language/), 11 de decembro de 2026, que cita a Langton. As dez: Unison, Haskell, Scala, Rust, Zig, TypeScript, Koka, Elm, Swift e Lean.

[^ours]: Executado para este artigo o 2 de xaneiro de 2027 nun Mac con Apple Silicon, con Blood 0.0.23 e Bloodshot 0.1.1. O exemplo das páxinas é da portada de Blood.

[^security]: Anomaly, [a política de seguridade de Blood](https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md), 2 de xaneiro de 2027.

[^memory]: [O libro de Rust](https://doc.rust-lang.org/book/ch04-00-understanding-ownership.html), [a guía do recolledor de Go](https://go.dev/doc/gc-guide) e [a referencia de Zig](https://ziglang.org/documentation/master/#Lifetime-and-Ownership), 2 de xaneiro de 2027.

[^bgrep]: JP Caparas, [Blood programming language ships its first program](https://news.sulat.com/2026/12/11/blood-language/), con bgrep 0.1.5 e ripgrep 16, 11 de decembro de 2026.

[^bitdoze]: Bitdoze, [Blood programming language](https://www.bitdoze.com/blood-programming-language/), con bgrep 0.1.9 e ripgrep 15.1, 24 de decembro de 2026.

[^tests]: JP Caparas, [Testing Blood, the new language from OpenCode's makers](https://news.sulat.com/2026/12/23/blood-compiler/), con Blood 0.0.19, 23 de decembro de 2026. Recolle tamén o que publicaron Langton e Raad.

[^benchmarks]: Anomaly, [as probas de Blood](https://github.com/anomalyco/blood-benchmarks), coa versión 0.0.17. Eles mesmos chámanlles exploratorias.

[^hn]: Fío de [Hacker News](https://news.ycombinator.com/item?id=51013015) do 22 de decembro de 2026. Falan burntsushi, que é o autor de ripgrep, stabbles e emnudge.

[^apps]: Anomaly, [o cartafol de programas de Blood](https://github.com/anomalyco/blood/tree/dev/apps), 2 de xaneiro de 2027.

[^bloodshot]: Anomaly, [a portada de Bloodshot](https://github.com/anomalyco/bloodshot#readme), 2 de xaneiro de 2027.

[^tfn]: Akansha Dimri, [OpenCode: the background story](https://techfundingnews.com/opencode-the-background-story-on-the-most-popular-open-source-coding-agent-in-the-world/), Tech Funding News, 13 de xaneiro de 2026.

[^aie]: [Ficha de OpenCode en AI Engineer](https://ai.engineer/orgs/opencode), revisada o 28 de agosto de 2026. Recolle o que contou a empresa.

[^orgs]: [Os repositorios de Anomaly](https://github.com/anomalyco), 2 de xaneiro de 2027.
