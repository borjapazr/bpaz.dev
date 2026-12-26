# 0010. English for code, three languages for the site

**Status:** Accepted [B] · **Date:** 26 December 2026

## Context

Public repository and a site in Spanish, Galician and English.

## Decision

Code, comments, commits and documents in English. Texts in three languages, never mixed inside one text. A check in CI looks for mixtures.

## Consequences

- Names of modules from the sketch, which are in Galician, are translated when they move
- Each new text costs three

## Alternatives

Code in Spanish or Galician: fewer people could read it.
