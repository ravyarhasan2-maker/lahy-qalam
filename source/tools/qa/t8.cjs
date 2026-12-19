// calligrapher's test: compose a Kurdish logo with kashida, reed pen strokes, a pen nuqta and node-edited letters
module.exports = async (H) => { const { js, L } = H;
  await H.closeModal(); await H.sleep(300);
  await js("document.getElementById('panel').classList.remove('open')");
  const sr = await H.rect('#stage');
  // 1. kashida curve: compare flat vs bowed stretch on the text's letter 1
  const kb = await js(`(()=>{const o=LQ.app.S.doc.objects.find(x=>x.type==='text');o.ov={};o.ov[2]={st:600};
    const h=(b)=>{o.kbow=b;LQ.clearGeomCache();const g=LQ.textGeometry(o);const bb=LQ.piecesBBox(g.pieces,p=>p.gi===2);return bb&&[Math.round(bb[0]),Math.round(bb[3])];};
    const r=[h(0),h(1),h(2)];o.kbow=1;LQ.app.changed(true);return r;})()`);
  L('KASHIDA bbox flat/bow1/bow2', JSON.stringify(kb));
  await H.shot('kashida');
  // 2. reed pen: an S-curve and a tap (nuqta)
  await H.press('[data-tool=pen]'); await H.sleep(300);
  L('TOOL', await js('LQ.app.S.tool'));
  const cx = sr[0], cy = sr[1] + sr[3] * 0.22; const pts = [];
  for (let i = 0; i <= 60; i++) { const u = i / 60; pts.push([cx + 160 - u * 320, cy + Math.sin(u * Math.PI * 2) * 40 + u * 20]); }
  const n0 = (await H.state()).n;
  await H.stroke(pts);
  await H.stroke([[cx - 190, cy - 40]]);
  const st = await H.state(); L('PEN objects added', st.n - n0);
  const pi = await js(`(()=>{const ps=LQ.app.S.doc.objects.filter(o=>o.pen);return ps.map(o=>{const g=LQ.docGeometry(o);return {pts:o.pen.pts.length,w:o.pen.w,pieces:g.pieces.length,cmds:g.pieces[0].cmds.length,bb:g.bbox.map(Math.round)};});})()`);
  L('PEN info', JSON.stringify(pi));
  await H.shot('pen-strokes');
  // nib angle changes the thick/thin
  const thick = await js(`(()=>{const o=LQ.app.S.doc.objects.filter(o=>o.pen)[0];const r=[];for(const a of [0,40,80]){o.pen.a=a;LQ.clearGeomCache();const g=LQ.docGeometry(o);r.push(g.bbox.map(Math.round).join(','));}o.pen.a=40;LQ.app.changed(true);return r;})()`);
  L('NIB angle bboxes', JSON.stringify(thick));
  await js("LQ.app.S.sel=[LQ.app.S.doc.objects.filter(o=>o.pen)[0].id];LQ.app.renderPanel();document.getElementById('panel').classList.add('open')"); await H.sleep(300);
  await H.shot('pen-panel');
  await js("document.getElementById('panel').classList.remove('open')");
  await H.key('Escape'); L('TOOL after esc', await js('LQ.app.S.tool'));
  // 3. glyph -> editable outline and node drag
  await js(`(()=>{const A=LQ.app,o=A.S.doc.objects.find(x=>x.type==='text');A.S.sel=[o.id];A.setLevel('glyph');A.S.gsel={id:o.id,gis:[0]};A.render();A.renderPanel();document.getElementById('panel').classList.add('open');})()`); await H.sleep(400);
  const gp = await H.pressText('#tabBody button', (await js("LQ.t('glyphToPath')")));
  await H.sleep(300);
  const ns = await js(`(()=>{const S=LQ.app.S;const o=S.doc.objects.find(x=>x.id===S.sel[0]);return {gp:${gp},type:o.type,nodes:!!S.nodes,cmds:o.cmds.length,handles:document.querySelectorAll('[data-h^="nd:"]').length};})()`);
  L('GLYPH->PATH', JSON.stringify(ns));
  await js("document.getElementById('panel').classList.remove('open')"); await H.sleep(300);
  const hr = await H.rect('rect.hn', 4);
  const before = await js("JSON.stringify(LQ.app.S.doc.objects.find(x=>x.id===LQ.app.S.sel[0]).cmds)");
  if (hr) await H.drag(hr[0], hr[1], hr[0] + 25, hr[1] - 30);
  const after = await js("JSON.stringify(LQ.app.S.doc.objects.find(x=>x.id===LQ.app.S.sel[0]).cmds)");
  L('NODE drag changed', before !== after, 'k=', await js('LQ.app.S.nodes&&LQ.app.S.nodes.k'));
  await H.shot('nodes');
  const ctl = await H.rect('circle.hc', 0); if (ctl) { await H.drag(ctl[0], ctl[1], ctl[0] - 20, ctl[1] + 15); L('CTRL drag ok'); }
  await H.pressText('#quickbar button', await js("LQ.t('smoothNode')")); L('SMOOTH errs', await H.errs('smooth'));
  const c1 = await js("LQ.app.S.doc.objects.find(x=>x.id===LQ.app.S.sel[0]).cmds.length");
  await H.key('Delete'); const c2 = await js("LQ.app.S.doc.objects.find(x=>x.id===LQ.app.S.sel[0]).cmds.length");
  L('DELNODE', c1, c2);
  await H.shot('nodes-after');
  await H.key('Escape'); L('NODES after esc', await js('!!LQ.app.S.nodes'));
  // pen stroke -> nodes (bake)
  await js(`(()=>{const o=LQ.app.S.doc.objects.filter(o=>o.pen)[0];LQ.app.S.sel=[o.id];LQ.app.render();LQ.app.renderPanel();document.getElementById('panel').classList.add('open');})()`); await H.sleep(400);
  await H.pressText('#tabBody button', await js("LQ.t('editNodes')")); await H.sleep(200);
  L('PEN bake', await js("(()=>{const S=LQ.app.S;const o=S.doc.objects.find(x=>x.id===S.sel[0]);return !o.pen && o.cmds.length>0 && !!S.nodes;})()"));
  await H.key('Escape'); await js("document.getElementById('panel').classList.remove('open')");
  // undo all the way back through the edits, then redo
  const u = await js("LQ.app.S.undo.length"); for (let i = 0; i < 3; i++) await H.key('z', 2); for (let i = 0; i < 3; i++) await H.key('y', 2);
  L('UNDO/REDO', u, await js("LQ.app.S.undo.length"));
  // 4. exports of the composition
  for (const fmt of ['svg', 'pdf', 'eps']) {
    const r = await js(`(async()=>{try{const o={area:'content',margin:20,background:true,merge:false,scale:1};const x=await LQ.Export.${fmt}(LQ.app.S.doc,o);return typeof x==='string'?x.length:(x&&(x.byteLength||x.size||x.length))||0;}catch(e){return 'ERR '+e.message;}})()`);
    L('EXPORT', fmt, r);
  }
  await js('LQ.app.fit()'); await H.shot('logo-final');
  await H.errs('t8');
};
