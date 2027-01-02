#!/bin/sh
# Looks at a finished film as nobody can: the flashes that WCAG 2.3.1 forbids, the frames that have nothing
# to do with their neighbours, and how loud it is.
# Usage: mise run film:check. One of them: BLOODSHOT=<its folder, built> sh tools/film/check.sh [art/build/film/master.mp4]
set -eu
film=${1:-art/build/film/master.mp4}
frames=$(mktemp -d)
trap 'rm -rf "$frames"' EXIT
ffmpeg -v error -i "$film" -vf scale=480:-2 -q:v 3 "$frames/%05d.jpg"
(cd "$BLOODSHOT" && ./scripts/bloodshot qa --frames "$frames" --fps 30 --json 2> /dev/null) > "$frames/qa.json" || true
# shellcheck disable=SC2016 # What has a dollar is of JavaScript
node -e '
  const { picture } = JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8"));
  const bad = picture.flash_spans.filter(({ warning }) => !warning);
  for (const { start_frame: from, end_frame: to } of bad)
    console.log(`a flash from second ${(from / 30).toFixed(1)} to ${(to / 30).toFixed(1)}`);
  console.log(bad.length === 0 ? "no forbidden flash" : "it cannot go out like this");
  process.exitCode = bad.length === 0 ? 0 : 1;
' "$frames/qa.json"
node "$(dirname "$0")/odd-frames.ts" "$film" || true
ffmpeg -hide_banner -i "$film" -af ebur128 -f null - 2>&1 | grep ' I:' | tail -1
