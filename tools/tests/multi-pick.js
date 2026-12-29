// 複数の対象をまとめて選ぶ: 人には1回だけ聞く / 上限・下限・取り消し / 途中で選べなくなった時・新しく増えた時 / 対人戦のゲスト
const fs=require('fs');
let code=fs.readFileSync(process.argv[2]||'index.html','utf8').split('<script>')[1].split('</script>')[0];
code=code.replace('lv:CFG.lv??7','lv:0');
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},get MODE(){return MODE},get NET(){return NET},get pending(){return pending},get busy(){return busy},CARDS,handle,render,doSpell,act,mine,dropTraps,trapDead,ek,boom,setTq(v){CFG.tq=v}};}');
const {player}=require('../fake-peer.js')(code,50);
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms=3000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(2)}return false};
const card=(n,s,o='p')=>({id:(o==='c'?100:0)+s*13+n,s,n,o}),jk=o=>({id:o==='p'?53:54,s:-2,n:99,o,jk:true});
const mon=(n,s,o='p',x={})=>({c:card(n,s,o),done:0,...x}),ns=l=>l.map(x=>(x.c||x).n).sort((a,b)=>a-b).join();
function board(D,cur,p={},c={}){
  const S=D.S;S.turn=6;S.cur=cur;S.summoned=false;S.over='';S.log=[];delete S.dom;
  for(const [w,q] of [['p',p],['c',c]])Object.assign(S[w],{mon:[],trap:[],hand:[],grave:[],ban:[],lp:30,deck:[1,2,3,4,5,6].map(n=>card(n,3,w))},q);
  return S;
}
(async()=>{
  const A=player('Aさん'),D=A.D,H=()=>A.els.board.innerHTML;D.setTq('able');await sleep(20);await until(()=>!D.busy);
  const at=n=>D.pending.items.findIndex(i=>i.c.n===n),tap=(...l)=>l.forEach(n=>D.handle('pick',{i:at(n)})),okb=()=>D.handle('pok',{});
  /* どの効果も、始めてから終わるまでに何回聞かれたかを数える */
  let asks=0,done=false;const run=f=>{asks=0;done=false;D.act(async()=>{await f();done=true}).catch(e=>{console.error(e);ng++})};
  const ask=async()=>{await until(()=>D.pending||done&&!D.busy);if(D.pending)asks++;return !!D.pending};
  const fin=()=>until(()=>done&&!D.busy);

  /* 4【掃除屋】 */
  let S=board(D,'p',{grave:[card(9,0)]},{grave:[1,2,3,5,6,7].map(n=>card(n,0,'c'))});
  run(()=>D.CARDS[4].mon.on('p'));await ask();
  T('4 掃除屋: 5枚までを1つの画面で選ぶ',D.pending.mx.max===5&&D.pending.title.includes('5枚まで')&&H().includes('除外しない'));
  okb();T('1枚も選んでいないと決まらない',!!D.pending);
  tap(7,3,5);D.render();T('選んだ順の番号と枚数が出る',H().includes('data-o="3"')&&H().includes('これにする(3/5)'));
  tap(3);T('もう一度押すと外れ、番号が詰まる',H().includes('これにする(2/5)')&&!H().includes('data-o="3"'));
  tap(1,2,3,6);T('上限より多くは選べない',H().includes('これにする(5/5)')&&H().includes('もう5枚選んでいます'));
  D.handle('pback',{});T('すべて外せる',H().includes('これにする(0/5)')&&!!D.pending);
  tap(7,1,6);T('確定するまで何も起きない',S.c.ban.length===0);okb();okb();await ask();
  T('まとめて除外し、次は自分の墓地の1枚',S.c.ban.map(c=>c.n).join()==='7,1,6'&&at(9)===0&&!D.pending.mx);
  tap(9);okb();await fin();T('4 掃除屋: 聞かれるのは2回だけ',asks===2&&ns(S.p.hand)==='9'&&ns(S.c.grave)==='2,3,5');
  S=board(D,'p',{},{grave:[card(1,0,'c'),card(2,0,'c')]});run(()=>D.CARDS[4].mon.on('p'));await ask();
  T('候補が2枚なら上限も2枚',D.pending.mx.max===2);D.handle('pick',{i:-1});await fin();T('「除外しない」で0枚',S.c.ban.length===0);

  /* ジョーカー【墓場の宴】 */
  S=board(D,'p',{hand:[jk('p')],grave:[1,2,3,4,5].map(n=>card(n,0))},{mon:[mon(9,1,'c'),mon(8,1,'c')],trap:[card(5,2,'c')]});
  run(()=>D.doSpell('p',53));await ask();T('ジョーカーの魔法: 払う枚数を一度に選ぶ(相手の場の枚数まで)',D.pending.mx.max===3);
  tap(1,2);okb();await ask();T('同じ枚数の相手のカードを一度に選ぶ',D.pending.mx.max===2&&D.pending.mx.min===2&&D.pending.items.length===3);
  tap(9);okb();T('枚数が足りないと決まらない',!!D.pending&&H().includes('disabled>これにする(1/2)'));
  D.handle('pick',{i:2});okb();await fin();T('ジョーカーの魔法: 聞かれるのは2回だけ',asks===2&&ns(S.c.mon)==='8'&&!S.c.trap.length&&ns(S.p.ban)==='1,2'&&S.c.ban.length===2);

  /* 4の裏側: 自分と相手の墓地から1枚ずつ */
  S=board(D,'p',{grave:[card(1,0),card(2,0)]},{grave:[card(8,0,'c'),card(9,0,'c')]});run(()=>D.CARDS[4].face.flip('p'));await ask();
  tap(1,2);T('同じ墓地からは1枚だけ(選び直しになる)',H().includes('これにする(1/2)'));
  D.render();T('選び終えた墓地は選んだカードだけになり、もう片方が見える',(H().split('class="pick"')[1].match(/data-a="pick" data-i=/g)||[]).length===3);
  okb();T('片方だけでは決まらない',!!D.pending);tap(8);okb();await fin();T('4 手繰り寄せ: 1回で両方の墓地から選ぶ',asks===1&&ns(S.p.hand)==='2,8');
  S=board(D,'p',{},{grave:[card(8,0,'c')]});run(()=>D.CARDS[4].face.flip('p'));await ask();tap(8);okb();await fin();T('片方の墓地が空なら、もう片方だけ',asks===1&&ns(S.p.hand)==='8');

  /* 場の空き・下限 */
  S=board(D,'p',{mon:[mon(3,1),mon(2,1)],grave:[card(1,0),card(5,0)]});run(()=>D.CARDS[4].ex.on('p'));await ask();
  T('EX4: 場の空きが1つなら1体だけ',!D.pending.mx&&!!D.pending.cancel);tap(5);okb();await fin();T('EX4: 空きの分だけ特殊召喚',asks===1&&ns(S.p.mon)==='2,3,5');
  S=board(D,'p',{lp:10,deck:[card(1,0),card(8,0),card(9,0),card(10,0)]});run(()=>D.CARDS[7].spell.run('p'));await ask();
  tap(8);okb();T('7 三択(逆境): 2枚選ぶまで決まらない',!!D.pending&&!D.pending.cancel);tap(10);okb();await fin();T('7 三択(逆境): 2枚を手札、1枚を墓地',asks===1&&ns(S.p.hand)==='8,10'&&ns(S.p.grave)==='9');
  S=board(D,'p',{hand:[card(3,0),card(5,0),card(6,0),card(9,0)]});run(()=>D.CARDS[9].spell.run('p'));await ask();tap(6,3);okb();await fin();
  T('9 出撃: 選んだ順に2体出す',asks===1&&S.p.mon.map(m=>m.c.n).join()==='6,3');
  S=board(D,'p',{grave:[card(1,0),card(5,0),card(9,0)]});const h0=S.p.deck.length;run(()=>D.CARDS[99].face.flip('p',mon(1,2),null));await ask();
  tap(9,1);okb();await until(()=>D.pending);T('百面相: 選んだ順に使う(先に9の援軍)',S.p.ban.map(c=>c.n).join()==='9'||S.p.ban.map(c=>c.n).join()==='9,1');
  if(D.pending){D.handle('pick',{i:0});okb()}await fin();T('百面相: 2枚で終わり',ns(S.p.ban)==='1,9'&&ns(S.p.grave)==='5');

  /* 処理の途中で変わった時 */
  S=board(D,'p',{lp:10},{mon:[mon(9,1,'c'),mon(8,1,'c'),mon(7,2,'c')]});
  run(()=>D.CARDS[5].spell.run('p'));await ask();tap(9,8);S.c.mon.splice(1,1);okb();await ask();
  T('選んだ相手が途中でいなくなったら、残りの分だけ選び直す',asks===2&&D.pending.title.includes('雷撃')&&ns(D.pending.items)==='7');tap(7);okb();await fin();T('雷撃(逆境): 2体を破壊',!S.c.mon.length);
  S=board(D,'p',{lp:10},{mon:[mon(9,1,'c'),mon(8,1,'c'),mon(7,2,'c')]});run(()=>D.CARDS[5].spell.run('p'));await ask();tap(8);okb();await fin();
  T('自分で1体にとどめたら、もう聞かない',asks===1&&ns(S.c.mon)==='7,9');
  A.stop();

  /* 対人戦: ゲストもまとめて選べ、おかしな返事は受け付けない */
  const P=player('ホスト'),G=player('ゲスト');await sleep(20);
  P.D.handle('topvp',{});P.D.handle('mkroom',{nick:'ホスト'});await until(()=>P.D.NET&&P.D.NET.lob&&P.D.NET.lob.step==='wait');
  G.D.handle('topvp',{});G.D.handle('joinroom',{nick:'ゲスト',code:P.D.NET.code});await until(()=>P.D.MODE==='host'&&G.D.MODE==='guest'&&!!G.D.S);
  S=board(P.D,'c',{mon:[mon(9,1),mon(8,1,'p',{down:true,setTurn:1})],trap:[card(5,2)]},{hand:[jk('c')],grave:[1,2,3].map(n=>card(n,0,'c'))});
  P.D.render();await until(()=>G.D.mine()&&G.D.S.p.hand.length===1&&G.D.S.turn===6);
  G.D.handle('hand',{id:G.D.S.p.hand[0].id});G.D.handle('act',{k:'spl'});
  T('対人戦: ゲストに、まとめて選ぶ画面が出る',await until(()=>G.D.pending&&G.D.pending.mx&&G.D.pending.mx.max===3));
  const a=P.D.NET.ask,send=i=>G.D.NET.r.emit('ans',{to:G.D.NET.hp,sid:G.D.NET.sid,id:a.id,i,tq:'able'});
  for(const x of [[0,0],[0,1,2,3],[9],[],1,'x'])await send(x);await sleep(60);T('対人戦: 重複・多すぎ・範囲外の返事は無視する',P.D.NET.ask===a&&!S.c.ban.length);
  [0,1,2].forEach(i=>G.D.handle('pick',{i}));G.D.handle('pok',{});
  T('対人戦: 相手の場のカードも一度に選ぶ',await until(()=>G.D.pending&&G.D.pending.title.includes('相手の場')&&G.D.pending.mx.min===3));
  T('対人戦: 裏側・伏せカードの中身は送らない',G.D.pending.items.filter(i=>i.c.mask).length===2);
  [2,1,0].forEach(i=>G.D.handle('pick',{i}));G.D.handle('pok',{});
  T('対人戦: 3枚とも除外された',await until(()=>!S.p.mon.length&&!S.p.trap.length&&S.p.ban.length===3&&S.c.ban.length===3));
  [P,G].forEach(p=>{p.stop();p.D.handle('leave',{})});
  console.log(ok,'ok',ng,'ng');process.exit(0);
})().catch(e=>{console.error(e);console.log(ok,'ok',ng+1,'ng');process.exit(0)});
