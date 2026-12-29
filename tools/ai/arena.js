// CPU同士の強さ比べ: 設定の違うCPUを、先手側・後手側を1試合ごとに入れ替えて対戦させ、A の勝率を出す
// 使い方: A='{lv:6}' B='{lv:0}' node tools/ai/arena.js index.html 試合数 color|two37 [1試合1行の結果ファイル]
//   A・B は AIC の上書き(EV・FV・TP は一部だけ書いてよい)。type に下の TYPES の名前を書くと、特殊なCPUになる
//   FEAT=ファイル: 盤面評価を作るための局面を書き出す(train.py が読む) / MIX=0.06: その確率で、でたらめなターンを混ぜる
//   EV=ファイル: train.py が作った盤面評価に差し替える(A・B の ev:'ファイル' なら片方だけ) / SEC=秒: 時間で打ち切る / TAG=出力に付ける名前
const fs=require('fs');const [,,FILE='index.html',NG='100',DECK='color',OUT]=process.argv;
const TP0=v=>Object.fromEntries([1,2,3,4,5,6,7,8,9,10,11,12,13,99].map(k=>[k,v]));
const TYPES={
  notrap:{TP:TP0(0),stuckTP:0},                 // 罠を一切使わない
  trap:{TP:{...TP0(8),5:12,8:11,11:11,2:10,9:10},trN:[1,1]}, // 罠を積極的に伏せる
  nine:{EV:{9:20},FV:{9:20},nine:1},             // 9を優先する
  ex:{pair:25,exPre:[1,2,3,4,5,6,7,8,9,10,11,12,13]}, // EXを積極的に狙う
  spell:{spAny:1},                              // 使える魔法をどんどん使う
  ban:{EV:{12:-99},TP:{99:0}},                   // Qの召喚とジョーカーの罠を禁止
};
let code=fs.readFileSync(FILE,'utf8').split('<script>')[1].split('</script>')[0];
const rep=(a,b)=>{const n=code.split(a).length-1;if(n!==1)throw new Error(`anchor x${n}: `+a.slice(0,60));code=code.replace(a,()=>b)};
rep("if(w==='c')return Promise","if(w==='c'||AUTO)return Promise");
rep("if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
rep("function render(){\n  if(SIM)return;watch();","function render(){\n  if(SIM)return;watch();return;");
rep("  if(SIM)return;\n  render();\n  if(w==='c'&&MODE==='cpu')ai('c');else save();","  if(SIM)return;\n  FT&&FT(w);render();\n  if(w==='c'&&MODE==='cpu')ai('c');");
rep("function ev(k,o={}){if(SIM)return;","function ev(k,o={}){return;");
rep("return !sok(w,c)&&!!f&&f(ctx)})","return !sok(w,c)&&!!f&&(f(ctx)||(A.spAny&&!SIM&&c.n!==4&&!((c.n===2||c.n===13)&&mv>=fv)&&(c.n!==10||fv>0)))})");
rep("async function doAct(w,a){","async function doAct(w,a){if(!SIM)H.act(w,a,'xavuf'.includes(a[0])?0:(S[w].hand.find(c=>c.id===a[1])||{}).n);");
rep("  const r=(await DEF(t).trap.run(o,x,tr))||{};","  if(!SIM)H.act(o,['r'],KEY(t));const r=(await DEF(t).trap.run(o,x,tr))||{};");
rep("if(P.trap.length<MAXT)add(['t'","if(P.trap.length<MAXT&&!AIS[w].noSet)add(['t'");
rep("async function ai(w){",`async function aiRnd(w){const ok=()=>!S.over&&!domed(w);busy=true;await wait(0);for(let i=0;i<9;i++){if(!ok()){busy=false;return}const cs=aiCands(w,5).filter(c=>c.a);if(!cs.length||Math.random()<.12)break;await doAct(w,cs[Math.floor(Math.random()*cs.length)].a)}busy=false;if(!ok())return;endTurn()}
async function ai(w){if(MIXP&&Math.random()<MIXP)return aiRnd(w);`);
rep("const {b,L}=EVL;","const {b,L}=SIM.A.EVX||EVL;");
code='let AUTO=true;const H=globalThis.__H;let FT=null;const MIXP=+(process.env.MIX||0);'+code.replace(/\}\s*$/,'window.__d={get S(){return S},get busy(){return busy},handle,ai,AIS,AIC,aiFeat,setFT(f){FT=f},evwLoad};}');
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};global.window={__CFG:{tq:'able',deck:DECK}};
let CT={},DM={};globalThis.__H={act(w,a,n){const k=w+a[0]+(a[0]==='x'?a[1]:n||'');CT[k]=(CT[k]||0)+1}};
new Function('process',code)(process);const D=window.__d;
const cfg=t=>new Function("return "+(t||"{}"))(),CA=cfg(process.env.A),CB=cfg(process.env.B);
const evc={},evl=f=>evc[f]||(evc[f]=D.evwLoad(new Function('return '+fs.readFileSync(f,'utf8'))()));
const mk=q=>{if(process.env.EV)q={ev:process.env.EV,...q};q={...(TYPES[q.type]||{}),...q};const r={...D.AIC,ms:1e9,tms:1e9,...q};for(const k of ['EV','FV','TP'])if(q[k])r[k]={...D.AIC[k],...q[k]};if(q.ev)r.EVX=evl(q.ev);return r};
const sleep=()=>new Promise(r=>setImmediate(r));
async function settle(){for(let i=0;i<3e6;i++){if(!D.busy&&(D.S.cur==='p'||D.S.over))return;if(!D.busy)D.ai('c');await sleep()}throw new Error('stuck')}
(async()=>{
  const out=OUT?fs.openSync(OUT,'w'):0,N=+NG,ff=process.env.FEAT?fs.openSync(process.env.FEAT,'w'):0,t0=Date.now(),end=+process.env.SEC?t0+process.env.SEC*1e3:1e18;let win=0,n=0,tu=0;
  for(let g=0;g<N&&Date.now()<end;g++){
    const sw=g%2;D.AIS.p=mk(sw?CB:CA);D.AIS.c=mk(sw?CA:CB);CT={};const F=[],lp=[];
    D.setFT(w=>{lp.push([D.S.p.lp,D.S.c.lp]);if(ff){const r={};D.aiFeat(w,(i,v)=>{r[i]=(r[i]||0)+v});F.push([w,r])}});
    D.handle('new',{});await settle();while(!D.S.over){D.ai('p');await settle()}
    const S=D.S,ids=[];for(const x of ['p','c']){for(const z of ['deck','hand','grave','ban','trap'])S[x][z].forEach(c=>ids.push(c.id));S[x].mon.forEach(m=>m.c.ex?m.mats.forEach(c=>ids.push(c.id)):ids.push(m.c.id))}
    const ex=DECK==='color'?54:74;if(ids.length!==ex||new Set(ids).size!==ex||ids.some(i=>i>=1000)){console.error('カード枚数がずれた',g,ids.length);process.exit(1)}
    const a=(S.over==='p')!==!!sw?1:0,af=(S.first==='p')!==!!sw?1:0;win+=a;n++;tu+=S.turn;
    lp.push([S.p.lp,S.c.lp]);let big=0;for(let i=1;i<lp.length;i++)big=Math.max(big,lp[i-1][0]-lp[i][0],lp[i-1][1]-lp[i][1]);
    if(out)fs.writeSync(out,JSON.stringify({a,af,t:S.turn,dk:S.log.at(-1)[0].includes('山札')?1:0,sw,big,ct:CT})+'\n');
    if(ff)for(const [w,r] of F){const ks=Object.keys(r),b=Buffer.alloc(2+ks.length*5);b[0]=S.over===w?1:0;b[1]=ks.length;ks.forEach((k,i)=>{b[2+i*5]=+k;b.writeFloatLE(r[k],3+i*5)});fs.writeSync(ff,b)}
  }
  const p=win/n;console.log(JSON.stringify({tag:process.env.TAG||'',deck:DECK,n,win:+(p*100).toFixed(1),ci:+(196*Math.sqrt(p*(1-p)/n)).toFixed(1),turn:+(tu/n).toFixed(1),sec:+((Date.now()-t0)/1e3).toFixed(1)}));
})().catch(e=>{console.error(e);process.exit(1)});
