#!/bin/sh
set -eu
mkdir -p .work
node scripts/assets/score-clock.mjs
${CXX:-c++} -std=c++17 -I.work -O3 -ffast-math scripts/assets/score.cpp -o .work/astra-score
.work/astra-score > .work/score.f32
node scripts/assets/greetings.mjs
# The movie mixes the observation tones into this uncompressed master.
# Avoid an MP3 generation and leave the offline player unchanged.
if [ "${1:-}" = "--pcm" ]; then exit 0; fi
ffmpeg -v error -f f32le -ar 44100 -ac 2 -i .work/score.f32 -c:a libmp3lame -b:a 160k \
  -metadata title='Astra • Earthlight' -metadata album='Astra / 星际远航' -y .work/score.mp3
node --input-type=module -e "import {storeScore,scoreFile} from './scripts/assets/earthlight.mjs'; storeScore('.work/score.mp3'); scoreFile()"
rm .work/score.mp3
rm .work/score.f32
