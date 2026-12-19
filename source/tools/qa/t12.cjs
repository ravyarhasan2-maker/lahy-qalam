// 2.3 acceptance workflow (prompt section 27): new project, 4 UI languages, Kurdish/Arabic/Persian text, RTL/LTR,
// installed fonts, typography, calligraphy, text->path, ornaments, booleans/offset/groups, layers, colours, save/reopen, exports.
const fs = require('fs'); const zlib = require('zlib'); const { execSync } = require('child_process');
module.exports = async (H) => { const { js, L } = H; const P = H.MODE === 'phone';
  const R = {}; const ok = (k, v, extra) => { R[k] = !!v; L(v ? 'PASS' : 'FAIL', k, extra === undefined ? '' : (typeof extra === 'string' ? extra : JSON.stringify(extra))); };
  const chooser = async (fn, file) => {
    const w = new Promise(res => { const f = (e, m, p) => { if (m === 'Page.fileChooserOpened') { H.win.webContents.debugger.removeListener('message', f); res(p); } }; H.win.webContents.debugger.on('message', f); });
    await fn(); const fc = await Promise.race([w, H.sleep(4000).then(() => null)]);
    if (!fc) { L('!!', 'no chooser for', file); return false; }
    await H.cdp('DOM.enable'); await H.cdp('DOM.setFileInputFiles', { files: [file], backendNodeId: fc.backendNodeId }); await H.sleep(1500); return true;
  };
  await H.cdp('Page.enable'); await H.cdp('Page.setInterceptFileChooserDialog', { enabled: true });
  await H.closeModal(); await H.sleep(300);
  const panelOff = () => js("document.getElementById('panel').classList.remove('open')");
  // 1-2. launch + new project (Ctrl+N asks to confirm when the page has content)
  await H.key('n', 2); await H.sleep(300);
  if ((await H.state()).modal) await H.pressText('#modalCard .mf button', await js("LQ.t('ok')"));
  await H.sleep(300);
  ok('newProject', (await H.state()).n === 0, (await H.state()).n);
  // 3. UI languages through the settings chips
  const langs = [['فارسی', 'fa', 'rtl', 'ذخیره'], ['English', 'en', 'ltr', 'Save'], ['العربية', 'ar', 'rtl', 'حفظ'], ['کوردی', 'ckb', 'rtl', 'پاشەکەوت']];
  for (const [chip, code, dir, word] of langs) {
    await js('LQ.app.openSettings()'); await H.sleep(300);
    await H.pressText('#modalCard .chip', chip); await H.sleep(300);
    const st = await js("({l:LQ.lang(),d:document.documentElement.dir,s:LQ.t('save'),tb:(document.querySelector('[data-act=save]')||{}).title||''})");
    ok('uiLang_' + code, st.l === code && st.d === dir && st.s === word, st);
    if (code === 'fa') { await H.shot('settings-fa'); const miss = await js("(()=>{const k=LQ.langKeys();const f=new Set(k.fa);return k.all.filter(x=>!f.has(x));})()"); ok('faAllKeys', miss.length === 0, miss.slice(0, 10)); }
    await H.closeModal();
  }
  // 4-5. Kurdish phrase typed into a new text, then Arabic and Persian
  if (P) await js('LQ.app.addText()'); else await H.press('[data-act=addText]'); await H.sleep(500);
  await js("(()=>{const ta=document.querySelector('#tabBody textarea');ta.focus();ta.select();})()");
  await H.type('ڕۆژی خۆشی کوردستان ێ ڵ'); await H.sleep(600);
  const ku = await js("(()=>{const o=LQ.app.S.doc.objects.find(x=>x.type==='text');const g=LQ.docGeometry(o);return {text:o.text,font:o.font,pieces:g.pieces.length,miss:LQ.hasChars(o.font,o.text)};})()");
  ok('kurdishText', ku.text === 'ڕۆژی خۆشی کوردستان ێ ڵ' && ku.pieces > 10 && !ku.miss.length, ku);
  const mk = async (txt) => js(`(()=>{const A=LQ.app;const o=A.addText();o.text=${JSON.stringify(txt)};A.changed(true);return o.id;})()`);
  const arId = await mk('بسم الله الرحمن الرحيم'); const faId = await mk('خوشنویسی فارسی زیباست'); await H.sleep(800);
  const tri = await js(`(()=>{const S=LQ.app.S;return [${JSON.stringify(arId)},${JSON.stringify(faId)}].map(id=>{const o=S.doc.objects.find(x=>x.id===id);return {p:LQ.docGeometry(o).pieces.length,miss:LQ.hasChars(o.font,o.text).length};});})()`);
  ok('arabicPersianText', tri.every(x => x.p > 8 && !x.miss), tri);
  await panelOff(); await H.shot('three-texts');
  // 6. RTL / LTR switching on a mixed line
  const dirs = await js(`(()=>{const A=LQ.app;const o=A.addText();o.text='Lahy سپەیس 2026';const out={};for(const d of ['auto','rtl','ltr']){if(d==='auto')delete o.dir;else o.dir=d;A.changed(true);const L=LQ.layoutText(o);const gs=L.glyphs.slice().sort((p,q)=>p.x-q.x);out[d]=gs.map(q=>q.ch).join('');}return out;})()`);
  ok('dirSwitch', dirs.rtl !== dirs.ltr, dirs);
  await js(`(()=>{const A=LQ.app;A.S.sel=[A.S.doc.objects[A.S.doc.objects.length-1].id];A.S.tab='props';A.renderPanel();document.getElementById('panel').classList.add('open');})()`); await H.sleep(300);
  const dirChip = await H.pressText('#tabBody .chip', await js("LQ.t('dirLtr')")); await H.sleep(200);
  ok('dirChipUI', dirChip && (await js("LQ.app.S.doc.objects[LQ.app.S.doc.objects.length-1].dir")) === 'ltr');
  // 7. installed fonts: search, favourite, system fonts preview + use
  const kuId = await js("LQ.app.S.doc.objects.find(x=>x.type==='text').id");
  await js(`(()=>{const A=LQ.app;const o=A.S.doc.objects.find(x=>x.id===${JSON.stringify(kuId)});A.S.sel=[o.id];A.openFontDialog(o);})()`); await H.sleep(1200);
  await js("(()=>{const i=document.querySelector('#modalCard input[type=search]');i.focus();})()"); await H.type('noto'); await H.sleep(800);
  const fsr = await js("[...document.querySelectorAll('#modalCard .fontbtn .fn b')].map(b=>b.textContent)");
  ok('fontSearch', fsr.length > 0 && fsr.every(n => /noto|نۆتۆ/i.test(n)), fsr.length + ' ' + fsr.slice(0, 3).join('|'));
  await H.press('#modalCard .fontbtn .fav', 0); await H.sleep(200);
  ok('fontFav', (await js("JSON.parse(localStorage.getItem('lq.favfonts')||'[]').length")) === 1);
  await H.shot('font-search');
  const sysBtn = await H.pressText('#modalCard button', await js("LQ.t('sysFonts')")); await H.sleep(2500);
  const sysN = await js("document.querySelectorAll('#modalCard .sysfont').length");
  ok('sysFontsList', sysBtn && sysN > 0, sysN);
  await js("(()=>{const i=document.querySelector('#modalCard input[type=search]');i.focus();})()"); await H.type('DejaVuSans'); await H.sleep(500);
  await H.press('#modalCard .sysfont', 0); await H.sleep(2500);
  const pv = await js("(()=>{const r=document.querySelector('#modalCard .sysfont');const p=r&&r.querySelector('svg path');return {svg:!!p,d:p?p.getAttribute('d').length:0,name:r&&r.querySelector('b').textContent};})()");
  ok('sysFontPreview', pv.svg && pv.d > 50, pv);
  await H.shot('sys-fonts');
  await H.press('#modalCard .sysfont .btn.or', 0); await H.sleep(1500);
  const used = await js(`(()=>{const o=LQ.app.S.doc.objects.find(x=>x.id===${JSON.stringify(kuId)});const m=LQ.fontMeta(o.font);return {font:o.font,name:m&&m.name,custom:m&&m.custom,pieces:LQ.docGeometry(o).pieces.length};})()`);
  ok('sysFontUse', /^c_/.test(used.font) && used.pieces > 10, used);
  await H.closeModal();
  await js(`(()=>{const A=LQ.app;const o=A.S.doc.objects.find(x=>x.id===${JSON.stringify(kuId)});o.font='amiri';o.ov={};A.changed(true);})()`); await H.sleep(500);
  // 8. typography: letter spacing, line height, auto kashida / justify
  const ty = await js(`(()=>{const A=LQ.app;const o=A.S.doc.objects.find(x=>x.id===${JSON.stringify(faId)});const w0=LQ.docGeometry(o).bbox;o.akash=60;A.changed(true);const w1=LQ.docGeometry(o).bbox;o.ls=20;A.changed(true);const w2=LQ.docGeometry(o).bbox;return [w0[2]-w0[0],w1[2]-w1[0],w2[2]-w2[0]].map(Math.round);})()`);
  ok('typography', ty[1] > ty[0] && ty[2] > ty[1], ty);
  // 9. calligraphy: per-letter kashida, curve, move and scale at letter level
  const cg = await js(`(()=>{const A=LQ.app;const o=A.S.doc.objects.find(x=>x.id===${JSON.stringify(arId)});const b0=LQ.docGeometry(o).bbox;o.ov[2]=Object.assign(o.ov[2]||{},{st:600,kb:1});o.ov[5]=Object.assign(o.ov[5]||{},{dy:-30,s:1.3});A.changed(true);const b1=LQ.docGeometry(o).bbox;return [Math.round(b0[2]-b0[0]),Math.round(b1[2]-b1[0])];})()`);
  ok('calligraphy', cg[1] > cg[0], cg);
  // 10. glyph explorer opens
  await js("LQ.app.openGlyphs()"); await H.sleep(1500);
  const gx = await js("document.querySelectorAll('#modalCard svg').length"); ok('glyphExplorer', gx > 50, gx); await H.closeModal();
  // 11. text -> paths, 12. node edit on the outline
  const tp = await js(`(()=>{const A=LQ.app;const S=A.S;const o=S.doc.objects.find(x=>x.id===${JSON.stringify(faId)});const copy=JSON.parse(JSON.stringify(o));copy.id='cp'+Date.now();S.doc.objects.push(copy);S.sel=[copy.id];A.renderPanel();return copy.id;})()`);
  await js(`(()=>{document.getElementById('panel').classList.add('open');LQ.app.S.tab='props';LQ.app.renderPanel();})()`); await H.sleep(200);
  await H.pressText('#tabBody button', await js("LQ.t('toPath')")); await H.sleep(500);
  const pth = await js("(()=>{const S=LQ.app.S;const o=S.doc.objects.find(x=>x.id===S.sel[0]);return o&&{type:o.type,cmds:o.cmds&&o.cmds.length};})()");
  ok('textToPath', pth && pth.type === 'path' && pth.cmds > 20, pth);
  const ne = await js("(()=>{const A=LQ.app,S=A.S;const o=S.doc.objects.find(x=>x.id===S.sel[0]);const i=o.cmds.findIndex(c=>c[0]==='L'||c[0]==='C');const before=JSON.stringify(o.cmds[i]);A.pushUndo();const c=o.cmds[i];c[c.length-2]+=25;c[c.length-1]-=25;A.changed(true);return before!==JSON.stringify(o.cmds[i]);})()");
  ok('nodeEdit', ne);
  // 13. ornaments + 14. logo with boolean ops, offset, groups (driven through the panel buttons)
  await panelOff();
  const sh = await js("(()=>{const A=LQ.app;const a=A.addShape('shamsa');const b=A.addShape('circle');b.x+=80;const c=A.addShape('frame');const d=A.addShape('star');d.x+=60;A.changed(true);return [a.id,b.id,c.id,d.id];})()");
  ok('ornaments', sh.length === 4);
  const doBool = async (ids, key) => {
    await js(`(()=>{const A=LQ.app;A.S.sel=${JSON.stringify(ids)};A.S.tab='props';A.renderPanel();document.getElementById('panel').classList.add('open');})()`); await H.sleep(300);
    const n0 = (await H.state()).n; const pressed = await H.pressText('#tabBody button', await js(`LQ.t('${key}')`)); await H.sleep(2500);
    return js(`(()=>{const S=LQ.app.S;const o=S.doc.objects.find(x=>x.id===S.sel[0]);return {pressed:${pressed},dn:S.doc.objects.length-${n0},type:o&&o.type,cmds:o&&o.cmds&&o.cmds.length,gone:${JSON.stringify(ids)}.filter(i=>!S.doc.objects.some(x=>x.id===i)).length};})()`);
  };
  const u = await doBool([sh[0], sh[1]], 'bool_unite'); ok('boolUnite', u.pressed && u.type === 'path' && u.cmds > 4 && u.gone === 2, u);
  const s2 = await doBool([sh[2], sh[3]], 'bool_subtract'); ok('boolSubtract', s2.type === 'path' && s2.gone === 2, s2);
  const pair = async () => js("(()=>{const A=LQ.app;const a=A.addShape('circle');const b=A.addShape('rect');b.x+=70;A.changed(true);return [a.id,b.id];})()");
  const i2 = await doBool(await pair(), 'bool_intersect'); ok('boolIntersect', i2.type === 'path' && i2.cmds > 3, i2);
  const e2 = await doBool(await pair(), 'bool_exclude'); ok('boolExclude', e2.type === 'path' && e2.cmds > 6, e2);
  await H.shot('booleans');
  // merge a text object into one shape, then offset path
  const m1 = await doBool([arId], 'bool_unite1'); ok('mergeText', m1.type === 'path' && m1.cmds > 20, m1);
  const offIn = await js("LQ.app.S.sel[0]"); const n0 = (await H.state()).n;
  await H.pressText('#tabBody button', await js("LQ.t('offsetPath')")); await H.sleep(2500);
  const off = await js(`(()=>{const S=LQ.app.S;const src=S.doc.objects.find(x=>x.id===${JSON.stringify(offIn)});const o=S.doc.objects.find(x=>x.id===S.sel[0]);const bs=LQ.docGeometry(src).bbox,bo=LQ.docGeometry(o).bbox;return {dn:S.doc.objects.length-${n0},grows:(bo[2]-bo[0])>(bs[2]-bs[0]),behind:S.doc.objects.indexOf(o)<S.doc.objects.indexOf(src)};})()`);
  ok('offsetPath', off.dn === 1 && off.grows && off.behind, off);
  await H.shot('offset');
  // groups with the keyboard
  await panelOff();
  const gids = await js("(()=>{const S=LQ.app.S;const t=S.doc.objects.filter(x=>x.type==='text').slice(0,2).map(x=>x.id);S.sel=t;LQ.app.renderPanel();return t;})()");
  await js("document.activeElement&&document.activeElement.blur()"); await H.key('g', 2); await H.sleep(300);
  const gr = await js(`(()=>{const S=LQ.app.S;const a=S.doc.objects.filter(x=>${JSON.stringify(gids)}.indexOf(x.id)>=0).map(x=>x.group);return a;})()`);
  ok('group', gr.length === 2 && gr[0] && gr[0] === gr[1], gr);
  // click on one member selects the whole group
  await js(`(()=>{const A=LQ.app,S=A.S;S.doc.objects.forEach(o=>{if(${JSON.stringify(gids)}.indexOf(o.id)<0)o.visible=false;});S.sel=[];A.changed(true);})()`); await H.sleep(400);
  const c = await js(`(()=>{const S=LQ.app.S;const o=S.doc.objects.find(x=>x.id===${JSON.stringify(gids[0])});const g=LQ.docGeometry(o);const b=g.bbox;const v=S.view;const r=document.getElementById('stage').getBoundingClientRect();const p=g.pieces[Math.floor(g.pieces.length/2)];const pb=LQ.P.bbox(p.cmds);return [r.left+((pb[0]+pb[2])/2)*v.z+v.x,r.top+((pb[1]+pb[3])/2)*v.z+v.y];})()`);
  await H.click(c[0], c[1]); await H.sleep(300);
  const sl = await js("LQ.app.S.sel.slice()"); ok('groupSelect', sl.length === 2, sl);
  await H.key('g', 2 | 8); await H.sleep(300);
  ok('ungroup', (await js(`LQ.app.S.doc.objects.filter(x=>x.group).length`)) === 0);
  await js(`(()=>{const A=LQ.app;A.S.doc.objects.forEach(o=>o.visible=true);A.changed(true);})()`); await H.sleep(300);
  // 15. layers: hide, lock, reorder in the layers tab
  await js(`(()=>{const A=LQ.app;A.S.sel=[${JSON.stringify(kuId)}];A.S.tab='layers';A.renderPanel();document.getElementById('panel').classList.add('open');})()`); await H.sleep(300);
  const lay = await js("document.querySelectorAll('#tabBody .layer, #tabBody .lay, #tabBody li').length"); ok('layersTab', lay >= 5, lay);
  await js(`(()=>{const A=LQ.app;const o=A.S.doc.objects.find(x=>x.id===${JSON.stringify(kuId)});o.visible=false;A.changed(true);})()`); await H.sleep(400);
  const vis = await js(`!!document.querySelector('#stage [data-id="${kuId}"]')`);
  await js(`(()=>{const A=LQ.app;const o=A.S.doc.objects.find(x=>x.id===${JSON.stringify(kuId)});o.visible=true;A.changed(true);})()`); await H.sleep(400);
  const vis2 = await js(`!!document.querySelector('#stage [data-id="${kuId}"]')`);
  const lh = { hiddenRendered: vis, shownRendered: vis2 };
  ok('layersHide', lh.hiddenRendered === false && lh.shownRendered === true, lh);
  // 16. colours and effects on the Kurdish text: gradient + a ready style
  await js(`(()=>{const A=LQ.app;A.S.sel=[${JSON.stringify(kuId)}];A.S.tab='style';A.renderPanel();})()`); await H.sleep(300);
  await H.pressText('#tabBody .chip', await js("LQ.t('fxGold')")); await H.sleep(300);
  const sty = await js(`(()=>{const o=LQ.app.S.doc.objects.find(x=>x.id===${JSON.stringify(kuId)});return {fill:o.style.fill.t,shadow:o.style.shadow.on,stroke:o.style.stroke.on};})()`);
  ok('colorsEffects', sty.fill === 'grad', sty);
  await panelOff(); await js('LQ.app.fit()'); await H.shot('logo-page');
  // 17-20. save .lahy, start new, reopen and check everything is still editable
  const snap = await js("JSON.stringify(LQ.app.S.doc.objects.map(o=>[o.type,o.text||'',o.font||'',o.dir||'',o.style&&o.style.fill.t]))");
  const sv0 = H.saved.length;
  await js("LQ.app.EX.fmt='lahy'"); await js('LQ.app.doExport()'); await H.sleep(1200);
  const proj0 = H.saved.slice(sv0).find(p => /\.lahy$/.test(p)); ok('saveProject', !!proj0, proj0 || 'none');
  // the CDP file-input helper cannot pass non-ASCII paths, so the test copies the saved project to an ASCII name
  const proj = proj0 && ('/tmp/qa-proj-' + H.MODE + '.lahy'); if (proj0) fs.copyFileSync(proj0, proj);
  const pj = proj0 ? JSON.parse(fs.readFileSync(proj0, 'utf8')) : {};
  ok('projectManifest', pj.v === 2 && pj.manifest && pj.manifest.appVersion && pj.manifest.objects === pj.doc.objects.length, pj.manifest);
  await H.key('n', 2); await H.sleep(300); if ((await H.state()).modal) await H.pressText('#modalCard .mf button', await js("LQ.t('ok')")); await H.sleep(300);
  if (P) await js("document.getElementById('fileIn')&&0");
  await chooser(() => (P ? js("document.querySelector('[data-act=open]').click()") : H.press('[data-act=open]')), proj);
  await H.sleep(1500);
  const snap2 = await js("JSON.stringify(LQ.app.S.doc.objects.map(o=>[o.type,o.text||'',o.font||'',o.dir||'',o.style&&o.style.fill.t]))");
  ok('reopenSame', snap === snap2, snap2.slice(0, 160));
  const ed = await js(`(()=>{const A=LQ.app;const o=A.S.doc.objects.find(x=>x.type==='text');A.S.sel=[o.id];A.S.tab='props';A.renderPanel();const ta=document.querySelector('#tabBody textarea');return {ta:!!ta,val:ta&&ta.value};})()`);
  ok('reopenEditable', ed.ta && ed.val.length > 3, ed);
  // missing-font warning
  const bad = JSON.parse(JSON.stringify(pj)); bad.doc.objects.find(o => o.type === 'text').font = 'gone_font'; bad.manifest.fontsUsed.push({ id: 'gone_font', name: 'Gone Font', embedded: false }); bad.doc.objects.push({ type: 'weird' });
  fs.writeFileSync('/tmp/qa-bad.lahy', JSON.stringify(bad));
  await chooser(() => (P ? js("document.querySelector('[data-act=open]').click()") : H.press('[data-act=open]')), '/tmp/qa-bad.lahy'); await H.sleep(1500);
  const warn = await js("(()=>{const m=document.getElementById('modalCard');return m?m.textContent:'';})()");
  ok('missingFontWarn', /Gone Font/.test(warn) && /Amiri/.test(warn), warn.slice(0, 140));
  await H.shot('missing-font');
  await H.closeModal();
  // 21-23. exports: transparent PNG (with DPI), SVG, PDF, TIFF, and verify each file
  const ex = async (fmt, extra) => { const s0 = H.saved.length; await js(`(()=>{const A=LQ.app;A.S.sel=[];Object.assign(A.EX,{fmt:'${fmt}',area:'content',bg:false,scale:2},${JSON.stringify(extra || {})});return A.doExport();})()`); await H.sleep(2500); return H.saved.slice(s0)[0]; };
  const png = await ex('png');
  if (png) {
    const b = fs.readFileSync(png); let off = 8, ihdr, phys = null; const idat = [];
    while (off < b.length) { const len = b.readUInt32BE(off); const ty = b.toString('latin1', off + 4, off + 8); const d = b.subarray(off + 8, off + 8 + len); if (ty === 'IHDR') ihdr = d; if (ty === 'pHYs') phys = d; if (ty === 'IDAT') idat.push(d); off += 12 + len; }
    const w = ihdr.readUInt32BE(0), hh = ihdr.readUInt32BE(4), ct = ihdr[9];
    const raw = zlib.inflateSync(Buffer.concat(idat)); let zero = 0, solid = 0; const st = w * 4 + 1;
    for (let y = 0; y < hh; y += 3) for (let x = 0; x < w; x += 3) { const a = raw[y * st + 1 + x * 4 + 3]; if (a === 0) zero++; else if (a === 255) solid++; }
    // filtered rows make exact alpha unreliable for non-None filters; check with PIL too
    let pil = ''; try { pil = execSync(`python3 -I -c "from PIL import Image;im=Image.open('${png}');a=im.getchannel('A');print(im.mode,im.size,a.getextrema(),im.info.get('dpi'))"`).toString().trim(); } catch (e) { pil = 'pil err'; }
    ok('pngTransparent', ct === 6 && /\(0, 255\)/.test(pil), { w, hh, ct, pil });
    ok('pngDpi', phys && Math.round(phys.readUInt32BE(0) * 0.0254) === 144, phys ? Math.round(phys.readUInt32BE(0) * 0.0254) : null);
  } else ok('pngTransparent', false, 'no file');
  const svg = await ex('svg'); const sv = svg ? fs.readFileSync(svg, 'utf8') : '';
  ok('svgExport', /<svg/.test(sv) && (sv.match(/<path/g) || []).length > 5 && !/<text/.test(sv), { len: sv.length, paths: (sv.match(/<path/g) || []).length });
  const pdf = await ex('pdf');
  let pinfo = ''; try { pinfo = execSync(`pdfinfo '${pdf}'`).toString(); execSync(`pdftoppm -r 40 -png -singlefile '${pdf}' /tmp/qa-pdf-${H.MODE}`); } catch (e) { pinfo = 'ERR ' + e.message; }
  let pdfInk = ''; try { pdfInk = execSync(`python3 -I -c "from PIL import Image;im=Image.open('/tmp/qa-pdf-${H.MODE}.png').convert('L');h=im.histogram();print(sum(h[:200]),im.size)"`).toString().trim(); } catch (e) { pdfInk = 'ERR'; }
  ok('pdfExport', /Pages:\s+1/.test(pinfo) && parseInt(pdfInk) > 50, (pinfo.match(/Page size:.*/) || [''])[0] + ' ink ' + pdfInk);
  const tif = await ex('tif', { bg: true });
  let tinfo = ''; try { tinfo = execSync(`python3 -I -c "from PIL import Image;im=Image.open('${tif}');print(im.mode,im.size,im.info.get('dpi'),im.getchannel('A').getextrema())"`).toString().trim(); } catch (e) { tinfo = 'ERR ' + e.message; }
  ok('tiffExport', /RGBA/.test(tinfo) && /144/.test(tinfo), tinfo);
  const selOnly = await js(`(()=>{const A=LQ.app;const o=A.S.doc.objects.find(x=>x.type==='text');A.S.sel=[o.id];A.EX.area='sel';const C=LQ.Export.collect(A.S.doc,{area:'content',ids:[o.id]});return C.items.length;})()`);
  ok('exportSelection', selOnly === 1, selOnly);
  await H.errs('t12');
  const fails = Object.keys(R).filter(k => !R[k]);
  L('SUMMARY', Object.keys(R).length - fails.length + '/' + Object.keys(R).length, 'FAILS', fails.join(','));
};
