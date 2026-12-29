// カード効果・EX召喚の改訂(2026-12-28)の確認。Jの【傀儡支配】の操作は puppet.js、罠の破壊時効果は trap-revise.js
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
const rep=(a,b)=>{if(code.split(a).length!==2)throw new Error('anchor: '+a);code=code.replace(a,b)};
rep("if(w==='c')return Promise","if(globalThis.__W&&title.includes('転身')){const W=globalThis.__W;W.items=items.map(i=>i.c);globalThis.__CAN=cancel;return Promise.resolve(W.m?items.find(i=>i.m===W.m):null)}\n  if(w==='c'||AUTO)return Promise");
rep("else if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,","else if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
rep("else t=await aiTrapQ(o,tr,x,el);","else t=el[0];");
rep("if(w==='c'&&MODE==='cpu')ai('c');else save();","save();");
// 選択肢(①②・続ける/終了・表/裏)は CH に入れた値を順に選ばせる
rep("const choose=(w,title,opts,score)=>","const choose=(w,title,opts,score)=>CH.length?Promise.resolve(opts.find(o=>o.v===CH[0])&&{v:CH.shift()}):");
code='let AUTO=true;const CH=globalThis.__CH=[];'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,flip,doSpell,doSummon,doAttack,doEx,doVow,exOpts,atkv,pwr,targets,canDirect,canFlip,canVow,canT,canNeg,immune,endTurn,exDetH,render};}');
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
const cast=async(w,n)=>{const c=card(n,1,w);S[w].hand.push(c);await D.doSpell(w,c.id);await idle()};
const summon=async(n,tr=[])=>{const c=card(n,0,'p');S.p.hand.push(c);await D.doSummon('p',c.id,tr);await idle();return S.p.mon.find(m=>m.c===c)};
const make=async(n,k=2)=>{S.p.mon.push(...Array.from({length:k},()=>mon(n,'p')));await D.doEx('p',D.exOpts('p').find(x=>x.k==='make'&&x.n===n&&x.to===k));await idle();return S.p.mon.find(m=>m.c.ex)};
const hit=async(A,X)=>{await D.doAttack('p',A,X);await idle()};
(async()=>{
  let a,b,m,c,h;
  /* ---- EX共通 ---- */
  await setup();a=ex(3,'p');b=ex(4,'p',3);m=ex(5,'p',4);S.p.mon=[a,b,m];
  T('EXの攻撃力は数字+5/10/15',D.atkv(a)===8&&D.atkv(b)===14&&D.atkv(m)===20);
  T('スリーカードは相手の効果の対象にならない(ペアはなる)',D.canT('c',a)&&!D.canT('c',b)&&!D.immune(b,'c'));
  T('フォーカードは効果耐性',D.immune(m,'c'));
  T('召喚の無効: スリーカードは受け、フォーカードは受けない',D.canNeg('c',b)&&!D.canNeg('c',m));
  S.p.mon=[b];await cast('c',5);T('雷撃はスリーカードを選べない',S.p.mon.length===1);
  S.cur='c';await cast('c',12);T('女王の雷(対象を選ばない)はスリーカードも破壊',!S.p.mon.length);
  await setup();S.c.trap=[card(13,1,'c')];await make(3,3);T('王の裁きはスリーカードの召喚を無効にできる',!S.p.mon.length&&!S.c.trap.length);
  /* ---- A ---- */
  await setup();m=dn(1,'p');S.p.mon=[m];await D.flip('p',m);T('A 自分で表: 1枚引く',S.p.hand.length===1);
  await setup();a=mon(9,'p');m=dn(1,'c');S.p.mon=[a];S.c.mon=[m];await hit(a,m);
  T('A 攻撃されて表: 1枚引き、攻撃は無効',S.c.hand.length===1&&S.c.mon.length===1&&S.c.lp===30&&D.atkv(a)===9);
  await setup();S.c.mon=[dn(1,'c')];S.c.grave=[card(10,0,'c'),card(11,0,'c')];await cast('p',12);
  T('A 裏側のまま効果で破壊: 2枚引き、墓地の10以下を1体蘇生',S.c.hand.length===2&&ns(S.c.mon)==='10');
  /* ---- 2 ---- */
  await setup();m=dn(2,'p');S.p.mon=[m];S.c.mon=[mon(9,'c'),mon(4,'c'),mon(3,'c')];await D.flip('p',m);
  T('2 相手モンスター2体を山札の一番下へ',ns(S.c.mon)==='3'&&ns(S.c.deck.slice(0,2))==='4,9');
  await setup();a=mon(5,'p');m=dn(2,'c');S.p.mon=[a,mon(9,'p')];S.c.mon=[m];await hit(a,m);
  T('2 攻撃されて表: 1体目は攻撃モンスター',!S.p.mon.includes(a)&&S.p.deck.includes(a.c)&&S.c.mon.length===1);
  /* ---- 3 ---- */
  await setup();S.c.hand=[card(2,0,'c'),card(13,0,'c')];m=await summon(3);T('3 召喚: 選んで1枚捨てさせる',ns(S.c.hand)==='2'&&ns(S.c.grave)==='13');
  await hit(m,null);T('3 通常のモンスターは戦闘では捨てさせない',S.c.hand.length===1&&S.c.lp===27);
  await setup();S.c.hand=cards(3,2,'c');await cast('p',3);T('3 検問: ランダムに1枚',S.c.hand.length===2);
  await setup();S.c.hand=cards(4,2,'c');m=await make(3);T('EX3 召喚時に2枚',S.c.hand.length===2);
  m.ss=-1;await hit(m,null);T('EX3 戦闘ダメージでさらに1枚、ログは【大盗賊】',S.c.hand.length===1&&logs().includes('【大盗賊】:CPUの手札')&&!logs().includes('【盗賊】'));
  /* ---- 5 ---- */
  await setup();a=mon(9,'p');S.p.mon=[a];S.c.trap=[card(5,1,'c')];await hit(a,null);T('5 迎撃装甲: 攻撃モンスターを破壊',!S.p.mon.length&&S.c.lp===30);
  await setup();S.c.trap=[card(4,1,'c'),card(8,1,'c')];S.c.mon=[mon(9,'c')];await make(5);
  T('EX5 伏せカードは除外(破壊時効果なし)+1体破壊',ns(S.c.ban)==='4,8'&&!S.c.mon.length&&!logs().includes('破壊時'));
  /* ---- 6 ---- */
  await setup();b=mon(10,'c');S.c.mon=[b];m=await summon(6);T('6 交換: 6と10の攻撃力が入れ替わる',D.atkv(m)===10&&D.atkv(b)===6);
  D.endTurn();await idle();T('6 交換はターンが終わっても続く',D.atkv(m)===10&&D.atkv(b)===6);
  await setup();S.c.mon=[mon(13,'c'),dn(9,'c')];m=await summon(6);T('6 交換: 効果耐性・裏側は選べない',D.atkv(m)===6);
  await setup();b=mon(9,'c');m=dn(6,'p');S.p.mon=[m];S.c.mon=[b];await D.flip('p',m);
  T('6 転身: コントロールを入れ替え',S.p.mon[0]===b&&S.c.mon[0]===m);T('6 転身: そのターンは直接攻撃できない',!(S.c.mon=[],D.canDirect('p',b)));
  // 攻撃されて表: 入れ替える相手(または入れ替えない)を選び、攻撃は続く。WANT=選ぶモンスター(null=入れ替えない)
  const hit6=async(mons,k)=>{await setup();m=dn(6,'c');S.p.mon=mons;S.c.mon=[m];a=mons[0];globalThis.__W={m:k==null?null:mons[k]};await hit(a,m);const q=globalThis.__W.items;globalThis.__W=null;return q};
  let q=await hit6([mon(9,'p'),mon(7,'p'),dn(5,'p')],0);
  T('6 攻撃されて表: 攻撃モンスターも含む表側から選べて、入れ替えないこともできる',ns(q)==='7,9'&&globalThis.__CAN==='入れ替えない');
  T('6 攻撃モンスターと入れ替え: 6が攻撃側になって戦闘し、差分は攻撃した人が受ける',S.c.mon[0]===a&&!S.p.mon.includes(m)&&S.p.lp===27&&S.c.lp===30);
  await hit6([mon(10,'p'),mon(7,'p')],1);T('6 別のモンスターと入れ替え: そのモンスターが攻撃を受ける(受けるダメージは半分)',!S.c.mon.length&&ns(S.p.mon)==='6,10'&&S.c.lp===29&&S.p.lp===30);
  await hit6([mon(9,'p'),mon(10,'p')],1);T('6 強いモンスターと入れ替えれば返り討ち',ns(S.c.mon)==='10'&&ns(S.p.mon)==='6'&&S.p.lp===29);
  await hit6([mon(9,'p')],null);T('6 入れ替えない: そのまま戦闘',!S.c.mon.length&&S.p.mon[0]===a&&S.c.lp===29);
  await setup();a=mon(3,'p');m={c:joker('c'),done:0,down:true,setTurn:1};S.p.mon=[a];S.c.mon=[m];S.c.grave=[card(6,0,'c')];globalThis.__W={m:a};await hit(a,m);globalThis.__W=null;
  T('百面相で6を使っても同じ(ジョーカーが攻撃側になって戦闘)',S.c.mon[0]===a&&!S.p.mon.length&&S.p.lp===27);
  await setup();a=mon(10,'p');b=mon(2,'p');m=dn(6,'c');S.p.mon=[a,b];S.c.mon=[m];await hit(a,m);T('6 CPUは得な相手(攻撃モンスター)を選ぶ',S.c.mon[0]===a);
  await setup();a=mon(13,'p');m=dn(6,'c');S.p.mon=[a];S.c.mon=[m];await hit(a,m);T('6 入れ替える相手がいなければ、そのまま戦闘',!S.c.mon.length&&S.p.mon[0]===a);
  await setup();a=mon(9,'p');b=mon(4,'p');S.p.mon=[a,b];S.c.trap=[card(6,1,'c')];await hit(a,null);
  T('6 身代わり: 相手同士で戦闘し、差分は相手が受ける(9の指揮で4は7)',S.p.mon.length===1&&S.p.mon[0]===a&&S.p.lp===28&&S.c.lp===30);
  await setup();a=mon(9,'p');S.p.mon=[a,dn(6,'p')];S.c.trap=[card(6,1,'c')];await hit(a,null);T('6 身代わり: 裏側を攻撃させても止まらない',!S.over&&S.c.lp===30);
  await setup();a=mon(9,'p');S.p.mon=[a];S.c.trap=[card(6,1,'c')];await hit(a,null);T('6 身代わり: 別のモンスターがいなければ使えない',S.c.lp===21&&S.c.trap.length===1);
  await setup();b=mon(10,'c');S.c.mon=[b];m=await make(6);T('EX6 支配者: 1体のコントロールを得る',S.p.mon.includes(b)&&!S.c.mon.length&&!D.canDirect('p',b));
  /* ---- 7 ---- */
  const fate=async(top,f)=>{await setup();S.c.trap=[card(7,1,'c')];S.c.deck.push(top);await f()};
  await fate(card(8,0,'c'),async()=>{a=mon(9,'p');S.p.mon=[a,mon(8,'p'),mon(3,'p')];await hit(a,null)});
  T('7 運命の切札(攻撃時): 8以下を破壊し、残った9の攻撃は続く',ns(S.p.mon)==='9'&&ns(S.c.hand)==='8'&&S.c.lp===21);
  await fate(card(13,0,'c'),async()=>{a=mon(9,'p');S.p.mon=[a];await hit(a,null)});T('7 攻撃モンスターが破壊されれば攻撃は止まる',!S.p.mon.length&&S.c.lp===30);
  await fate(card(5,0,'c'),async()=>{S.p.mon=[mon(3,'p')];S.c.mon=[mon(2,'c')];await summon(9)});T('7 召喚時にも使え、自分のモンスターは壊さない',ns(S.p.mon)==='9'&&S.c.mon.length===1);
  await fate(joker('c'),async()=>{S.p.mon=[mon(9,'p'),{c:joker('p'),done:0}];await summon(10)});T('7 ジョーカーをめくったらすべて破壊',!S.p.mon.length);
  const bj=async(tops,ch)=>{await setup();S.p.deck.push(...tops.slice().reverse().map(n=>n===99?joker('p'):card(n,0,'p')));S.c.mon=[mon(9,'c'),dn(13,'c')];S.c.trap=[card(4,1,'c')];CH.push(...ch);await make(7)};
  await bj([7],[0]);T('EX7 合計7で終了: 手札+7ダメージ',S.p.hand.length===1&&S.c.lp===23);
  await bj([7,7],[1,0]);T('EX7 14で終了: 14ダメージだけ(7は通過)',S.p.hand.length===2&&S.c.lp===16);
  await bj([1,13,12],[1,1]);T('EX7 A=1・絵札=10で21: 自動終了、場をすべて除外(裏側のKや罠の効果は出ない)',S.p.hand.length===3&&!S.c.mon.length&&!S.c.trap.length&&S.c.ban.length===3&&!logs().includes('破壊'));
  await bj([10,99,5],[1,1,0]);T('EX7 ジョーカーは0、15で終了なら手札だけ',S.p.hand.length===3&&S.c.lp===30&&S.c.mon.length===2);
  await bj([10,9,5],[1,1]);T('EX7 22以上: すべて墓地へ',!S.p.hand.length&&S.p.grave.length===3);
  await setup();S.p.deck=[card(4,0,'p')];CH.push(1);await make(7);T('EX7 山札が切れたらそこで終了',S.p.hand.length===1&&!S.over);
  /* ---- 8 ---- */
  await setup();m=dn(8,'p');S.p.mon=[m];S.p.grave=cards(12,2,'p');await D.flip('p',m);T('8 奇襲射撃: 最大8ダメージ',S.c.lp===22);
  await setup();S.c.trap=[card(4,1,'c'),card(9,1,'c')];CH.push(1);await cast('p',8);T('8 ①すべて破壊(破壊時効果あり)',!S.c.trap.length&&logs().includes('破壊時'));
  await setup();S.c.trap=[card(4,1,'c'),card(9,1,'c')];CH.push(2);await cast('p',8);T('8 ②1枚を山札の下へ(破壊時効果なし)',S.c.trap.length===1&&!logs().includes('破壊時')&&[4,9].includes(S.c.deck[0].n));
  await setup();a=mon(9,'p');S.p.mon=[a];S.c.trap=[card(8,1,'c')];await hit(a,null);T('8 反射鏡: 無効にして攻撃力分のダメージ',S.p.lp===21&&S.c.lp===30&&S.p.mon.length===1);
  /* ---- 9 ---- */
  await setup();a=mon(9,'p');b=mon(4,'p');m=dn(5,'p');S.p.mon=[a,b,m];T('9 指揮官: 他の表側だけ+3',D.atkv(a)===9&&D.atkv(b)===7&&D.atkv(m)===5);
  m.down=false;T('9 表になれば+3',D.atkv(m)===8);
  S.p.mon=[a,mon(9,'p'),b];T('9が2体なら重なる',D.atkv(a)===12&&D.atkv(b)===10);
  S.p.mon=[b];T('9がいなくなれば戻る',D.atkv(b)===4);
  a=ex(9,'p');S.p.mon=[a,b];T('EX9も他のモンスターを+3(二重にはならない)',D.atkv(b)===7&&D.atkv(a)===14);
  await setup();m=dn(9,'p');S.p.mon=[m];S.p.deck=[card(9,1,'p'),card(3,0,'p')];await D.flip('p',m);T('9 援軍: 山札から9を特殊召喚',ns(S.p.mon)==='9,9'&&D.atkv(m)===12);
  await setup();m=dn(9,'p');S.p.mon=[m];S.p.deck=[card(3,0,'p')];S.p.hand=[card(9,1,'p')];await D.flip('p',m);T('9 援軍: 手札の9でもよい',S.p.mon.length===2&&!S.p.hand.length);
  await setup();S.c.trap=[card(9,1,'c')];S.c.deck=[card(5,0,'c'),card(5,1,'c'),card(6,0,'c'),card(9,0,'c')];await summon(4);
  T('9 緊急招集: 同じ数字2体を山札から出せる',ns(S.c.mon)==='5,5'&&S.p.mon.length===1);
  /* ---- 10 ---- */
  await setup();a=mon(8,'p');S.p.mon=[a,mon(9,'p')];S.c.mon=[mon(10,'c'),mon(3,'c')];T('10が1体: 10だけ攻撃できる',ns(D.targets('p'))==='10');
  S.c.mon=[mon(10,'c'),mon(10,'c'),mon(3,'c')];T('10が2体: 攻撃できない',!D.targets('p').length&&!D.canDirect('p',S.p.mon[1]));T('10が2体でも8の直接攻撃はこれまでどおり',D.canDirect('p',a));
  S.c.mon=[mon(10,'c'),ex(10,'c')];T('10+EX10: 攻撃できない',!D.targets('p').length);
  S.c.mon=[mon(10,'c'),dn(10,'c')];T('裏側の10は数えない',D.targets('p').length===1);
  /* ---- J ---- */
  await setup();m=dn(11,'p');S.p.mon=[m];S.c.hand=[card(2,0,'c'),card(13,0,'c')];await D.flip('p',m);T('J 表: 相手の手札から選んで奪う',ns(S.p.hand)==='13'&&ns(S.c.hand)==='2');
  await setup();a=mon(13,'p');m=dn(11,'c');S.p.mon=[a];S.c.mon=[m];S.p.hand=[card(12,0,'p')];await hit(a,m);T('J 攻撃されて表: 奪ってから戦闘',ns(S.c.hand)==='12'&&!S.c.mon.length&&S.c.lp===29);
  await setup();S.p.mon=[dn(11,'p')];await cast('p',2);T('J 自分の効果で破壊: 完全支配は発動しない',!S.dom&&!S.p.mon.length);
  await setup();S.c.mon=[dn(11,'c')];await cast('p',12);T('J 相手の効果で破壊: このターン完全支配',S.dom&&S.dom.p===S.turn);
  D.endTurn();await idle();T('J ターンが終われば解ける',S.dom.p!==S.turn);
  /* ---- Q ---- */
  for(const v of [0,1]){
    await setup();m=mon(4,'p');S.p.mon=[m];S.p.grave=[card(7,0,'p'),card(13,0,'p')];CH.push(v);const c=card(12,0,'p');S.p.hand=[c];await D.doSummon('p',c.id,[m]);await idle();
    b=S.p.mon.find(m=>m.c.n===7);T(`Q ${v?'裏側':'表側'}で蘇生`,!!b&&!!b.down===!!v);
    if(v){T('Q 裏側で出したターンは表にできない',!D.canFlip(b,'p'));S.turn+=2;T('Q 次の自分のターンは表にできる',D.canFlip(b,'p'))}
  }
  const foeQ=async f=>{await setup();S.c.mon=[ex(12,'c')];await f()};
  await foeQ(async()=>{S.p.hand=[];h=S.p.deck.length;await summon(1)});T('EXQ 召雷結界: 0になったら破壊、召喚時効果は使える',!S.p.mon.length&&S.p.hand.length===2);
  await foeQ(async()=>{m=await summon(11,[(S.p.mon=[mon(3,'p')])[0]])});T('EXQ 召雷結界: Jは1残る',D.atkv(m)===1);
  await foeQ(async()=>{m=await summon(13,(S.p.mon=[mon(3,'p'),mon(3,'p')]).slice())});T('EXQ 召雷結界: 効果耐性のKには効かない',D.atkv(m)===13);
  await foeQ(async()=>{S.p.hand=[card(6,0,'p')];await cast('p',9)});T('EXQ 召雷結界: 特殊召喚にも効く',!S.p.mon.length);
  await foeQ(async()=>{m=dn(3,'p');S.p.mon=[m];S.c.hand=cards(3,2,'c');await D.flip('p',m);await idle()});T('EXQ 召雷結界: 反転召喚にも効き、リバース効果は使える',!S.p.mon.length&&S.c.hand.length===1);
  await foeQ(async()=>{m=await make(9)});T('EXQ 召雷結界: EX召喚にも効く',D.atkv(m)===4);
  /* ---- K ---- */
  await setup();a=mon(9,'c');m=ex(13,'p');S.p.mon=[m];S.c.mon=[a];
  T('EXKの攻撃力 18/23/28',[2,3,4].map(k=>D.atkv(ex(13,'p',k))).join()==='18,23,28');T('EXK 召喚しても相手の攻撃力は下がらない',D.atkv(a)===9);
  await setup();m=ex(13,'p');S.p.mon=[m];S.c.mon=[mon(5,'c')];T('EXK 神炎砲は自分のターンに使える',D.canVow(m,'p')&&!D.canVow(S.c.mon[0],'c'));
  await D.doVow('p',m);T('EXK 神炎砲: ライフ1、攻撃力+29',S.p.lp===1&&D.atkv(m)===47&&!D.canVow(m,'p'));
  D.endTurn();await idle();T('EXK 神炎砲はターン終了で戻る',D.atkv(m)===18&&S.p.lp===1);
  /* ---- 表示 ---- */
  await setup();S.p.mon=[ex(13,'p'),mon(9,'p')];D.render();T('神炎砲のボタンが出る',els.board.innerHTML.includes('data-a="vowsel"'));
  D.handle('vowsel',{i:0});T('押すと確認が出る',els.board.innerHTML.includes('ライフを29払って1に'));D.handle('vow',{});await idle();T('払うと攻撃力が上がる',S.p.lp===1&&D.atkv(S.p.mon[0])===50);
  await setup();S.p.mon=[mon(9,'p')];S.c.mon=[mon(10,'c'),mon(10,'c')];D.handle('my',{i:0});T('鉄壁2体の時に、攻撃できない理由が出る',els.board.innerHTML.includes('お互いに守り合っている'));
  console.log(`${ok} ok ${ng} ng`);process.exit(ng?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
