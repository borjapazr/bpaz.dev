# PRD 3. Jen, the assistant, and other agents

A magpie who finds, answers with sources and takes you there. The site never depends on her. And the doors for the agents of other people.

How to read the tables: [Requirements](README.md).

## Assistant

Details in [Assistant](../../architecture/assistant.md).

| Id     | Requirement                                                                                                                                                                    | Accepted when                                                                                  | Priority | From | Sketch     |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | -------- | ---- | ---------- |
| AST-01 | The assistant is called Jen and is a magpie                                                                                                                                    |                                                                                                | Must     | N135 | ✓          |
| AST-02 | Always available, in the bottom bar, in both modes                                                                                                                             |                                                                                                | Must     | [B]  | ✓          |
| AST-03 | Answers with sources from Borja's own content, and says so when it does not know                                                                                               | The [exam](../../architecture/assistant.md#the-exam) passes                                    | Must     | [B]  | ~ scripted |
| AST-04 | Can move the page and the world: open, travel, change time, theme or language. What takes somebody elsewhere is offered, and only a press does it                              | Same actions as the buttons                                                                    | Must     | [B]  | ~          |
| AST-05 | Not a frontier model, with limits per visitor and per day                                                                                                                      | See the limits table                                                                           | Must     | [B]  | –          |
| AST-06 | Generated interface with our own components only                                                                                                                               | No free HTML                                                                                   | Should   | [P]  | –          |
| AST-07 | ~~WebMCP: the visitor's agent can use the site~~ Now `AGT-05`                                                                                                                  |                                                                                                |          |      |            |
| AST-08 | When the budget runs out she answers with plain search and says so                                                                                                             |                                                                                                | Must     | [P]  | –          |
| AST-09 | Plain orders and searches work with no server and cost nothing                                                                                                                 | "Take me to Vigo", in three languages                                                          | Must     | [P]  | –          |
| AST-10 | The first source shows how it begins, so that it already answers                                                                                                               |                                                                                                | Should   | [P]  | –          |
| AST-11 | On a phone she is one of the five buttons, and the conversation is a sheet above the keyboard                                                                                  | One hand is enough                                                                             | Must     | [B]  | –          |
| AST-12 | She suggests what to ask on each page, and every suggestion has an answer                                                                                                      | A test asks them all                                                                           | Should   | [B]  | –          |
| AST-13 | She remembers the last questions of the talk, and nothing of it is kept anywhere                                                                                               | "And after that?" is understood                                                                | Should   | [P]  | –          |
| AST-14 | She is seen while she writes, and what is seen is never taken back                                                                                                             | Sources are checked before the text                                                            | Should   | [B]  | –          |
| AST-15 | She offers what to ask next, and what she offers can be answered                                                                                                               | At most two                                                                                    | Could    | [P]  | –          |
| AST-16 | On the map she steps aside, so that she does not cover the place she has taken you to                                                                                          | Computer and phone                                                                             | Must     | [P]  | –          |
| AST-17 | She talks about Borja, his people as he tells them, this site, Galicia and herself. Code, homework, translations, trivia or being somebody else are turned down, on every door | The plain ones never reach the model. For the rest, the code throws away what the model writes | Must     | [B]  | –          |
| AST-18 | While the answer comes, a gust of light goes over the letters of what she is doing, and with each pass it is something else                                                    | What she is really looking for goes first. Still with reduced motion                           | Should   | [B]  | –          |
| AST-19 | The conversation goes down with what she is writing, as the eyes do                                                                                                            | Whoever goes up to read something again is left there until they come back or ask              | Should   | [B]  | ✓          |
| AST-20 | What she writes comes in a soft yellow and dries into ink: the last words are a gradient that goes with her                                                                    | No blur. Readable on both themes                                                               | Should   | [B]  | –          |
| AST-21 | Her window closes when the screen changes from the website to the world, or back                                                                                               | Nothing is in front of the change                                                              | Must     | [B]  | –          |

## Other agents

Details in [Other agents](../../architecture/agents.md). Borja asked for all of them. [B]

| Id     | Requirement                                                                            | Accepted when                                               | Priority | From | Sketch |
| ------ | -------------------------------------------------------------------------------------- | ----------------------------------------------------------- | -------- | ---- | ------ |
| AGT-01 | Every page is also Markdown, and `/llms.txt` tells them all                            | The index only links pages that exist                       | Should   | [B]  | –      |
| AGT-02 | AG-UI: any screen can show Jen while she answers. Ours does                            | The events follow the protocol                              | Should   | [B]  | –      |
| AGT-03 | The site is an MCP server: search, read and ask Jen                                    | It only reads, and has the same limits as a person          | Should   | [B]  | –      |
| AGT-04 | A2A: another agent talks to Jen                                                        | Versions 1.0 and 0.3                                        | Could    | [B]  | –      |
| AGT-05 | WebMCP: the agent of the browser uses the page in front of the visitor                 | Eleven tools, in the two shapes that browsers have          | Should   | [B]  | –      |
| AGT-06 | Everything above can be found from the domain alone                                    | Each document follows its specification and leads somewhere | Should   | [B]  | –      |
| AGT-07 | An agent says nothing that the website does not say                                    | Same sources, same privacy                                  | Must     | [P]  | –      |
| AGT-08 | A page tells people how to come in with an assistant, a reader, a browser or a program | Everything on it can be copied and works                    | Should   | [B]  | –      |
