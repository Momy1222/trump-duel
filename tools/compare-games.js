// 作り替え前後の一致確認: node eq.js <html> <games> <deck> <out>
// 乱数を固定してCPU同士で対戦し、全ログ・盤面表示のハッシュ・最終状態を書き出す
const fs=require('fs');
const [,,FILE,NG,DECK,OUT]=process.argv;
let code=fs.readFileSync(FILE,'utf8').split('<script>')[1].split('</script>')[0];
const rep=(a,b)=>{const n=code.split(a).length-1;if(n!==1)throw new Error(`anchor x${n}: `+a.slice(0,60));code=code.replace(a,b)};
globalThis.EPS=+(process.env.EPS||0);
rep("if(w==='c'){let b=null","if(AUTO&&Math.random()<EPS){const r=Math.floor(Math.random()*(items.length+(cancel?1:0)));return Promise.resolve(r<items.length?items[r]:null)}\n  if(w==='c'||AUTO){let b=null");
rep("else t=aiTrap(o,tr,x,el);","else t=(Math.random()<EPS)?[null,...el][Math.floor(Math.random()*(el.length+1))]:aiTrap(o,tr,x,el);");
rep("const A=AIS[w];\n  for(let k=0;k<3;k++){const c=aiSpell(w,1)","const A=AIS[w];\n  if(Math.random()<EPS)return aiRand(w,ok,done);\n  for(let k=0;k<3;k++){const c=aiSpell(w,1)");
rep("const AIS={p:AIC,c:AIC};","const AIS={p:AIC,c:AIC};\n"+`
function randActs(w){
  const P=S[w],acts=[],own=live(w).filter(m=>!m.c.ex&&!m.ret);
  for(const c of P.hand){
    if(!sok(w,c))acts.push(()=>doSpell(w,c.id));
    if(P.trap.length<MAXT)acts.push(()=>doTrap(w,c.id));
    if(!S.summoned){const need=NEED(c.n);if(need?own.length>=need:P.mon.length<MAXM){const tr=own.slice().sort(()=>Math.random()-.5).slice(0,need);acts.push(()=>doSummon(w,c.id,tr),()=>doSet(w,c.id,tr))}}
  }
  for(const m of live(w).filter(m=>canFlip(m,w)))acts.push(()=>flip(w,m));
  exOpts(w).forEach(x=>acts.push(()=>doEx(w,x)));
  if(typeof canVow==='function')live(w).filter(m=>canVow(m,w)).forEach(m=>acts.push(()=>doVow(w,m)));
  if(S.turn>1&&!(S.noAtk[w]>=S.turn))for(const A of live(w).filter(m=>canAtk(m,w))){const ts=targets(w);if(canDirect(w,A))acts.push(()=>doAttack(w,A,null));for(const D of ts)acts.push(()=>doAttack(w,A,D))}
  return acts;
}
async function aiRand(w,ok,done){
  for(let step=0;step<25;step++){
    if(!ok())return done();
    const acts=randActs(w),r=Math.floor(Math.random()*(acts.length+1));
    if(r>=acts.length)break;
    await acts[r]();
  }
  if(!ok())return done();
  busy=false;endTurn();
}`);
rep("if(o==='p'||MODE==='host'){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
rep("const log=(t,c)=>{t=efx(t);","const log=(t,c)=>{t=efx(t);globalThis.__L.push(globalThis.__RD?t+' @'+globalThis.__RC():t);");
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},get busy(){return busy},handle,ai};}');
let seed=1;
let RC=0;globalThis.__RC=()=>RC;Math.random=()=>{RC++;if(process.env.RTRACE&&RC>=+process.env.RTRACE&&RC<+process.env.RTRACE+40)console.error("R",RC,new Error().stack.split("\n")[2].trim().slice(0,90));seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
let RH=0;const hs=t=>{let h=0;for(let i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h};
const el=k=>{let v='';return {get innerHTML(){return v},set innerHTML(x){v=x;if(k==='board')RH=(RH*7+hs(x))|0},scrollTop:0,scrollHeight:0,addEventListener(){}}};
const els={board:el('board'),log:el('log'),new:el('new'),cards:el('cards'),exs:el('exs')};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});
global.window={__CFG:{deck:DECK,tq:'able'}};  // CPU同士なので「罠の確認」は使える時だけ(人向けの設定)global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
globalThis.__L=[];globalThis.__RD=!!process.env.RDBG;
new Function(code)();const D=window.__d;
const sleep=()=>new Promise(r=>setImmediate(r));
async function settle(){for(let i=0;i<200000;i++){if(!D.busy&&(D.S.cur==='p'||D.S.over))return;if(!D.busy)D.ai('c');/* 【傀儡支配】でCPUのターンの操作が移ったら続きを任せる */await sleep()}throw new Error('stuck')}
(async()=>{
  const out=[];
  out.push('cards:'+hs(els.cards.innerHTML)+' exs:'+hs(els.exs.innerHTML));
  for(let g=0;g<+NG;g++){
    seed=1000+g;globalThis.__L=[];RH=0;
    D.handle('new',{});await settle();
    while(!D.S.over){D.ai('p');await settle()}
    const S=D.S,z=w=>['deck','hand','grave','ban','trap'].map(k=>S[w][k].map(c=>c.id).join(',')).join('|')+'|'+S[w].mon.map(m=>m.c.id+':'+(m.mats||[]).map(c=>c.id).join('.')).join(',')+'|'+S[w].lp;
    out.push(`#${g} over=${S.over} turn=${S.turn} rh=${RH} st=${hs(z('p')+'/'+z('c'))}`);
    for(const t of globalThis.__L)out.push(t);
  }
  fs.writeFileSync(OUT,out.join('\n')+'\n');
})().catch(e=>{console.error(e);process.exit(1)});
