#!/bin/bash
# Builds the stand-alone website into the repo root: index.html (+ zhaudio/ is already there).
set -e
cd "$(dirname "$0")"
[ -d node_modules/firebase ] || npm install --silent --no-audit --no-fund
./node_modules/.bin/esbuild shim.js --bundle --format=iife --minify --target=es2019 --platform=browser --outfile=shim.bundle.js --log-level=warning
cd ..
bash build.sh
python3 - <<'PY'
src = open('spell-pets.html', encoding='utf8').read()
cfg = open('firebase/config.js', encoding='utf8').read()
shim = open('firebase/shim.bundle.js', encoding='utf8').read()
head = cfg + "\nwindow.FIREBASE_CONFIG = FIREBASE_CONFIG;\nwindow.SPELLPETS_OWNER = 'TNd9cOjOg9YUk9X9gYucJDNusHK2';\n"
i = src.index('<script>')
out = src[:i] + '<script>' + head + '</script>\n<script>' + shim.replace('</script', '<\\/script') + '</script>\n' + src[i:]
out = out.replace('Progress saves automatically on this device and to your Claude account when signed in.', 'Progress saves automatically on this device and to the family account.')
if '<title>' not in out[:3000]: out = out.replace('<head>', '<head><title>Spell Pets</title>', 1)
out = out.replace('<title>Spell Pets</title>', '<title>Spell Pets</title>\n' + open('firebase/icons.html', encoding='utf8').read(), 1)
open('../index.html', 'w', encoding='utf8').write(out)
print('built index.html', len(out) // 1024, 'KB')
PY
# the iPad page: the same, with its pictures and fonts as separate files in a/
cd ..
rm -rf a && python3 src/firebase/build_ipad.py index.html ipad.html
# the version the open pages check for (app.js checkUpdate): 'v<n>' from APP_VERSION
python3 -c "import re;print(re.search(r\"const APP_VERSION = '(v[0-9]+)\", open('index.html', encoding='utf8').read()).group(1))" > version.txt
