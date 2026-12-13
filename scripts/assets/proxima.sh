#!/bin/sh
set -eu
mkdir -p .work
${CXX:-c++} -std=c++17 -O3 -ffast-math -pthread scripts/assets/proxima.cpp -o .work/proxima-height
for world in d b; do
  .work/proxima-height "$world" .work/proxima-icon.raw > .work/proxima.raw
  ffmpeg -v error -f rawvideo -pix_fmt rgba -s 128x128 -i .work/proxima-icon.raw \
    -frames:v 1 -y public/planets/proxima-"$world".png
  ffmpeg -v error -f rawvideo -pix_fmt gray -s 4096x2048 -i .work/proxima.raw \
    -frames:v 1 -q:v 2 -pix_fmt yuvj444p -y public/media/proxima-"$world".jpg
done
rm .work/proxima.raw .work/proxima-icon.raw
