// 2026-12-28の画面と演出: 攻撃は「対象を選ぶ→予測→攻撃」、手札は「使い方を選ぶ→決定」、EXは確認してから召喚。
// 予測と対人戦で送る演出の記録に、見えないカードの中身が入らないか。演出の速さの設定
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},get MODE(){return MODE},get NET(){return NET},get busy(){return busy},get ui(){return ui},setUi(v){ui=v},CFG,FXS,EV:()=>EVLOG,encE,decE,setFx,handle,render,act,doAttack,koLv};}');
const {player}=require('../fake-peer.js')(code,50);
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(2)}return false};
const card=(n,s,o)=>({id:(o==='c'?100:0)+s*13+n,s,n,o});
const mon=(n,s,o,x={})=>({c:card(n,s,o),done:0,...x});
const dn=(n,s,o)=>mon(n,s,o,{down:true,setTurn:1});
function board(D,cur){
  const S=D.S;S.turn=6;S.cur=cur;S.summoned=false;S.over='';S.log=[];delete S.dom;
  for(const w of ['p','c']){Object.assign(S[w],{mon:[],trap:[],hand:[],grave:[],ban:[],lp:30});S[w].deck=[1,2,3,4,5].map(n=>card(n,3,w))}
  D.setUi({m:'',sel:null});return S;
}
(async()=>{
  const A=player('Aさん'),D=A.D,html=()=>A.els.board.innerHTML;
  await sleep(20);await until(()=>!D.busy&&D.S.cur==='p');

  /* 攻撃: 押しただけでは攻撃せず、予測を見て選び直せる */
  let S=board(D,'p');S.p.mon=[mon(9,1,'p'),mon(5,2,'p')];S.c.mon=[mon(6,2,'c'),mon(8,0,'c')];D.render();
  D.handle('my',{i:0});D.handle('aim',{i:0});
  T('対象を押しただけでは攻撃しない',S.c.mon.length===2&&S.c.lp===30&&D.ui.tgt===S.c.mon[0]);
  T('予測の欄に攻撃ボタンが出る',html().includes('予測です。')&&/data-a="foe"/.test(html()));
  D.handle('aim',{i:1});T('対象を選び直せる',D.ui.tgt===S.c.mon[1]);
  D.handle('aim',{i:''});T('「選び直す」で対象だけ外れる',D.ui.m==='atk'&&!D.ui.tgt);
  D.handle('aim',{i:0});D.handle('foe',{i:0});await until(()=>!D.busy);
  T('決定すると攻撃し、予測どおり破壊する',S.c.mon.length===1&&S.c.grave.some(c=>c.n===6));

  /* 予測に裏側の中身を使わない: 中身が違っても画面が同じ */
  const seen=[2,10,13].map(n=>{const S=board(D,'p');S.p.mon=[mon(9,1,'p')];S.c.mon=[dn(n,0,'c')];D.render();D.handle('my',{i:0});D.handle('aim',{i:0});return html()});
  T('裏側への攻撃の予測は、中身が違っても同じ表示',seen[0].includes('予測です。')&&seen[0]===seen[1]&&seen[1]===seen[2]);

  /* 手札: 選んだだけでは使わない */
  S=board(D,'p');S.p.hand=[card(3,1,'p'),card(6,1,'p')];D.render();
  D.handle('hand',{id:S.p.hand[0].id});D.handle('use',{k:'trp'});
  T('使い方を選んだだけでは伏せない',S.p.trap.length===0&&S.p.hand.length===2);
  D.handle('act',{k:'trp'});await until(()=>!D.busy);T('決定で伏せる',S.p.trap.length===1&&S.p.hand.length===1);

  /* EX: 確認してから重ねる */
  S=board(D,'p');S.p.mon=[mon(9,1,'p'),mon(9,3,'p')];D.render();D.handle('exsel',{i:0});
  T('EXは確認の画面が出るだけ',S.p.mon.length===2&&html().includes('重ねて召喚する'));
  D.handle('ex',{i:0});await until(()=>!D.busy);T('確認してEX召喚',S.p.mon.length===1&&!!S.p.mon[0].c.ex);

  /* 罠封じ: 使えない側の伏せカードだけに剣が刺さり、Jがいなくなると消える */
  const sw=()=>(html().match(/class="swd"/g)||[]).length;S=board(D,'p');S.p.trap=[card(3,0,'p')];S.c.trap=[card(4,0,'c'),card(5,0,'c')];D.render();T('普段は剣が出ない',sw()===0);
  S.p.mon=[mon(11,1,'p')];D.render();T('Jがいる間、相手の伏せカード全部に剣',sw()===2&&!/class="trap my[^>]*><i/.test(html()));
  S.p.mon=[dn(11,1,'p')];D.render();T('裏側のJでは出ない(正体を漏らさない)',sw()===0);
  S.p.mon=[];S.c.mon=[mon(11,1,'c')];D.render();T('相手のJなら自分の伏せカードに剣',sw()===1&&/class="trap my[^>]*><i/.test(html()));
  S.c.mon=[];D.render();T('Jがいなくなると剣が消える',sw()===0);

  /* 攻撃できない間は、その側のモンスターの列に鎖(lk)が付き、期限が過ぎると外れる */
  const lk=w=>new RegExp(`class="row [pc] mz lk" data-k="row-${w}"`).test(html());S=board(D,'p');S.p.mon=[mon(9,1,'p')];S.c.mon=[mon(8,1,'c')];S.noAtk={p:-1,c:S.turn+1};D.render();
  T('攻撃できない側だけに鎖',lk('c')&&!lk('p'));S.turn+=1;S.cur='c';D.render();T('その側の番の間も鎖が残る',lk('c'));S.turn+=1;S.cur='p';D.render();T('期限が過ぎると鎖が外れる',!lk('c'));S.noAtk={p:-1,c:-1};

  /* 続いている効果の絵: 鉄壁の城壁・魅了のハート・傀儡支配の糸 */
  const cn=c=>(html().match(new RegExp(`class="${c}"`,'g'))||[]).length;S=board(D,'p');S.p.mon=[mon(7,1,'p')];S.c.mon=[mon(10,1,'c'),mon(8,1,'c'),dn(3,1,'c')];D.render();
  T('鉄壁に守られている2体だけに城壁',cn('wal')===2);S.c.mon[0]=dn(10,1,'c');D.render();T('裏側の10では城壁が出ない(正体を漏らさない)',cn('wal')===0);
  S.c.mon=[mon(10,1,'c'),mon(10,2,'c')];D.render();T('鉄壁2体は、お互いに守り合うので両方に城壁',cn('wal')===2);S.c.mon=[mon(10,1,'c')];D.render();T('10だけなら城壁は出ない',cn('wal')===0);
  S.p.mon[0].ret='c';D.render();T('魅了で奪っている間はハートの鎖',cn('hch')===1);S.p.mon[0].ret='';D.render();T('返すと消える',cn('hch')===0);
  S.dom={c:S.turn};S.cur='c';D.render();T('傀儡支配で操っている間は糸',cn('pup')===1);S.turn++;S.cur='p';D.render();T('ターンが終わると糸が消える',cn('pup')===0);delete S.dom;

  /* とどめ: 残りライフを超えた分を記録し、多いほど派手にする。ライフが残る時は記録しない */
  {const ko=()=>D.EV().filter(e=>e.k==='ko'),dir=async(n,lp)=>{S=board(D,'p');S.p.mon=[mon(n,1,'p')];S.c.lp=lp;D.render();const b=ko().length?ko().pop().n:0;await D.doAttack('p',S.p.mon[0],null);const e=ko().pop();return e&&e.n>b?e:null};
  let e=await dir(9,9);T('ちょうど0なら超えた分は0',!!e&&e.w==='c'&&e.a===0&&S.over==='p');e=await dir(9,2);T('残り2に9ダメージなら超えた分は7',!!e&&e.a===7);
  const g=D.decE(JSON.parse(JSON.stringify(D.encE(e))));T('対人戦でも同じ量が伝わる',g.k==='ko'&&g.a===7&&g.w==='p');
  e=await dir(9,20);T('ライフが残る時は、とどめにならない',!e&&!S.over&&S.c.lp===11);T('超えた分 5・10・15 で段が上がる',[0,4,5,9,10,14,15,28].map(D.koLv).join()==='0,0,1,1,2,2,3,3')}

  /* 演出の速さ */
  for(const k of ['slow','std','fast','off']){D.setFx(k);T(`演出「${D.FXS[k][0]}」を保存する`,D.CFG.fx===k&&A.ls['td-fx']===k)}

  /* 対人戦: ホストの裏側をゲストが攻撃する時、記録に中身を入れない */
  const H=player('ホスト'),G=player('ゲスト');await sleep(20);
  H.D.handle('topvp',{});H.D.handle('mkroom',{nick:'ホスト'});await until(()=>H.D.NET&&H.D.NET.lob&&H.D.NET.lob.step==='wait');
  G.D.handle('topvp',{});G.D.handle('joinroom',{nick:'ゲスト',code:H.D.NET.code});
  T('対人戦がつながる',await until(()=>H.D.MODE==='host'&&G.D.MODE==='guest'&&!!G.D.S));
  await until(()=>!H.D.busy);
  S=board(H.D,'c');S.p.mon=[dn(12,0,'p')];S.c.mon=[mon(5,2,'c')];H.D.render();
  await H.D.doAttack('c',S.c.mon[0],S.p.mon[0]);
  const sent=H.D.EV().map(H.D.encE),atk=sent.find(e=>e.k==='atk'&&e.xh);
  T('裏側への攻撃宣言は、カードの番号を送らない',!!atk&&atk.x===-1);
  T('受け取った側でも中身は伏せたまま',!!atk&&!!G.D.decE(atk).x.mask);
  console.log(ok,'ok',ng,'ng');process.exit(0);
})();
