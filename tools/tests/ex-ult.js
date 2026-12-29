// 絵札EXの必殺技(2026-12-28)の確認: EXJ【神の鉄槌】・EXQ【召雷結界】・EXK【神炎砲】。召雷結界の基本は effects-1228.js
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
const rep=(a,b)=>{if(code.split(a).length!==2)throw new Error('anchor: '+a);code=code.replace(a,b)};
rep("if(w==='c')return Promise","if(globalThis.__W&&title.includes('転身')){const W=globalThis.__W;W.items=items.map(i=>i.c);globalThis.__CAN=cancel;return Promise.resolve(W.m?items.find(i=>i.m===W.m):null)}\n  if(w==='c'||AUTO)return Promise");
rep("else if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,","else if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
rep("else t=await aiTrapQ(o,tr,x,el);","else t=el[0];");
rep("if(w==='c'&&MODE==='cpu')ai('c');else save();","save();");
// 選択肢(①②・続ける/終了・表/裏)は CH に入れた値を順に選ばせる
rep("const choose=(w,title,opts,score)=>","const choose=(w,title,opts,score)=>CH.length?Promise.resolve(opts.find(o=>o.v===CH[0])&&{v:CH.shift()}):");
code='let AUTO=true;const CH=globalThis.__CH=[];'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,flip,doSpell,doSummon,doAttack,doEx,doVow,doSmite,canSmite,smiteWin,exWin,ultK,EVQ:()=>EVQ,ai,exOpts,atkv,pwr,targets,canDirect,canFlip,canVow,canT,canNeg,immune,endTurn,exDetH,render};}');
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color',tq:'always'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d,CH=globalThis.__CH;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<60;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
let id=800;const card=(n,s,o)=>({id:id++,s,n,o});const joker=o=>({id:id++,s:-2,n:99,o,jk:true});
const mon=(n,o,x={})=>({c:card(n,0,o),done:0,...x});
const dn=(n,o)=>mon(n,o,{down:true,setTurn:1});
const ex=(n,o,k=2)=>({c:{id:1000+n+(o==='c'?100:0),s:-1,n,o,ex:true},mats:Array.from({length:k},(_,i)=>card(n,i,o)),done:0});
const ns=a=>a.map(c=>(c.c||c).n).sort((a,b)=>a-b).join();
const cards=(k,n,o)=>Array.from({length:k},()=>card(n,2,o));
let S;
async function setup(cur='p'){
  D.handle('new',{});await idle();S=D.S;S.turn=5;S.cur=cur;S.summoned=false;S.over='';S.log=[];CH.length=0;
  for(const w of ['p','c']){S[w].mon=[];S[w].trap=[];S[w].hand=[];S[w].grave=[];S[w].ban=[];S[w].lp=30}
}
const logs=()=>S.log.map(x=>x[0]).join('\n');
const hit=async(a,t)=>{await D.doAttack('p',a,t);await idle()};
(async()=>{
  let m,a,b;
  /* ---- EXJ 神の鉄槌 ---- */
  const J=async(k=2)=>{await setup();m=ex(11,'p',k);a=mon(7,'p');b=dn(4,'p');S.p.mon=[m,a,b]};
  await J();T('神の鉄槌: 自分のターンに使える',D.canSmite(m,'p'));S.cur='c';T('相手のターンには使えない',!D.canSmite(m,'p'));
  await J();await D.doSmite('p',m);await idle();T('2体を生贄にして攻撃力99(裏側でもよい)',S.p.mon.length===1&&S.p.mon[0]===m&&D.atkv(m)===99&&ns(S.p.grave)==='4,7');
  T('続けては使えない',!D.canSmite(m,'p'));S.c.mon=[mon(8,'c')];S.c.trap=[card(8,0,'c')];
  await hit(m,S.c.mon[0]);T('使った後も相手は罠(反射鏡)を使えず、99で戦闘ダメージが入る',S.c.lp<=0&&!!S.over);
  await J();await D.doSmite('p',m);D.endTurn();await idle();T('ターン終了で攻撃力が戻る',D.atkv(m)===16);
  for(const k of [3,4]){await J(k);await D.doSmite('p',m);T(`${k}枚重ねでも99ちょうど`,D.atkv(m)===99)}
  await J();S.p.mon.pop();T('他のモンスターが1体だけなら使えない',!D.canSmite(m,'p'));
  await J();a.atkT=S.turn;T('攻撃したモンスターは生贄にできない',!D.canSmite(m,'p'));
  await setup();S.p.mon=[ex(13,'p'),mon(5,'p'),mon(6,'p')];T('EXJ以外は使えない',!D.canSmite(S.p.mon[0],'p'));
  await J();D.render();T('神の鉄槌のボタンが出る',els.board.innerHTML.includes('data-a="smisel"'));D.handle('smisel',{i:0});T('押すと生贄2体の確認が出る',els.board.innerHTML.includes('を生贄にして')&&S.p.mon.length===3);
  D.handle('smite',{});await idle();T('決めると99になる',D.atkv(S.p.mon[0])===99);
  await J();S.c.mon=[mon(5,'c')];D.handle('my',{i:0});T('攻撃先を選んでいる間も必殺技のボタンが出る',els.board.innerHTML.includes('data-a="smisel"'));
  /* ---- EXQ 召雷結界 ---- */
  await setup();S.c.mon=[mon(9,'c')];S.c.trap=[card(4,1,'c')];S.p.mon=[mon(12,'p'),mon(12,'p')];S.p.mon[1].c.s=1;await D.doEx('p',D.exOpts('p')[0]);await idle();
  T('女帝: 相手の場をすべて破壊',!S.c.mon.length&&!S.c.trap.length&&S.p.mon.length===1);T('女帝: 攻撃力 17/22/27',[2,3,4].map(k=>D.atkv(ex(12,'p',k))).join()==='17,22,27');
  await setup();S.c.mon=[ex(12,'c'),ex(12,'c')];S.p.mon=[mon(3,'p')];let c=card(11,0,'p');S.p.hand=[c];await D.doSummon('p',c.id,[S.p.mon[0]]);await idle();T('女帝が2体なら2回下がる',!S.p.mon.length);
  await setup();S.c.mon=[ex(12,'c')];S.p.mon=[mon(3,'p')];c=card(11,0,'p');S.p.hand=[c];await D.doSummon('p',c.id,[S.p.mon[0]]);await idle();S.c.mon=[];T('女帝がいなくなっても下がった攻撃力は戻らない',D.atkv(S.p.mon[0])===1);
  await setup();S.p.mon=[ex(12,'p')];c=card(5,0,'p');S.p.hand=[c];await D.doSummon('p',c.id,[]);await idle();T('自分の召喚には効かない',S.p.mon.length===2&&D.atkv(S.p.mon[1])===5);
  await setup();S.p.mon=[];S.c.mon=[ex(13,'c')];c=card(5,0,'p');S.p.hand=[c];await D.doSummon('p',c.id,[]);await idle();T('EXKに攻撃力を下げる力はもうない',S.p.mon.length===1&&D.atkv(S.p.mon[0])===5);
  /* ---- EXK 神炎砲 ---- */
  await setup();m=ex(13,'p');S.p.mon=[m];S.p.lp=12;S.c.lp=90;S.c.mon=[mon(8,'c'),mon(5,'c')];await D.doVow('p',m);T('払ったライフだけ上がる',S.p.lp===1&&D.atkv(m)===29);
  await hit(m,S.c.mon[0]);await hit(m,S.c.mon[0]);T('3回攻撃のどれにも乗る',S.c.lp===90-21-24&&m.done===2);T('2回目以降は直接攻撃できない',!D.canDirect('p',m));
  await setup();m=ex(13,'p');S.p.mon=[m];S.p.lp=1;T('ライフ1なら使えない',!D.canVow(m,'p'));
  /* ---- CPU ---- */
  await setup('c');m=ex(11,'c');S.c.mon=[m,mon(3,'c'),mon(4,'c')];S.p.mon=[mon(5,'p')];S.p.lp=30;T('CPU: 決められる時は神の鉄槌を使う',D.smiteWin('c',m));
  S.c.mon=[m,mon(3,'c')];T('CPU: 生贄が足りなければ使わない',!D.smiteWin('c',m));
  S.c.mon=[m,mon(9,'c'),mon(9,'c')];S.p.mon=[];S.p.lp=10;T('CPU: 使わなくても勝てるなら使わない',!D.smiteWin('c',m));
  console.log(`${ok} ok ${ng} ng`);process.exit(ng?1:0);
})();
