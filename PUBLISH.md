# Publishing a new version

1. Raise the version: `source/app/js/update.js` (`LQ.VERSION`, `LQ.VERSION_CODE`), `VERSION` in `source/app/js/app.js`, `source/desktop/package.json`, `source/android/AndroidManifest.xml` (versionCode + versionName), `MainActivity.version()`.
2. Build both files (see README) and copy them to `LahyQalam-Windows.exe` and `LahyQalam-Android.apk`.
3. `gh release create vX.Y LahyQalam-Windows.exe LahyQalam-Android.apk --title "..." --notes "..."` in this repo.
4. Edit `version.json` (new `versionCode` and notes in ckb/ar/fa/en) and push to `main`. GitHub Pages serves it within a minute, and every installed app (2.4 and newer) shows the update banner on its next start.
