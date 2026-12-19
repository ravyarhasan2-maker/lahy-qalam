/* Click every control in every panel state; report errors and odd states. */
module.exports = async (H) => {
  const { js, L } = H;
  await H.cdp('Page.enable'); await H.cdp('Page.setInterceptFileChooserDialog', { enabled: true });
  await H.shot('start'); await H.closeModal(); await H.errs('start');
  // add a text through the real toolbar and type Kurdish text
  if (H.MODE === 'phone') { await H.press('[data-act=addText]'); } else await H.press('[data-act=addText]');
  await H.sleep(400);
  await js("(()=>{const ta=document.querySelector('#tabBody textarea');ta.focus();ta.select();})()");
  await H.type('لاهی سپەیس 2026');
  await H.sleep(500); await H.errs('typed');
  L('TEXT', await js("LQ.app.S.doc.objects.map(o=>o.text).join('|')"));
  await H.shot('typed');
  const base = await js('JSON.stringify(LQ.app.S.doc)');
  const restore = async (lvl) => js(`(()=>{const A=LQ.app,S=A.S;S.doc=JSON.parse(${JSON.stringify(base)});S.kbd=false;S.sel=[S.doc.objects[0].id];A.changed(true);})()`);
  const controls = async () => js(`[...document.querySelectorAll('#tabBody button, #tabBody input, #tabBody select')].filter(e=>e.getBoundingClientRect().width>0).map((e,i)=>e.tagName+':'+(e.type||'')+':'+(e.textContent||e.title||'').trim().slice(0,24))`);
  async function sweep(tag, setup) {
    await setup();
    const list = await controls();
    L('SWEEP', tag, list.length);
    for (let i = 0; i < list.length; i++) {
      await setup();
      const desc = list[i];
      const now = await controls(); let i2 = i;
      if (now[i] !== desc) { const k = list.slice(0, i).filter(x => x === desc).length; let c = -1; i2 = now.findIndex(x => x === desc && ++c === k); if (i2 < 0) { L('GONE', tag, i, desc); continue; } }
      const [tg, type] = desc.split(':');
      if (tg === 'INPUT' && (type === 'range' || type === 'number')) {
        await js(`(()=>{const e=[...document.querySelectorAll('#tabBody button, #tabBody input, #tabBody select')].filter(e=>e.getBoundingClientRect().width>0)[${i2}];for(const v of [e.max||200,e.min||0,(+e.max+ +e.min)/2||1]){e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));}e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      } else if (tg === 'INPUT' && type === 'text') {
        await js(`(()=>{const e=[...document.querySelectorAll('#tabBody button, #tabBody input, #tabBody select')].filter(e=>e.getBoundingClientRect().width>0)[${i2}];e.value='تاقی';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      } else if (tg === 'INPUT' && type === 'color') {
        await js(`(()=>{const e=[...document.querySelectorAll('#tabBody button, #tabBody input, #tabBody select')].filter(e=>e.getBoundingClientRect().width>0)[${i2}];e.value='#3366cc';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      } else if (tg === 'SELECT') {
        await js(`(()=>{const e=[...document.querySelectorAll('#tabBody button, #tabBody input, #tabBody select')].filter(e=>e.getBoundingClientRect().width>0)[${i2}];e.selectedIndex=e.options.length-1;e.dispatchEvent(new Event('change',{bubbles:true}));})()`);
      } else {
        const ok = await H.press('#tabBody button, #tabBody input, #tabBody select', i2);
        if (!ok) continue;
      }
      await H.sleep(250);
      const n = await H.errs(tag + ' #' + i + ' ' + desc);
      const st = await H.state();
      if (st.modal) { L('MODAL', tag, desc); await H.shot('modal-' + tag.replace(/\W/g, '') + '-' + i); await js('LQ.app && document.querySelector("#modalCard .x").click()'); }
      const bad = await js(`(()=>{const S=LQ.app.S;const b=[];for(const o of S.doc.objects){for(const k of ['x','y','sx','sy','rot','size'])if(o[k]!=null&&!isFinite(o[k]))b.push(o.id+'.'+k+'='+o[k]);}if(!isFinite(S.view.z))b.push('view');return b;})()`);
      if (bad.length) L('NaN', tag, desc, bad.join(','));
    }
  }
  const sel0 = async () => { await restore(); await js("(()=>{const A=LQ.app,S=A.S;S.level!=='object'&&A.setLevel&&A.setLevel('object');})()"); };
  for (const tab of ['props', 'alts', 'style', 'layers']) {
    await sweep('obj-' + tab, async () => { await sel0(); await js(`(()=>{const A=LQ.app;A.S.tab='${tab}';A.renderPanel();})()`); });
  }
  // glyph level with a letter selected
  for (const tab of ['props', 'alts', 'style']) {
    await sweep('glyph-' + tab, async () => { await restore(); await js(`(()=>{const A=LQ.app,S=A.S;A.setLevel('glyph');S.gsel={id:S.doc.objects[0].id,gis:[2]};S.tab='${tab}';A.renderPanel();A.render();})()`); });
  }
  await sweep('part-props', async () => { await restore(); await js(`(()=>{const A=LQ.app,S=A.S;A.setLevel('part');S.gsel={id:S.doc.objects[0].id,gis:[1]};S.psel={id:S.doc.objects[0].id,gi:1,part:1};S.tab='props';A.renderPanel();A.render();})()`); });
  // no selection
  await sweep('none-props', async () => { await restore(); await js(`(()=>{const A=LQ.app,S=A.S;S.sel=[];S.tab='props';A.renderPanel();})()`); });
  // multi selection
  await sweep('multi', async () => { await restore(); await js(`(()=>{const A=LQ.app,S=A.S;const o=JSON.parse(JSON.stringify(S.doc.objects[0]));o.id='zz2';o.y+=200;S.doc.objects.push(o);S.sel=[S.doc.objects[0].id,'zz2'];S.tab='props';A.renderPanel();})()`); });
  // shape object
  await sweep('shape', async () => { await restore(); await js(`(()=>{const A=LQ.app,S=A.S;S.tab='props';})()`); await js("LQ.app.addShape ? LQ.app.addShape('ring') : 0"); });
  await H.shot('end');
};
