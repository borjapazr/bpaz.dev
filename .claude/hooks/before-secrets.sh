#!/bin/sh
# Keys are not read, not even by mistake
file=$(node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>console.log(JSON.parse(s).tool_input?.file_path??""))')
case "$file" in
  *.env.example) exit 0 ;;
  *.env | *.env.* | *.pem | */.npmrc | *pip.conf)
    echo "That file may hold keys. Ask Borja for what you need instead of reading it." >&2
    exit 2
    ;;
esac
