# Architecture decision records

One file per decision: why it was taken, what it costs and what was rejected. They are never rewritten. A decision that changes gets a new record that replaces the old one.

**[B]** decided by Borja. **[P]** proposal waiting for his OK.

| #    | Decision                                                                                           | Status                 |
| ---- | -------------------------------------------------------------------------------------------------- | ---------------------- |
| 0001 | [Monorepo with vertical slices](0001-monorepo-with-vertical-slices.md)                             | Accepted [B]           |
| 0002 | [TanStack Start for the website](0002-tanstack-start-for-the-website.md)                           | Accepted [B]           |
| 0003 | [WebGL 2, straight to the screen](0003-webgl2-without-post-processing.md)                          | Accepted in the sketch |
| 0004 | [Loading in five stages](0004-progressive-loading.md)                                              | Accepted [B]           |
| 0005 | [One definition per action](0005-one-definition-per-action.md)                                     | Accepted               |
| 0006 | [SQLite in one file](0006-sqlite-with-one-file.md)                                                 | Accepted, see 0014     |
| 0007 | [Content as files in the repository](0007-content-as-files.md)                                     | Accepted, see 0011     |
| 0008 | [A small model behind a port](0008-small-model-behind-a-port.md)                                   | Proposed [P]           |
| 0009 | [The map comes from real data](0009-real-data-map.md)                                              | Accepted [B]           |
| 0010 | [English for code, three languages for the site](0010-english-code-three-language-site.md)         | Accepted [B]           |
| 0011 | [Our own article compiler](0011-own-article-compiler.md)                                           | Accepted               |
| 0012 | [Three.js without React Three Fiber](0012-three-without-react-three-fiber.md)                      | Accepted               |
| 0013 | [Oxc and lefthook](0013-oxc-and-lefthook.md)                                                       | Accepted [B]           |
| 0014 | [SQLite from Node, without an ORM](0014-node-sqlite-without-an-orm.md)                             | Accepted               |
| 0015 | [Exact versions that wait a week](0015-exact-versions-that-wait-a-week.md)                         | Accepted               |
| 0016 | [Private material outside the repository](0016-private-material-outside-the-repository.md)         | Accepted [B], see 0030 |
| 0017 | [mise for every tool](0017-mise-for-every-tool.md)                                                 | Accepted [B]           |
| 0018 | [Mastra behind our own server](0018-mastra-behind-our-own-server.md)                               | Accepted               |
| 0019 | [Models as code, and light baked in Blender](0019-models-as-code-and-baked-light.md)               | Accepted               |
| 0020 | [Open protocols at the edges, one question behind](0020-open-protocols-one-question-behind.md)     | Accepted [B]           |
| 0021 | [Claude Code as a model, only on your own computer](0021-claude-code-only-on-your-own-computer.md) | Accepted [B]           |
| 0022 | [The sound of the map is made on the spot](0022-sound-made-on-the-spot.md)                         | Accepted, under 0023   |
| 0023 | [Recordings, over the sound made on the spot](0023-recordings-over-the-sound-made-on-the-spot.md)  | Accepted [B]           |
| 0024 | [One image with everything](0024-one-image-with-everything.md)                                     | Accepted [B]           |
| 0025 | [Versions that write themselves](0025-versions-that-write-themselves.md)                           | Accepted [B]           |
| 0026 | [React Doctor inside the linter, and no React Compiler](0026-react-doctor-inside-the-linter.md)    | Accepted [P]           |
| 0027 | [The real weather, asked once for everybody](0027-real-weather-asked-once-for-everybody.md)        | Accepted [B]           |
| 0028 | [The map is brought ahead while somebody reads](0028-the-map-brought-ahead.md)                     | Accepted [B]           |
| 0029 | [A map that begins again when the phone takes its card away](0029-a-map-that-begins-again.md)      | Accepted [B]           |
| 0030 | [The base of the world in the repository](0030-the-base-of-the-world-in-the-repository.md)         | Accepted [B]           |
| 0031 | [No provider is for ever](0031-no-provider-is-for-ever.md)                                         | Accepted [B]           |

## Template

```md
# NNNN. Title

**Status:** Proposed | Accepted | Replaced by NNNN · **Date:**

## Context

## Decision

## Consequences

## Alternatives
```
