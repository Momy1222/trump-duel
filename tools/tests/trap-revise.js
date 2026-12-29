// 罠の改訂(2026-12-28)の確認: 4・10・Qの通常効果、3・4・7・8・9の「相手の効果で破壊された時」の効果と共通ルール。7・8・9の通常効果は effects-1228.js
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},get pending(){return pending},handle,flip,doSpell,doSummon,doAttack,setAuto(v){AUTO=v}};}');
code=code.replace("if(w==='c')return Promise","if(w==='c'||AUTO)return Promise").replace("if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,").replace("else t=await aiTrapQ(o,tr,x,el);","else t=el[0];");
code=code.replace("if(w==='c'&&MODE==='cpu')ai('c');else save();","save();");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color',tq:'never'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
// 【一掃の風】は必ず①(すべて破壊)を選ばせる
const A8='i=>i.v===1?(n>=2?2:0):1)';if(code.split(A8).length!==2)throw new Error('anchor');code=code.replace(A8,'i=>i.v===1?2:0)');
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<150;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
let id=800;const card=(n,s,o)=>({id:id++,s,n,o});
const mon=(n,o,x={})=>({c:card(n,0,o),done:0,...x});
const dn=(n,o)=>mon(n,o,{down:true,setTurn:1});
const ns=a=>a.map(c=>c.n).sort((a,b)=>a-b).join();
let S;
async function setup(){
  D.handle('new',{});await idle();S=D.S;S.turn=5;S.cur='p';S.summoned=false;S.over='';S.log=[];
  for(const w of ['p','c']){S[w].mon=[];S[w].trap=[];S[w].hand=[];S[w].grave=[];S[w].lp=30}
}
const cast=async(w,n)=>{const c=card(n,1,w);S[w].hand.push(c);await D.doSpell(w,c.id);await idle()};
const used=()=>S.log.filter(x=>x[0].includes('の破壊時の効果')).length;
(async()=>{
  let a,m,h;
  /* ---- 通常発動 ---- */
  await setup();a=mon(9,'p');S.p.mon=[a];S.c.trap=[card(4,1,'c')];S.c.grave=[card(13,0,'c'),card(3,0,'c')];await D.doAttack('p',a,null);await idle();
  T('4 攻撃を無効にし、墓地から1枚だけ回収',S.c.lp===30&&ns(S.c.hand)==='13'&&ns(S.c.grave)==='3,4'&&S.p.mon.length===1);
  await setup();a=mon(9,'p');S.p.mon=[a];S.c.trap=[card(4,1,'c')];await D.doAttack('p',a,null);await idle();
  T('4 墓地が空でも攻撃無効(使った自分自身は回収できない)',S.c.lp===30&&!S.c.hand.length&&ns(S.c.grave)==='4');
  await setup();a=mon(9,'p');S.p.mon=[a];S.c.trap=[card(10,1,'c')];await D.doAttack('p',a,null);await idle();
  T('10 攻撃を無効にして1枚引く',S.c.lp===30&&S.c.hand.length===1&&S.noAtk.p>=S.turn);
  await setup();a=mon(13,'p');S.p.mon=[a,mon(5,'p')];S.c.trap=[card(12,1,'c')];await D.doAttack('p',a,null);await idle();
  T('Q 効果耐性のKは残るが、攻撃は無効',S.c.lp===30&&S.p.mon.length===1&&S.p.mon[0]===a);
  T('通常発動して墓地へ行った時は破壊時効果なし',used()===0);
  /* ---- 破壊時 ---- */
  const blow=async(n,f)=>{await setup();S.c.trap=[card(n,1,'c')];f&&f();await cast('p',8)};
  await blow(3,()=>{S.p.mon=[mon(9,'p'),mon(2,'p')];S.p.hand=[card(4,0,'p')]});
  T('3 1体を手札に戻し、手札から1枚捨てさせる',ns(S.p.mon.map(m=>m.c))==='2'&&S.p.hand.length===1&&S.p.grave.length===2);
  await blow(3,()=>{S.p.hand=[card(4,0,'p')]});T('3 モンスターがいなくても手札は捨てさせる',!S.p.hand.length&&used()===1);
  await blow(3);T('3 モンスターも手札もなければ聞かない',used()===0);
  await blow(4,()=>{S.c.grave=[card(13,0,'c'),card(12,0,'c'),card(3,0,'c')]});T('4 墓地から2枚回収',ns(S.c.hand)==='12,13');
  await blow(4);T('4 破壊された自分自身も回収できる',ns(S.c.hand)==='4'&&!S.c.grave.length);
  await blow(7,()=>{S.c.deck.push(card(7,0,'c'),card(12,0,'c'))});T('7 絵札→7で5枚',S.c.hand.length===5);
  await blow(8,()=>{S.p.mon=[mon(9,'p'),dn(13,'p'),mon(2,'p')];S.p.trap=[card(4,0,'p')]});
  T('8 場のカード2枚を山札の下へ(裏側のKも破壊扱いにならない)',S.p.mon.length+S.p.trap.length===2&&!S.log.some(x=>x[0].includes('裏側の')&&x[0].includes('破壊された')));
  await blow(8,()=>{S.p.trap=[card(4,0,'p')]});T('8 山札に戻された罠4は発動しない',!S.p.trap.length&&S.p.deck[0].n===4&&!S.p.hand.length&&used()===1);
  await blow(8,()=>{S.p.mon=[mon(13,'p')]});T('8 効果耐性のKは戻せない',S.p.mon.length===1);
  await blow(9,()=>{S.p.mon=[mon(5,'p')]});T('9 1体破壊して1枚引く',!S.p.mon.length&&S.c.hand.length===1);
  await blow(9);T('9 相手モンスターがいなくても1枚引く',S.c.hand.length===1);
  for(const n of [10,12,5,2]){await blow(n);T(`${n} 破壊時効果なし`,used()===0)}
  /* ---- 共通ルール ---- */
  await setup();m=card(5,0,'p');S.p.hand=[m];S.c.trap=[card(4,1,'c')];await D.doSummon('p',m.id,[]);await idle();
  T('相手のモンスター効果(工作兵)で破壊: 発動',used()===1);
  for(const [n,t] of [[5,'工兵の罠']]){
    await setup();m=dn(n,'p');S.p.mon=[m];S.c.trap=[card(4,1,'c')];await D.flip('p',m);await idle();
    T(`${t}で破壊: 発動`,used()===1&&!S.c.trap.length);
  }
  await setup();S.p.mon=[mon(11,'p')];S.c.trap=[card(4,1,'c')];await cast('p',8);
  T('相手の場にJ【罠封じ】がいる間は発動できない',used()===0&&!S.c.trap.length);
  await setup();S.p.trap=[card(4,1,'p')];S.c.trap=[card(4,1,'c'),card(9,1,'c')];await cast('p',13);
  T('王の鉄槌: 相手の2枚はそれぞれ発動、自分の罠は発動しない',used()===2&&S.log.filter(x=>x[0].startsWith('あなたの罠')).length===0&&S.p.grave.length===2);
  await setup();S.c.lp=3;S.c.trap=[card(4,1,'c')];await cast('p',13);T('決着したら発動しない',S.over==='p'&&used()===0);
  await setup();S.p.mon=[dn(4,'p')];S.p.grave=[card(5,0,'p')];S.c.trap=[card(4,1,'c')];S.p.hand=[m={id:790,s:-2,n:99,o:'p',jk:true}];await D.doSpell('p',m.id);await idle();
  T('墓場の宴で除外: 発動しない',used()===0&&!S.c.trap.length&&S.c.ban.length===1);
  await setup();m=dn(13,'p');S.p.mon=[m];S.c.trap=[card(4,1,'c')];await D.flip('p',m);await idle();
  T('王の号令で山札に戻された: 発動しない',used()===0&&!S.c.trap.length);
  /* ---- 人が操作する側: 「確認しない」でも聞かれ、断れる ---- */
  for(const use of [false,true]){
    await setup();S.cur='c';S.p.trap=[card(7,1,'p')];const c=card(8,0,'c');S.c.hand=[c];D.setAuto(false);const p=D.doSpell('c',c.id);await idle();
    const q=D.pending;T('破壊時効果を使うか聞かれる',!!q&&q.title.includes('運命の切札')&&q.cancel==='使わない');
    if(use){D.handle('pick',{i:0});D.handle('pok',{})}else D.handle('pick',{i:-1});
    await p;await idle();D.setAuto(true);T(use?'使えば引ける':'断れば何も起きない',use?S.p.hand.length>=1:!S.p.hand.length);
  }
  console.log(`${ok} ok ${ng} ng`);process.exit(ng?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
