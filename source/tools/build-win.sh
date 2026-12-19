#!/bin/bash
# Build the Windows x64 app folder + NSIS installer for Lahy Qalam.
set -e
ROOT=/home/user/build/qalam; VER=2.3.0
OUT=$ROOT/build/win; APPDIR="$OUT/LahyQalam"
rm -rf "$OUT"; mkdir -p "$APPDIR"
cd "$APPDIR" && unzip -q /home/user/build/dl/electron-win.zip
rm -f resources/default_app.asar LICENSES.chromium.html.bak
mv electron.exe LahyQalam.exe
# app payload (no test harness)
ST=$OUT/stage; mkdir -p $ST
cp $ROOT/desktop/preload.js $ROOT/desktop/package.json $ST/
grep -v "LQ_TEST" $ROOT/desktop/main.js > $ST/main.js
cp -rL $ROOT/app $ST/app
/home/user/build/probe/node_modules/.bin/asar pack $ST "$APPDIR/resources/app.asar"
rm -rf $ST
node $ROOT/tools/winres.cjs "$APPDIR/LahyQalam.exe" $ROOT/build/icon.ico $VER
cp $ROOT/build/icon.ico "$APPDIR/lahy.ico"
cd $OUT && makensis -V2 -DVER=$VER -DSRC="$APPDIR" -DICON=$ROOT/build/icon.ico -DOUTFILE=$OUT/LahyQalam-Setup-$VER.exe $ROOT/tools/installer.nsi
ls -la $OUT
