# The assistant

The backend of the site. It does one thing: a visitor asks, and **Jen** answers with sources, or says that she does not know.

Jen is an agent of [Mastra](https://mastra.ai). Around her there is a small server made with [Hono](https://hono.dev). It has one door for each kind of visitor, and all of them lead to the same question, with the same limits. Mastra can publish many more by itself; here they stay closed, because each one would be a way to spend the budget without going through them.

```
src/
├── main.ts             reads the settings and starts the server
├── server.ts           joins everything and listens
├── http/               the doors
│   ├── ag-ui.ts        the website, and any other screen: the answer while it is written
│   ├── mcp/            assistants: search, read, ask and the card of a place
│   ├── a2a.ts          other agents
│   └── discovery.ts    the documents that say all of this to who arrives
├── answer-question/    domain · application · adapters
├── limit-usage/        domain · adapters
├── mastra/             ← everything that is Mastra
│   ├── index.ts        the instance: what Studio opens and the server uses
│   ├── agents/jen.ts   who she is and how she must answer
│   ├── skills/         what she only reads when it is needed: how to make a tour
│   ├── tools/          what she can do: search what Borja has published
│   └── scorers/        how an answer is measured
└── shared/config.ts    settings, checked when it starts
dev/                    the Claude Code of your computer as a model. It never gets published
evals/                  her exam: eighty-six questions, in three languages
```

| Door              | For                                                                               |
| ----------------- | --------------------------------------------------------------------------------- |
| `POST /api/agent` | AG-UI, which is what the website uses                                             |
| `POST /api/ask`   | One question, one answer. Described in `/api/openapi.json`                        |
| `/api/mcp`        | MCP, with its card in `/api/mcp/server-card`                                      |
| `POST /api/a2a`   | A2A, with its card in `/.well-known/agent-card.json`                              |
| `/.well-known/…`  | The catalogue of all of it. See [Other agents](../../docs/architecture/agents.md) |
| `GET /api/health` | Whether it is alive, and with which model                                         |

## The path of a question

```mermaid
sequenceDiagram
  participant W as Website
  participant H as http
  participant A as answer-question
  participant L as limit-usage
  participant J as Jen (Mastra)
  W->>H: question, language, page and what was said
  H->>A: only if it is well formed
  A->>A: finds sources in packages/content
  A->>L: can this visitor still ask?
  L-->>A: yes
  A->>J: question and sources
  J->>J: searches again if they are not enough
  J-->>A: the sources she stands on
  A->>A: are they among the ones she was given?
  J-->>A: the words, one after another
  A-->>W: the words, while they come
  A-->>W: links, and maybe a drawing or an action
```

If there is no key, no budget or no answer, the visitor gets what the search found. Nobody sees an error.

## Commands

| Command           | Does                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------- |
| `pnpm dev`        | Server on http://localhost:3001, and it restarts when something changes               |
| `pnpm studio`     | [Mastra Studio](https://mastra.ai/docs/studio/overview) on http://localhost:4111      |
| `pnpm dev:claude` | The same, with the Claude Code of your computer as the model                          |
| `pnpm evals`      | Her exam against the real model. With `-- --claude`, against the one of your computer |
| `pnpm build`      | One file with everything inside. The image of the server carries nothing else         |

To give her a model, copy `.env.example` to `.env`. More: [Assistant](../../docs/architecture/assistant.md).
