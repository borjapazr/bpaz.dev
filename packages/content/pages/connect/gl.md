---
title: Conecta o teu asistente
summary: Esta web tamén se deixa usar por máquinas. O teu asistente, o teu lector de novas ou o teu programa poden entrar, buscar e preguntarlle a Jen. Sen clave e sen rexistro.
---

Case todo o que podes facer aquí co rato pódeo facer tamén unha máquina no teu nome: ler, buscar, preguntarlle a Jen. Hai unha porta para cada caso, e :circle[ningunha] pide que te rexistres.

| Se…                                        | A túa porta é                                    |
| ------------------------------------------ | ------------------------------------------------ |
| queres saber cando escriba algo            | [RSS](#sen-programar-nada)                       |
| usas Claude, ChatGPT, Cursor ou semellante | [MCP](#o-teu-asistente-con-mcp)                  |
| o teu navegador ten o seu propio axente    | [WebMCP](#o-teu-navegador-con-webmcp)            |
| estás a escribir un programa               | [A API](#o-teu-programa-coa-api)                 |
| tes un axente que fala con outros          | [A2A](#o-teu-axente-con-a2a)                     |
| queres a Jen na túa propia pantalla        | [AG-UI e A2UI](#a-túa-pantalla-con-ag-ui-e-a2ui) |
| só queres o texto, limpo                   | [Markdown](#sen-programar-nada)                  |

## Sen programar nada

**Para ler o novo**, pega este enderezo no teu lector de RSS. Hai un por idioma:

```text title="RSS"
https://bpaz.dev/gl/feed.xml
```

**Para ler sen adornos**, engade `.md` ao final de calquera enderezo. Recibes a mesma páxina en Markdown, que ademais lle custa a unha IA moito menos ca a dos debuxos:

```text title="Markdown"
https://bpaz.dev/gl/about.md
```

**Para que o faga o teu asistente**, aínda que non teña nada instalado, abonda con que saiba abrir páxinas. Dálle isto:

```text title="Para pegar no teu asistente"
Le https://bpaz.dev/llms.txt e cóntame quen é Borja Paz
e que escribiu sobre intelixencia artificial.
```

## O teu asistente, con MCP

[MCP](https://modelcontextprotocol.io) é o enchufe co que os asistentes usan ferramentas doutros. Aquí hai catro:

| Ferramenta   | Que fai                             |
| ------------ | ----------------------------------- |
| `search`     | Busca en toda a web                 |
| `read`       | Le unha páxina enteira, sen adornos |
| `ask_jen`    | Pregúntalle á pega                  |
| `show_place` | Ensina un sitio do mapa             |

Na maioría das aplicacións está nos axustes, no apartado de conectores. Escolles engadir un propio e pegas o enderezo:

```text title="Enderezo do conector"
https://bpaz.dev/api/mcp
```

En [Claude Code](https://code.claude.com/docs/es/overview) é unha orde:

```sh title="Claude Code"
claude mcp add --transport http bpaz https://bpaz.dev/api/mcp
```

E se a túa ferramenta se configura cun ficheiro, será algo así:

```json title="mcp.json"
{
  "mcpServers": {
    "bpaz": { "type": "http", "url": "https://bpaz.dev/api/mcp" }
  }
}
```

Xa está. Para probalo, dille isto:

```text title="Para probalo"
Pregúntalle a bpaz que é un furancho.
```

```text title="E para velo"
Ensíname o faro no mapa de bpaz.
```

Se o teu asistente sabe ensinar tarxetas, sairache :light[o plano de Galicia na propia conversa], cos seus puntos para ir dun sitio a outro. Se non, contaracho con palabras.

:::note

**Dúas cousas en probas.** O teu asistente pode pedir que o avisen cando publico un artigo, e aprender de aquí mesmo como se fala de min. Son dúas extensións de MCP acabadas de saír, [Events](https://modelcontextprotocol.io/extensions/events/overview) e [Skills](https://modelcontextprotocol.io/extensions/skills/overview), e aínda non as entenden todos.

:::

## O teu navegador, con WebMCP

[WebMCP](https://webmachinelearning.github.io/webmcp/) é unha proposta recente para que unha páxina lle conte ao navegador que sabe facer. Se o teu a entende, non hai nada que instalar: abres a web e o seu axente atopa :light[once ferramentas]. Pode buscar, ler, abrir un artigo, levarte polo mapa, achegalo ou poñelo de noite, e ti velo pasar na pantalla.

:::note

**Para velo hoxe** fai falta Chrome. Escribe `chrome://flags/#enable-webmcp-testing` na barra de enderezos, actívao e volve aquí. As ferramentas saen nas de desenvolvemento, en _Application › WebMCP_, e pódense usar a man.

:::

## O teu programa, coa API

Unha pregunta, unha resposta e de onde sae:

```sh title="Preguntar"
curl https://bpaz.dev/api/ask \
  --header 'content-type: application/json' \
  --data '{"question": "Onde traballa Borja?", "locale": "gl"}'
```

```json title="O que volve"
{
  "text": "Desde maio de 2026, en Inditex…",
  "citations": [{ "id": "place:inditex", "title": "Inditex", "href": "/gl/world/inditex" }],
  "source": "model"
}
```

`source` di quen contestou: `model` se foi Jen pensando, e `search` se foi o seu buscador. Pódese chamar desde calquera páxina, porque non hai sesión nin cookies que protexer:

```js title="Desde a túa web"
const answer = await fetch('https://bpaz.dev/api/ask', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ question: 'Que é un hórreo?', locale: 'gl' }),
}).then((response) => response.json());
```

Está descrita enteira en [`/api/openapi.json`](https://bpaz.dev/api/openapi.json). E para unha tarxeta de visita, desde unha terminal abonda con isto:

```sh title="Terminal"
curl bpaz.dev --location
```

## O teu axente, con A2A

Con [A2A](https://a2a-protocol.org), un axente fala con outro sen saber como está feito. Jen ten a súa tarxeta de presentación en [`/.well-known/agent-card.json`](https://bpaz.dev/.well-known/agent-card.json) e atende en `/api/a2a`:

```sh title="De axente a axente"
curl https://bpaz.dev/api/a2a \
  --header 'content-type: application/json' \
  --data '{
    "jsonrpc": "2.0", "id": 1, "method": "message/send",
    "params": { "message": {
      "role": "user", "messageId": "1",
      "parts": [{ "kind": "text", "text": "Que escribiu Borja?" }]
    } }
  }'
```

Con `message/stream` no canto de `message/send`, o teu axente pode vela contestar palabra a palabra.

## A túa pantalla, con AG-UI e A2UI

Se queres ensinar a Jen mentres escribe, `/api/agent` fala [AG-UI](https://docs.ag-ui.com): palabra a palabra, co que está a buscar en cada momento. É a mesma porta que usa esta web, así que non hai unha versión de segunda.

Cando debuxa algo, como un percorrido ou unha lista de sitios, descríbeo con [A2UI](https://a2ui.org), e a túa pantalla píntao á súa maneira. As pezas que coñece están en [`/api/a2ui/catalog.json`](https://bpaz.dev/api/a2ui/catalog.json).

## Se a túa máquina chega soa

Un axente que só sabe o nome do dominio tamén se orienta. Estes documentos contan o demais, cada un segundo a súa norma:

| Documento                                                                                      | Que di                            |
| ---------------------------------------------------------------------------------------------- | --------------------------------- |
| [`/llms.txt`](https://bpaz.dev/llms.txt)                                                       | Que páxinas hai                   |
| [`/.well-known/ard.json`](https://bpaz.dev/.well-known/ard.json)                               | Que servizos hai, e onde          |
| [`/.well-known/agent-card.json`](https://bpaz.dev/.well-known/agent-card.json)                 | Quen é Jen, para outro axente     |
| [`/.well-known/agent-skills/index.json`](https://bpaz.dev/.well-known/agent-skills/index.json) | Como se usa esta web, paso a paso |
| [`/.well-known/api-catalog`](https://bpaz.dev/.well-known/api-catalog)                         | As API                            |
| [`/sitemap.xml`](https://bpaz.dev/sitemap.xml)                                                 | Todos os enderezos                |

## Canto se pode usar

Entrar é de balde e sen rexistro, así que hai uns topes para que ninguén deixe sen sitio aos demais. Cóntanse dúas cousas por separado, porque unha case non custa nada e a outra si:

:::figures

- **60** chamadas por minuto
- **4** preguntas a Jen por minuto
- **20** preguntas a Jen ao día

:::

**Unha chamada** é cada vez que a túa máquina lle pide algo a un enderezo que empeza por `/api`, sexa o que sexa: buscar, ler, ensinar un sitio ou preguntar. Case non custan nada, e o tope está para que ninguén bloquee a porta.

**Unha pregunta a Jen** é algo que contesta ela, pensando cun modelo de IA. Cada unha custa cartos, e por iso hai moitas menos. Son as de `ask_jen`, `/api/ask`, `/api/agent` e `/api/a2a`.

Así que preguntarlle a Jen :circle[conta dúas veces]: gasta unha chamada e gasta unha pregunta. Ler a web, o Markdown ou o RSS non gasta nada.

**Se te pasas de chamadas**, a resposta é un `429`, e a súa cabeceira `retry-after` di cantos segundos faltan para volver. Nunca é máis dun minuto.

**Se se acaban as preguntas**, non hai ningún erro: no canto de Jen contesta o seu buscador, e nótalo porque `source` di `search`. Pasa o mesmo cando se esgota o orzamento que hai cada día para todos.

:::note

**A conta vai coa túa conexión, non co teu programa.** O que lle escribes a Jen nesta web e o que lle pregunta o teu asistente desde a mesma wifi saen do mesmo sitio. E se o teu asistente chama desde os servidores da súa empresa, como fan Claude e ChatGPT, esa conta repártese entre todos os que entran por aí.

:::

## As normas da casa

- **Aquí vense ler.** Ningunha porta escribe, envía nin compra nada.
- **Unha máquina sabe o mesmo ca ti.** Nada do que non estea escrito na web sae por ningunha destas portas.
- **O que preguntes non se garda.** Está contado en [Privacidade](/gl/privacy).

Montaches algo con isto? Cóntamo: no [porto](/gl/world/harbour) está como atoparme. E [o código](https://github.com/borjapazr/bpaz.dev) está aberto.
