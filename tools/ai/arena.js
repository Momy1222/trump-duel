// CPU同士の強さ比べ: 設定の違うCPUを対戦させ、A の勝率を出す。2試合ずつ、同じ配布・同じ先攻で席だけを入れ替える
// 使い方: A='{lv:7}' B='{lv:6}' node tools/ai/arena.js index.html 試合数 color|two37 [1試合1行の結果ファイル]
//   A・B は AIC の上書き(EV・FV・TP は一部だけ書いてよい)。type に下の TYPES の名前を書くと、特殊なCPUになる
//   pol:'B'=罠を伏せない 'C'=J・Kだけ伏せる 'D'=攻撃に反応する罠を積極的に伏せる(type:'atk' と同じ)
//   {part:'A',old:{lv:6},nw:{lv:7}}: 一部の判断だけ nw で決める。A=罠を伏せる判断 B=罠を発動する判断 C=相手に伏せカードがある時の攻撃と除去(組み合わせてよい)
//   SEED=数: 乱数の系列(省略すると毎回変わる) / FEAT=ファイル: 盤面評価を作るための局面を書き出す / MIX=0.06: その確率で、でたらめなターンを混ぜる / RP=1: 試合ごと・席ごとに、J・K以外で罠として伏せてよい数字をでたらめに絞る(6割はJ・Kだけ。伏せすぎるCPUの対戦だけで学ぶと、手札に残す価値を低く見積もる)
//   net:'ファイル'(A・B の中)= train7.py が作った重みに差し替える / SEC=秒: 時間で打ち切る / TAG=出力に付ける名前
const fs=require('fs');const [,,FILE='index.html',NG='100',DECK='color',OUT]=process.argv;
const TP0=v=>Object.fromEntries([1,2,3,4,5,6,7,8,9,10,11,12,13,99].map(k=>[k,v]));
const TYPES={
  atk:{pol:'D',trN:[1,1],TP:Object.fromEntries([1,2,3,4,5,6,7,8,10,12].map(k=>[k,9]))},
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
rep("  const r=(await DEF(t).trap.run(o,x,tr))||{};","  if(!SIM)H.act(o,['r'],KEY(t),tr==='atk'&&x.A&&(x.D?x.D.down?0:pwr(x.A,x.D)-pwr(x.D,x.A):directDmg(x.w,x.A))>=S[o].lp);const r=(await DEF(t).trap.run(o,x,tr))||{};");
/* 伏せる方針(比較用。X.me=自分の側だけに効く。先読みの中の相手は普段どおりと考える): B=伏せない C=J・Kだけ D=攻撃に反応する罠を積極的に */
rep("if(P.trap.length<MAXT)add(['t'","if(P.trap.length<MAXT&&setOK(w,c))add(['t'");
rep("const t=P.hand.slice().sort((a,b)=>aiTp(w,b)-aiTp(w,a))[0];","const t=P.hand.filter(c=>setOK(w,c)).sort((a,b)=>aiTp(w,b)-aiTp(w,a))[0];");
rep("function* aiPlan(w,atkOnly){","const setOK=(w,c)=>{const X=SIM?SIM.A:AIS[w];if(X.me===w&&X.nt&&!SIM&&X.nt.includes(KEY(c)))return false;return X.me!==w||!X.pol?true:X.pol==='B'?false:X.pol==='C'?c.n===11||c.n===13:true};\nfunction* aiPlan(w,atkOnly){");
rep("if(!ok())return done();if(!c)break;",`if(!ok())return done();
    if(!c&&AIS[w].pol==='D'&&S[w].trap.length<MAXT){const t=S[w].hand.filter(c=>DEF(c).trap.when.includes('atk')).sort((a,b)=>AIC.TP[KEY(b)]-AIC.TP[KEY(a)])[0];if(t)c={a:['t',t.id]}}
    if(!c)break;`);
rep("async function ai(w){",`async function aiRnd(w){const ok=()=>!S.over&&!domed(w);busy=true;await wait(0);for(let i=0;i<9;i++){if(!ok()){busy=false;return}const cs=aiCands(w,5).filter(c=>c.a);if(!cs.length||Math.random()<.12)break;await doAct(w,cs[Math.floor(Math.random()*cs.length)].a)}busy=false;if(!ok())return;endTurn()}
async function ai(w){if(MIXP&&Math.random()<MIXP)return aiRnd(w);`);
/* 部分ごとの比較: part に A=罠を伏せる判断 B=罠を発動する判断 C=相手の伏せカードがある時の攻撃・除去 を書くと、その判断だけ nw、ほかは old で決める */
rep("async function aiThink(w){",`async function aiThink(w){const X=AIS[w];if(!X.part)return aiThink1(w);
  const go=Y=>{AIS[w]=Y;try{return aiThink1(w)}finally{AIS[w]=X}},c0=await go(X.old);if(X.part==='B')return c0;const c1=await go(X.nw),t=c=>c&&c.a[0]==='t',O=S[other(w)];
  const q=c=>!c||c.a[0]==='a'||(c.a[0]==='s'&&[8,13,99].includes((S[w].hand.find(h=>h.id===c.a[1])||{}).n));
  if(X.part.includes('A')&&(t(c0)||t(c1)))return c1;if(X.part.includes('C')&&O.trap.length&&!locked(other(w))&&(q(c0)||q(c1)))return c1;return c0}
async function aiThink1(w){`);
rep("async function aiTrapT(o,tr,x,el){",`async function aiTrapT(o,tr,x,el){const X=AIS[o];if(SIM||!X.part)return aiTrapT1(o,tr,x,el);AIS[o]=X.part.includes('B')?X.nw:X.old;try{return await aiTrapT1(o,tr,x,el)}finally{AIS[o]=X}}
async function aiTrapT1(o,tr,x,el){`);
rep("{H,b,L,a,o,W}=NETL,","{H,b,L,a,o,W}=SIM.A.netx||NETL,");
if(!process.env.ASYNC){ // 待ち時間がすべて0なので、async/await を外して普通の関数として動かす(結果は同じで速い)
  rep("const wait=ms=>{if(SIM)return;","const wait=ms=>{return;");
  code=code.replace(/^const think=.*$/m,'const think=()=>{};').replace(/\basync\s+(?=function|\(|[A-Za-z_$])/g,'').replace(/\basync(?=\()/g,'').replace(/\bawait\s+/g,'').replace(/\bawait(?=\()/g,'').replace(/Promise\.resolve\((?=[^)])/g,'(');
}
code='let AUTO=true;const H=globalThis.__H;let FT=null;const MIXP=+(process.env.MIX||0);'+code.replace(/\}\s*$/,'window.__d={get S(){return S},get busy(){return busy},handle,ai,AIS,AIC,aiFeat,aiFeat2,setFT(f){FT=f}};}');
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);
let RS=1;const seed=n=>{RS=(n*2654435761+12345)>>>0;for(let i=0;i<4;i++)Math.random()};Math.random=()=>{RS=RS+0x6D2B79F5|0;let t=Math.imul(RS^RS>>>15,1|RS);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};global.matchMedia=()=>({matches:true});
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};global.window={__CFG:{tq:'able',deck:DECK}};
/* 1試合の記録: CT=行動の回数(席+種類+数字。r=罠の発動、R=負けになる攻撃への発動) / TR=伏せた罠1枚ごとの結末 [数字, 席, 伏せたターン, 結末, 結末のターン](u=発動 / 種類+数字=その行動で場を離れた。大文字は自分の行動 / e=最後まで残った) */
let D=null,CT={},TR=[],LA=null;
const trScan=()=>{const S=D&&D.S;if(!S)return;for(const r of TR)if(!r[3]&&!S[r[1]].trap.some(c=>c.id===r[5])){r[3]=!LA?'?':LA[0]===r[1]?LA[1].toUpperCase()+LA[2]:LA[1]+LA[2];r[4]=S.turn}
  for(const w of ['p','c'])for(const c of S[w].trap)if(!TR.some(r=>!r[3]&&r[5]===c.id))TR.push([c.n,w,S.turn,'',0,c.id])};
globalThis.__H={act(w,a,n,fatal){trScan();const k=w+a[0]+(a[0]==='x'?a[1]:n||'');CT[k]=(CT[k]||0)+1;if(fatal)CT[w+'R']=(CT[w+'R']||0)+1;
  if(a[0]==='r'){const q=TR.filter(r=>r[1]===w&&r[0]===n&&(!r[3]||r[4]===D.S.turn&&r[3]!=='u')).at(-1);if(q){q[3]='u';q[4]=D.S.turn}}else LA=[w,a[0],n||'']}};
new Function('process',code)(process);D=window.__d;
const cfg=t=>new Function("return "+(t||"{}"))(),CA=cfg(process.env.A),CB=cfg(process.env.B);
const nets={},netl=f=>nets[f]||(nets[f]=(j=>({H:j.H,b:j.b,L:Float64Array.from(j.L),a:Float64Array.from(j.a),o:Float64Array.from(j.o),W:Float64Array.from(j.W)}))(JSON.parse(fs.readFileSync(f,'utf8'))));
const mk=(q,me)=>{q={...(TYPES[q.type]||{}),...q};const r={...D.AIC,sim:null,ms:1e9,tms:1e9,...q,me};for(const k of ['EV','FV','TP'])if(q[k])r[k]={...D.AIC[k],...q[k]};if(q.net)r.netx=netl(q.net);if(q.part){r.old=mk(q.old,me);r.nw=mk(q.nw,me)}return r};
const sleep=()=>new Promise(r=>setImmediate(r));
async function settle(){for(let i=0;i<3e6;i++){if(!D.busy&&(D.S.cur==='p'||D.S.over))return;if(!D.busy)D.ai('c');await sleep()}throw new Error('stuck')}
(async()=>{
  D.handle('new',{});await settle();const SEED=+(process.env.SEED??Date.now()%1e9);const out=OUT?fs.openSync(OUT,'w'):0,N=+NG,ff=process.env.FEAT?fs.openSync(process.env.FEAT,'w'):0,t0=Date.now(),end=+process.env.SEC?t0+process.env.SEC*1e3:1e18;let win=0,n=0,tu=0;
  for(let g=0;g<N&&Date.now()<end;g++){
    const sw=g%2;D.AIS.p=mk(sw?CB:CA,'p');D.AIS.c=mk(sw?CA:CB,'c');if(process.env.RP)for(const w of ['p','c']){const q=Math.random()<.6?0:Math.random()*.7;D.AIS[w].nt=[1,2,3,4,5,6,7,8,9,10,12,99].filter(()=>Math.random()>=q)}CT={};TR=[];LA=null;const F=[],lp=[];
    D.setFT(w=>{lp.push([D.S.p.lp,D.S.c.lp]);if(ff){const r={};const pt=(i,v)=>{r[i]=(r[i]||0)+v};D.aiFeat(w,pt);D.aiFeat2(w,pt);F.push([w,r])}});
    seed(SEED+(g>>1));D.handle('new',{});await settle();while(!D.S.over){D.ai('p');await settle()}
    const S=D.S,ids=[];for(const x of ['p','c']){for(const z of ['deck','hand','grave','ban','trap'])S[x][z].forEach(c=>ids.push(c.id));S[x].mon.forEach(m=>m.c.ex?m.mats.forEach(c=>ids.push(c.id)):ids.push(m.c.id))}
    const ex=DECK==='color'?54:74;if(ids.length!==ex||new Set(ids).size!==ex||ids.some(i=>i>=1000)){console.error('カード枚数がずれた',g,ids.length);process.exit(1)}
    const a=(S.over==='p')!==!!sw?1:0,af=(S.first==='p')!==!!sw?1:0;win+=a;n++;tu+=S.turn;
    lp.push([S.p.lp,S.c.lp]);let big=0;for(let i=1;i<lp.length;i++)big=Math.max(big,lp[i-1][0]-lp[i][0],lp[i-1][1]-lp[i][1]);
    trScan();TR.forEach(q=>{if(!q[3])q[3]='e'});
    if(out)fs.writeSync(out,JSON.stringify({a,af,t:S.turn,dk:S.log.at(-1)[0].includes('山札')?1:0,sw,big,lp,ct:CT,tr:TR.map(r=>r.slice(0,5))})+'\n');
    if(ff)for(const [w,r] of F){const ks=Object.keys(r),b=Buffer.alloc(2+ks.length*5);b[0]=S.over===w?1:0;b[1]=ks.length;ks.forEach((k,i)=>{b[2+i*5]=+k;b.writeFloatLE(r[k],3+i*5)});fs.writeSync(ff,b)}
  }
  const p=win/n;console.log(JSON.stringify({tag:process.env.TAG||'',deck:DECK,n,win:+(p*100).toFixed(1),ci:+(196*Math.sqrt(p*(1-p)/n)).toFixed(1),turn:+(tu/n).toFixed(1),sec:+((Date.now()-t0)/1e3).toFixed(1)}));
})().catch(e=>{console.error(e);process.exit(1)});
