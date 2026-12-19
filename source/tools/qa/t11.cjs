// letter-form library: generated forms, the same letter in other fonts, my glyphs (save, insert, replace, SVG, packs, delete)
module.exports = async (H) => { const { js, L } = H; const P = process.env.QA_MODE === 'phone';
  await H.closeModal(); await H.sleep(300);
  const chooser = async (fn, file) => {
    const w = new Promise(res => { const f = (e, m, p) => { if (m === 'Page.fileChooserOpened') { H.win.webContents.debugger.removeListener('message', f); res(p); } }; H.win.webContents.debugger.on('message', f); });
    await fn(); const fc = await Promise.race([w, H.sleep(4000).then(() => null)]);
    if (!fc) { L('!!', 'no chooser for', file); return false; }
    await H.cdp('DOM.enable'); await H.cdp('DOM.setFileInputFiles', { files: [file], backendNodeId: fc.backendNodeId }); await H.sleep(1200); return true;
  };
  await H.cdp('Page.enable'); await H.cdp('Page.setInterceptFileChooserDialog', { enabled: true });
  await js("localStorage.removeItem('lq.myglyphs')");
  const pick = async (gi) => { await js(`(()=>{const A=LQ.app,o=A.S.doc.objects.find(x=>x.type==='text');A.S.sel=[o.id];A.setLevel('glyph');A.S.gsel={id:o.id,gis:[${gi}]};A.S.tab='alts';A.render();A.renderPanel();document.getElementById('panel').classList.add('open');})()`); await H.sleep(500); };
  // 1. generated variants
  await pick(1);
  const vs = await js(`(()=>{const secs=[...document.querySelectorAll('#tabBody .sec')];const s=secs.find(x=>x.textContent.includes(LQ.t('variantsTitle')));if(!s)return null;const bs=[...s.querySelectorAll('button.alt')];return {n:bs.length,drawn:bs.filter(b=>b.querySelector('path')&&b.querySelector('path').getAttribute('d').length>20).length};})()`);
  L('VARIANTS', JSON.stringify(vs));
  await H.shot('variants');
  const ok1 = await H.pressText('#tabBody button.alt', await js("LQ.t('vKashL')"));
  await H.sleep(300);
  L('VARIANT applied', ok1, await js(`JSON.stringify(LQ.app.S.doc.objects.find(x=>x.type==='text').ov[1])`));
  await H.errs('variants');
  // 2. same letter in other fonts
  const lb = await H.rectText('#tabBody button', await js("LQ.t('loadAllFonts')"));
  if (lb) { await H.click(lb[0], lb[1]); await H.sleep(6000); }
  const ff = await js(`(()=>{const s=[...document.querySelectorAll('#tabBody .sec')].find(x=>x.textContent.includes(LQ.t('fontFormsTitle')));if(!s)return null;return {n:s.querySelectorAll('button.alt').length,loadBtn:!![...s.querySelectorAll('button')].find(b=>b.textContent.includes(LQ.t('loadAllFonts')))};})()`);
  L('FONT FORMS', JSON.stringify(ff));
  await H.shot('font-forms');
  const n0 = (await H.state()).n;
  await js(`(()=>{const s=[...document.querySelectorAll('#tabBody .sec')].find(x=>x.textContent.includes(LQ.t('fontFormsTitle')));const b=s&&s.querySelectorAll('button.alt')[1];if(b){b.scrollIntoView();b.click();}})()`); await H.sleep(500);
  const fp = await js(`(()=>{const S=LQ.app.S;const o=S.doc.objects.find(x=>x.id===S.sel[0]);const t=S.doc.objects.find(x=>x.type==='text');return {type:o&&o.type,name:o&&o.name,cmds:o&&o.cmds&&o.cmds.length,hidden:Object.keys(t.ov).filter(k=>t.ov[k].hide).join(','),level:S.level};})()`);
  L('FONT FORM placed', (await H.state()).n - n0, JSON.stringify(fp));
  await js("document.getElementById('panel').classList.remove('open')"); await H.shot('font-form-placed');
  await H.errs('fontforms');
  // 3. save to my glyphs: a letter (glyph level) and an object
  await pick(0);
  await H.pressText('#tabBody button', await js("LQ.t('libSaveSel')")); await H.sleep(300);
  await js(`(()=>{const A=LQ.app;A.setLevel('object');A.S.sel=[A.S.doc.objects.find(x=>x.type==='path'||x.type==='shape').id];A.renderPanel();})()`); await H.sleep(200);
  await js("LQ.app.saveSelToLib()"); await H.sleep(200);
  L('MYGLYPHS after save', await js("JSON.stringify(LQ.app.myGlyphs().map(g=>[g.name,g.cmds.length]))"));
  // 4. library modal: insert at page center, then replace a letter
  await js("document.getElementById('panel').classList.remove('open');LQ.app.S.sel=[];LQ.app.render()");
  if (P) await js("LQ.app.openMyGlyphs()"); else await H.press('[data-act=myGlyphs]'); await H.sleep(400);
  L('MODAL', JSON.stringify(await H.state()), await js("document.querySelectorAll('#modalCard .mylib button').length"));
  await H.shot('mylib');
  const n1 = (await H.state()).n; await H.press('#modalCard .mylib button', 0); await H.sleep(400);
  L('INSERT', (await H.state()).n - n1, await js("(()=>{const S=LQ.app.S;const o=S.doc.objects[S.doc.objects.length-1];return o.type+' '+Math.round(o.x)+','+Math.round(o.y);})()"));
  await pick(5); await js("LQ.app.openMyGlyphs()"); await H.sleep(400);
  L('REPLACE note', await js("document.querySelector('#modalCard .note').textContent.slice(0,30)"));
  const n2 = (await H.state()).n; await H.press('#modalCard .mylib button', 1); await H.sleep(400);
  L('REPLACE', (await H.state()).n - n2, await js("JSON.stringify(Object.entries(LQ.app.S.doc.objects.find(x=>x.type==='text').ov).filter(e=>e[1].hide).map(e=>e[0]))"));
  await H.errs('insert');
  // 5. SVG import into the library and as an object
  await js("LQ.app.openMyGlyphs()"); await H.sleep(400);
  await chooser(() => H.pressText('#modalCard button', 'SVG'), '/tmp/qa-test.svg');
  L('SVG lib', await js("JSON.stringify(LQ.app.myGlyphs().map(g=>[g.name,g.cmds.length]))"), 'alert?', await js('!!window.__alerted'));
  L('SVG cmds direct', await js(`(()=>{const c=LQ.app.svgToCmds(${JSON.stringify(require('fs').readFileSync('/tmp/qa-test.svg','utf8'))});const bb=LQ.P.bbox(c);return c.length+' bb '+bb.map(Math.round);})()`));
  // 6. export the pack, delete all, import it back
  const sv0 = H.saved.length;
  await H.pressText('#modalCard button', await js("LQ.t('libExportPack')")); await H.sleep(1500);
  const pack = H.saved.slice(sv0).find(p => /lahyglyphs$/.test(p)); L('PACK saved', pack || 'none');
  let del = 0; while (await js("document.querySelectorAll('#modalCard .mylib .x').length") && del < 10) { await H.press('#modalCard .mylib .x', 0); await H.sleep(200); del++; }
  L('DELETED', del, 'left', await js("LQ.app.myGlyphs().length"));
  const ipl = await js("LQ.t('libImportPack')"); if (pack) { await chooser(() => H.pressText('#modalCard button', ipl), pack); L('PACK imported', await js("LQ.app.myGlyphs().length")); }
  L('BAD pack', await js(`(()=>{try{LQ.app.importGlyphPack('{"app":"x"}');return 'accepted';}catch(e){return 'rejected';}})()`), await js(`(()=>{try{return LQ.app.importGlyphPack(JSON.stringify({app:'lahy-qalam-glyphs',glyphs:[{name:'a',cmds:[['M',0,0],['L','x',1],['X',1,1]]},{name:'b',cmds:[['M',0,0],['L',10,0],['L',0,10],['Z']]}]}));}catch(e){return 'err '+e.message;}})()`));
  await H.shot('mylib-after');
  await H.closeModal();
  // 7. pen stroke saved as a glyph
  await js("document.getElementById('panel').classList.remove('open')"); await H.sleep(800); await H.press('[data-tool=pen]'); await H.sleep(300); const sr = await H.rect('#stage'); const pts = []; for (let i = 0; i <= 30; i++) pts.push([sr[0] + 90 - i * 6, sr[1] + Math.sin(i / 5) * 20]);
  await H.stroke(pts); await js("LQ.app.setTool('select')"); await H.sleep(200);
  await js("(()=>{const S=LQ.app.S;const o=S.doc.objects.filter(x=>x.pen).pop();if(!o)return;S.sel=[o.id];LQ.app.saveSelToLib();})()");
  L('PEN saved', await js("(LQ.app.S.doc.objects.filter(x=>x.pen).length)+' pens, lib '+LQ.app.myGlyphs().length"));
  // undo restores
  const u0 = (await H.state()).n; await js("LQ.app.S.undo.length&&document.querySelector('[data-act=undo]').click()"); await H.sleep(200);
  L('UNDO', u0, (await H.state()).n);
  await H.errs('end'); L('DONE');
};
