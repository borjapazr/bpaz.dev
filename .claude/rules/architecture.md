---
paths: ['apps/**/*.ts', 'apps/**/*.tsx', 'packages/**/*.ts']
---

- A slice is something a person can do, and its folder says it. No `utils`, `helpers` or `services`.
- Put rules in `domain` as pure functions and test them there. Canvas, React and Node stay outside.
- In the assistant: `application` defines ports, `adapters` fill them, `main.ts` joins them, and only `mastra/` and `adapters/` import Mastra.
- Before writing Mastra, read its docs in `node_modules/@mastra/core/dist/docs`: what you remember is old.
- What two slices share goes to `shared/` or to a package, never from one to the other.
- Validate with Zod at the doors: network, files and environment. Inside, trust the types.
- No `any`, no `as` to silence an error, no `!`.
