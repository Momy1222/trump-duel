// 2と9の効果の入れ替え(2026-12-14)と、7と9の召喚効果の入れ替え(2026-12-28)の確認
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,DEF,TR,doSpell,doSummon,doAttack,doEx,exOpts,sok,sortieOK};}');
code=code.replace("if(w==='c'){let b=null","if(w==='c'||AUTO){let b=null").replace("if(o==='p'||MODE==='host'){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<300;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
let id=800;const card=(n,s,o)=>({id:id++,s,n,o});
async function setup(){D.handle('new',{});await idle();const S=D.S;S.turn=5;S.cur='p';S.summoned=false;S.p.mon=[];S.c.mon=[];S.p.trap=[];S.c.trap=[];S.p.hand=[];S.p.grave=[];S.c.grave=[];return S}
(async()=>{
  const d2=D.DEF(2),d9=D.DEF(9);
  T('2の効果名: 道連れ/呪詛/虚無/伏兵/断罪者',[d2.mon,d2.face,d2.spell,d2.trap,d2.ex].map(e=>e.name).join()==='道連れ,呪詛,虚無,伏兵,断罪者');
  T('9の効果名: 援軍/噛みつき/出撃/落とし穴/不壊の双璧',[d9.mon,d9.face,d9.spell,d9.trap,d9.ex].map(e=>e.name).join()==='援軍,噛みつき,出撃,落とし穴,不壊の双璧');
  T('2は道連れの性質を持つ',!!D.TR(card(2,0,'p')).doom);
  T('9は道連れの性質を持たない',!D.TR(card(9,0,'p')).doom);
  let S,c;
  // 2(攻撃力2)の道連れ: 負けてもKを破壊
  S=await setup();S.p.mon=[{c:card(2,0,'p'),done:0}];S.c.mon=[{c:card(10,1,'c'),done:0}];
  await D.doAttack('p',S.p.mon[0],S.c.mon[0]);await idle();
  T('2の道連れ: 攻撃力10の相手と相打ちで破壊',!S.c.mon.length&&!S.p.mon.length);
  // 9の出撃: 手札に6以下が1枚あれば使える
  S=await setup();S.p.hand=[c=card(9,0,'p'),card(3,0,'p')];
  T('9の出撃: 手札に6以下が1枚あれば使える',!D.sok('p',c));
  await D.doSpell('p',c.id);await idle();
  T('9の出撃: 3を特殊召喚し1枚引く',S.p.mon.length===1&&S.p.mon[0].c.n===3&&S.p.hand.length===1);
  S=await setup();S.p.hand=[c=card(9,0,'p'),card(7,0,'p')];
  T('9の出撃: 手札に6以下がなければ使えない',!!D.sok('p',c));
  // 7の運試し: 召喚時に山札の一番上を特殊召喚。絵札・ジョーカー・満杯なら手札へ
  const jo={id:799,s:-2,n:99,o:'p',jk:true};
  for(const [t,n] of [[card(11,1,'p'),'絵札'],[jo,'ジョーカー']]){S=await setup();S.p.hand=[c=card(7,0,'p')];S.p.deck.push(t);await D.doSummon('p',c.id,[]);await idle();T(`7の運試し: ${n}は手札に加える`,S.p.mon.length===1&&S.p.hand[0]===t)}
  S=await setup();S.p.hand=[c=card(7,0,'p')];S.p.mon=[{c:card(2,0,'p'),done:0},{c:card(3,0,'p'),done:0}];S.p.deck.push(card(4,1,'p'));await D.doSummon('p',c.id,[]);await idle();
  T('7の運試し: 場が満杯なら手札に加える',S.p.mon.length===3&&S.p.hand.length===1);
  // 9の援軍: 戦闘で破壊された時、山札から9を特殊召喚(回数制限なし)
  S=await setup();S.p.mon=[{c:card(10,0,'p'),done:0},{c:card(10,2,'p'),done:0}];S.c.mon=[{c:card(9,0,'c'),done:0}];S.c.deck=[card(9,0,'c'),card(3,0,'c'),card(9,2,'c')];
  await D.doAttack('p',S.p.mon[0],S.c.mon[0]);await idle();
  T('9の援軍: 山札から9を特殊召喚',S.c.mon.length===1&&S.c.mon[0].c.n===9&&S.c.deck.length===2);
  await D.doAttack('p',S.p.mon[1],S.c.mon[0]);await idle();
  T('9の援軍: 同じターンに続けて出せる',S.c.mon.length===1&&S.c.deck.length===1);
  await D.doSpell('p',(S.p.hand=[c=card(2,0,'p')],c.id));await idle();
  T('9の援軍: 効果で破壊された時は出ない',!S.c.mon.length);
  S=await setup();S.p.hand=[c=card(7,0,'p')];S.p.deck.push(card(4,1,'p'));
  await D.doSummon('p',c.id,[]);await idle();
  T('7の運試し: 山札の一番上の4を特殊召喚',S.p.mon.length===2&&S.p.mon.some(m=>m.c.n===4));
  // EX: 9は不壊の双璧、2は断罪者(2回攻撃)
  S=await setup();S.p.mon=[{c:card(9,0,'p'),done:0},{c:card(9,2,'p'),done:0}];await D.doEx('p',D.exOpts('p').find(x=>x.k==='make'));await idle();
  T('EX9は破壊されない',S.p.mon.length===1&&!!D.TR(S.p.mon[0].c).unbreakable);
  S=await setup();S.p.mon=[{c:card(2,0,'p'),done:0},{c:card(2,2,'p'),done:0}];await D.doEx('p',D.exOpts('p').find(x=>x.k==='make'));await idle();
  T('EX2は道連れ+2回攻撃',S.p.mon.length===1&&D.TR(S.p.mon[0].c).attacks===2&&!!D.TR(S.p.mon[0].c).doom);
  console.log(ok,'ok',ng,'ng');
})().catch(e=>{console.error(e);process.exit(1)});
