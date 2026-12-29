// CPUの先読み(V1〜V7)の確認。いちばん大事なのは「見えないカードの中身を使っていない」こと:
// 相手の手札・裏側・伏せカード・お互いの山札の順番を入れ替えても、同じ乱数なら同じ手を選ぶかを見る
const fs=require('fs');
let code=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script>')[1].split('</script>')[0];
const rep=(a,b)=>{if(code.split(a).length!==2)throw new Error('anchor: '+a);code=code.replace(a,()=>b)};
rep("if(w==='c')return Promise","if(w==='c'||AUTO)return Promise");
rep("if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
rep("async function aiThink(w){","async function aiThink(w){if(HOOK&&!SIM)return HOOK(()=>aiThink_(w),w);return aiThink_(w)}\nasync function aiThink_(w){");
rep("async function aiTrapQ(o,tr,x,el){","async function aiTrapQ(o,tr,x,el){if(HOOK&&!SIM)return HOOK(()=>aiTrapQ_(o,tr,x,el),o,1);return aiTrapQ_(o,tr,x,el)}\nasync function aiTrapQ_(o,tr,x,el){");
/* 先読みしない段階(弱い)も、1手ごとに同じことを確かめる */
rep("else for(const a of aiPlan(w)){await doAct(w,a);","else for(const a of aiPlan(w)){if(HOOK&&!SIM)await HOOK(async()=>({a:aiPlan(w).next().value}),w);await doAct(w,a);");
code='let AUTO=true,HOOK=null;'+code.replace(/\}\s*$/,`window.__d={get S(){return S},get busy(){return busy},get SIM(){return SIM},get AISC(){return AISC},set AISC(v){AISC=v},CFG,handle,ai,AIS,AIC,deal,aiThink:w=>aiThink_(w),aiTrapQ:(...a)=>aiTrapQ_(...a),aiSummon,aiTp,aiAttack,trapBel,copies,trapWin,doAttack,doSpell,doTrap,watch,know,render,fid(v){FID=v},hook(f){HOOK=f}};}`);
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{deck:'color',tq:'able'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
let seed=1;const rnd=()=>{seed=(Math.imul(seed,1103515245)+12345)&0x7fffffff;return seed/0x80000000};Math.random=()=>{for(let i=0;i<2;i++)rnd();return rnd()};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
Object.assign(D.AIC,{ms:1e9,tms:1e9,rounds:[[2,4],[4,1]],trounds:[[3,1]]});
const settle=async()=>{for(;;){if(!D.busy&&(D.S.cur==='p'||D.S.over))return;if(!D.busy)D.ai('c');await sleep()}};
/* wから見えないカードを入れ替える。見えている情報(公開された手札・山札の下に戻したカード・伏せた順・見送った回数)は変えない */
function hide(w){
  const S=D.S,o=w==='p'?'c':'p',U=S.pub,O=S[o],mix=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
  const slots=[];/* [読む, 書く, 伏せた場所か] */
  O.hand.forEach((c,i)=>slots.push([c,v=>O.hand[i]=v]));O.trap.forEach((c,i)=>slots.push([c,v=>O.trap[i]=v,1]));
  O.mon.forEach(m=>{if(m.down)slots.push([m.c,v=>m.c=v,1])});O.deck.forEach((c,i)=>{if(U.kb[c.id]!==1)slots.push([c,v=>O.deck[i]=v])});
  const free=slots.filter(s=>!U.kn[s[0].id]&&s[0].o===o),cs=mix(free.map(s=>s[0])),inf=free.map(s=>[U.sq[s[0].id],U.ps[s[0].id],U.st[s[0].id]]);
  free.forEach(s=>{delete U.sq[s[0].id];delete U.ps[s[0].id]});
  free.forEach((s,i)=>{const c=cs[i];s[1](c);U.st[c.id]=inf[i][2];if(inf[i][0])U.sq[c.id]=inf[i][0];if(inf[i][1])U.ps[c.id]=inf[i][1]});
  const M=S[w].deck,ix=M.map((c,i)=>i).filter(i=>U.kb[M[i].id]!==1&&U.kb[M[i].id]!==w),d=mix(ix.map(i=>M[i]));ix.forEach((i,k)=>M[i]=d[k]);
  return free.some((s,i)=>cs[i]!==s[0]);
}
(async()=>{
  for(const deck of ['color','two37'])for(const lv of [1,3,4,6,7]){
    D.CFG.deck=deck;D.CFG.lv=lv;let n=0,bad=0,moved=0,tn=0;seed=lv*77+deck.length;
    D.hook(async(f,w,trap)=>{
      if((trap?tn:n)>=(trap?25:60)){return f()}
      const s0=seed;if(trap)tn++;else n++;
      const key=r=>JSON.stringify(r&&(r.a||r.id)?[r.a||r.id,r.sc&&[r.sc.w,r.sc.k]]:null)+JSON.stringify(D.AISC&&trap?D.AISC.k:0);
      const copy=JSON.stringify([D.S.p,D.S.c,D.S.pub]);
      const k0=D.AISC;D.AISC=null;/* 罠に対する罠(trp)は先読みせず、元の罠の選択を残しておく */
      seed=4242;D.fid(5000);const a=key(await f());D.AISC=null;
      const same=copy===JSON.stringify([D.S.p,D.S.c,D.S.pub]);if(!same)bad++;
      seed=s0+n;if(hide(w))moved++;
      seed=4242;D.fid(5000);const r=await f(),b=key(r);if(a!==b){bad++;if(bad<4)console.log('   違い',lv,deck,trap?'罠':'手',a,b)}
      if(!D.AISC)D.AISC=k0;seed=s0;return r;
    });
    for(let g=0;g<40&&(n<60||tn<25);g++){D.handle('new',{});await settle();while(!D.S.over&&(n<60||tn<25)){D.ai('p');await settle()}}
    T(`${deck} V${lv}: 見えないカードを入れ替えても同じ手を選ぶ(行動${n}回・罠${tn}回、入れ替わり${moved}回)`,!bad&&n>=60&&moved>50);
  }
  D.hook(null);
  /* ---- 個別の判断 ---- */
  let id=800,S;const card=(n,s,o)=>({id:id++,s,n,o}),mon=(n,o,x={})=>({c:card(n,0,o),done:0,...x}),jk=o=>({id:id++,s:-2,n:99,o,jk:true});
  D.CFG.deck='color';
  const setup=lv=>{D.AIC.lv=0;D.AIS.c=D.AIS.p={...D.AIC,lv,fdM:null};do D.handle('new',{});while(D.S.cur==='c');/* 自動で始まるCPUの番と重ならないようにする */S=D.S;S.turn=5;S.cur='c';S.summoned=false;S.over='';for(const w of ['p','c']){S[w].mon=[];S[w].trap=[];S[w].hand=[];S[w].grave=[];S[w].lp=30}};
  setup(1);S.c.hand=[card(12,0,'c')];S.c.mon=[mon(5,'c')];S.p.mon=[mon(7,'p')];let a=D.aiSummon('c');
  T('V1 墓地に蘇生先がなければQを表で召喚しない',!a||a[0]!=='m');
  setup(1);S.c.hand=[card(12,0,'c')];S.c.mon=[mon(5,'c')];S.p.lp=12;S.c.grave=[card(9,0,'c')];a=D.aiSummon('c');
  T('V1 勝てる時はQを召喚する',a&&a[0]==='m');
  setup(1);let j=jk('c');S.c.hand=[j];T('V1 墓地が少なければジョーカーを罠に伏せない',D.aiTp('c',j)<5);
  S.p.grave=Array.from({length:16},()=>card(3,0,'p'));S.c.grave=Array.from({length:16},()=>card(3,1,'c'));T('V1 【道化の鏡】で決着がつくほど墓地がたまれば伏せる',D.aiTp('c',j)>=9);
  setup(2);S.p.trap=[card(8,0,'p')];const b0=D.trapBel('c')[8];S.p.grave=[card(8,0,'p')];const b1=D.trapBel('c')[8];S.p.ban=[card(8,2,'p')];const b2=D.trapBel('c')[8];
  T('V2 相手の8が公開されるほど【反射鏡】への警戒が下がり、全部見えたら0',b0>b1&&b1>b2&&b2===0);
  setup(2);S.p.trap=[card(8,0,'p')];S.c.lp=8;S.c.mon=[mon(9,'c')];S.p.lp=40;const lo=D.aiAttack('c');S.p.lp=9;const w1=D.aiAttack('c');S.p.trap=[];S.p.lp=40;const w2=D.aiAttack('c');
  T('V2 反射で負ける危険が高い時は見送り、勝てる時と罠がない時は攻撃する',!lo&&!!w1&&!!w2);
  /* 絵札EXの必殺技(先読みの段階でも使う) */
  const ex=(n,o)=>({c:{id:id++,s:-1,n,o,ex:true},mats:[card(n,0,o),card(n,1,o)],done:0,b:0,ss:1});
  for(const lv of [3,7]){
    setup(lv);S.p.lp=15;S.p.mon=[mon(13,'p')];S.c.mon=[ex(11,'c'),mon(3,'c'),mon(4,'c')];S.c.deck=S.c.deck.slice(0,20);await D.ai('c');await settle();
    T(`V${lv} 【神の鉄槌】で決着がつく時は使って勝つ`,S.over==='c');
    setup(lv);S.p.lp=25;S.c.lp=30;S.p.mon=[mon(12,'p')];S.c.mon=[ex(13,'c')];S.c.deck=S.c.deck.slice(0,20);await D.ai('c');await settle();
    T(`V${lv} 【神炎砲】で決着がつく時は使って勝つ`,S.over==='c');
  }
  /* V7: 攻撃だけに反応する罠は、はっきり得な時だけ伏せる */
  setup(7);S.c.lp=6;S.p.lp=2;S.c.hand=[card(5,0,'c')];S.c.deck=S.c.deck.slice(0,9);S.p.hand=[];S.p.mon=[mon(12,'p')];S.c.mon=[mon(2,'c',{atkT:5,done:1}),mon(3,'c',{atkT:5,done:1}),mon(1,'c',{atkT:5,done:1})];S.summoned=true;S.c.noSpl=0;S.noMag={t:5,ids:S.c.hand.map(c=>c.id)};
  await D.ai('c');await settle();T('V7 攻撃されると負ける時は、攻撃だけに反応する罠を伏せる',S.c.trap.some(c=>c.n===5));
  setup(7);S.c.lp=40;S.p.lp=40;S.c.hand=[card(5,0,'c'),card(6,0,'c'),card(10,0,'c')];S.p.hand=[];S.p.mon=[];S.c.mon=[mon(9,'c')];S.summoned=true;
  await D.ai('c');await settle();T('V7 得がはっきりしない時は、攻撃だけに反応する罠を伏せずに手札に残す',!S.c.trap.length);
  /* 対戦中にルール(山札)の設定を変えても、その試合の枚数で数える */
  D.CFG.deck='two37';D.handle('new',{});const k0=[5,12].map(D.copies);D.CFG.deck='color';const k1=[5,12].map(D.copies);D.handle('new',{});const k2=[5,12].map(D.copies);
  T('対戦中に設定を変えても、残り枚数は始めた時の山札で数える',k0.join()==='3,2'&&k1.join()==='3,2'&&k2.join()==='2,2');
  /* 公開情報の記録 */
  setup(0);D.watch();const t1=card(5,0,'p');S.p.grave.push(t1);D.watch();S.p.grave=[];S.p.hand.push(t1);D.watch();
  T('V6 墓地から手札に戻ったカードは覚えている',!!S.pub.kn[t1.id]);
  const t2=card(3,0,'p');S.p.hand.push(t2);D.watch();T('V6 引いただけのカードは覚えていない',!S.pub.kn[t2.id]);
  console.log(`${ok} ok ${ng} ng`);
})().catch(e=>{console.error(e);process.exit(1)});
