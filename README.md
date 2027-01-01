# Lahy Qalam · قەڵەمی لاهی

Free calligraphy and logo maker for Arabic, Kurdish (Sorani) and Persian scripts, by [Lahy Space](https://lahygroup.com). Works offline. Every export is vector.

## Download

| Device | Link |
|---|---|
| Windows 10 / 11 | [LahyQalam-Windows.exe](https://github.com/ravyarhasan2-maker/lahy-qalam/releases/latest/download/LahyQalam-Windows.exe) |
| Android 5+ | [LahyQalam-Android.apk](https://github.com/ravyarhasan2-maker/lahy-qalam/releases/latest/download/LahyQalam-Android.apk) |
| Download page | https://ravyarhasan2-maker.github.io/lahy-qalam/ |

The app tells you by itself when a new version is out (Settings → Check for updates).

## New in 2.6

- Anonymous daily usage counts (random id, app version, language, device model, screen size, country, counts of tools/exports/fonts used, crash names). No text, designs or file names are sent; nothing is shown in the app. See the privacy section on the download page.

## New in 2.5

- Logo ideas: type a name, pick a style, script and symbol, and get many different logos. Every part stays editable.
- 3D gold, silver and bronze, paper emboss, fold (ribbon) shading, reflections and more backgrounds.
- New tools: curve pen, knife, square Kufi builder, image to vector (including several colours), rounding of single corners.
- 17 ready parts (minaret, mosque, mountains, crown, swash...) and 8 new logo templates.
- New app icon. Vector PDF and EPS leave out soft shadows and lights, which used to print as solid shapes; the "as on screen" PDF keeps them.

## New in 2.4

- Interactive first-run tour: a spotlight walks a new user through the real buttons in 12 steps (Kurdish, Arabic, Persian, English). Reopen it from the Guide button.
- 8 new fonts (24 in total): Aref Ruqaa Ink, Harmattan, Reem Kufi Ink, Lalezar, Rakkas, El Messiri, Markazi Text, Vibes (all SIL OFL; Lalezar, Rakkas, El Messiri, Markazi and Vibes lack some Kurdish letters and the app warns about it).
- Update notifier: reads `version.json` from the download page and offers the right file for Windows or Android.
- Android release is now signed with the Lahy Space release key. If you installed 2.3.0 or older, uninstall it once before installing 2.4 (saved `.lahy` projects are unaffected).

Full feature list and history: [README-EN.md](README-EN.md) · [README-KU.md](README-KU.md).

## Build

- Android (Windows, Git Bash, Android Studio + SDK): `sh source/android/build-windows.sh`
- Windows installer (needs NSIS and `npm i electron resedit pe-library @electron/asar` in `_build/`): `bash source/tools/build-windows.sh`
- Publishing a new version: see [PUBLISH.md](PUBLISH.md).

© 2026 Lahy Space. Fonts under their own SIL OFL licences, see `licenses/`.
