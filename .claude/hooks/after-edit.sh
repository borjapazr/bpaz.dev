#!/bin/sh
# Formats the file that was just edited and shows what the linter thinks of it
file=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).tool_input?.file_path??""))')
case "$file" in
  "$CLAUDE_PROJECT_DIR"/*.ts | "$CLAUDE_PROJECT_DIR"/*.tsx | "$CLAUDE_PROJECT_DIR"/*.mjs) ;;
  *) exit 0 ;;
esac
cd "$CLAUDE_PROJECT_DIR" || exit 0
node_modules/.bin/oxfmt --no-error-on-unmatched-pattern "$file" >/dev/null 2>&1
if ! output=$(node_modules/.bin/oxlint --type-aware --no-error-on-unmatched-pattern "$file" 2>&1); then
  echo "$output" | head -20 >&2
  exit 2
fi
