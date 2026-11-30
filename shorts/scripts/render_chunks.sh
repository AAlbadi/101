#!/bin/bash
# render the 2K final in chunks (so a fix only re-renders its chunk); usage: render_chunks.sh [chunk ids...]
cd "$(dirname "$0")/.."
export TMPDIR=/home/user/remotion-tmp TEMP=/home/user/remotion-tmp TMP=/home/user/remotion-tmp
CH=(0-299 300-599 600-899 900-1199 1200-1499 1500-1799 1800-2057)
ids=${@:-0 1 2 3 4 5 6}
for i in $ids; do
  [ -s out/flagpole/chunk_$i.mp4 ] && [ -f out/flagpole/chunk_$i.ok ] && continue
  npx remotion render src/index.ts FlagpoleShort out/flagpole/chunk_$i.mp4 --frames=${CH[$i]} --codec h264 --crf 16 \
    --scale=1.3333333333333333 --gl=swangle --concurrency=2 --timeout=600000 --log=error \
    --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell \
    && touch out/flagpole/chunk_$i.ok && echo "chunk $i done $(date +%T)" || echo "chunk $i FAILED $(date +%T)"
done
