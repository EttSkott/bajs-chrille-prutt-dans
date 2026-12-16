#!/usr/bin/env bash
set -euo pipefail
mkdir -p tmp tmp/synth-demo
node scripts/disco.mjs
node scripts/puffs.mjs
ffmpeg -loglevel error -y -i tmp/disco.wav -codec:a libmp3lame -b:a 160k -metadata title=Baktryck tmp/synth-demo/baktryck.mp3
cp tmp/puff-*.wav tmp/miss.wav tmp/synth-demo/
