#!/bin/bash
# Builds the Windows x64 app folder + NSIS installer on Windows (Git Bash).
# Needs: node, NSIS (makensis), and in _build/: npm i electron resedit pe-library @electron/asar  (run once).
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"; SRC="$(dirname "$HERE")"; ROOT="$(dirname "$SRC")"; B="$ROOT/_build"
VER=$(sed -n 's/.*"version": "\([^"]*\)".*/\1/p' "$SRC/desktop/package.json")
OUT="$B/win"; APPDIR="$OUT/LahyQalam"; rm -rf "$OUT"; mkdir -p "$APPDIR" "$OUT/stage"
cp -r "$B/node_modules/electron/dist/." "$APPDIR/"
rm -f "$APPDIR/resources/default_app.asar"; mv "$APPDIR/electron.exe" "$APPDIR/LahyQalam.exe"
cp "$SRC/desktop/preload.js" "$SRC/desktop/package.json" "$OUT/stage/"
grep -v "LQ_TEST" "$SRC/desktop/main.js" > "$OUT/stage/main.js"
cp -rL "$SRC/app" "$OUT/stage/app"
node "$B/node_modules/@electron/asar/bin/asar.mjs" pack "$OUT/stage" "$APPDIR/resources/app.asar"
NODE_PATH="$B/node_modules" node "$SRC/tools/winres.cjs" "$(cygpath -m "$APPDIR/LahyQalam.exe")" "$(cygpath -m "$SRC/tools/icon.ico")" "$VER"
cp "$SRC/tools/icon.ico" "$APPDIR/lahy.ico"
"/c/Program Files (x86)/NSIS/makensis.exe" -V2 -DVER=$VER -DSRC="$(cygpath -w "$APPDIR")" -DICON="$(cygpath -w "$SRC/tools/icon.ico")" -DOUTFILE="$(cygpath -w "$OUT/LahyQalam-Setup-$VER.exe")" "$(cygpath -w "$SRC/tools/installer.nsi")"
ls -la "$OUT"/*.exe
