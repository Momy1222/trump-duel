// Jの裏側【傀儡支配】の完全支配: 操作権が移り、ターン終了で戻るか(CPU戦で人が操る/CPUが人を操る/対人戦で両側)
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace('return CFG.lv??CLS[CFG.cpu][1]','return 0'); // CPUに決まった手を使わせるため、定石どおりの V0 で動かす
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},get MODE(){return MODE},get NET(){return NET},get pending(){return pending},get busy(){return busy},handle,render,doSpell,atkv,mine,seat,pilot,sees,ai,act,trapWin,setTq(v){CFG.tq=v}};}');
const {player}=require('../fake-peer.js')(code,50);
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(2)}return false};
let id=0;
// 実在するカードの番号にする(対人戦では番号だけを送るため): 番号=スート×13+数字(cは+100)
const card=(n,s,o)=>({id:(o==='c'?100:0)+s*13+n,s,n,o});
const mon=(n,s,o,x={})=>({c:card(n,s,o),done:0,...x});
const dn=(n,s,o)=>mon(n,s,o,{down:true,setTurn:1});
function board(D,cur){
  const S=D.S;S.turn=6;S.cur=cur;S.summoned=false;S.over='';S.log=[];delete S.dom;
  for(const w of ['p','c']){Object.assign(S[w],{mon:[],trap:[],hand:[],grave:[],ban:[],lp:30});S[w].deck=[1,2,3,4,5].map(n=>card(n,w==='p'?3:3,w))}
  return S;
}
(async()=>{
  /* ---- CPU戦: CPUの女王の雷で自分の裏側のJが壊れ、CPUのターンの残りを人が操作する ---- */
  const A=player('Aさん'),D=A.D;D.setTq('able');
  await sleep(20);await until(()=>!D.busy);
  let S=board(D,'c');S.p.mon=[dn(11,0,'p')];S.c.mon=[mon(9,1,'c')];S.c.hand=[card(12,1,'c'),card(5,1,'c'),card(13,1,'c')];S.p.trap=[card(10,0,'p')];
  D.ai('c');T('CPU戦: CPUが壊すと、操作が人に移る',await until(()=>D.pilot()==='p'&&D.mine()));
  D.render();const h=()=>A.els.board.innerHTML;
  T('手前がCPU側になり、相手の手札が見える',D.seat()==='c'&&h().includes('【傀儡支配】CPUを操作中')&&S.c.hand.every(c=>h().includes(`data-cid="${c.id}"`)));
  D.handle('peek',{w:'p'});T('自分の手札も見られる',h().includes('あなたの手札'));D.handle('vclose',{});
  const five=S.c.hand.find(c=>c.n===5);
  if(!S.summoned){D.handle('hand',{id:five.id});D.handle('act',{k:'trp'});await until(()=>D.mine());T('相手の手札を罠として伏せさせる',S.c.trap.includes(five))}
  D.handle('my',{i:0});D.handle('plate',{});
  T('相手のモンスターで攻撃させると、自分の罠を使うか聞かれる',await until(()=>D.pending&&D.pending.items.some(i=>i.c.n===10)));
  D.handle('pick',{i:0});D.handle('pok',{});await until(()=>D.mine());
  T('自分の罠【威圧】が発動した',S.p.lp===30&&S.noAtk.c===6);
  const t0=S.turn;D.handle('end',{ok:1});await until(()=>D.mine()&&S.turn===t0+1);
  T('ターンを終えると自分のターンに戻る',S.turn===t0+1&&S.cur==='p'&&D.seat()==='p'&&!D.sees('c'));
  /* ---- CPU戦: 自分の効果でCPUの裏側のJを壊すと、残りをCPUが動かしてターンが終わる ---- */
  S=board(D,'p');S.c.mon=[dn(11,1,'c'),mon(13,1,'c')];S.p.hand=[card(5,0,'p')];S.p.mon=[mon(9,0,'p')];S.p.lp=10;S.c.lp=30;
  D.act(()=>D.doSpell('p',S.p.hand[0].id)).catch(()=>{});await until(()=>D.pending);
  const i=D.pending.items.findIndex(x=>x.m&&x.m.c.n===11);D.handle('pick',{i});D.handle('pok',{});
  T('CPUが人のターンを操作する',await until(()=>D.pilot()==='c'||S.turn>6));
  T('CPUは負ける戦闘をさせ、ターンを終える',await until(()=>S.turn>6)&&S.p.lp<=6&&!S.p.mon.length);
  A.stop();D.handle('new',{});
  /* ---- 支配されている間の選択と罠 ---- */
  const E=player('Eさん');await sleep(20);await until(()=>!E.D.busy);
  S=board(E.D,'p');S.dom={c:6};S.p.mon=[mon(9,0,'p')];S.c.trap=[card(4,1,'c')];E.D.setTq('always');
  E.D.trapWin('c','atk',{w:'p',A:S.p.mon[0],D:null});
  T('自分のターンでも、相手の罠を使うかを自分が決める',await until(()=>E.D.pending&&E.D.pending.title.includes('傀儡支配')&&E.D.pending.items[0].c.n===4));
  E.D.handle('pick',{i:-1});E.stop();
  /* ---- 対人戦 ---- */
  const H=player('ホスト'),G=player('ゲスト');await sleep(20);
  H.D.handle('topvp',{});H.D.handle('mkroom',{nick:'ホスト'});await until(()=>H.D.NET&&H.D.NET.lob&&H.D.NET.lob.step==='wait');
  G.D.handle('topvp',{});G.D.handle('joinroom',{nick:'ゲスト',code:H.D.NET.code});
  T('対人戦: つながる',await until(()=>H.D.MODE==='host'&&G.D.MODE==='guest'&&!!G.D.S));
  // ゲストがホストを操る: ホストが女王の雷でゲストの裏側のJを壊す
  S=board(H.D,'p');S.p.hand=[card(12,0,'p'),card(4,0,'p'),card(8,0,'p')];S.p.mon=[mon(9,0,'p'),dn(3,0,'p')];S.p.trap=[card(2,0,'p')];S.c.mon=[dn(11,1,'c')];S.c.hand=[card(6,1,'c')];
  H.D.render();await until(()=>G.D.S.c.hand.length===3&&G.D.S.turn===6);
  T('支配の前: ホストの手札・裏側・罠は隠れている',G.D.S.c.hand.every(c=>c.mask)&&G.D.S.c.mon[1].c.mask&&G.D.S.c.trap[0].mask);
  H.D.act(()=>H.D.doSpell('p',S.p.hand[0].id)).catch(()=>{});
  T('対人戦: ゲストに操作が移る',await until(()=>G.D.mine()&&G.D.seat()==='c'));
  T('対人戦: ホストは操作できない',!H.D.mine());H.D.render();
  T('ホストの画面に、行動を決められている案内',H.els.board.innerHTML.includes('ゲストがあなたの行動を決めています'));
  T('支配中: ゲストにホストの手札・裏側・罠が見える',G.D.S.c.hand.map(c=>c.n).sort().join()==='4,8'&&G.D.S.c.mon[1].c.n===3&&G.D.S.c.trap[0].n===2);
  G.D.handle('hand',{id:G.D.S.c.hand.find(c=>c.n===4).id});G.D.handle('act',{k:'mon'});
  T('ゲストがホストの手札から召喚させる',await until(()=>S.p.mon.some(m=>m.c.n===4)));
  // 召喚時効果(掃除屋)の選択もゲストに来る
  T('効果の選択もゲストが決める',await until(()=>G.D.pending&&G.D.pending.title.includes('傀儡支配')));
  for(let k=0;k<8&&!G.D.mine();k++){if(G.D.pending){const c=G.D.pending.cancel;G.D.handle('pick',{i:c?-1:0});if(!c)G.D.handle('pok',{})}await until(()=>G.D.mine()||G.D.pending,600)}
  T('選び終えると操作に戻る',await until(()=>G.D.mine()));
  G.D.handle('my',{i:0});G.D.handle('plate',{});
  T('ホストのモンスターで攻撃させる',await until(()=>S.c.lp===21));
  await until(()=>G.D.mine());G.D.handle('end',{ok:1});
  T('ゲストがホストのターンを終え、ゲストのターンになる',await until(()=>S.cur==='c'&&S.turn===7&&G.D.mine()&&G.D.seat()==='p'));
  T('支配が解けると、また隠れる',G.D.S.c.hand.every(c=>c.mask));
  // ホストがゲストを操る
  S=board(H.D,'c');S.c.hand=[card(12,1,'c'),card(4,1,'c')];S.c.mon=[mon(9,1,'c')];S.p.mon=[dn(11,0,'p')];H.D.render();
  await until(()=>G.D.mine()&&G.D.S.p.hand.length===2&&G.D.S.turn===6);
  G.D.handle('hand',{id:G.D.S.p.hand.find(c=>c.n===12).id});G.D.handle('act',{k:'spl'});
  T('ホストに操作が移る',await until(()=>H.D.mine()&&H.D.seat()==='c')&&await until(()=>!G.D.mine()));
  H.D.handle('end',{ok:1});T('ホストがゲストのターンを終える',await until(()=>S.cur==='p'&&H.D.mine()&&H.D.seat()==='p'));
  // EX7の選択肢がゲストに届く
  S=board(H.D,'c');S.c.mon=[mon(7,1,'c'),mon(7,3,'c')];H.D.render();await until(()=>G.D.mine()&&G.D.S.p.mon.length===2);
  G.D.handle('ex',{i:0});T('EX7の「続ける/終了」がゲストに届く',await until(()=>G.D.pending&&G.D.pending.items.length===2&&G.D.pending.items[0].opt==='もう1枚めくる'));
  G.D.handle('pick',{i:1});T('選択肢は押すとすぐ決まる',await until(()=>S.c.hand.length===1&&G.D.mine()));
  [H,G].forEach(p=>{p.stop();p.D.handle('leave',{})});
  console.log(ok,'ok',ng,'ng');process.exit(0);
})().catch(e=>{console.error(e);console.log(ok,'ok',ng+1,'ng');process.exit(0)});
