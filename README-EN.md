# Lahy Qalam 2.3 (قەڵەمی لاهی)

Calligraphy and logo maker by Lahy Space, for Windows and Android.

## New in 2.3 (from the full development prompt)

- **Vector operations like Illustrator:** select two or more objects and use Unite, Subtract, Intersect or Exclude to build logos. "Merge into one shape" turns overlapping letters and dots into one clean outline. "Offset path" makes a larger or smaller outline around a logo.
- **Groups:** Ctrl+G and Ctrl+Shift+G, or the panel buttons. Clicking a member selects the whole group; grouped layers show ⛓.
- **Text direction:** Auto, right-to-left or left-to-right for mixed Kurdish/English/number lines.
- **Installed system fonts:** Windows fonts on Windows and system fonts on Android, with search, live preview in your own text and a warning when Kurdish letters are missing. "Use" adds the font to My fonts.
- **Font search and favourites:** search by name, ★ to keep fonts in the Favourites tab.
- **Persian UI:** the interface now has four languages (Kurdish, Arabic, Persian, English), all with the right direction.
- **Export:** TIFF for print shops, PNG/JPG/TIFF with a chosen DPI (72 to 576) and the pixel size shown; selection-only export.
- **Project safety:** `.lahy` files now carry a version and a manifest. Opening validates the file, names any font missing on this device and swaps it for Amiri instead of failing.

### Against the prompt: done and remaining

| Area | Status |
|---|---|
| 4 UI languages with real RTL | Done and tested |
| Real HarfBuzz shaping for Kurdish, Arabic, Persian | Done and tested |
| Fonts: bundled, import, system fonts, search, favourites, preview | Done and tested |
| Glyph explorer and glyph swap | Done and tested |
| Calligraphy: kashida, curved kashida, per-letter and per-dot editing, reed pen, 17 letter forms | Done and tested |
| Vector: text to paths, node editing, shapes, booleans, offset, groups, align and distribute | Done and tested |
| Ornaments, templates, frames | Done |
| Colour and effects: gradient, shadow, outline, 3D extrusion, sticker, neon, gold | Done |
| Layers: hide, lock, reorder, rename, opacity | Done |
| Save and reopen fully editable projects, autosave, missing-font warning | Done and tested |
| Export: transparent PNG, JPG, SVG, PDF, EPS, TIFF, DPI, selection only | Done and tested |
| Shortcuts Ctrl+N/O/S/Z/Y/C/V/X/A/D/G/Shift+G/Delete | Done |
| C++/Qt6 rewrite | **Not done.** No Qt or Windows compiler is available in the build machine, so a native build could not be made or tested. The same HarfBuzz core runs in Electron and the Android WebView instead. |
| Multiple artboards, rulers, CMYK/colour profiles, bleed and crop marks, inner shadow/emboss, PDF import, SQLite | **Remaining** for a later version |
| Free Thuluth, Diwani, Shikasta fonts | **Not bundled**; import your own |

## New in 2.2 (calligrapher tools)

- **Reed pen tool:** write with mouse, finger or tablet pen. A broad nib held at a fixed angle (60-80 degrees for Arabic-script hands), so horizontals come out thick and verticals thin like a real qalam. Nib width, angle, start/end taper and smoothing are adjustable, and tablet pen pressure is used. A single tap makes a true rhombic nuqta.
- **Curved kashida:** kashida now bows in a smooth curve instead of a straight stretch; the bow is adjustable for the whole text or per letter.
- **Bezier node editing:** double-click any outline (or "Edit nodes"): move anchors and curve handles, delete or smooth nodes.
- **Letter to editable outline:** turn any letter into an outline and reshape it by hand.
- **Generated forms of each letter:** 17 ready forms per letter in the Letter forms tab (short to extra-long kashida, flat and deep, swash tails, raised and dropped endings, wide, tall, large, small), built from your font with live previews.
- **The same letter in other fonts:** the letter in the same position in the word as each bundled open font draws it (up to 15 forms), placed in one tap as an editable outline.
- **My glyphs:** your own letter-form library. Save any letter or drawing, draw with the pen, or import SVG; insert in one tap or put in place of the selected letter. Export and import glyph packs (`.lahyglyphs`) to share with other calligraphers.
- **SVG import:** drop an SVG file onto the app (desktop) to get an editable outline.

**Honest comparison with Kelk:** Kelk ships a large library of hand-drawn glyphs made by its own calligraphers. We copied none of it, since it is their property. Lahy Qalam relies on open fonts, generated forms, the reed pen and your own glyphs instead, so out of the box it has fewer ready-made forms than Kelk, but any form can be drawn and saved. There is still no free Thuluth, Diwani or Shikasta font.

## New in 2.1 (full test pass and fixes)
- **Lahy Space card:** website, Instagram, TikTok, Facebook and WhatsApp. It opens by itself on every 7th start (desktop and phone) and is always in the "Lahy" tool and in Settings.
- **New settings:** interface size (small/medium/large), default font for new text, new text colour, grid cell size, reset settings. Export options are remembered.
- **Phone:** New, Open, Save, Save to My designs, Export and Settings are in "More" (they were hidden on phones before).
- **Fixed:** new text no longer lands on top of existing text; the page re-fits when the window size changes; layer rename uses a proper dialog; new text colour never matches the page colour; "Copy SVG" hides for .lahy.

## New in 2.0
Before building it I read the public pages of similar apps (Kelk, Tasmeem, Diwan/CalliPro, Ana Khattat and some mobile calligraphy apps) to learn their strengths and users' complaints. Nothing of theirs is used; everything is new.
- **Auto kashida** (the app finds the best stretch points) and **line justification** with kashida. Cleaner Nastaliq kashida.
- **Per-letter width and height**, select a connected piece or a whole word in one click.
- **Dots and marks:** dot shape (font, pen rhombus, circle, square), dot size, separate dot colour and mark colour, hide marks.
- **Numbers and Latin text in the right order** (1.0 showed 2026 as 6202) and ayah numbers inside ۝.
- **Quran verses:** pick a surah and ayahs (up to 50), with or without ayah numbers, auto-fitted to the page. Uthmani text from the Tanzil Project.
- **Glyph browser:** every glyph of a font (e.g. 6,710 in Amiri) to swap a letter or add as a shape.
- **Kelk-style guidelines:** horizontal, vertical, two diagonals, circle, ellipse; objects snap to them; never exported.
- **Align and distribute**, to the page for a single object.
- **Effects:** 3D extrude, second outline (sticker), 6 one-click presets (gold, 3D, long shadow, sticker, neon, double line). Exported as real vector shapes.
- **5 new templates:** two-line poem, Newroz sticker, Eid gold, 3D product label, quote post (15 in all).
- First-run quick guide, recent colours, eyedropper (Windows), and a phone toolbar with all main tools plus "More".

## In this zip
- `Windows/LahyQalam-Setup-2.2.0.exe` - Windows installer (64-bit, Windows 10/11). Per-user install, no admin rights.
- `Android/LahyQalam-2.2.0.apk` - Android app (Android 5.0+).
- `Lahy-Space.txt` - Lahy Space contact details.
- `licenses/` - font, library and Quran text licenses.
- `source/` - full source to change and rebuild the app.

## Install
- **Windows:** run the setup. It is not code-signed, so SmartScreen may say "Windows protected your PC": choose More info > Run anyway. `.lahy` project files open in the app on double-click. Uninstall from Settings > Apps.
- **Android:** copy the APK to the phone and open it (allow "Install unknown apps" if asked). It is signed with a TEST key: fine for direct install, not for Google Play.

## Features
- Real Arabic/Kurdish shaping (HarfBuzz), all Kurdish letters (ڕ ۆ ێ ڤ گ ڵ پ چ ژ).
- Three edit levels: word/object, letter, dot/part. Kashida stretching by dragging, alternate letter forms, move/scale/rotate/color/hide every letter or every dot, overlapping letters.
- Rhombic-dot (nuqta) guides, text on top arc / bottom arc / wave, in-app Kurdish keyboard, harakat and Quranic marks.
- 20+ shapes and frames (rings, bead rings, shamsa, khatam star, arches, flowers...), 10 templates (name logo, round seal, mirrored musanna, square Kufi, Bismillah, shamsa, business card, Ramadan, arc logo, wave), page presets.
- Solid or gradient fill, stroke, shadow, opacity; layers, lock, hide, duplicate, mirror, order, center, split words, convert to shape.
- Trace over an imported image; import your own TTF/OTF fonts; undo/redo, autosave, "My designs" gallery, dark/light theme, Kurdish/Arabic/English UI.
- Export **SVG, PDF, EPS as outlines** (open in Illustrator, CorelDRAW, Photoshop without fonts), **PNG** (transparent) and **JPG** at high resolution, one-color mode, merge to one shape, `.lahy` projects (custom fonts embedded).

## Fonts (all SIL Open Font License)
Naskh: Amiri, Amiri Bold, Noto Naskh Arabic, Scheherazade New, Lateef. Nastaliq: Noto Nastaliq Urdu. Ruq'ah: Aref Ruqaa, Aref Ruqaa Bold. Kufi: Reem Kufi, Noto Kufi Arabic, Kufam, Qahiri (no ڕ ۆ ێ ڵ). Display: Katibeh, Mirza, Marhey, Jomhuria. UI: Vazirmatn.

No free Thuluth, Diwani or Shikasta font could be bundled. Those script categories are there for fonts you import (Fonts > Import font); Layla Thuluth and Layla Diwani (OFL) are suggested. No Kelk or Diwan software, fonts or artwork are used.

Quran text: Tanzil Quran Text (Uthmani), Creative Commons Attribution 3.0, tanzil.net, included verbatim.

Shaping: HarfBuzz / harfbuzzjs (MIT). Vector operations: Paper.js and paperjs-offset (MIT). Desktop shell: Electron (MIT).

## Tested / not tested
Automated tests in a cloud computer, at desktop size (1366x800) and phone size (393x852 with touch input): every button, slider and field in the side panel in every state (object, letter, dot, multi-select, shape); moving, scaling, stretching and rotating by hand; letter and dot editing; kashida; pinch and wheel zoom; keyboard shortcuts; undo/redo; every tool and dialog (templates, ornaments, Quran, glyphs, guidelines, My designs, settings, Lahy card); all three languages and the light theme; SVG/PNG/JPG/PDF/EPS/.lahy export (files checked and open); opening a .lahy file; and the 7th-start card. No JavaScript errors remained. Version 2.2 was also tested the way a calligrapher works, on both screen sizes: pen strokes and nuqta taps, nib angle, curved kashida, letter to outline, moving, deleting and smoothing nodes, all 17 generated forms, the same letter from 15 fonts, saving, inserting and replacing letters from My glyphs, SVG import (scripts inside the SVG are stripped), glyph pack export and import, rejecting a bad pack, undo/redo, and SVG/PDF/EPS export. The APK signature verifies (v1/v2/v3) and the Windows installer was built. Version 2.3 ran the prompt's 44-step acceptance workflow on both screen sizes and every step passed: new project, four UI languages, Kurdish, Arabic and Persian text, direction switching, font search and favourites, system fonts (preview and use), kashida and letter editing, glyphs, text to paths, node editing, ornaments, all four booleans, offset, groups, layers, colours and effects, save, close and reopen still editable, missing-font warning, transparent PNG (alpha channel and DPI checked), SVG, PDF (checked with pdfinfo and rendered), TIFF and selection export. The older test suites were rerun with no errors. Not tested on a real Windows PC or Android phone. The eyedropper is not available on Android.

## Build from source
- `source/app` - the app itself (HTML/CSS/JS), runs in any modern browser.
- `source/desktop` + `source/tools/build-win.sh` + `installer.nsi` - Windows build (Electron 45 + NSIS).
- `source/android` - Java WebView shell; `build.sh` builds the APK. `test.keystore` is the test key (password `android`); use the same key to update an installed copy.

(c) 2026 Lahy Space - lahygroup.com
