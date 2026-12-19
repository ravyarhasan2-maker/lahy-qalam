// compose a real Kurdish logo end to end, the way a calligrapher would
const fs = require('fs');
module.exports = async (H) => { const { js, L } = H;
  await H.closeModal(); await H.sleep(300);
  await js(`(()=>{const A=LQ.app;A.pushUndo();A.S.doc.objects=[];A.S.doc.bg={on:true,c:'#FFF8EE'};A.S.sel=[];A.changed(true);A.fit();})()`);
  await js("LQ.app.addText()"); await H.sleep(400);
  await js(`(async()=>{const A=LQ.app,o=A.S.doc.objects[0];o.text='لاهی سپەیس';o.font='noto-nastaliq';await LQ.loadFont('noto-nastaliq');o.size=230;o.x=500;o.y=470;o.style.fill.c='#1b1b1b';A.changed(true);})()`); await H.sleep(800);
  // tarkib: split the words and stack them
  await js("LQ.app.splitWords()"); await H.sleep(300);
  const words = await js(`JSON.stringify(LQ.app.S.doc.objects.map(o=>[o.type,o.text]))`); L('WORDS', words);
  await js(`(()=>{const A=LQ.app,os=A.S.doc.objects;const a=os.find(o=>o.text==='لاهی'),b=os.find(o=>o.text==='سپەیس');
     a.x=600;a.y=360;a.size=240; b.x=455;b.y=585;b.size=240; b.akash=420; b.kbow=1.4; A.changed(true);})()`);
  await H.sleep(500);
  // kashida reach of the second word (how much the auto kashida stretched)
  L('KASH', await js(`(()=>{const b=LQ.app.S.doc.objects.find(o=>o.text==='سپەیس');const Lo=LQ.layoutText(b);return Lo.glyphs.filter(g=>g.st).map(g=>g.ch+':'+Math.round(g.st)).join(' ');})()`));
  // reed pen swash under the composition and an orange pen nuqta
  await js("LQ.app.setTool('pen');LQ.app.S.pen.w=0;LQ.app.S.pen.a=70;LQ.app.S.pen.ts=0.2;LQ.app.S.pen.te=0.35");
  const toS = async (x, y) => js(`(()=>{const v=LQ.app.S.view,r=document.getElementById('stage').getBoundingClientRect();return [r.left+v.x+${x}*v.z, r.top+v.y+${y}*v.z];})()`);
  const pts = []; for (let i = 0; i <= 70; i++) { const u = i / 70; pts.push(await toS(800 - u * 600, 735 + Math.sin(u * Math.PI) * 45 - u * 25)); }
  await H.stroke(pts);
  const d = await toS(690, 215); await H.stroke([d]);
  await js(`(()=>{const A=LQ.app,os=A.S.doc.objects.filter(o=>o.pen);os[os.length-1].style.fill.c='#FF7A1A';A.setTool('select');A.S.sel=[];A.changed(true);})()`);
  L('PENS', await js(`JSON.stringify(LQ.app.S.doc.objects.filter(o=>o.pen).map(o=>o.pen.pts.length+'pt w'+o.pen.w))`));
  // a ring frame behind
  await js(`(()=>{const A=LQ.app;A.addShape('ring');const r=A.S.doc.objects[A.S.doc.objects.length-1];r.w=r.h=880;r.p.t=0.03;r.style.fill.c='#B9420A';A.S.doc.objects.unshift(A.S.doc.objects.pop());A.S.sel=[];A.changed(true);A.fit();})()`);
  await H.sleep(600); await H.shot('logo');
  fs.writeFileSync('/tmp/logo.lahy', await js('LQ.app.projectJSON()'));
  const svg = await js(`(async()=>LQ.Export.svg(LQ.app.S.doc,{area:'page',margin:0,background:true,merge:false,scale:1}))()`);
  fs.writeFileSync('/tmp/logo.svg', svg);
  await H.errs('t10');
};
