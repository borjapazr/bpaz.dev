#!/bin/sh
# Formats the file that was just edited and shows what the linter thinks of it
set -eu

file=$(node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).tool_input?.file_path ?? ""')

case "$file" in
  "$CLAUDE_PROJECT_DIR"/*.ts | "$CLAUDE_PROJECT_DIR"/*.tsx | "$CLAUDE_PROJECT_DIR"/*.mjs) ;;
  *) exit 0 ;;
esac

cd "$CLAUDE_PROJECT_DIR"
mise exec -- pnpm exec oxfmt --no-error-on-unmatched-pattern "$file" > /dev/null 2>&1 || true

if ! findings=$(mise exec -- pnpm exec oxlint --type-aware --no-error-on-unmatched-pattern "$file" 2>&1); then
  echo "$findings" | head -20 >&2
  exit 2
fi
