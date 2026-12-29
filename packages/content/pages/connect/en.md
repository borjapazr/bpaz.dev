---
title: Connect your assistant
summary: Machines may use this site too. Your assistant, your news reader or your program can come in, search and ask Jen. With no key and no account.
---

Almost everything that you can do here with the mouse, a machine can do in your name: read, search, ask Jen. There is a door for each case, and :circle[none] of them asks you to sign up.

| If you…                                        | Your door is                                       |
| ---------------------------------------------- | -------------------------------------------------- |
| want to know when I write something            | [RSS](#with-no-code-at-all)                        |
| use Claude, ChatGPT, Cursor or something alike | [MCP](#your-assistant-with-mcp)                    |
| have a browser with an agent of its own        | [WebMCP](#your-browser-with-webmcp)                |
| are writing a program                          | [The API](#your-program-with-the-api)              |
| have an agent that talks to others             | [A2A](#your-agent-with-a2a)                        |
| want Jen on a screen of yours                  | [AG-UI and A2UI](#your-screen-with-ag-ui-and-a2ui) |
| only want the text, clean                      | [Markdown](#with-no-code-at-all)                   |

## With no code at all

**To read what is new**, paste this address in your RSS reader. There is one for each language:

```text title="RSS"
https://bpaz.dev/en/feed.xml
```

**To read without ornaments**, add `.md` to the end of any address. You get the same page in Markdown, which also costs an AI far less than the one with the drawings:

```text title="Markdown"
https://bpaz.dev/en/about.md
```

**To have your assistant do it**, even with nothing installed, it only needs to know how to open pages. Give it this:

```text title="To paste in your assistant"
Read https://bpaz.dev/llms.txt and tell me who Borja Paz is
and what he has written about artificial intelligence.
```

## Your assistant, with MCP

[MCP](https://modelcontextprotocol.io) is the plug that assistants use for the tools of somebody else. There are four here:

| Tool         | What it does                           |
| ------------ | -------------------------------------- |
| `search`     | Looks through the whole site           |
| `read`       | Reads a whole page, with no decoration |
| `ask_jen`    | Asks the magpie                        |
| `show_place` | Shows a place of the map               |

In most applications it is in the settings, under connectors. You choose to add one of your own and paste the address:

```text title="Address of the connector"
https://bpaz.dev/api/mcp
```

In [Claude Code](https://code.claude.com/docs/en/overview) it is one command:

```sh title="Claude Code"
claude mcp add --transport http bpaz https://bpaz.dev/api/mcp
```

And if your tool is set up with a file, it will be something like this:

```json title="mcp.json"
{
  "mcpServers": {
    "bpaz": { "type": "http", "url": "https://bpaz.dev/api/mcp" }
  }
}
```

That is all. To try it, say this:

```text title="To try it"
Ask bpaz what a furancho is.
```

```text title="And to see it"
Show me the lighthouse on the map of bpaz.
```

If your assistant can show cards, you will get :light[the map of Galicia inside the conversation], with its points to go from one place to another. If it cannot, it will tell you in words.

:::note

**Two things on trial.** Your assistant can ask to be told when I publish an article, and learn right here how to talk about me. They are two extensions of MCP that have just come out, [Events](https://modelcontextprotocol.io/extensions/events/overview) and [Skills](https://modelcontextprotocol.io/extensions/skills/overview), and not everybody understands them yet.

:::

## Your browser, with WebMCP

[WebMCP](https://webmachinelearning.github.io/webmcp/) is a recent proposal that lets a page tell the browser what it can do. If yours understands it, there is nothing to install: you open the site and its agent finds :light[eleven tools]. It can search, read, open an article, take you round the map, bring it closer or make it night, and you see it happen on the screen.

:::note

**To see it today** you need Chrome. Type `chrome://flags/#enable-webmcp-testing` in the address bar, turn it on and come back. The tools are in the ones for developers, in _Application › WebMCP_, and they can be used by hand.

:::

## Your program, with the API

A question, an answer and where it comes from:

```sh title="Asking"
curl https://bpaz.dev/api/ask \
  --header 'content-type: application/json' \
  --data '{"question": "Where does Borja work?", "locale": "en"}'
```

```json title="What comes back"
{
  "text": "Since May 2026, at Inditex…",
  "citations": [{ "id": "place:inditex", "title": "Inditex", "href": "/en/world/inditex" }],
  "source": "model"
}
```

`source` says who has answered: `model` if it was Jen thinking, and `search` if it was her search. It can be called from any page, because there is no session and there are no cookies to protect:

```js title="From your site"
const answer = await fetch('https://bpaz.dev/api/ask', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ question: 'What is an hórreo?', locale: 'en' }),
}).then((response) => response.json());
```

All of it is described in [`/api/openapi.json`](https://bpaz.dev/api/openapi.json). And for a business card, from a terminal this is enough:

```sh title="Terminal"
curl bpaz.dev --location
```

## Your agent, with A2A

With [A2A](https://a2a-protocol.org), an agent talks to another without knowing how it is made. Jen has her card at [`/.well-known/agent-card.json`](https://bpaz.dev/.well-known/agent-card.json) and answers at `/api/a2a`:

```sh title="From agent to agent"
curl https://bpaz.dev/api/a2a \
  --header 'content-type: application/json' \
  --data '{
    "jsonrpc": "2.0", "id": 1, "method": "message/send",
    "params": { "message": {
      "role": "user", "messageId": "1",
      "parts": [{ "kind": "text", "text": "What has Borja written?" }]
    } }
  }'
```

With `message/stream` instead of `message/send`, your agent sees her answer word by word.

## Your screen, with AG-UI and A2UI

If you want to show Jen while she writes, `/api/agent` speaks [AG-UI](https://docs.ag-ui.com): word by word, with what she is looking for at each moment. It is the same door that this site uses, so there is no second-class version.

When she draws something, such as a route or a list of places, she describes it with [A2UI](https://a2ui.org), and your screen paints it in its own way. The pieces that she knows are in [`/api/a2ui/catalog.json`](https://bpaz.dev/api/a2ui/catalog.json).

## If your machine comes alone

An agent that only knows the name of the domain finds its way too. These documents tell the rest, each one as its standard says:

| Document                                                                                       | What it says                        |
| ---------------------------------------------------------------------------------------------- | ----------------------------------- |
| [`/llms.txt`](https://bpaz.dev/llms.txt)                                                       | Which pages there are               |
| [`/.well-known/ard.json`](https://bpaz.dev/.well-known/ard.json)                               | Which services there are, and where |
| [`/.well-known/agent-card.json`](https://bpaz.dev/.well-known/agent-card.json)                 | Who Jen is, for another agent       |
| [`/.well-known/agent-skills/index.json`](https://bpaz.dev/.well-known/agent-skills/index.json) | How this site is used, step by step |
| [`/.well-known/api-catalog`](https://bpaz.dev/.well-known/api-catalog)                         | The APIs                            |
| [`/sitemap.xml`](https://bpaz.dev/sitemap.xml)                                                 | Every address                       |

## How much you can use

Coming in is free and with no sign-up, so there are some limits for nobody to leave the rest without room. Two things are counted apart, because one costs next to nothing and the other does not:

:::figures

- **60** calls a minute
- **4** questions to Jen a minute
- **20** questions to Jen a day

:::

**A call** is each time that your machine asks an address that begins with `/api` for something, whatever it is: to search, to read, to show a place or to ask. They cost next to nothing, and the limit is there for nobody to block the door.

**A question to Jen** is something that she answers, thinking with an AI model. Each one costs money, and that is why there are far fewer. They are the ones of `ask_jen`, `/api/ask`, `/api/agent` and `/api/a2a`.

So asking Jen :circle[counts twice]: it uses up a call and it uses up a question. Reading the site, its Markdown or the RSS uses up nothing.

**If you make too many calls**, the answer is a `429`, and its header `retry-after` says how many seconds are left to come back. It is never more than a minute.

**If the questions run out**, there is no error: her search answers instead of Jen, and you can tell because `source` says `search`. The same happens when the budget that there is each day for everybody is spent.

:::note

**The count goes with your connection, and not with your program.** What you write to Jen on this site and what your assistant asks her from the same wifi come out of the same place. And if your assistant calls from the servers of its company, as Claude and ChatGPT do, that count is shared by everybody who comes in that way.

:::

## The rules of the house

- **People come here to read.** No door writes, sends or buys anything.
- **A machine knows what you know.** Nothing that is not written on the site comes out of any of these doors.
- **What you ask is not kept.** It is explained in [Privacy](/en/privacy).

Have you built something with this? Tell me: [the harbour](/en/world/harbour) says how to find me. And [the code](https://github.com/borjapazr/bpaz.dev) is open.
