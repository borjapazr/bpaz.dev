# Other agents

People are not the only ones who visit a website any more. Everything that somebody can read or do here, an agent can too, with the same limits and no key. [B]

- [How they arrive](#how-they-arrive) · [How they find it](#how-they-find-it) · [In the browser: WebMCP](#in-the-browser-webmcp) · [Trying it](#trying-it) · [Rules](#rules)

## How they arrive

Seven doors, one house. Behind the ones that answer questions there is a single use case, [`answer-question`](../../apps/assistant/README.md), with its sources and its limits.

| Door                                                      | For                                                                       | Where                                                                |
| --------------------------------------------------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| **Markdown**                                              | Reading a page for a tenth of what its HTML costs                         | Any address with `.md`, or with `Accept: text/markdown`              |
| [**llms.txt**](https://llmstxt.org)                       | Knowing which pages there are                                             | `/llms.txt`                                                          |
| [**MCP**](https://modelcontextprotocol.io)                | An assistant that wants to search, read or ask                            | `/api/mcp`: tools `search`, `read` and `ask_jen`, pages, two prompts |
| [**A2A**](https://a2a-protocol.org)                       | An agent that wants to talk to Jen, in versions 1.0 and 0.3               | `/api/a2a`                                                           |
| [**AG-UI**](https://docs.ag-ui.com)                       | A screen that wants to show her while she writes. **Our website uses it** | `/api/agent`                                                         |
| [**A2UI**](https://a2ui.org)                              | What she draws: five components of our own catalogue                      | Inside AG-UI, and `/api/a2ui/catalog.json`                           |
| [**WebMCP**](https://webmachinelearning.github.io/webmcp) | The agent of the browser of the visitor                                   | The page offers eleven tools                                         |

There is a plain one too: `POST /api/ask`, described in `/api/openapi.json`.

**All of it is told to people in [`/es/connect`](https://bpaz.dev/es/connect)**, with what to copy for each case, from a reader of news to a program. It is written in [`packages/content/pages/connect`](../../packages/content/pages/connect), and Jen knows it: whoever opens a new door writes it there too.

## How they find it

An agent that knows nothing but the domain starts at the catalogue, and from there every link leads to a document that exists. Each one follows its specification:

| Document                               | Follows                                                                                                               |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `/.well-known/ard.json`                | [Agentic Resource Discovery](https://github.com/ards-project/ard-spec), also at `ai-catalog.json`, its name of before |
| `/api/mcp/server-card`                 | [SEP-2127](https://modelcontextprotocol.io/seps/2127-mcp-server-cards), final since October 2026                      |
| `/.well-known/agent-card.json`         | [A2A](https://a2a-protocol.org/latest/specification)                                                                  |
| `/.well-known/agent-skills/index.json` | [Agent Skills Discovery](https://github.com/cloudflare/agent-skills-discovery-rfc) 0.2                                |
| `/.well-known/api-catalog`             | [RFC 9727](https://www.rfc-editor.org/info/rfc9727)                                                                   |

Every page names its Markdown and the catalogues in its `Link` header, and `robots.txt` says that assistants may read and quote. **It says nothing about training: that is for Borja to decide.** [P]

Each server describes itself. The assistant writes the cards, next to the doors they talk about, in [`http/discovery.ts`](../../apps/assistant/src/http/discovery.ts). The website writes the Markdown, in [`agents/`](../../apps/web/src/agents). So a card cannot say something that its server does not do.

## In the browser: WebMCP

The agent of the visitor uses the page in front of them, and they see it happen. The tools are the [same actions](decisions/0005-one-definition-per-action.md) as the buttons and Jen: she answers with one or several of them, and the page does them one after another with the same code that a tool of WebMCP runs. "Take me to Vigo, make it rain and come closer" are three.

| The visitor says              | Tools                                      | What it does not do alone                                      |
| ----------------------------- | ------------------------------------------ | -------------------------------------------------------------- |
| "What does he do?"            | `search_site`, `read_page`                 | Nothing moves on the screen: they only read                    |
| "What is this?"               | `look_at_screen`                           | It tells what is in front, and nothing of who is looking       |
| "Show me where he worked"     | `go_to_place`, `start_tour`, `follow_tour` | A tour does not walk by itself: the visitor goes at their pace |
| "Closer. Now from above"      | `move_map`                                 |                                                                |
| "I want to see the whale"     | `show_on_map`                              | A secret is offered as a hint first                            |
| "Open what he wrote about it" | `search_site`, `open_page`                 | It never leaves this site                                      |
| "I cannot read this"          | `change_display`                           |                                                                |
| "Ask the bird"                | `ask_jen`                                  | It is seen in the conversation, and counts for the limits      |

- Names of 30 characters, descriptions of 500 that say what and when, answers of 1,500. A long page comes in parts and says where to go on.
- What goes wrong is **given back with what to do next**, never thrown: a browser turns what is thrown into an error without a reason.
- Only `search_site`, `read_page` and `look_at_screen` say that they only read. The rest change what the visitor sees.
- The API is changing its name: Chrome tries `document.modelContext`, and the draft of December says `window.toolManager`. The page looks for both.
- What is asked of the map goes through [`map-remote.ts`](../../apps/web/src/shared/stage/map-remote.ts), which waits for the map if it is still on its way.
- A browser without it does not download a single line of this.

## Trying it

```sh
pnpm dev:claude                                          # the site, with Jen on your own Claude
claude mcp add --transport http bpaz http://localhost:3001/api/mcp
curl http://localhost:3000/es/world/vigo.md
curl http://localhost:3000/.well-known/ard.json
```

WebMCP needs Chrome with `chrome://flags/#enable-webmcp-testing`. The tools appear in the developer tools, in **Application › WebMCP**, where they can be used by hand. A [journey](testing.md) does it in every commit.

## Rules

1. **Reading only.** No door writes, sends or buys anything. Mastra can open many more, and they stay closed.
2. **Same limits as a person.** Whoever comes through MCP or A2A is a visitor: 60 calls a minute at any door, and the [questions of Jen](assistant.md#limits). Beyond that the answer is a `429` that says when to come back.
3. **Nothing that the website does not say.** Not even to another machine.
4. **An unfinished standard lives in one file**, so that following its next version is changing that file.
