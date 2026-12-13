#!/bin/sh
set -eu
mkdir -p .work
${CXX:-c++} -std=c++17 -O3 -ffast-math -pthread scripts/assets/barnard.cpp -o .work/barnard-height
for world in d b c e; do
  .work/barnard-height "$world" .work/barnard-icon.raw > .work/barnard.raw
  ffmpeg -v error -f rawvideo -pix_fmt rgba -s 160x160 -i .work/barnard-icon.raw \
    -frames:v 1 -y public/planets/barnard-"$world".png
  ffmpeg -v error -f rawvideo -pix_fmt rgb24 -s 4096x2048 -i .work/barnard.raw \
    -frames:v 1 -q:v 2 -pix_fmt yuvj444p -y public/media/barnard-"$world".jpg
done
rm .work/barnard.raw .work/barnard-icon.raw
