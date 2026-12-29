---
title: Conecta tu asistente
summary: Esta web también se deja usar por máquinas. Tu asistente, tu lector de noticias o tu programa pueden entrar, buscar y preguntarle a Jen. Sin clave y sin registro.
---

Casi todo lo que puedes hacer aquí con el ratón lo puede hacer también una máquina en tu nombre: leer, buscar, preguntarle a Jen. Hay una puerta para cada caso, y :circle[ninguna] pide que te registres.

| Si…                                     | Tu puerta es                                  |
| --------------------------------------- | --------------------------------------------- |
| quieres enterarte cuando escriba algo   | [RSS](#sin-programar-nada)                    |
| usas Claude, ChatGPT, Cursor o parecido | [MCP](#tu-asistente-con-mcp)                  |
| tu navegador tiene su propio agente     | [WebMCP](#tu-navegador-con-webmcp)            |
| estás escribiendo un programa           | [La API](#tu-programa-con-la-api)             |
| tienes un agente que habla con otros    | [A2A](#tu-agente-con-a2a)                     |
| quieres a Jen en tu propia pantalla     | [AG-UI y A2UI](#tu-pantalla-con-ag-ui-y-a2ui) |
| solo quieres el texto, limpio           | [Markdown](#sin-programar-nada)               |

## Sin programar nada

**Para leer lo nuevo**, pega esta dirección en tu lector de RSS. Hay una por idioma:

```text title="RSS"
https://bpaz.dev/es/feed.xml
```

**Para leer sin adornos**, añade `.md` al final de cualquier dirección. Recibes la misma página en Markdown, que además le cuesta a una IA mucho menos que la de los dibujos:

```text title="Markdown"
https://bpaz.dev/es/about.md
```

**Para que lo haga tu asistente**, aunque no tenga nada instalado, basta con que sepa abrir páginas. Dale esto:

```text title="Para pegar en tu asistente"
Lee https://bpaz.dev/llms.txt y cuéntame quién es Borja Paz
y qué ha escrito sobre inteligencia artificial.
```

## Tu asistente, con MCP

[MCP](https://modelcontextprotocol.io) es el enchufe con el que los asistentes usan herramientas de otros. Aquí hay cuatro:

| Herramienta  | Qué hace                           |
| ------------ | ---------------------------------- |
| `search`     | Busca en toda la web               |
| `read`       | Lee una página entera, sin adornos |
| `ask_jen`    | Le pregunta a la urraca            |
| `show_place` | Enseña un sitio del mapa           |

En la mayoría de las aplicaciones está en los ajustes, en el apartado de conectores. Eliges añadir uno propio y pegas la dirección:

```text title="Dirección del conector"
https://bpaz.dev/api/mcp
```

En [Claude Code](https://code.claude.com/docs/es/overview) es una orden:

```sh title="Claude Code"
claude mcp add --transport http bpaz https://bpaz.dev/api/mcp
```

Y si tu herramienta se configura con un archivo, será algo así:

```json title="mcp.json"
{
  "mcpServers": {
    "bpaz": { "type": "http", "url": "https://bpaz.dev/api/mcp" }
  }
}
```

Ya está. Para probarlo, dile esto:

```text title="Para probarlo"
Pregúntale a bpaz qué es un furancho.
```

```text title="Y para verlo"
Enséñame el faro en el mapa de bpaz.
```

Si tu asistente sabe enseñar tarjetas, te saldrá :light[el plano de Galicia en la propia conversación], con sus puntos para ir de un sitio a otro. Si no, te lo contará con palabras.

:::note

**Dos cosas en pruebas.** Tu asistente puede pedir que le avisen cuando publico un artículo, y aprender de aquí mismo cómo se habla de mí. Son dos extensiones de MCP recién salidas, [Events](https://modelcontextprotocol.io/extensions/events/overview) y [Skills](https://modelcontextprotocol.io/extensions/skills/overview), y todavía no las entienden todos.

:::

## Tu navegador, con WebMCP

[WebMCP](https://webmachinelearning.github.io/webmcp/) es una propuesta reciente para que una página le cuente al navegador qué sabe hacer. Si el tuyo la entiende, no hay nada que instalar: abres la web y su agente encuentra :light[once herramientas]. Puede buscar, leer, abrir un artículo, llevarte por el mapa, acercarlo o ponerlo de noche, y tú lo ves pasar en la pantalla.

:::note

**Para verlo hoy** hace falta Chrome. Escribe `chrome://flags/#enable-webmcp-testing` en la barra de direcciones, actívalo y vuelve aquí. Las herramientas salen en las de desarrollo, en _Application › WebMCP_, y se pueden usar a mano.

:::

## Tu programa, con la API

Una pregunta, una respuesta y de dónde sale:

```sh title="Preguntar"
curl https://bpaz.dev/api/ask \
  --header 'content-type: application/json' \
  --data '{"question": "¿Dónde trabaja Borja?", "locale": "es"}'
```

```json title="Lo que vuelve"
{
  "text": "Desde mayo de 2026, en Inditex…",
  "citations": [{ "id": "place:inditex", "title": "Inditex", "href": "/es/world/inditex" }],
  "source": "model"
}
```

`source` dice quién ha contestado: `model` si ha sido Jen pensando, y `search` si ha sido su buscador. Se puede llamar desde cualquier página, porque no hay sesión ni cookies que proteger:

```js title="Desde tu web"
const answer = await fetch('https://bpaz.dev/api/ask', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ question: '¿Qué es un hórreo?', locale: 'es' }),
}).then((response) => response.json());
```

Está descrita entera en [`/api/openapi.json`](https://bpaz.dev/api/openapi.json). Y para una tarjeta de visita, desde una terminal basta con esto:

```sh title="Terminal"
curl bpaz.dev --location
```

## Tu agente, con A2A

Con [A2A](https://a2a-protocol.org), un agente habla con otro sin saber cómo está hecho. Jen tiene su tarjeta de presentación en [`/.well-known/agent-card.json`](https://bpaz.dev/.well-known/agent-card.json) y atiende en `/api/a2a`:

```sh title="De agente a agente"
curl https://bpaz.dev/api/a2a \
  --header 'content-type: application/json' \
  --data '{
    "jsonrpc": "2.0", "id": 1, "method": "message/send",
    "params": { "message": {
      "role": "user", "messageId": "1",
      "parts": [{ "kind": "text", "text": "¿Qué ha escrito Borja?" }]
    } }
  }'
```

Con `message/stream` en lugar de `message/send`, tu agente la ve contestar palabra a palabra.

## Tu pantalla, con AG-UI y A2UI

Si quieres enseñar a Jen mientras escribe, `/api/agent` habla [AG-UI](https://docs.ag-ui.com): palabra a palabra, con lo que está buscando en cada momento. Es la misma puerta que usa esta web, así que no hay una versión de segunda.

Cuando dibuja algo, como un recorrido o una lista de sitios, lo describe con [A2UI](https://a2ui.org), y tu pantalla lo pinta a su manera. Las piezas que conoce están en [`/api/a2ui/catalog.json`](https://bpaz.dev/api/a2ui/catalog.json).

## Si tu máquina llega sola

Un agente que solo sabe el nombre del dominio también se orienta. Estos documentos cuentan lo demás, cada uno según su norma:

| Documento                                                                                      | Qué dice                          |
| ---------------------------------------------------------------------------------------------- | --------------------------------- |
| [`/llms.txt`](https://bpaz.dev/llms.txt)                                                       | Qué páginas hay                   |
| [`/.well-known/ard.json`](https://bpaz.dev/.well-known/ard.json)                               | Qué servicios hay, y dónde        |
| [`/.well-known/agent-card.json`](https://bpaz.dev/.well-known/agent-card.json)                 | Quién es Jen, para otro agente    |
| [`/.well-known/agent-skills/index.json`](https://bpaz.dev/.well-known/agent-skills/index.json) | Cómo se usa esta web, paso a paso |
| [`/.well-known/api-catalog`](https://bpaz.dev/.well-known/api-catalog)                         | Las API                           |
| [`/sitemap.xml`](https://bpaz.dev/sitemap.xml)                                                 | Todas las direcciones             |

## Cuánto se puede usar

Entrar es gratis y sin registro, así que hay unos topes para que nadie deje sin sitio a los demás. Se cuentan dos cosas por separado, porque una apenas cuesta nada y la otra sí:

:::figures

- **60** llamadas por minuto
- **4** preguntas a Jen por minuto
- **20** preguntas a Jen al día

:::

**Una llamada** es cada vez que tu máquina le pide algo a una dirección que empieza por `/api`, sea lo que sea: buscar, leer, enseñar un sitio o preguntar. Apenas cuestan nada, y el tope está para que nadie bloquee la puerta.

**Una pregunta a Jen** es algo que contesta ella, pensando con un modelo de IA. Cada una cuesta dinero, y por eso hay muchas menos. Son las de `ask_jen`, `/api/ask`, `/api/agent` y `/api/a2a`.

Así que preguntarle a Jen :circle[cuenta dos veces]: gasta una llamada y gasta una pregunta. Leer la web, el Markdown o el RSS no gasta nada.

**Si te pasas de llamadas**, la respuesta es un `429`, y su cabecera `retry-after` dice cuántos segundos faltan para volver. Nunca es más de un minuto.

**Si se acaban las preguntas**, no hay ningún error: en lugar de Jen contesta su buscador, y lo notas porque `source` dice `search`. Pasa lo mismo cuando se agota el presupuesto que hay cada día para todos.

:::note

**La cuenta va con tu conexión, no con tu programa.** Lo que escribes a Jen en esta web y lo que le pregunta tu asistente desde el mismo wifi salen del mismo sitio. Y si tu asistente llama desde los servidores de su empresa, como hacen Claude y ChatGPT, esa cuenta se reparte entre todos los que entran por ahí.

:::

## Las normas de la casa

- **Aquí se viene a leer.** Ninguna puerta escribe, envía ni compra nada.
- **Una máquina sabe lo mismo que tú.** Nada de lo que no esté escrito en la web sale por ninguna de estas puertas.
- **Lo que preguntes no se guarda.** Está contado en [Privacidad](/es/privacy).

¿Has montado algo con esto? Cuéntamelo: en [el puerto](/es/world/harbour) está cómo encontrarme. Y [el código](https://github.com/borjapazr/bpaz.dev) está abierto.
