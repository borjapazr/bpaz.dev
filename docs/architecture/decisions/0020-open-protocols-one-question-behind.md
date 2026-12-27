# 0020. Open protocols at the edges, one question behind

**Status:** Accepted [B] · **Date:** 27 December 2026

## Context

Borja wants the site to be used by other agents, with whatever is useful today: AG-UI, A2UI, MCP, A2A, WebMCP and the documents that announce them. All of them are young. Three changed their shape this autumn, and two of them have a version that browsers or clients do not have yet.

## Decision

Every protocol is a thin door in `apps/assistant/src/http`, or in `apps/web/src/assistant/webmcp`, and all of them call the same use case. No rule about sources or limits knows that they exist.

- **The website speaks to its own server through AG-UI**, so that door is used and tested every day.
- **MCP and AG-UI come from their official packages.** A2A is one page of our own code: we answer at once and need no tasks, and its package brought much more than that.
- **A2UI is drawn by us.** Its renderer weighs more than the page of an article, to draw components that we would have to write anyway. We keep its messages, with our own catalogue.
- **The words of a drawing never come from the model.** It says "his path", and the code fills it in.

## Consequences

- A new version of a protocol is a change in one file
- Jen answers while she writes, and her answer is still checked before the first word
- Whatever an agent does here, the visitor sees it
- Seven doors are seven things to keep up to date. Each has a test that follows its specification, and the old shape goes when nobody uses it

## Alternatives

**The server and the adapters that Mastra generates:** they publish the agent, and would skip the limits. **CopilotKit on the page:** a chat with its own look and ten times the weight. **Waiting until they settle:** a site about agents that agents cannot use.
