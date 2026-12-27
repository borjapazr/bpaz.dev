# 0006. SQLite in one file

**Status:** Accepted. Without Drizzle: see [0014](0014-node-sqlite-without-an-orm.md) · **Date:** 26 December 2026

## Context

The server only stores usage limits and anonymous counters.

## Decision

SQLite with Drizzle on the VPS. Daily copy.

## Consequences

- Nothing to administer
- One single machine. Enough here

## Alternatives

Postgres or a cloud service: more to maintain and pay, for a few rows.
