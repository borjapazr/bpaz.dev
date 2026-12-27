#!/bin/sh
# Keys are not read, not even by mistake
set -eu

file=$(node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).tool_input?.file_path ?? ""')

case "$file" in
  *.env.example) exit 0 ;;
  *.env | *.env.* | *.pem | */.npmrc | *pip.conf)
    echo "That file may hold keys. Ask Borja for what you need instead of reading it." >&2
    exit 2
    ;;
esac
