# Apps

What gets deployed. Two programs, and each one has a single job:

| App                      | What it is                           | Made with                | Port |
| ------------------------ | ------------------------------------ | ------------------------ | ---- |
| [`web`](web)             | **The site.** Pages, drawing and map | TanStack Start, Three.js | 3000 |
| [`assistant`](assistant) | **The backend.** Jen and her budget  | Mastra, behind Hono      | 3001 |

The website works without the assistant: if `/api/ask` does not answer, the browser searches by itself. What both need lives in [`packages/`](../packages), and neither imports the other.
