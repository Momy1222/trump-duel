// 4・6・7の裏側効果の変更と、表示の不具合4件の修正(2026-12-27)の確認。10の上限は counter10.js
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,render,DEF,flip,doSpell,doSummon,doAttack,atkv,directDmg,bounce,detH,setAuto(v){AUTO=v}};}');
code=code.replace("if(w==='c'){let b=null","if(w==='c'||AUTO){let b=null").replace("if(o==='p'||MODE==='host'){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
// ターン終了でCPUの手番を動かさない
code=code.replace("if(w==='c'&&MODE==='cpu')ai('c');else save();","save();");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<100;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
let id=800;const card=(n,s,o)=>({id:id++,s,n,o});const joker=o=>({id:id++,s:-2,n:99,o,jk:true});
const mon=(n,o,x={})=>({c:card(n,0,o),done:0,...x});
const dn=(n,o)=>mon(n,o,{down:true,setTurn:1});
const cards=(k,n,o)=>Array.from({length:k},()=>card(n,2,o));
const ex=(n,o)=>({c:{id:1000+n+(o==='c'?100:0),s:-1,n,o,ex:true},mats:[card(n,0,o),card(n,2,o)],done:0});
let S;
async function setup(cur='p'){
  D.handle('new',{});await idle();S=D.S;S.turn=5;S.cur=cur;S.summoned=false;S.over='';S.log=[];
  for(const w of ['p','c']){S[w].mon=[];S[w].trap=[];S[w].hand=[];S[w].grave=[];S[w].lp=30}
  return S;
}
const logs=()=>S.log.map(x=>x[0]).join('\n');
// w が魔法nを使う(効果で破壊させる)
const cast=async(w,n)=>{const c=card(n,1,w);S[w].hand.push(c);await D.doSpell(w,c.id);await idle()};
(async()=>{
  let m,a,h;
  /* ---- 4 手繰り寄せ ---- */
  const g4=()=>{S.p.grave=[card(12,0,'p')];S.c.grave=[card(13,0,'c')]};
  await setup();g4();m=dn(4,'p');S.p.mon=[m];await D.flip('p',m);await idle();
  T('4 自分で表: お互いの墓地から1枚ずつ(ドローなし)',S.p.hand.length===2&&S.p.hand.some(c=>c.n===12)&&S.p.hand.some(c=>c.n===13)&&!S.p.grave.length&&!S.c.grave.length);
  await setup('c');g4();m=dn(4,'p');a=mon(9,'c');S.p.mon=[m];S.c.mon=[a];await D.doAttack('c',a,m);await idle();
  T('4 攻撃されて表: 発動せず、そのまま戦闘で破壊',S.p.hand.length===0&&!S.p.mon.length&&S.c.grave.length===1&&S.p.lp===28);
  for(const w of ['p','c']){
    await setup(w);g4();S.p.mon=[dn(4,'p')];h=S.p.deck.length;await cast(w,2);
    T(`4 ${w==='p'?'自分':'相手'}の効果で裏側のまま破壊: 1枚ずつ回収+1枚引く`,S.p.hand.length===3&&S.p.deck.length===h-1&&S.p.hand.some(c=>c.n===13));
  }
  await setup();g4();S.p.mon=[mon(4,'p')];await cast('p',2);
  T('4 表側で破壊された時は発動しない',S.p.hand.length===0);
  /* ---- 6 毒牙 ---- */
  await setup();S.p.grave=cards(3,2,'p');m=dn(6,'p');a=mon(9,'c');S.p.mon=[m];S.c.mon=[a];await D.flip('p',m);await idle();
  T('6 自分で表: 墓地の枚数分ずっと下がる',D.atkv(a)===6&&a.pb===-3);
  await setup();S.p.grave=cards(9,2,'p');m=dn(6,'p');a=mon(9,'c');S.p.mon=[m];S.c.mon=[a];await D.flip('p',m);await idle();
  T('6 攻撃力が0になったら破壊',!S.c.mon.length);
  await setup('c');S.p.grave=cards(3,2,'p');m=dn(6,'p');a=mon(9,'c');S.p.mon=[m];S.c.mon=[a];await D.doAttack('c',a,m);await idle();
  T('6 攻撃されて表: 発動しない',D.atkv(a)===9&&!S.p.mon.length);
  await setup('c');S.p.grave=cards(3,2,'p');a=mon(13,'c');S.p.mon=[dn(6,'p')];S.c.mon=[mon(9,'c')];await cast('c',12);
  T('6 相手の効果で裏側のまま破壊: 自身も数えて4下がる',D.atkv(S.c.mon[0])===5);
  await setup();S.p.grave=cards(3,2,'p');S.p.mon=[dn(6,'p')];S.c.mon=[mon(13,'c')];await cast('p',2);
  T('6 対象がいなくても止まらない(効果耐性のKだけ)',D.atkv(S.c.mon[0])===13);
  /* ---- 7 ラッキーセブン ---- */
  await setup();m=dn(7,'p');S.p.mon=[m];S.p.deck.push(card(7,0,'p'));await D.flip('p',m);await idle();
  T('7 自分で表: 1枚引くだけ(7を引いても続かない)',S.p.hand.length===1);
  await setup('c');m=dn(7,'p');a=mon(9,'c');S.p.mon=[m];S.c.mon=[a];S.p.deck=[card(3,0,'p'),card(7,2,'p'),card(3,1,'p')];await D.doAttack('c',a,m);await idle();
  T('7 攻撃されて表: 1枚引き、攻撃は無効にならず戦闘で破壊',S.p.hand.length===1&&S.p.grave.length===1&&S.p.lp===29);
  T('7 【七転八起】はそのまま使える',S.p.mon.length===1&&S.p.mon[0].c.n===7&&!S.p.mon[0].down);
  // めくる順(上から) → 手札に加わる枚数
  for(const [top,k,t] of [[[3],1,'数字は1枚で終わり'],[[10],1,'10も1枚で終わり'],[[99],1,'ジョーカーも1枚で終わり'],[[7],4,'7は+3枚'],[[11,5],2,'絵札なら続ける'],[[11,12,13],3,'絵札3枚で終わり(最大3回)'],[[11,13,7],6,'絵札・絵札・7で最大6枚']]){
    await setup('c');S.p.mon=[dn(7,'p')];S.p.deck.push(...cards(4,2,'p'),...top.slice().reverse().map(n=>n===99?joker('p'):card(n,0,'p')));await cast('c',2);
    T(`7 裏側のまま効果破壊: ${t}`,S.p.hand.length===k);
  }
  await setup();S.p.mon=[dn(7,'p')];S.p.deck=[card(12,0,'p')];await cast('p',2);
  T('7 自分の効果でも発動し、山札が切れたらそこで止まる',S.p.hand.length===1&&!S.p.deck.length);
  /* ---- 共通: 発動しない場面 ---- */
  for(const n of [4,6,7]){
    await setup();S.p.grave=cards(2,2,'p');S.c.grave=cards(2,2,'c');a=mon(9,'c');S.c.mon=[a];m=dn(n,'p');S.p.mon=[m];const q=card(11,0,'p');S.p.hand=[q];await D.doSummon('p',q.id,[m]);await idle();
    T(`${n} 生贄では発動しない`,!logs().includes('が破壊された')&&D.atkv(a)===9&&S.p.hand.length===1);
    await setup('c');S.p.grave=cards(2,2,'p');m=dn(n,'p');S.p.mon=[m];D.bounce(m,'x',true);await idle();
    T(`${n} 山札に戻されても発動しない`,!S.p.hand.length&&S.p.deck[0]===m.c);
  }
  /* ---- ジョーカーの【百面相】 ---- */
  await setup('c');m={c:joker('p'),done:0,down:true,setTurn:1};a=mon(9,'c');S.p.mon=[m];S.c.mon=[a];S.p.grave=[card(4,0,'p'),card(6,0,'p')];await D.doAttack('c',a,m);await idle();
  T('百面相 攻撃されて表: 4・6は選べない',!S.p.ban.length&&D.atkv(a)===9);
  await setup();m={c:joker('p'),done:0,down:true,setTurn:1};a=mon(9,'c');S.p.mon=[m];S.c.mon=[a];S.p.grave=[card(6,0,'p'),card(3,0,'p')];await D.flip('p',m);await idle();
  T('百面相 自分で表: 6も使える',S.p.ban.some(c=>c.n===6));
  /* ---- 不具合の修正 ---- */
  const hint=async down=>{await setup();D.setAuto(false);S.p.mon=[mon(9,'p')];S.c.mon=[{...mon(10,'c'),...(down?{down:true,setTurn:1}:{})},mon(3,'c')];D.handle('my',{i:0});const t=els.board.innerHTML;D.handle('cancel',{});D.setAuto(true);return t.includes('しか攻撃できません')};
  T('裏側の10は【鉄壁】の案内に出ない',!(await hint(true)));
  T('表側の10は【鉄壁】の案内に出る',await hint(false));
  await setup();const j=joker('p');S.p.hand=[j];S.p.grave=cards(4,2,'p');h=D.detH(j,'h','p',null);await D.doSummon('p',j.id,[]);await idle();
  T('ジョーカーの召喚ログは墓地の枚数の攻撃力',logs().includes('召喚(攻撃力4)')&&!logs().includes('99'));
  T('ジョーカーの手札の詳細に99と出ない',!h.includes('>99<')&&h.includes('>4<'));
  await setup();a=mon(8,'p');S.p.mon=[a];S.c.mon=[ex(10,'c')];
  T('EX10がいる時、8の直接攻撃の予測は0',D.directDmg('p',a)===0);
  await D.doAttack('p',a,null);await idle();T('実際のダメージも0',S.c.lp===30);
  await setup();m=dn(3,'p');S.p.mon=[m];S.c.hand=cards(3,2,'c');await D.flip('p',m);await idle();
  T('3の裏側のログは【盗人の罠】',logs().includes('【盗人の罠】:CPUの手札')&&!logs().includes('【盗賊】'));
  T('効果文「自分で表にした時」の前に「表にすると発動:」を重ねない',D.DEF(4).face.text.startsWith('自分で表にした時')&&D.DEF(7).face.text.startsWith('表になった時'));
  console.log(`${ok} ok ${ng} ng`);process.exit(ng?1:0);
})();
