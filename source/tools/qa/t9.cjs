module.exports = async (H) => { const { js, L } = H; await H.closeModal();
  L('G', await js(`(()=>{const o=LQ.app.S.doc.objects.find(x=>x.type==='text');LQ.clearGeomCache();const Lo=LQ.layoutText(o);const g=LQ.textGeometry(o);
   return JSON.stringify({font:o.font,text:o.text,gl:Lo.glyphs.map(x=>[x.i,x.ch,x.gid,x.cl,x.st||0]),pg:[...new Set(g.pieces.map(p=>p.gi))]});})()`));
  // kashida on each glyph with bow: measure lowest point of that glyph
  L('K', await js(`(()=>{const o=LQ.app.S.doc.objects.find(x=>x.type==='text');const out=[];const Lo=LQ.layoutText(o);
    for(const gg of Lo.glyphs){const gi=gg.i;const r=[];for(const b of [0,1,2]){o.ov={};o.ov[gi]={st:600,kb:b};LQ.clearGeomCache();const g=LQ.textGeometry(o);const bb=LQ.piecesBBox(g.pieces,p=>p.gi===gi);r.push(bb?bb.map(Math.round).join(','):'-');}out.push(gi+':'+r.join(' | '));}
    o.ov={};LQ.clearGeomCache();return out.join('\\n');})()`));
};
