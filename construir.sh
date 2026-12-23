#!/bin/sh
# Descarga la base, aplica los cambios de Lío y compila en la carpeta "salida".
set -e
BASE=4b74d6000455c5b1c6218accc46358695604d930
rm -rf base salida
git init -q base
git -C base fetch -q --depth 1 https://github.com/ranuts/document "$BASE"
git -C base checkout -q FETCH_HEAD
node lio/aplicar.mjs base
cd base
export CI=true
npx --yes pnpm@11.4.0 install --frozen-lockfile
npx --yes pnpm@11.4.0 run build
cp -r dist ../salida
cd ..

# GitHub Pages publica en /NOMBRE-DEL-REPOSITORIO/, salvo si se llama usuario.github.io
REPO="${GITHUB_REPOSITORY##*/}"
case "$REPO" in
  ""|*.github.io) PREFIJO="" ;;
  *) PREFIJO="/$REPO" ;;
esac
node lio/ruta.mjs salida "$PREFIJO"
