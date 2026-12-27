#!/bin/sh
# Checks what is not TypeScript: workflows, images, server, scripts and links
set -eu

scripts=$(git ls-files '*.sh' ':!.agents')

actionlint
zizmor --offline --quiet .github
hadolint infra/Dockerfile
caddy validate --config infra/Caddyfile 2> /dev/null
# shellcheck disable=SC2086 # one argument for each file
shellcheck $scripts
# shellcheck disable=SC2086
shfmt --diff $scripts
lychee --offline --include-fragments --no-progress --quiet '*.md' 'docs/**/*.md' 'apps/*/README.md' 'packages/*/README.md'
