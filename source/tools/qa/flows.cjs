/* Real-input flows: canvas handles, levels, actions, settings, languages, export, save/open, 7th-open card. */
module.exports = async (H) => {
  const { js, L } = H; const P = H.MODE === 'phone';
  const st = async (tag) => { const s = await H.state(); L('STATE', tag, JSON.stringify(s)); return s; };
  const obj = async () => js("(()=>{const o=LQ.app.S.doc.objects.find(o=>o.id===LQ.app.S.sel[0]);return o?{x:o.x,y:o.y,sx:o.sx,sy:o.sy,rot:o.rot||0,size:o.size}:null;})()");
  const hpos = async (k) => js(`(()=>{const e=document.querySelector('#ov [data-h="${k}"]:not(.hhit)')||document.querySelector('#ov [data-h="${k}"]');if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];})()`);
  const center = async () => js("(()=>{const o=LQ.app.S.doc.objects.find(o=>o.id===LQ.app.S.sel[0]);const e=o&&document.querySelector('#content [data-id=\"'+o.id+'\"]');if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,r.width,r.height];})()");
  const bad = async (tag) => { const b = await js(`(()=>{const S=LQ.app.S;const b=[];for(const o of S.doc.objects){for(const k of ['x','y','sx','sy','rot','size'])if(o[k]!=null&&!isFinite(o[k]))b.push(o.id+'.'+k);}if(!isFinite(S.view.z)||!isFinite(S.view.x))b.push('view');return b;})()`); if (b.length) L('NaN', tag, b.join(',')); await H.errs(tag); };
  await H.cdp('Page.enable'); await H.cdp('Page.setInterceptFileChooserDialog', { enabled: true });
  L('OPENS', await js("localStorage.getItem('lq.opens')"));
  await H.closeModal(); await bad('start');
  // ---- add text via toolbar, type
  await H.press('[data-act=addText]'); await H.sleep(400);
  await js("(()=>{const ta=document.querySelector('#tabBody textarea');ta.focus();ta.select();})()");
  await H.type('سڵاو کوردستان'); await H.sleep(500);
  if (P) await js("document.getElementById('panel').classList.remove('open')");
  await H.sleep(300); await bad('typed'); await H.shot('typed');
  let c = await center(); L('CENTER', JSON.stringify(c));
  if (c) {
    let o0 = await obj();
    await H.drag(c[0], c[1], c[0] + 60, c[1] + 40); let o1 = await obj(); L('MOVE', JSON.stringify(o0), '->', JSON.stringify(o1)); if (o1 && Math.abs(o1.x - o0.x) < 1) L('!!', 'move did nothing');
    await bad('move');
    for (const k of ['sc2', 'sx', 'sy', 'rot']) {
      const p = await hpos(k); if (!p) { L('NOHANDLE', k); continue; }
      const a = await obj(); await H.drag(p[0], p[1], p[0] - 35, p[1] - 25); const b = await obj();
      L('HANDLE', k, JSON.stringify(a), '->', JSON.stringify(b)); if (JSON.stringify(a) === JSON.stringify(b)) L('!!', 'handle did nothing', k);
      await bad('handle ' + k);
    }
    await H.shot('handles');
    // undo all & redo
    const u = (await H.state()).undo; for (let i = 0; i < u + 2; i++) await js("document.querySelector('[data-act=undo]').click()"); await bad('undo');
    L('AFTERUNDO', JSON.stringify(await H.state()));
    for (let i = 0; i < u + 2; i++) await js("document.querySelector('[data-act=redo]').click()"); await bad('redo');
    L('AFTERREDO', JSON.stringify(await H.state()));
    await js("(()=>{const S=LQ.app.S;const o=S.doc.objects.filter(o=>o.type==='text').pop();S.sel=[o.id];LQ.app.render();LQ.app.renderPanel();})()"); if (P) await js("document.getElementById('panel').classList.remove('open')");
    // glyph level: double-click / double-tap letter
    c = await center();
    if (c) {
      if (P) { await H.tap(c[0], c[1]); await H.sleep(60); await H.tap(c[0], c[1]); } else await H.click(c[0], c[1], { clickCount: 2 });
      await H.sleep(200); const s = await st('dbl');
      if (s.level === 'object') { await js("LQ.app.setLevel('glyph')"); L('NOTE dbl did not enter glyph level'); }
      c = await center(); await H.click(c[0] - c[2] * 0.2, c[1]); await H.sleep(200);
      L('GSEL', JSON.stringify(await js('LQ.app.S.gsel')));
      for (const k of ['st', 'gsc', 'grot']) { const p = await hpos(k); if (!p) { L('NOHANDLE', k); continue; } const a = await js('JSON.stringify(LQ.app.S.doc.objects[LQ.app.S.doc.objects.length-1].ov||{})'); await H.drag(p[0], p[1], p[0] - 30, p[1] - 10); const b = await js('JSON.stringify(LQ.app.S.doc.objects[LQ.app.S.doc.objects.length-1].ov||{})'); L('GHANDLE', k, a === b ? 'NOCHANGE' : 'changed'); await bad('ghandle ' + k); }
      // drag letter body
      const g = await js("(()=>{const e=document.querySelector('#ov .gsel, #ov [data-g]');if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];})()");
      if (g) { await H.drag(g[0], g[1], g[0] + 15, g[1] - 25); await bad('glyph drag'); }
      await H.shot('glyph');
      await js("LQ.app.setLevel('part')"); await H.sleep(200); c = await center(); if (c) { await H.drag(c[0], c[1] - c[3] * 0.35, c[0] + 10, c[1] - c[3] * 0.45); await bad('part drag'); }
      await H.shot('part');
      await js("LQ.app.setLevel('object')");
    }
  }
  // marquee + wheel + pinch + pan
  const sr = await H.rect('#stage');
  if (!P) { await H.drag(sr[0] - sr[2] * 0.45, sr[1] - sr[3] * 0.45, sr[0] + sr[2] * 0.45, sr[1] + sr[3] * 0.45); L('MARQUEE sel', JSON.stringify((await H.state()).sel)); await bad('marquee');
    await H.cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: sr[0], y: sr[1], deltaX: 0, deltaY: -300, modifiers: 2 }); await H.sleep(200); await bad('wheel'); L('ZOOM', (await H.state()).z); }
  else { const z0 = (await H.state()).z; await H.pinch(sr[0], sr[1], 80, 220); const z1 = (await H.state()).z; L('PINCH', z0, '->', z1); if (z1 <= z0) L('!!', 'pinch did not zoom'); await bad('pinch'); }
  await js("document.querySelector('[data-act=zoomFit]')?document.querySelector('[data-act=zoomFit]').click():LQ.app.fit()");
  // keyboard (desktop)
  if (!P) { await js("LQ.app.S.sel=[LQ.app.S.doc.objects[LQ.app.S.doc.objects.length-1].id];LQ.app.render()"); for (const [k, m] of [['ArrowLeft', 0], ['ArrowUp', 8], ['d', 2], ['Delete', 0], ['z', 2], ['z', 2], ['y', 2], ['0', 2], ['=', 2], ['-', 2], ['g', 2], ['Escape', 0]]) { await H.key(k, m); await bad('key ' + k + m); } L('AFTERKEYS', JSON.stringify(await H.state())); }
  // ---- every action through its button (toolbar, top bar, More sheet)
  const acts = await js("[...new Set([...document.querySelectorAll('[data-act]')].map(e=>e.dataset.act))]");
  L('ACTS', acts.join(','));
  for (const a of acts) {
    if (['open'].includes(a)) continue;
    const vis = await js(`!![...document.querySelectorAll('[data-act="${a}"]')].find(e=>e.getBoundingClientRect().width>0)`);
    if (vis) await H.press(`[data-act="${a}"]`); else await js(`document.querySelector('[data-act="${a}"]').click()`);
    await H.sleep(500); await bad('act ' + a + (vis ? '' : ' (hidden)'));
    const s = await H.state();
    if (s.modal) { await H.shot('act-' + a); const btns = await js("[...document.querySelectorAll('#modalCard button')].filter(b=>b.getBoundingClientRect().width>0).length"); L('MODAL', a, 'buttons', btns); await H.closeModal(); }
    if (P) await js("document.getElementById('panel').classList.remove('open')");
  }
  await H.shot('after-acts');
  // modal buttons inside dialogs: templates, ornaments, quran, glyphs, gallery, guides — click first few items
  for (const a of ['templates', 'ornaments', 'quran', 'glyphs', 'guideLines', 'gallery', 'lahy', 'settings', 'moreTools']) {
    await js(`document.querySelector('[data-act="${a}"]').click()`); await H.sleep(600);
    const n = await js("[...document.querySelectorAll('#modalCard button, #modalCard .card, #modalCard .tile, #modalCard input, #modalCard select')].filter(b=>b.getBoundingClientRect().width>0).length");
    L('DIALOG', a, n);
    for (let i = 0; i < Math.min(n, 30); i++) {
      if (!(await H.state()).modal) { await js(`document.querySelector('[data-act="${a}"]').click()`); await H.sleep(500); }
      const desc = await js(`(()=>{const e=[...document.querySelectorAll('#modalCard button, #modalCard .card, #modalCard .tile, #modalCard input, #modalCard select')].filter(b=>b.getBoundingClientRect().width>0)[${i}];return e?(e.tagName+':'+(e.type||'')+':'+e.className+':'+e.textContent.trim().slice(0,20)):null})()`);
      if (!desc || /danger|resetApp|reset/.test(desc) || /:file:/.test(desc)) continue;
      if (desc.startsWith('SELECT')) await js(`(()=>{const e=[...document.querySelectorAll('#modalCard select')].filter(b=>b.getBoundingClientRect().width>0)[0];e.selectedIndex=e.options.length-1;e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      else if (desc.startsWith('INPUT:text') || desc.startsWith('INPUT:search')) { await js(`(()=>{const e=[...document.querySelectorAll('#modalCard input')].filter(b=>b.getBoundingClientRect().width>0&&/text|search/.test(b.type))[0];e.value='ب';e.dispatchEvent(new Event('input',{bubbles:true}));})()`); }
      else await H.press('#modalCard button, #modalCard .card, #modalCard .tile, #modalCard input, #modalCard select', i);
      await H.sleep(350); await bad('dlg ' + a + ' #' + i + ' ' + desc);
      if (P) await js("document.getElementById('panel').classList.remove('open')");
    }
    await H.closeModal(); await H.sleep(200);
  }
  L('OBJECTS', (await H.state()).n);
  await H.shot('after-dialogs');
  // ---- settings: ui size, ink, grid, language, theme
  for (const [k, v] of [['ui', 'l'], ['ui', 's'], ['ui', 'm']]) { await js(`localStorage.setItem('lq.${k}','${v}')`); }
  await js("LQ.app.openSettings()"); await H.sleep(300);
  for (const label of ['گەورە', 'بچووک', 'مامناوەند', 'پرتەقاڵی', '100', 'English']) { await H.pressText('#modalCard .chip', label); await H.sleep(300); await bad('settings ' + label); }
  await H.shot('settings-en');
  await H.pressText('#modalCard .chip', 'Light'); await H.sleep(300); await H.closeModal();
  await H.press('[data-act=addText]'); await H.sleep(300); L('NEWINK', await js("JSON.stringify(LQ.app.S.doc.objects[LQ.app.S.doc.objects.length-1].style.fill)"));
  if (P) await js("document.getElementById('panel').classList.remove('open')");
  await H.shot('light-en'); await bad('light');
  await js("LQ.app.openSettings()"); await H.sleep(300); await H.pressText('#modalCard .chip', 'العربية'); await H.sleep(300); await H.shot('settings-ar'); await H.pressText('#modalCard .chip', 'کوردی'); await H.pressText('#modalCard .chip', 'Dark') || await H.pressText('#modalCard .chip', 'تاریک'); await H.closeModal(); await bad('lang');
  // ---- export every format through the dialog
  for (const fmt of ['svg', 'png', 'jpg', 'pdf', 'eps', 'lahy']) {
    await js(`(()=>{LQ.app.EX.fmt='${fmt}';LQ.app.openExport();})()`); await H.sleep(400);
    const ok = await js("(()=>{const b=[...document.querySelectorAll('#modalCard .mf button, #modalCard button.or')].filter(b=>b.getBoundingClientRect().width>0).pop();if(!b)return false;b.click();return b.textContent.trim();})()");
    L('EXPORT', fmt, ok); await H.sleep(2500); await bad('export ' + fmt); await H.closeModal();
  }
  // ---- open a .lahy through the real file chooser
  const savedLahy = H.saved.find(p => /\.lahy$/.test(p));
  if (savedLahy) {
    const waitChooser = new Promise(res => H.win.webContents.debugger.on('message', (e, m, p) => { if (m === 'Page.fileChooserOpened') res(p); }));
    await js("document.querySelector('[data-act=open]').click()"); const fc = await Promise.race([waitChooser, H.sleep(4000).then(() => null)]);
    if (!fc) L('!!', 'no file chooser for open'); else { await H.cdp('DOM.enable'); await H.cdp('DOM.setFileInputFiles', { files: [savedLahy], backendNodeId: fc.backendNodeId }); await H.sleep(1500); L('OPENED objs', (await H.state()).n); }
    await bad('open');
  }
  // ---- 7th-open card
  await js("localStorage.setItem('lq.opens','6');localStorage.setItem('lq.tour','2');location.reload()"); await H.sleep(4500);
  await js(`window.__errs=[];addEventListener('error',e=>__errs.push('ERR '+e.message+' @'+(e.filename||'').split('/').pop()+':'+e.lineno));`);
  const card = await js("!!document.querySelector('#modalCard .lahy-card')"); L('CARD7', card, await js("localStorage.getItem('lq.opens')")); if (!card) L('!!', 'Lahy card did not show on the 7th open');
  await H.shot('card7');
  await js("localStorage.setItem('lq.opens','7');location.reload()"); await H.sleep(4500);
  await js(`window.__errs=[];`);
  L('CARD8', await js("!!document.querySelector('#modalCard .lahy-card')"));
  L('UISIZE', await js("document.documentElement.className"));
};
