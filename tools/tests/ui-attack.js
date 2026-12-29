// 人が操作する側(p)のUI経路の確認: 攻撃済みモンスターは生贄選択できない、Kの2回目は直接攻撃ボタンが出ない
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,render,get ui(){return ui},setUi:v=>{ui=v},relOK,canDirect};}');
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
(async()=>{
  D.handle('new',{});for(let i=0;i<300;i++)await sleep();
  // CPUのターンが終わるまで待つ
  for(let i=0;i<20000&&D.S.cur!=='p';i++)await sleep();
  const S=D.S;S.turn=Math.max(S.turn,3);S.summoned=false;
  const card=(n,s)=>({id:700+n*4+s,s,n,o:'p'});
  const a={c:card(5,0),done:1,atkT:S.turn},b={c:card(6,0),done:0},c2={c:card(7,0),done:0};S.p.mon=[a,b,c2];
  S.c.trap=[];  // 相手の罠で召喚したKが除かれると確かめられないので、伏せカードは外す(以前ときどき失敗していた原因)
  const K=card(13,1);S.p.hand.push(K);
  D.handle('hand',{id:K.id});D.handle('act',{k:'mon'});
  T('生贄選択モードに入る',D.ui.m==='trib');
  D.render();T('描画で攻撃済みの印',els.board.innerHTML.includes('攻撃済み'));
  D.handle('my',{i:0});T('攻撃済みは選べない',D.ui.got.length===0);
  D.handle('my',{i:1});T('未攻撃は選べる',D.ui.got.length===1);
  D.handle('my',{i:2});for(let i=0;i<400;i++)await sleep();
  T('Kを召喚できた',S.p.mon.some(m=>m.c.n===13));
  const Km=S.p.mon.find(m=>m.c.n===13);S.c.mon=[];Km.done=1;D.setUi({m:'atk',atk:Km});D.render();
  T('Kの2回目に直接攻撃ボタンが出ない',!els.board.innerHTML.includes('直接攻撃 −'));
  Km.done=0;D.render();T('Kの1回目は直接攻撃ボタンが出る',els.board.innerHTML.includes('直接攻撃'));
  console.log(ok,'ok',ng,'ng');process.exit(0);
})();
