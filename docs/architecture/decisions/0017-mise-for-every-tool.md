# 0017. mise for every tool

**Status:** Accepted [B] · **Date:** 27 December 2026

## Context

This project needs an exact Node.js and pnpm, and a handful of linters that are not npm packages. Each computer already has others: Borja's has asdf with an old pnpm that cannot start ours, and the first hooks failed because of it. He asked for asdf or mise, the one that is more settled.

## Decision

[mise](https://mise.jdx.dev). `mise.toml` says every tool and `mise.lock` its checksum for each system. Hooks, CI and MCP servers run inside it. It is the only requirement to work here, and the only place where a tool is added.

## Consequences

- One command prepares a new computer, and CI uses exactly the same tools
- A tool waits seven days before it can be installed, like packages do
- It lives together with asdf: `.miserc.toml` ignores its list, and `activate_aggressive` lets ours win inside this folder
- The images of the server do not use it. They start from the official one of Node.js, and a test checks that both versions agree

## Alternatives

**asdf:** it only fixes the number of the version, not what is downloaded, and each tool depends on a plugin written by somebody else. In December 2026 it has 26,000 stars and mise 37,000. **Corepack and nvm:** they only cover Node.js and pnpm, and Corepack leaves Node.js from version 25. **Nix or a development container:** more exact, and far more to learn for a site like this one.
