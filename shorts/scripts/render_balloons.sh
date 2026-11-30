#!/bin/bash
# render the 2K final of the balloons short in chunks (a fix only re-renders its chunk); usage: render_balloons.sh [chunk ids...]
cd "$(dirname "$0")/.."
export TMPDIR=/home/user/remotion-tmp TEMP=/home/user/remotion-tmp TMP=/home/user/remotion-tmp
CH=(0-299 300-599 600-899 900-1199 1200-1499 1500-1799 1800-2124)
ids=${@:-0 1 2 3 4 5 6}
for i in $ids; do
  npx remotion render src/index.ts BalloonsShort out/balloons/chunk_$i.mp4 --frames=${CH[$i]} --codec h264 --crf 16 \
    --scale=1.3333333333333333 --gl=swangle --concurrency=4 --timeout=600000 --log=error \
    --browser-executable=/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell \
    && echo "chunk $i done $(date +%T)" || echo "chunk $i FAILED $(date +%T)"
done
