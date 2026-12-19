module.exports = async (H) => { const { js, L } = H;
  await H.closeModal(); await H.press('[data-act=addText]'); await H.sleep(400);
  L('TA0', await js("document.querySelector('#tabBody textarea').value"));
  await js("(()=>{const ta=document.querySelector('#tabBody textarea');ta.focus();ta.select();})()");
  await H.type('سڵاو کوردستان'); await H.sleep(500);
  L('TA1', await js("document.querySelector('#tabBody textarea').value"), '|', await js("LQ.app.S.doc.objects.find(o=>o.id===LQ.app.S.sel[0]).text"));
  await js("document.getElementById('panel').classList.remove('open')"); await H.sleep(300);
  const hp = async (k) => js(`(()=>{const e=document.querySelector('#ov [data-h="${k}"]:not(.hhit)');const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];})()`);
  const o = async () => js("JSON.stringify((({sx,sy})=>({sx,sy}))(LQ.app.S.doc.objects.find(o=>o.id===LQ.app.S.sel[0])))");
  for (const k of ['sx', 'sy']) { const p = await hp(k); const a = await o(); await H.drag(p[0], p[1], p[0] - 30, p[1] - 20); L('H', k, JSON.stringify(p), a, '->', await o()); }
  await H.shot('t2'); await H.errs('t2');
};
