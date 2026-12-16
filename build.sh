#!/bin/sh
set -eu
cd "$(dirname "$0")/src"
for f in *.js; do node --check "$f"; done
zip -q -X -FS ../Biblio-retratos.xpi manifest.json logo-br.png demo/*.jpg model/* *.js *.xhtml *.css
unzip -t ../Biblio-retratos.xpi
