module.exports = async (H) => { const { js, L } = H;
  await H.closeModal(); await H.press('[data-act=addText]'); await H.sleep(500);
  const info = await js(`(()=>{const r=[];for(const k of ['sc0','sc1','sc2','sc3']){const e=document.querySelector('#ov [data-h="'+k+'"]:not(.hhit)');const b=e.getBoundingClientRect();const x=b.left+b.width/2,y=b.top+b.height/2;const t=document.elementFromPoint(x,y);r.push(k+' '+Math.round(x)+','+Math.round(y)+' -> '+(t?(t.id||t.tagName+'.'+t.getAttribute('class')+'['+(t.dataset.h||'')+']'):'none'));}return r.join(' | ');})()`);
  L('INFO', info); L('H', await js('innerHeight'));
  await H.shot('sc'); };
