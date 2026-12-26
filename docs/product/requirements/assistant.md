# PRD 3. Jen, the assistant

A magpie who finds, answers with sources and takes you there. The site never depends on her.

How to read the tables: [Requirements](README.md).

## Assistant

Details in [Assistant](../../architecture/assistant.md).

| Id     | Requirement                                                                      | Accepted when               | Priority | From | Sketch     |
| ------ | -------------------------------------------------------------------------------- | --------------------------- | -------- | ---- | ---------- |
| AST-01 | The assistant is called Jen and is a magpie                                      |                             | Must     | N135 | ✓          |
| AST-02 | Always available, in the bottom bar, in both modes                               |                             | Must     | [B]  | ✓          |
| AST-03 | Answers with sources from Borja's own content, and says so when it does not know | 40 real questions pass      | Must     | [B]  | ~ scripted |
| AST-04 | Can move the page and the world: open, travel, change time, theme or language    | Same actions as the buttons | Must     | [B]  | ~          |
| AST-05 | Not a frontier model, with limits per visitor and per day                        | See the limits table        | Must     | [B]  | –          |
| AST-06 | Generated interface with our own components only                                 | No free HTML                | Should   | [P]  | –          |
| AST-07 | WebMCP: the visitor's agent can use the site                                     | Behind a feature flag       | Could    | [P]  | –          |
| AST-08 | When the budget runs out she answers with plain search and says so               |                             | Must     | [P]  | –          |
