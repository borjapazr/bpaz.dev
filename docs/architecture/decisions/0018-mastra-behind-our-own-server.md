# 0018. Mastra behind our own server

**Status:** Accepted · **Date:** 27 December 2026

## Context

Mastra can be the whole backend: it publishes every agent and tool over HTTP by itself. Jen is public, has no login and has a daily budget.

## Decision

Mastra makes the agent and Hono makes the server. Everything that is Mastra lives in `apps/assistant/src/mastra`, the folder of its documentation, so its Studio, its evals and its examples work as they come. The server only opens two addresses, and the rules about sources and limits do not import Mastra.

## Consequences

- Nobody can talk to the model without passing through the limits
- Studio and the server use the same agent, so what is tried is what gets published
- `mastra build` is not used: rolldown makes one file of 14 MB, and the image has no `node_modules`
- Streaming, memory and MCP are one step away, but that step is ours to take

## Alternatives

**The server that Mastra generates:** faster to start, but its addresses would have to be closed one by one. **Only the SDK of the provider:** less to install, and then tools, evals and Studio would have to be written by hand.
