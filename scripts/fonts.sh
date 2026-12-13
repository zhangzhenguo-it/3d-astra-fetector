#!/bin/sh
set -eu
mkdir -p .work
font=${1:-.work/raw/noto.ttf}
if [ ! -f "$font" ]; then
  echo "Usage: sh scripts/fonts.sh path/to/NotoSansSC.ttf" >&2
  exit 1
fi
subset=${PYFTSUBSET:-pyftsubset}
if [ -x .work/fonttools/bin/pyftsubset ]; then
  subset=.work/fonttools/bin/pyftsubset
fi
cat index.html src/*.ts > .work/font-text.txt
"$subset" "$font" --text-file=.work/font-text.txt --output-file=.work/chinese.woff2 \
  --flavor=woff2 --layout-features='*' --name-IDs='*' --name-languages='*'
mv .work/chinese.woff2 public/fonts/chinese.woff2
