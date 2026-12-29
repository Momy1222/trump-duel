// v2.9 ルールの単体確認
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,ai,canDirect,relOK,rel,doEx,exOpts,ssum,sweep,DFX:Object.fromEntries(Object.values(CARDS).filter(d=>d.face.dead).map(d=>[d.key,d.face.dead])),atkv,doAttack,doSummon,NEED,setV:v=>{VIEW=v},canAtk};}');
code=code.replace("if(w==='c')return Promise","if(w==='c'||AUTO)return Promise").replace("if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;
const sleep=()=>new Promise(r=>setImmediate(r));
let ok=0,ng=0;const T=(name,v)=>{console.log((v?'OK ':'NG ')+name);v?ok++:ng++};
(async()=>{
  D.handle('new',{});for(let i=0;i<200;i++)await sleep();
  const S=D.S;S.turn=5;S.cur='p';
  const card=(n,s,o)=>({id:900+n*4+s,s,n,o});
  // K: 1回目は直接攻撃可、2回目は不可
  S.p.mon=[{c:card(13,0,'p'),done:0}];S.c.mon=[];S.c.trap=[];
  const K=S.p.mon[0];
  T('K 1回目 直接攻撃できる',D.canDirect('p',K));
  K.done=1;T('K 2回目 直接攻撃できない',!D.canDirect('p',K));
  T('K 2回目 攻撃自体はできる',D.canAtk(K,'p'));
  // 8 は相手モンスターがいても直接攻撃(従来通り)
  const E={c:card(8,0,'p'),done:0};T('8 直接攻撃できる(相手空)',D.canDirect('p',E));
  // 攻撃したモンスターは生贄できない
  const a={c:card(5,0,'p'),done:0},b={c:card(6,0,'p'),done:0};S.p.mon=[a,b];
  const lpc=S.c.lp;await D.doAttack('p',a,null);for(let i=0;i<50;i++)await sleep();
  T('攻撃したモンスターは生贄不可',!D.relOK(a));T('攻撃していないモンスターは生贄可',D.relOK(b));
  S.turn++;T('次のターンは生贄可',D.relOK(a));
  // EX召喚は特殊召喚扱い(そのターン直接攻撃できない)
  S.turn=7;S.p.mon=[{c:card(9,0,'p'),done:0},{c:card(9,2,'p'),done:0}];S.c.mon=[];
  const ox=D.exOpts('p');await D.doEx('p',ox.find(x=>x.k==='make'));for(let i=0;i<100;i++)await sleep();
  const X=S.p.mon.find(m=>m.c.ex);T('EX作成',!!X);T('EXはそのターン直接攻撃できない',X&&!D.canDirect('p',X));
  S.turn++;T('EXは次のターン直接攻撃できる',X&&D.canDirect('p',X));
  // Q 裏側破壊: 2枚引いて、Q以下を蘇生
  S.turn=9;S.p.mon=[];S.p.grave=[card(12,1,'p'),card(11,1,'p'),card(3,1,'p')];const h0=S.p.hand.length,d0=S.p.deck.length;
  await D.DFX[12]('p',card(12,3,'p'));for(let i=0;i<200;i++)await sleep();
  T('Q: 2枚引いた',S.p.hand.length===h0+2&&S.p.deck.length===d0-2);
  T('Q: Qを含む2体を蘇生',S.p.mon.length===2&&S.p.mon.some(m=>m.c.n===12));
  // CPUは相手の裏側の攻撃力を見ない
  const dn={c:card(13,0,'p'),done:0,down:true};S.p.mon=[dn];
  D.setV('c');const seen=D.atkv(dn);D.setV(null);T('CPUから見た裏側は攻撃力6',seen===6&&D.atkv(dn)===13);
  // 裏側のKを生贄しても「破壊された時」は発動しない
  S.turn=11;S.summoned=false;const fk={c:card(13,2,'p'),done:0,down:true,setTurn:3};const foe={c:card(9,1,'c'),done:0};S.p.mon=[fk];S.c.mon=[foe];
  const J=card(11,3,'p');S.p.hand.push(J);await D.doSummon('p',J.id,[fk]);for(let i=0;i<200;i++)await sleep();
  T('裏側Kの生贄で復活しない',!S.p.mon.some(m=>m.c.n===13)&&S.c.mon.includes(foe));
  // 効果で破壊された裏側Kは復活する
  S.turn=12;const fk2={c:card(13,3,'p'),done:0,down:true,setTurn:3};S.p.mon=[fk2];S.c.mon=[{c:card(9,2,'c'),done:0}];fk2.dying=true;await D.sweep();for(let i=0;i<200;i++)await sleep();
  T('効果で破壊された裏側Kは復活',S.p.mon.some(m=>m.c.n===13));
  console.log(ok,'ok',ng,'ng');
})();
