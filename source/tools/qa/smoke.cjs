module.exports = async (H) => { H.L('IN'); await H.shot('start'); H.L(JSON.stringify(await H.state())); await H.errs('smoke'); };
