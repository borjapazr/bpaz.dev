# 0008. A small model behind a port

**Status:** Proposed [P] · **Date:** 26 December 2026

## Context

Jen uses tools and answers short questions. The budget is about 10 USD a month and nobody may run up the bill.

## Decision

Claude Haiku 5.5 behind a port, with limits per visitor, per day and in total. When the budget ends, plain search.

## Consequences

- Changing provider is changing one adapter
- Galician has to be tested before closing this

## Alternatives

Frontier models: many times the price for questions that do not need them. No model: search alone does not talk or act.
