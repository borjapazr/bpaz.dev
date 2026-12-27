# The assistant

The backend of the site. It does one thing: a visitor asks, and **Jen** answers with sources, or says that she does not know.

Jen is an agent of [Mastra](https://mastra.ai). Around her there is a small server made with [Hono](https://hono.dev), with two addresses: `POST /api/ask` and `GET /api/health`. Mastra can publish many more by itself; here they stay closed, because each one would be a way to spend the budget without going through the limits.

```
src/
├── main.ts             joins everything and listens
├── http/               the two public addresses
├── answer-question/    domain · application · adapters
├── limit-usage/        domain · adapters
├── mastra/             ← everything that is Mastra
│   ├── index.ts        the instance: what Studio opens and the server uses
│   ├── agents/jen.ts   who she is and how she must answer
│   ├── tools/          what she can do: search what Borja has published
│   └── scorers/        how an answer is measured
└── shared/config.ts    settings, checked when it starts
evals/                  forty questions, in three languages
```

## The path of a question

```mermaid
sequenceDiagram
  participant W as Website
  participant H as http
  participant A as answer-question
  participant L as limit-usage
  participant J as Jen (Mastra)
  W->>H: question, language and page
  H->>A: only if it is well formed
  A->>A: finds sources in packages/content
  A->>L: can this visitor still ask?
  L-->>A: yes
  A->>J: question and sources
  J->>J: searches again if they are not enough
  J-->>A: a draft that names its sources
  A->>A: throws it away if it stands on nothing
  A-->>W: answer, links and maybe an action
```

If there is no key, no budget or no answer, the visitor gets what the search found. Nobody sees an error.

## Commands

| Command       | Does                                                                             |
| ------------- | -------------------------------------------------------------------------------- |
| `pnpm dev`    | Server on http://localhost:3001, and it restarts when something changes          |
| `pnpm studio` | [Mastra Studio](https://mastra.ai/docs/studio/overview) on http://localhost:4111 |
| `pnpm evals`  | The forty questions against the real model. Needs a key                          |
| `pnpm build`  | One file with everything inside. The image of the server carries nothing else    |

To give her a model, copy `.env.example` to `.env`. More: [Assistant](../../docs/architecture/assistant.md).
