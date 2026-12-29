// 計測用ハーネス: node analyze.js <html> <games> <out.jsonl> [seedTag]
// AI同士で対戦し、局面スナップショット・行動・引いたカード・結果をJSONLに書き出す
const fs=require('fs');
const [,,FILE,NG,OUT]=process.argv;
let code=fs.readFileSync(FILE,'utf8').split('<script>')[1].split('</script>')[0];
const rep=(a,b)=>{const n=code.split(a).length-1;if(n!==1)throw new Error(`anchor x${n}: `+a.slice(0,60));code=code.replace(a,b)};
const RAND=`
function randActs(w){
  const P=S[w],acts=[],own=live(w).filter(m=>!m.c.ex&&!m.ret);
  for(const c of P.hand){
    if(!sok(w,c))acts.push(['s'+c.n,()=>doSpell(w,c.id)]);
    if(P.trap.length<MAXT)acts.push(['t'+c.n,()=>doTrap(w,c.id)]);
    if(!S.summoned){const need=NEED(c.n);if(need?own.length>=need:P.mon.length<MAXM){const tr=own.slice().sort(()=>Math.random()-.5).slice(0,need);acts.push(['m'+c.n,()=>doSummon(w,c.id,tr)],['d'+c.n,()=>doSet(w,c.id,tr)])}}
  }
  for(const m of live(w).filter(m=>canFlip(m,w)))acts.push(['f'+m.c.id,()=>flip(w,m)]);
  exOpts(w).forEach((x,i)=>acts.push(['x'+x.n+x.k+x.to,()=>doEx(w,x)]));
  if(typeof canVow==='function')live(w).filter(m=>canVow(m,w)).forEach(m=>acts.push(['v'+m.c.id,()=>doVow(w,m)]));
  if(typeof canSmite==='function')live(w).filter(m=>canSmite(m,w)).forEach(m=>acts.push(['g'+m.c.id,()=>doSmite(w,m)]));
  if(S.turn>1&&!(S.noAtk[w]>=S.turn))for(const A of live(w).filter(m=>canAtk(m,w))){const ts=targets(w);if(canDirect(w,A))acts.push(['a'+A.c.id,()=>doAttack(w,A,null)]);for(const D of ts)acts.push(['a'+A.c.id+'-'+D.c.id,()=>doAttack(w,A,D)])}
  return acts;
}
function optCount(w){return new Set(randActs(w).map(a=>a[0])).size}
async function aiRand(w,ok,done){
  for(let step=0;step<25;step++){
    if(!ok())return done();
    const acts=randActs(w),r=Math.floor(Math.random()*(acts.length+1));
    if(r>=acts.length)break;
    await acts[r][1]();
  }
  if(!ok())return done();
  busy=false;endTurn();
}
`;
// 方策: POLP/POLC = {eps:ランダム手の確率, nos:魔法なし, nox:EXなし, cfg:{AIC上書き}}
const POL0={p:JSON.parse(process.env.POLP||'{}'),c:JSON.parse(process.env.POLC||'{}')};
// 両者AI
rep(code.includes("if(w==='c'){let b=null")?"if(w==='c'){let b=null":"if(w==='c')return Promise","if(AUTO&&Math.random()<(POL[w].eps||0)){const r=Math.floor(Math.random()*(items.length+(cancel?1:0)));return Promise.resolve(r<items.length?items[r]:null)}\n  if(w==='c'||AUTO)"+(code.includes("if(w==='c'){let b=null")?"{let b=null":"return Promise"));
rep(code.includes("await aiTrapQ(o,tr,x,el);")?"else t=await aiTrapQ(o,tr,x,el);":"else t=aiTrap(o,tr,x,el);","else t=(Math.random()<(POL[o].eps||0))?[null,...el][Math.floor(Math.random()*(el.length+1))]:"+(code.includes("await aiTrapQ(o,tr,x,el);")?"await aiTrapQ":"aiTrap")+"(o,tr,x,el);");
const PLAN=code.includes('function* aiPlan(');// 新しい書き方(行動を1つずつ返す)かどうか
if(PLAN){rep("  if(AIS[w].lv>=3&&MODE==='cpu')for(","  if(Math.random()<(POL[w].eps||0))return aiRand(w,ok,done);\n  if(AIS[w].lv>=3&&MODE==='cpu')for(");
  // 先読み(V3〜)は1試合に数秒かかるので、普段は V2。LV=7 か、POLP/POLC の cfg:{"lv":7} で変える
  if(code.includes('return CFG.lv??CLS'))rep('return CFG.lv??CLS[CFG.cpu][1]','return +(process.env.LV??2)');else rep('lv:CFG.lv??7','lv:+(process.env.LV??2)');code=code.replace('ms:900,tms:320','ms:1e9,tms:1e9')}
else rep("const A=AIS[w];\n  for(let k=0;k<3;k++){const c=aiSpell(w,1)","const A=AIS[w];\n  if(Math.random()<(POL[w].eps||0))return aiRand(w,ok,done);\n  for(let k=0;k<3;k++){const c=aiSpell(w,1)");
if(code.includes("function aiSpell0(w,ph){\n"))rep("function aiSpell0(w,ph){\n","function aiSpell0(w,ph){if(POL[w].nos)return null;\n");else rep("function aiSpell(w,ph){\n","function aiSpell(w,ph){if(POL[w].nos)return null;\n");
rep("for(let k=0;k<4;k++){const xs=exOpts(w)","for(let k=0;k<4&&!POL[w].nox;k++){const xs=exOpts(w).filter(o=>!POL[w].exok||POL[w].exok.includes(o.n))");
rep("function damage(w,d){\n  if(d<=0||S.over)return;","function damage(w,d){\n  if(d<=0||S.over)return;H.dm&&H.dm(w,d);");
rep("function heal(w,d){const P=S[w],v=Math.max(0,Math.min(LPMAX-P.lp,d));","function heal(w,d){const P=S[w],v=Math.max(0,Math.min(LPMAX-P.lp,d));H.hl&&v&&H.hl(w,v);");
code=code.replace("const log=(t,c)=>{if(SIM)return;t=efx(t);","const log=(t,c)=>{t=efx(t);");// 先読み中は SIM の確認を下の差し替えの中で行う
if(code.includes("const log=(t,c)=>{t=efx(t);S.log.push("))rep("const log=(t,c)=>{t=efx(t);S.log.push(","const log=(t,c)=>{if(typeof SIM!=='undefined'&&SIM)return;t=efx(t);if(/undefined|NaN|null|\\[object/.test(t))H.bad&&H.bad('log:'+t);S.log.push(");else rep("const log=(t,c)=>{S.log.push(","const log=(t,c)=>{if(/undefined|NaN|null|\\[object/.test(t))H.bad&&H.bad('log:'+t);S.log.push(");
rep("const AIS={p:AIC,c:AIC};","const AIS={p:AIC,c:AIC};\n"+RAND);

rep(code.includes("if(!SIM&&(o==='p'||")?"if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,":"if(o==='p'||MODE==='host'){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
// 行動のラップ(開始・終了でスナップショット)
const wrap=(head,args,kind,cardExpr)=>{
  const name=head.match(/function (\w+)\(/)[1];
  rep(head,`async function ${name}(${args}){H.b(${args.split(',')[0]},'${kind}',${cardExpr});try{return await ${name}__(${args})}finally{H.e()}}\nasync function ${name}__(${args}){`);
};
wrap('async function doSummon(w,id,tribs){','w,id,tribs','m','S[w].hand.find(c=>c.id===id)');
wrap('async function doSet(w,id,tribs){','w,id,tribs','d','S[w].hand.find(c=>c.id===id)');
wrap('async function doSpell(w,id){','w,id','s','S[w].hand.find(c=>c.id===id)');
wrap('async function doTrap(w,id){','w,id','t','S[w].hand.find(c=>c.id===id)');
wrap('async function doEx(w,o){','w,o','x','{n:o.n,ex:true,to:o.to,k:o.k}');
wrap('async function doAttack(w,A,D){','w,A,D','a','A.c');
wrap('async function flip(w,m,x){','w,m,x','f','m.c');
rep("S[o].trap.splice(S[o].trap.indexOf(t),1);\n  cast=","H.b(o,'r',t);S[o].trap.splice(S[o].trap.indexOf(t),1);\n  cast=");
rep("S[t.o].grave.push(t);render();\n  return r;","S[t.o].grave.push(t);render();H.e();\n  return r;");
// ターン開始(ドロー後)のスナップショット
rep("  render();\n  if(w==='c'&&MODE==='cpu')ai('c');else save();","  H.t(w,optCount(w));render();\n  if(w==='c'&&MODE==='cpu')ai('c');else save();");
// 探索モード: EXPLOREの確率で、手札の1枚を無作為な使い方で使う(普段使わない効果の測定用)
if(process.env.EXPLORE){if(PLAN)rep("  if(!S.summoned){const a=aiSummon(w);if(a)yield a}",
"  if((typeof SIM==='undefined'||!SIM)&&Math.random()<+process.env.EXPLORE&&P.hand.length){const c=P.hand[Math.floor(Math.random()*P.hand.length)],need=NEED(c.n),own=live(w).filter(m=>!m.c.ex&&!m.ret).sort((a,b)=>atkv(a)-atkv(b)),ms=[];if(!S.summoned&&(need?own.length>=need:P.mon.length<MAXM))ms.push('m','d');if(P.trap.length<MAXT)ms.push('t');if(!sok(w,c))ms.push('s');if(ms.length){const k=ms[Math.floor(Math.random()*ms.length)],tr=need?own.slice(0,need).map(m=>m.c.id):[];H.x=1;try{yield [k,c.id,tr]}finally{H.x=0}}}\n  if(!S.summoned){const a=aiSummon(w);if(a)yield a}");
else rep("  if(!S.summoned){\n    const cost=m=>m.ret?-3:atkv(m)*.6;",
"  if(Math.random()<+process.env.EXPLORE&&P.hand.length){const c=P.hand[Math.floor(Math.random()*P.hand.length)],need=NEED(c.n),own=live(w).filter(m=>!m.c.ex&&!m.ret).sort((a,b)=>atkv(a)-atkv(b)),ms=[];if(!S.summoned&&(need?own.length>=need:P.mon.length<MAXM))ms.push('m','d');if(P.trap.length<MAXT)ms.push('t');if(!sok(w,c))ms.push('s');if(ms.length){const k=ms[Math.floor(Math.random()*ms.length)],tr=need?own.slice(0,need):[];H.x=1;try{if(k==='m')await doSummon(w,c.id,tr);else if(k==='d')await doSet(w,c.id,tr);else if(k==='t')await doTrap(w,c.id);else await doSpell(w,c.id);}finally{H.x=0}if(!ok())return done()}}\n  if(!S.summoned){\n    const cost=m=>m.ret?-3:atkv(m)*.6;")}
code='let AUTO=true;const H=globalThis.__H;const POL=globalThis.__POL;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},get SIM(){return typeof SIM==="undefined"?null:SIM},get busy(){return busy},handle,ai,atkv,immune,live,AIS:typeof AIS!=="undefined"?AIS:null,AIC:typeof AIC!=="undefined"?AIC:null};}');

const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};
const _st=f=>setImmediate(f);global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};

let G=null,D=null;
function snap(){
  const S=D.S,f=[S.turn,S.cur==='p'?1:0];
  for(const w of ['p','c']){
    const P=S[w],L=D.live(w),up=L.filter(m=>!m.down);
    const a=L.map(m=>D.atkv(m));
    f.push(P.lp,P.hand.length,L.length,a.reduce((s,x)=>s+x,0),a.length?Math.max(...a):0,L.length-up.length,
      P.trap.length,P.deck.length,P.grave.length,P.ban.length,L.filter(m=>m.c.ex).length,
      up.filter(m=>D.immune(m,w==='p'?'c':'p')).length,S.noAtk[w]>=S.turn+(S.cur===w?0:1)?1:0);
  }
  G.snaps.push(f);
  for(const w of ['p','c'])for(const c of S[w].hand)G.seen[w].add(c.id);
  return G.snaps.length-1;
}
globalThis.__H={
  b(w,k,c){if(D&&D.SIM){return}if(!G||!c)return G&&G.stack.push(null);const i=G.acts.length;
    const par=G.stack.filter(x=>x!==null).at(-1)??-1;G.acts.push({w,k,n:c.n,ex:c.ex?1:0,to:c.to||0,s0:snap(),s1:-1,par,t:D.S.turn,x:par<0&&globalThis.__H.x?1:0});G.stack.push(i)},
  e(){if(!G||D.SIM)return;const i=G.stack.pop();if(i==null)return;G.acts[i].s1=snap()},
  dm(w,d){if(!G||D.SIM)return;const i=G.stack.filter(x=>x!==null).at(-1)??-1;G.dmg.push([w,Math.min(d,D.S[w].lp),i,D.S.turn])},
  hl(w,v){if(!G||D.SIM)return;const i=G.stack.filter(x=>x!==null).at(-1)??-1;G.heal.push([w,v,i,D.S.turn])},
  bad(t){if(G&&G.bad.length<5)G.bad.push(t)},
  t(w,k){if(G&&D){const S=D.S;for(const x of ['p','c']){const P=S[x];if(P.lp<0||P.lp>40||P.mon.length>3||P.trap.length>2||P.mon.some(m=>!(D.atkv(m)>=0)))globalThis.__H.bad('inv:'+x+':'+P.lp+':'+P.mon.length+':'+P.trap.length+':'+P.mon.map(m=>D.atkv(m)).join('/'))}G.turnSnaps.push(snap());G.opts.push([D.S.turn,w,k])}}
};
globalThis.__POL={p:{},c:{}};
globalThis.window.__CFG={tq:'able',...JSON.parse(process.env.CFGJ||'{}')};  // CPU同士なので「罠の確認」は使える時だけ
new Function(code)();D=window.__d;
const setPol=sw=>{for(const w of ['p','c']){const q=POL0[sw?(w==='p'?'c':'p'):w];globalThis.__POL[w]=q;D.AIS[w]={...D.AIC,...(q.cfg||{})}}};
const sleep=()=>new Promise(r=>setImmediate(r));
async function settle(){for(let i=0;i<100000;i++){if(!D.busy&&(D.S.cur==='p'||D.S.over))return;if(!D.busy)D.ai('c');/* 【傀儡支配】でCPUのターンの操作が移ったら続きを任せる */await sleep()}throw new Error('stuck')}
const cnt=cs=>{const o={};for(const c of cs){const k=c.jk?99:c.n;o[k]=(o[k]||0)+1}return o};
(async()=>{
  const out=fs.createWriteStream(OUT);const N=+NG;
  for(let g=0;g<N;g++){
    const SW=process.env.SWAP?g%2===1:false;setPol(SW);G={snaps:[],acts:[],stack:[],turnSnaps:[],opts:[],dmg:[],heal:[],bad:[],seen:{p:new Set(),c:new Set()}};
    D.handle('new',{});
    // newGame直後: 初手と山札構成を記録
    const S=D.S,all=w=>[...S[w].deck,...S[w].hand];
    G.deck={p:cnt(all('p')),c:cnt(all('c'))};const su=w=>{const a=[0,0,0,0];all(w).forEach(c=>{if(c.s>=0)a[c.s]++});return a};G.su={p:su('p'),c:su('c')};G.open={p:cnt(S.p.hand),c:cnt(S.c.hand)};
    await settle();
    while(!D.S.over){D.ai('p');await settle()}
    const F=D.S,last=F.log.at(-1)?.[0]||'';
    if(process.env.CHECK){const ids=[];for(const x of ['p','c']){for(const z of ['deck','hand','grave','ban','trap'])F[x][z].forEach(c=>ids.push(c.id));F[x].mon.forEach(m=>{if(m.c.ex)(m.mats||[]).forEach(c=>ids.push(c.id));else ids.push(m.c.id)})}
      const exp=+process.env.CHECK;if(ids.length!==exp||new Set(ids).size!==exp){console.error('CHECK NG',g,ids.length,new Set(ids).size);G.bad.push('count:'+ids.length+':'+new Set(ids).size)}}
    snap();
    const seenCnt=w=>{const byId={};for(const x of ['p','c'])for(const z of ['deck','hand','grave','ban','trap'])for(const c of F[x][z])byId[c.id]=c;
      for(const x of ['p','c'])for(const m of F[x].mon){byId[m.c.id]=m.c;(m.mats||[]).forEach(c=>byId[c.id]=c)}
      return cnt([...G.seen[w]].map(id=>byId[id]).filter(Boolean))};
    const base={trig:F.log.map(x=>x[0]).filter(t=>/の裏側の.+が破壊された/.test(t)).map(t=>t.replace(/^.*の裏側の/,'').replace(/が破壊された.*$/,'')),win:F.over,sw:SW?1:0,A:(F.over==='p')!==SW?1:0,first:F.first,turns:F.turn,end:last.includes('山札')?'deck':'lp',deck:G.deck,open:G.open,su:G.su,dmg:G.dmg,heal:G.heal,bad:G.bad};
    out.write(JSON.stringify(process.env.LITE?{...base,opts:G.opts,acts:G.acts.map(a=>[a.w,a.k,a.n,a.t,a.par])}:{...base,seen:{p:seenCnt('p'),c:seenCnt('c')},acts:G.acts,snaps:G.snaps,ts:G.turnSnaps,opts:G.opts})+'\n');
  }
  out.end();
})().catch(e=>{console.error(e);process.exit(1)});
