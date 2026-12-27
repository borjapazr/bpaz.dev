---
paths: ['apps/**/*.ts', 'apps/**/*.tsx', 'packages/**/*.ts']
---

- A slice is something a person can do, and its folder says it. No `utils`, `helpers` or `services`.
- Put rules in `domain` as pure functions and test them there. Canvas, React and Node stay outside.
- In the assistant: `application` defines ports, `adapters` fill them, `server.ts` is the only place that joins them.
- What two slices share goes to `shared/` or to a package, never from one to the other.
- Validate with Zod at the doors: network, files and environment. Inside, trust the types.
- No `any`, no `as` to silence an error, no `!`.
