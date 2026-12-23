#!/bin/sh
# Перед отправкой: проставить номер версии у скриптов, чтобы браузер не взял старые файлы из кэша,
# и переписать в sw.js список файлов с отпечатками, по нему игра работает без интернета
set -e
cd "$(dirname "$0")"
STAMP=$(date +%s)
sed -i -E "s/(js\/[a-z]+\.js)(\?v=[0-9]+)?\"/\1?v=$STAMP\"/g" index.html
LIST=$(for f in index.html manifest.webmanifest js/*.js img/* font/*.woff2 icon/*.png; do printf "'%s':'%s'," "$f" "$(sha256sum "$f" | cut -c1-16)"; done)
sed -i -E "s|^const STAMP = .*|const STAMP = '$STAMP';|; s|^const FILES = .*|const FILES = {$LIST};|" sw.js
