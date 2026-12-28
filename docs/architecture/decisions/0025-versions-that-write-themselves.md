# 0025. Versions that write themselves

**Status:** Accepted [B] · **Date:** 28 December 2026

## Context

A version was a tag that somebody wrote by hand: the number, from memory, and nothing that said what was new in it. Borja wants a tool to do it, one that is usual in the world of JavaScript. Commits already follow Conventional Commits, and a hook and CI check it.

## Decision

[semantic-release](https://semantic-release.org) reads the commits since the last version, chooses the number, writes what is new and leaves the tag and its page on GitHub. The same workflow then gives its name to the image: the one that CI left in the registry when that commit got to `main`, and that a browser has gone through. It is not built again.

**It starts when somebody asks**, with `pnpm release` or a button, and not with each change in `main`. Publishing is the word of Borja.

## Consequences

- The number says something: a `feat` cannot go out as a correction by mistake
- **The title of a pull request is what people will read**, because it is what is left in `main`
- What gets to `main` is delivered, as `edge` and with the name of its commit. It is not a version, and nobody deploys it alone
- Nothing is committed when a version is made: the `version` of `package.json` stays at `0.0.0`, and the truth is the tag
- A change of only documents or tests is not a version, and the workflow says so
- It brings some two hundred packages, only to whoever works on the site. The image does not have them

## Alternatives

**Changesets:** the best one to publish several packages to npm. Here nothing is published there, and it asks for a file with each change, to say again what the commit says. **release-please:** it keeps a pull request open with the next version, and one more thing to merge for a site of one person. **release-it:** the number is chosen by hand on a computer, which is what we wanted to leave behind.
