// 固有演出の定義: 全カードの魔法・罠・破壊時効果に専用の演出があり、名前の書き間違いがないか。
// 演出の記録に見えないカードの中身が入らないか、効果音の設定が保存されるか
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},CFG,CARDS,IM,BLK,FXI,themeOf,fxOf,setSnd,encE,decE};}');
const {player}=require('../fake-peer.js')(code,50);
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const A=player('Aさん'),D=A.D,E=Object.entries(D.CARDS),nm=l=>l.length?` (${l.join('・')})`:'';await sleep(20);
  const miss=(f)=>E.filter(([,d])=>!f(d)).map(([n])=>n);let m;
  m=miss(d=>d.th&&D.FXI[d.th.i]&&/^#[0-9a-f]{6}$/i.test(d.th.t)&&D.IM[d.th.f]);T('全カードに数字のテーマ(印・色・演出)がある'+nm(m),!m.length);
  m=miss(d=>D.IM[d.spell.fx]);T('全カードの魔法に固有演出がある'+nm(m),!m.length);
  m=miss(d=>D.IM[d.trap.fx]);T('全カードの罠に固有演出がある'+nm(m),!m.length);
  m=miss(d=>(!d.trap.dead||D.IM[d.trap.dfx])&&(!(d.face.dead)||D.IM[d.face.dfx]));T('破壊時効果にはすべて固有演出がある'+nm(m),!m.length);
  m=miss(d=>['mon','face','spell','trap','ex'].every(k=>!d[k]||['fx','dfx'].every(f=>!d[k][f]||D.IM[d[k][f]])&&(!d[k].blk||D.BLK[d[k].blk])));T('演出の名前に書き間違いがない'+nm(m),!m.length);
  const sp=E.map(([,d])=>d.spell.fx),tr=E.map(([,d])=>d.trap.fx);
  T('魔法の演出は、数字ごとに違う',new Set(sp).size===sp.length);T('罠の演出は、数字ごとに違う',new Set(tr).size===tr.length);
  T('見えないカードからは、演出の種類が決まらない',D.fxOf({k:'trap',c:{id:-1,mask:1,o:'c'}})==='beam');
  D.setSnd('off');T('効果音の設定が変わる',D.CFG.snd==='off');D.setSnd('on');
  console.log(ok,'ok',ng,'ng');process.exit(0);
})();
