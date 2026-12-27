# Requirements

Four documents, one for each part of the product:

| PRD                       | Ids                                       | About                                                      |
| ------------------------- | ----------------------------------------- | ---------------------------------------------------------- |
| [Website](website.md)     | `WEB-` `TRN-` `CNT-`                      | The front door, how it turns into the world, and its texts |
| [World](world.md)         | `WLD-` `NAV-` `LIF-` `SND-`               | The map, moving around, life and sound                     |
| [Assistant](assistant.md) | `AST-` `AGT-`                             | Jen, and the agents of other people                        |
| [Quality](quality.md)     | `PRF-` `DEV-` `A11-` `SEC-` `OPS-` `PRJ-` | What every part has to respect                             |

## How to read the tables

| Column            | Means                                                                                                       |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| **Id**            | It never changes and is never reused. Use it in branches, tests and commits                                 |
| **Accepted when** | The check that ends the discussion                                                                          |
| **Priority**      | _Must_: it does not go out without it. _Should_: it hurts to leave it out. _Could_: if there is time        |
| **From**          | `N…` is a comment by Borja, `[B]` something he asked for or approved, `[P]` a proposal waiting for his OK   |
| **Sketch**        | Whether the last sketch proved it: `✓` yes, `~` in part, `–` no. **It says nothing about the real website** |

What the real website already does is in the [roadmap](../../contributing/roadmap.md#what-works-today).

## Changing a requirement

1. A new wish gets a new id at the end of its table, with who asked for it.
2. One that is no longer wanted is crossed out with its reason. The id stays.
3. If it contradicts [what must not be touched](../vision.md#what-must-not-be-touched), it is Borja's decision.
