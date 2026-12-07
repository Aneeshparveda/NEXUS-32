#!/bin/bash
# Screenshot chapters headless at 1280x720 and tile them: bash tools/shoot.sh 1 3 4 [--flat]
cd "$(dirname "$0")/.." || exit 1
C="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
q=""; chs=()
for a in "$@"; do if [ "$a" = "--flat" ]; then q="&flat"; else chs+=("$a"); fi; done
for i in "${chs[@]}"; do
  "$C" --headless=new --use-angle=swiftshader --enable-unsafe-swiftshader --hide-scrollbars \
    --window-size=1280,720 --force-prefers-reduced-motion --virtual-time-budget=5000 \
    --screenshot="$PWD/shots/ch$i.png" "file://$PWD/index.html?ch=$i$q" 2>/dev/null
done
/usr/bin/python3 - "${chs[@]}" <<'PY'
import sys
from PIL import Image
c = sys.argv[1:]
rows = (len(c) + 1) // 2
s = Image.new('RGB', (1290, rows * 370), '#444')
for i, n in enumerate(c):
    im = Image.open(f'shots/ch{n}.png').convert('RGB').resize((640, 360))
    s.paste(im, ((i % 2) * 650, (i // 2) * 370))
s.save('shots/tile.png')
PY
