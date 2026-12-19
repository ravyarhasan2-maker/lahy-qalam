module.exports = async (H) => { const { js, L } = H;
  await H.closeModal(); await H.sleep(300);
  for (const a of ['ornaments', 'moreTools']) { await H.press(`[data-act="${a}"]`); await H.sleep(500); L('ACT', a, JSON.stringify(await H.state())); await H.shot(a); await H.closeModal(); await H.sleep(400); }
  for (let i = 0; i < 3; i++) { await H.press('[data-act=addText]'); await H.sleep(500); await js("document.getElementById('panel').classList.remove('open')"); await H.sleep(500); }
  L('YS', await js("JSON.stringify(LQ.app.S.doc.objects.map(o=>[o.type,Math.round(o.x),Math.round(o.y)]))"));
  await H.shot('three-texts');
  await js("LQ.app.S.sel=[];LQ.app.render()"); await H.sleep(200);
  H.win.setContentSize(800, 700); await H.sleep(800); L('VIEW', await js("JSON.stringify(LQ.app.S.view)")); await H.shot('resized');
  await H.errs('t3');
};
