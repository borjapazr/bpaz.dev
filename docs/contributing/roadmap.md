# Roadmap

What works today, how it was published and what may come afterwards. What has been done, one thing after another, is in [its story](../story/how-it-was-made.md), in the [requirements](../product/requirements/README.md) and in Git.

## What works today

31 December 2026. **It is on the air: [bpaz.dev](https://bpaz.dev).**

| Part        | Works                                                                                                                                                                                                                                                                                                                                                                                                        | Requirements                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------ |
| **Website** | Home, writing, two articles, about, how it is made, how to connect, privacy and the wrong address. Three languages, two themes, any screen, no JavaScript needed to read. A feed for each language, structured data and `curl bpaz.dev`                                                                                                                                                                      | WEB · CNT · A11                |
| **Drawing** | It draws itself from the lighthouse. The light follows the cursor and opens the coloured world, or goes to what is being read. It stays alive between pages                                                                                                                                                                                                                                                  | WEB-02, 03, 04, 07, 08, 11, 19 |
| **World**   | The whole map by layers, with the hour, the season and the weather of Galicia. 39 places with card, address and views, a guided visit, the festivals of the year, who lives there, twenty-four secrets and a credential with its stamps. The first time, on a computer, five agents build it on top of the drawing. It gives way on slow machines, and comes back by itself when a phone takes its card away | WLD · NAV · TRN · LIF · SND    |
| **Jen**     | Finds, quotes, suggests and carries out plain orders with no server. With a model she talks, remembers, draws and guides, with checked sources and limits: 88 out of 88 in her exam. She turns down what is not about the site                                                                                                                                                                               | AST · SEC-03                   |
| **Agents**  | Markdown, `llms.txt`, MCP, A2A, AG-UI, A2UI, WebMCP and the documents to find them                                                                                                                                                                                                                                                                                                                           | AGT                            |
| **Project** | Checks, hooks, CI in seven browsers, one image with everything, versions that write themselves, logs without anybody inside, skills, rules, these documents and the film                                                                                                                                                                                                                                     | PRJ · OPS · SEC                |

## How it was published

On 31 December 2026, step by step as [Deployment](deployment.md) tells it: the server, the domain, Cloudflare and the first version (`OPS-01`). Jen has her key, and she sat [her exam](../architecture/assistant.md#the-exam) again with it. The search engines know the map of the site.

## Afterwards

Nothing of this is needed, and nothing of it is promised.

- A laptop with integrated graphics, a real Android and a real iPad: they have only been pretended
- Something against robots before the first question to Jen, if they come
- Driving the tractor
- What nobody but Borja can tell: see [Open questions](../product/open-questions.md)

## Risks

| Risk                           | Signal                                       | What we do                                           |
| ------------------------------ | -------------------------------------------- | ---------------------------------------------------- |
| Three languages forever        | Missing translations                         | An article may come out in one language, and says so |
| Somebody prefers not to appear |                                              | A generic piece. The map does not change             |
| Young standards change         | An update breaks something                   | One adapter for each, exact versions                 |
| A service goes away            | The weather, the model or the voices are out | Everything still works without them: it is tried     |
