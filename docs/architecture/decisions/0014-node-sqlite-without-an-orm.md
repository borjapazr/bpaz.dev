# 0014. SQLite from Node, without an ORM

**Status:** Accepted · **Date:** 27 December 2026

## Context

[0006](0006-sqlite-with-one-file.md) chose SQLite with Drizzle. In the end there are two small tables: questions per visitor and dollars per day.

## Decision

`node:sqlite`, which comes with Node 24, behind the `Allowance` port. Plain SQL in one file.

## Consequences

- No driver to compile and no dependency to update
- No migrations. If the tables grow or something has to be kept for long, an ORM earns its place
- Everything there can be lost: at worst, visitors get their questions of the day back

## Alternatives

**Drizzle with better-sqlite3:** a native module and a migration tool for two tables. **Only memory:** a restart would forget what was spent that day.
