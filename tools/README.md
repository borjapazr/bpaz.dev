# Tools

Scripts that prepare or check files. The apps never import them.

| Tool                                                                       | Does                                                                                                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| [`world`](world)                                                           | Makes the pieces of the map light enough for the web, and ready for Blender                             |
| [`pictures`](pictures)                                                     | Takes the pictures of the README and of shared links, and publishes the ones of Blender                 |
| [`sound`](sound)                                                           | Asks for the sounds of the map to whoever makes them, and leaves them ready                             |
| [`film`](film)                                                             | Films the [trailer](../docs/design/trailer.md), puts its music where it goes and edits it               |
| [`measure`](measure)                                                       | Goes over every page and over the map on every screen, and says what looks wrong                        |
| [`preview`](preview)                                                       | The site as in production, for the phone of whoever is on the same wifi                                 |
| [`host`](host)                                                             | Asks the site from outside for what it needs from [whoever hosts it](../docs/contributing/providers.md) |
| [`search`](search)                                                         | Tells Bing and others which pages there are, when Borja says so                                         |
| [`agents`](agents)                                                         | Proves that every MCP server answers and every skill is where agents look for it                        |
| [`guard`](guard)                                                           | Stops private data before it gets into Git                                                              |
| [`lint-infra.sh`](lint-infra.sh)                                           | Workflows, images, server, scripts and links                                                            |
| [`versions.test.ts`](versions.test.ts)                                     | The same versions in mise, in the images and in `package.json`                                          |
| [`tasks.test.ts`](tasks.test.ts), [`variables.test.ts`](variables.test.ts) | Every task of mise is in a document, and every variable in an example                                   |

**A word that a script does not know stops it**, before it writes anything: `parseArgs`. One of them was asked for `--help`, and began to make the four films again.

## Sounds

`mise run sound:record -- --plan` says what would be asked for and what it would cost. Without `--plan` it asks for what is missing, with the key of [`.env.example`](../.env.example), and leaves everything ready in `apps/web/public/sounds`. With `--ready` it asks for nothing: it makes them again from [`art/sounds/takes`](../art/sounds/takes). What each sound has to be is in [`orders.ts`](sound/orders.ts).

## What is run once in a while

| Script                                        | When                                                                            |
| --------------------------------------------- | ------------------------------------------------------------------------------- |
| [`make-icon.ts`](pictures/make-icon.ts)       | The drawing of Jen has changed, and she is the icon of the tab and of the phone |
| [`outline-name.ts`](pictures/outline-name.ts) | The letters of the name of the home page have changed: it cleans their outlines |
| [`measure-music.py`](film/measure-music.py)   | There is a new piece of music: `uv run` it, to know whether it is in tune       |
| [`music.ts`](film/music.ts)                   | The trailer needs another piece. `--plan` says what it costs                    |
