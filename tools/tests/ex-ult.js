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
code='let AUTO=true;const CH=globalThis.__CH=[];'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,flip,doSpell,doSummon,doAttack,doEx,doVow,doSmite,canSmite,smiteWin,exWin,ultK,EVQ:()=>EVQ,ai,exOpts,atkv,pwr,targets,canDirect,canAtk,canFlip,canVow,canT,canNeg,immune,endTurn,exDetH,render,whyIdle,exLim,AIS,encMon,gBuild,trapWin,vowWin};}');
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
  /* ---- 速攻(神の鉄槌・神炎砲を使ったターンだけ) ---- */
  const mk=async(n,done=0)=>{await setup();S.p.mon=[mon(n,'p',{done}),mon(n,'p')];S.p.mon[1].c.s=1;await D.doEx('p',D.exOpts('p')[0]);await idle();m=S.p.mon.find(q=>q.c.ex)};
  const two=()=>S.p.mon.push(mon(3,'p'),mon(4,'p'));/* 神の鉄槌の生贄 */
  await mk(11);two();T('EXJ: 神の鉄槌を使わなければ、出したターンに直接攻撃できない',D.canAtk(m,'p')&&!D.canDirect('p',m));T('EXJ: 理由の文で、神の鉄槌を使えばよいとわかる',D.whyIdle(m).includes('【神の鉄槌】を使うと【速攻】')&&D.exLim(m).includes('【神の鉄槌】を使えばできる'));
  await D.doSmite('p',m);await idle();T('EXJ: 神の鉄槌を使うと、出したターンに直接攻撃できる',D.canDirect('p',m)&&D.exLim(m).includes('【速攻】を得ている'));await hit(m,null);T('EXJ: 99の直接攻撃が通る',S.c.lp<=0&&S.over==='p');
  await mk(12);T('EXQ: 出したターンに直接攻撃できない',D.canAtk(m,'p')&&!D.canDirect('p',m));S.c.mon=[mon(8,'c')];await hit(m,S.c.mon[0]);T('EXQ: 出したターンでもモンスターには攻撃できる',!S.c.mon.length&&S.c.lp===30-(17-8));
  await mk(13);T('EXK: 神炎砲を使わなければ、出したターンに直接攻撃できない',D.canAtk(m,'p')&&!D.canDirect('p',m));S.p.lp=8;S.c.lp=60;await D.doVow('p',m);T('EXK: 神炎砲を使うと、出したターンに直接攻撃できる',D.canDirect('p',m));await hit(m,null);T('EXK: 払った分だけ上がった攻撃力で直接攻撃',S.c.lp===60-(18+7));
  T('EXK: 2回目からの直接攻撃はできないまま',D.canAtk(m,'p')&&!D.canDirect('p',m));
  await mk(13);S.p.lp=8;S.c.mon=[mon(5,'c')];await D.doVow('p',m);await hit(m,S.c.mon[0]);T('EXK: 先にモンスターを倒した後は、速攻があっても直接攻撃できない',!S.c.mon.length&&D.canAtk(m,'p')&&!D.canDirect('p',m));
  await mk(13);S.p.lp=1;T('EXK: ライフ1なら神炎砲を使えず、速攻も得られない',!D.canVow(m,'p')&&!D.canDirect('p',m)&&!D.whyIdle(m).includes('神炎砲'));
  for(const n of [11,13]){await mk(n);const v=D.atkv(m);S.p.mon.push(mon(9,'p'));T(`EX${n}: 指揮官などで攻撃力が上がっても速攻は付かない`,D.atkv(m)>v&&!D.canDirect('p',m));m.pb=5;m.b=5;T(`EX${n}: 他の効果で攻撃力が上がっても速攻は付かない`,!D.canDirect('p',m))}
  for(const n of [11,12,13]){await mk(n);S.p.mon.push(mon(n,'p'));S.p.mon[1].c.s=2;await D.doEx('p',D.exOpts('p')[0]);await idle();T(`EX${n}: 素材を重ねても速攻は付かない`,m.mats.length===3&&!D.canDirect('p',m))}
  for(const k of [3,4]){await mk(13);while(m.mats.length<k)m.mats.push(card(13,m.mats.length,'p'));T(`EXK ${k}枚: 神炎砲の前は直接攻撃できない`,!D.canDirect('p',m));S.p.lp=5;await D.doVow('p',m);T(`EXK ${k}枚: 神炎砲の後は直接攻撃できる`,D.canDirect('p',m));
    await mk(11);while(m.mats.length<k)m.mats.push(card(11,m.mats.length,'p'));two();T(`EXJ ${k}枚: 神の鉄槌の前は直接攻撃できない`,!D.canDirect('p',m));await D.doSmite('p',m);await idle();T(`EXJ ${k}枚: 神の鉄槌の後は直接攻撃できる`,D.canDirect('p',m)&&D.atkv(m)===99)}
  await mk(13);S.p.lp=8;await D.doVow('p',m);S.p.mon.push(mon(13,'p'));S.p.mon[1].c.s=2;await D.doEx('p',D.exOpts('p')[0]);await idle();T('EXK: 神炎砲の後に重ねても、得た速攻と攻撃力は残る',D.canDirect('p',m)&&D.atkv(m)===30);
  await mk(11,1);two();await D.doSmite('p',m);await idle();T('EXJ: 攻撃済みの素材なら、神の鉄槌を使っても攻撃回数は戻らない',m.done===1&&!D.canAtk(m,'p'));
  await mk(13,1);S.p.lp=8;await D.doVow('p',m);T('EXK: 攻撃済みの素材なら、神炎砲を使っても攻撃回数は戻らず、残りの攻撃でも直接攻撃できない',m.done===1&&!D.canDirect('p',m));
  await mk(13);m.done=3;S.p.lp=8;await D.doVow('p',m);T('EXK: 3回攻撃した後に神炎砲を使っても攻撃できない',!D.canAtk(m,'p'));
  await mk(13);S.p.lp=8;m.noDir=S.turn;await D.doVow('p',m);T('EXK: コントロールが移ったターンは、神炎砲を使っても直接攻撃できない',!D.canDirect('p',m));
  await mk(13);S.p.lp=8;S.noAtk.p=S.turn;await D.doVow('p',m);T('EXK: 効果で攻撃できないターンは、神炎砲を使っても攻撃できない',!D.canAtk(m,'p'));S.noAtk.p=-1;
  for(const n of [11,12,13]){await mk(n);S.turn+=2;T(`EX${n}: 次の自分のターンは、必殺技なしで直接攻撃できる`,D.canAtk(m,'p')&&D.canDirect('p',m))}
  await mk(13);S.p.lp=8;S.c.trap=[card(12,1,'c')];await D.doVow('p',m);await hit(m,null);T('EXK: 神炎砲を使っても、直接攻撃は相手の罠で止められる',S.c.lp===30&&S.p.lp===1);
  /* 対人戦: 速攻を得たことがゲストに伝わる */
  {const G=q=>{const sd=ms=>({l:30,d:5,h:[],m:ms,t:[],g:[],x:[]});return D.gBuild({n:[S.turn,'g','g',0,''],a:[-1,-1],s:[-1,-1],me:sd([D.encMon(q,true)]),op:sd([])}).p.mon[0]};
  await mk(13);S.p.lp=8;let g=G(m);T('対人戦: 神炎砲の前は、ゲストの画面でも速攻なし',g.ss===S.turn&&!g.rush);await D.doVow('p',m);g=G(m);T('対人戦: 神炎砲の後は、ゲストの画面でも速攻あり',g.ss===S.turn&&g.rush===S.turn)}
  await mk(9);T('絵札以外のEXは、出したターンは直接攻撃できない',!D.canDirect('p',m));
  await mk(12,1);T('攻撃済みの素材で出したEXは攻撃済みのまま',m.done===1);D.render();T('攻撃済みの札が出る',els.board.innerHTML.includes('攻撃済み'));
  await mk(11);S.turn=1;T('先攻1ターン目は攻撃できないまま',!D.canAtk(m,'p'));
  await mk(12);m.noDir=S.turn;T('コントロールが移ったターンは直接攻撃できないまま',!D.canDirect('p',m));
  await setup();S.p.mon=[mon(12,'p'),mon(12,'p')];S.p.mon[1].c.s=1;D.handle('exsel',{i:0});D.render();const EB=()=>Object.values(els).map(e=>e.innerHTML).join('');T('EXの確認の画面: EXQにも「直接攻撃できない」の注意を出し、速攻とは書かない',!(els.board.innerHTML+els.detail.innerHTML).includes('【速攻】')&&EB().includes('EX召喚したターンは相手に直接攻撃できない'));
  for(const [n,u] of [[11,'神の鉄槌'],[13,'神炎砲']]){await setup();S.p.mon=[mon(n,'p'),mon(n,'p')];S.p.mon[1].c.s=1;D.handle('exsel',{i:0});D.render();T(`EXの確認の画面: EX${n}は必殺技を使えば直接攻撃できると出す`,EB().includes(`直接攻撃できない(【${u}】を使えばできる)`))}
  await setup();S.p.mon=[mon(9,'p'),mon(9,'p')];S.p.mon[1].c.s=1;D.handle('exsel',{i:0});D.render();T('EXの確認の画面: ほかのEXには注意を出す',EB().includes('EX召喚したターンは相手に直接攻撃できない'));
  const xw=(n,lp,foe,tr=[])=>{S.c.mon=[mon(n,'c',{ss:S.turn}),mon(n,'c',{ss:S.turn})];S.c.mon[1].c.s=1;S.p.mon=foe;S.p.trap=tr;S.p.lp=lp;return D.exWin('c',D.exOpts('c')[0])};
  const xt=(n,lp,foe,add,my=30)=>{const r=xw(n,lp,foe);S.c.lp=my;S.c.mon.push(...add);return D.exWin('c',D.exOpts('c')[0])};
  await setup('c');T('CPU: 神炎砲で決着がつくなら、攻撃の前にEXKを出す',xt(13,30,[],[],13));T('CPU: 神炎砲でも届かないなら急がない',!xt(13,31,[],[],13));T('CPU: 他のモンスターの直接攻撃と合わせて届くなら出す',xt(13,35,[],[mon(5,'c')],13));
  T('CPU: EXJ・EXQの攻撃力だけで届いても、出したターンの直接攻撃は当てにしない',!xw(11,16,[])&&!xw(12,17,[mon(8,'p')]));
  T('CPU: 女帝で場を空にして、他のモンスターの直接攻撃で勝てるなら出す',xt(12,9,[ex(8,'p'),ex(8,'p')],[mon(9,'c')]));T('CPU: 女帝でも効果耐性のモンスターが残るなら決着と見ない',!xt(12,9,[mon(13,'p')],[mon(9,'c')]));T('CPU: 見終わった後、盤面は元のまま',S.p.lp===9&&S.c.mon.length===3&&S.p.mon.length===1);
  /* ---- CPU ---- */
  await setup('c');m=ex(11,'c');S.c.mon=[m,mon(3,'c'),mon(4,'c')];S.p.mon=[mon(5,'p')];S.p.lp=30;T('CPU: 決められる時は神の鉄槌を使う',D.smiteWin('c',m));
  S.c.mon=[m,mon(3,'c')];T('CPU: 生贄が足りなければ使わない',!D.smiteWin('c',m));
  S.c.mon=[m,mon(9,'c'),mon(9,'c')];S.p.mon=[];S.p.lp=10;T('CPU: 使わなくても勝てるなら使わない',!D.smiteWin('c',m));
  await setup('c');m=ex(11,'c');m.ss=S.turn;S.c.mon=[m,mon(3,'c'),mon(4,'c')];S.p.mon=[];S.p.lp=20;T('CPU: 出したターンのEXJは、相手の場が空でも神の鉄槌で決める',D.smiteWin('c',m));S.p.lp=7;T('CPU: 他のモンスターの直接攻撃だけで勝てるなら、神の鉄槌は使わない',!D.smiteWin('c',m));
  /* 画面の3段階(弱い1・普通3・強い7)で、実際に1ターン動かす */
  for(const lv of [1,3,7]){
    const go=async()=>{Object.assign(D.AIS.c,{lv,fdM:null,rounds:[[4,5],[12,1]],trounds:[[8,1]],ms:1e9,tms:1e9});await D.ai('c');await idle()};
    await setup('c');S.c.mon=[mon(13,'c'),mon(13,'c')];S.c.mon[1].c.s=1;S.c.lp=20;S.p.lp=35;await go();T(`CPU V${lv}: EXKを出して神炎砲で決める`,S.over==='c'&&logs().includes('神炎砲'));
    await setup('c');m=ex(11,'c');m.ss=S.turn;S.c.mon=[m,mon(3,'c'),mon(4,'c')];S.p.lp=30;await go();T(`CPU V${lv}: 出したターンのEXJは神の鉄槌で決める`,S.over==='c'&&logs().includes('神の鉄槌'));
    await setup('c');m=ex(12,'c');m.ss=S.turn;S.c.mon=[m];S.p.lp=10;await go();T(`CPU V${lv}: 出したターンのEXQは直接攻撃しない`,!S.over&&S.p.lp===10);
  }
  D.AIS.c.lv=0;
  console.log(`${ok} ok ${ng} ng`);process.exit(ng?1:0);
})();
