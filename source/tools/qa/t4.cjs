module.exports = async (H) => { const { js, L } = H;
  await H.closeModal(); L('V0', await js("JSON.stringify(LQ.app.S.view)"));
  H.win.setContentSize(900, 650); await H.sleep(900); L('V1', await js("JSON.stringify(LQ.app.S.view)"), await js("JSON.stringify(document.getElementById('stage').getBoundingClientRect())"));
  await H.shot('small'); H.win.setContentSize(1366, 800); await H.sleep(900); L('V2', await js("JSON.stringify(LQ.app.S.view)")); await H.errs('t4'); };
