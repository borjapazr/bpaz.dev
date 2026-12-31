# 0026. React Doctor inside the linter, and no React Compiler

**Status:** Accepted [P] · **Date:** 29 December 2026

## Context

Borja asked for the tool that everybody uses to audit a React application. It is [React Doctor](https://react.doctor), from the people of Million, and [React Scan](https://github.com/aidenybai/react-scan) is its sister: the first reads the code, and the second counts what is drawn again. The program of React Doctor sends what it finds to its server to give a mark, and reports its own failures.

The first time, it found 61 things. Two were faults that somebody could see: with no picture of the shore the sea was white foam up to the horizon, and 52 fades in the shaders went from more to less, which the language of the graphics card leaves undefined.

## Decision

**Its rules live in oxlint**, with the package that they publish for it: the same ones, in every commit, with nothing sent anywhere and no other program. Only the ones about what this site has: React 19, TanStack Start, Three.js and Zod. What it asks for and is not done here is written in [`oxlint.config.ts`](../../../oxlint.config.ts), each with its reason.

**No React Compiler.** It saves drawing again, and there is nothing to save. Counted in a browser: moving round the map, pointing at things and reading draw nothing again. While the map was built the whole page was drawn 46 times for a percentage; now the number has its own place, and it is 5.

**What React Scan counts is counted here too**, by `pnpm measure:renders`, that fails when something is drawn and nobody has asked for anything. React Scan is for looking at it with one's own eyes, and is run without installing it. Its program for browsers says that nothing is drawn for nothing because that part is switched off in it, and it comes with a library that sends its failures outside. With our own count, forty icons and Jen were drawn again with everything that happened next to them. They are remembered now (`memo`): from 94 pieces to 37 when it gets dark, and none while somebody writes.

|                       | Without  | With the compiler |
| --------------------- | -------- | ----------------- |
| Code of the home page | 174.7 KB | 180.8 KB          |
| Code of the map       | 219.0 KB | 230.9 KB          |

## Consequences

- A shader that some graphics card would paint in another way does not get in. A [test](../../../apps/web/src/world/scene/shaders.test.ts) looks at those that the rule cannot see, because they are put together from pieces
- The linter takes five seconds and not one. In a commit it only looks at what has changed
- Its version is exact, as all of them. A new one may bring new rules, and somebody reads them before they are in
- If something is drawn again too often one day, the compiler is one line in `vite.config.ts`, and this table says what it costs

## Alternatives

**Its own program in CI:** it gives a mark out of a hundred, which is good for showing and not for deciding, and to give it, it needs its server. **ESLint with the plugins of React:** another linter, with fewer rules and nothing about shaders.
