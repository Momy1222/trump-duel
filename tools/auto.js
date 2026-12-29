// CPU同士で対戦させるための差し替え(compare-games.js と fx-check.js が使う)
// 使い方: code=require('./auto.js')(code)。globalThis.EPS の確率で、CPUがでたらめな手を混ぜる(普段使われない効果も通すため)
module.exports=code=>{
const rep=(a,b)=>{const n=code.split(a).length-1;if(n!==1)throw new Error(`anchor x${n}: `+a.slice(0,60));code=code.replace(a,()=>b)};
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
  if(typeof canSmite==='function')live(w).filter(m=>canSmite(m,w)).forEach(m=>acts.push(()=>doSmite(w,m)));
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
return 'let AUTO=true;'+code;
};
