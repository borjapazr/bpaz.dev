---
title: Como se fixo esta web
summary: Dezanove bosquexos, unha Galicia en 3D, unha pega que contesta e un axente que escribe código. As ferramentas, o repositorio por dentro e o que saíu mal.
published: 2026-12-27
topic: web
emblem: windows
draft: true
---

Eu quería un blog. O primeiro bosquexo era un faro que ía iluminando artigos na escuridade. Gustoume, e preguntei que había arredor. Desa pregunta saíu todo o demais: un mar, unha costa, unha catedral, unha señora que vende grelos e, xa postos, Galicia enteira.

<figure><img src="/articles/how-this-site-was-made/home.avif" alt="O plano da portada, cun círculo de luz no que se ve o faro e a costa a toda cor" width="1400" height="875" loading="lazy" decoding="async"><figcaption>A portada. As liñas son o mapa debuxado e, onde cae a luz do faro, o mapa de verdade.</figcaption></figure>

## Dúas webs nunha

A regra máis importante é do sexto bosquexo: aquí hai **dúas webs nunha**. A normal é rápida, lese sen JavaScript e pesa uns 240 KB por páxina. A outra é o mapa, e só se descarga se entras. Mentres les isto non chegou ao teu aparello nin un triángulo, e hai unha proba automática que o vixía.

A terra conta quen son e o mar, o que escribo. Cada baliza que aboia a carón do faro é un artigo. Este tamén ten a súa.

## Dezanove bosquexos antes da primeira liña

Antes de empezar houbo dezanove versións de proba, feitas á présa e para tirar. Eu contaba o que quería, moitas veces de viva voz. Claude debuxábao nunha páxina que se podía abrir e tocar, e eu dicía que estaba mal. Saíron 188 comentarios, todos co seu número.

Tres costumes daqueles días aguantaron:

- **Ensinar en vez de explicar.** Cada decisión tomouse mirando algo que se movía.
- **Apuntar tamén o que gusta.** Hai unha lista do que non se toca, e salvou máis cousas ca ningunha proba.
- **Ningunha versión pode ser peor ca a anterior.** Cada bosquexo comparábase co de antes, efecto por efecto.

## Quen escribe o código

A idea e as decisións son miñas. O código escríbeo un axente, **Claude Code**, e moitos dos textos nacen tamén aí e corríxense despois. Sería raro contar como se fixo isto e calar esa parte.

Traballar así cambia de sitio o esforzo. Escribir xa non é o caro: o caro é explicar ben o que queres e comprobar o que che dan. Por iso o repositorio está cheo de cousas que non son código:

- **Un `AGENTS.md`** dunha páxina, coas ordes, onde vai cada cousa e o que non se fai nunca.
- **Vinte e dúas decisións de arquitectura**, cos seus motivos e co que se descartou.
- **Un caderno de leccións.** Cada erro que ensina algo apúntase no mesmo cambio que o arranxa. Xa pasa de cen.
- **Cambios pequenos.** Uns trinta, un detrás doutro, cada un coa súa explicación.

E como quen escribe é unha máquina, revísana outras: formato, regras, tipos, fronteiras entre módulos, código sen usar, datos privados e máis de seiscentas probas. Despois, un navegador de verdade percorre a web coma se fose unha visita, en ordenador, en móbil e co motor de Safari.

## O repositorio por dentro

É un monorepo, con pnpm e Turborepo:

```text title="bpaz.dev"
apps/
  web/          a web e o mapa: TanStack Start, React
  assistant/    Jen: Mastra e Hono
packages/
  contracts/    idiomas, sitios e accións de todos
  content/      os textos, os artigos e o buscador
  map-data/     onde está cada sitio e como se mira
art/            as pezas do mapa, para Blender
tools/          prepara ficheiros, e non chega á web
infra/          Docker e Caddy
docs/           produto, deseño, arquitectura e leccións
```

Dentro de cada aplicación non hai un cartafol de compoñentes e outro de servizos, senón **rebandas verticais**: `home`, `writing`, `world`, `assistant`. Todo o dunha cousa está xunto, e ningunha rebanda pode importar outra. O dominio, ademais, non depende de nada de fóra. Non é unha recomendación: se alguén salta o valo, a comprobación falla.

E hai unha idea que sostén o resto: **cada acción defínese unha soa vez**. Ir a un sitio, abrir un artigo ou poñer o mapa de noite son a mesma peza para un botón, para un enderezo, para Jen e para o axente doutra persoa. Por iso todo o que ela pode facer pódelo facer ti co rato.

## As ferramentas

| Para que                | Con que                                            |
| ----------------------- | -------------------------------------------------- |
| A web                   | TanStack Start, React 19, TypeScript e Vite        |
| O mapa                  | Three.js, con sombreadores propios                 |
| As pezas e a luz        | Blender, manexado con Python                       |
| Jen                     | Mastra, sobre un servidor de Hono e SQLite         |
| As probas               | Vitest e Playwright                                |
| A orde                  | Oxlint, Oxfmt, lefthook, knip e dependency-cruiser |
| Que todos teñan o mesmo | mise e pnpm                                        |
| Publicala               | Docker, Caddy e GitHub Actions                     |

Dúas teimas que recomendo. Todas as ferramentas saen dun só ficheiro, así que un ordenador novo está listo cunha orde. E ningunha versión se instala ata que leva sete días publicada: en maio de 2026 alguén coou código malicioso en 42 paquetes de TanStack, e retiráronse en cuestión de horas. Ás veces a mellor defensa é chegar tarde.

## Un país feito de datos abertos

A costa, os ríos, o relevo e as estradas saen de OpenStreetMap e Terrain Tiles. As distancias fan trampa para que caiba todo. Os rumbos, non.

As pezas son programas. O peirao, a cova ou Copita, que é unha cadela, escríbense en Python e Blender constrúeos, así que Git ensina que cambiou nunha pedra igual ca nunha función. Blender calcula tamén a luz: canto ceo ve cada recanto de Galicia. Iso viaxa gardado en cada punto, e a web só ten que multiplicar.

<figure><img src="/articles/how-this-site-was-made/night.avif" alt="Santiago de noite, coa catedral iluminada, a praza e un edificio con letras verdes" width="1400" height="788" loading="lazy" decoding="async"><figcaption>De noite, cada farol e cada ventá alumean o que teñen diante. Calcúlase unha vez e cabe nunha imaxe de 15 KB.</figcaption></figure>

Esa é case toda a receita para que vaia rápido: **facer antes, e unha soa vez, todo o que non depende de quen mira**. Non hai efectos sobre a imaxe nin segundas pasadas. No bosquexo, un fotograma de noite pasou de 27 milisegundos a 4,2 cando se refixo con esa idea. O mapa chega por capas, e con 1,5 MB xa se pode pasear mentres o resto vai aterrando.

## Un debuxo feito de mapa

O plano da portada non é unha ilustración á parte. Son once mil trazos sacados das arestas do propio mapa, desde a mesma cámara, en 79 KB. Por iso, cando pasa a luz do faro, a cor cae xusto enriba das liñas.

## Unha pega que ensina as súas fontes

Jen é unha pega porque as pegas gardan o que brilla. Por dentro é unha axente feita con Mastra, e ten unha norma que non se lle pide por favor, senón que comproba o código: se non nomea unha fonte que de verdade lle desen, a súa resposta non sae. E se non hai modelo, ou se acaba o orzamento do día, segue atopando cousas cun buscador dos de sempre.

Os axentes dos demais tamén son benvidos. Cada páxina ten a súa versión en Markdown, e pódese preguntar por MCP e por A2A.

## O que saíu mal

É a parte do repositorio que máis me gusta. Unha selección:

- **O campus de Inditex estivo xirado noventa graos** durante varias versións. Ninguén o viu ata poñelo ao lado do plano de verdade.
- **O servidor non usaba as páxinas que tiña preparadas.** Eran setenta e cinco, feitas con todo o coidado. Volvíaas debuxar en cada visita, e desde fóra parecía que todo ía ben.
- **Copita corría coas patas descolocadas.** Un día enteiro. Ía demasiado á présa para que alguén o notase.
- **O Nautilus non saía case nunca.** Compartía ruta cun pesqueiro, e unha simulación dixo que atopaba oco o 4 % do tempo.
- **Centos de navegadores de proba deixaron o ordenador sen memoria.** Comprobar tamén gasta.

<figure><img src="/articles/how-this-site-was-made/octopus.avif" alt="Un polbo xigante vermello sae do mar diante do faro" width="1400" height="788" loading="lazy" decoding="async"><figcaption>Un dos trece segredos do mapa. Se o mar ferve diante do faro, non é a auga.</figcaption></figure>

## O que levo de aquí

1. **Que o código saia barato non abarata o criterio.** Decidir que non se fai segue sendo a metade do traballo.
2. **Un límite que comproba unha máquina vale máis ca dez promesas.** O peso da web, os valos entre módulos e as fontes de Jen teñen cadanseu exame.
3. **O que non está escrito pérdese.** Un axente empeza cada día de cero, e só sabe o que o repositorio lle conta. Coas persoas pasa algo parecido, pero nótase máis tarde.

O código está en [GitHub](https://github.com/borjapazr/bpaz.dev), coas súas decisións e os seus erros. E a porta ao resto está no [mapa](/gl/world).
