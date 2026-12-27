# 0021. Claude Code as a model, only on your own computer

**Status:** Accepted [B] · **Date:** 27 December 2026

## Context

There is no key for Jen yet, and an agent that has never met a real model is a guess. Borja has a subscription to Claude and asked to use it to try her.

## Decision

`apps/assistant/dev/claude-code.ts` makes the `claude` command look like a model of the AI SDK. `pnpm dev:claude` and `pnpm evals -- --claude` use it. It runs the official command, already signed in, with no tools, no settings and no history, and it never touches its credentials.

**It cannot be published.** [The terms](https://code.claude.com/docs/en/legal-and-compliance) are clear: what serves other people uses a key of the API. That is why it lives outside `src`, and the file that goes to the server does not even contain it.

## Consequences

- Jen has been measured with the model she will have, and what failed was fixed before spending anything
- The first word takes about a second more than it will with a key
- The command takes one text instead of a list of messages. Who speaks has to be written in it: see [Lessons](../../contributing/lessons.md)

## Alternatives

**A local model:** other mistakes than the ones she will make. **Taking the token of the subscription:** against the terms, and a credential in the wrong place.
