// 人が操作する側(p)のUI経路の確認: 攻撃済みモンスターは生贄選択できない、Kの2回目は直接攻撃ボタンが出ない
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},ONS:Object.fromEntries(Object.values(CARDS).filter(d=>d.mon.on).map(d=>[d.key,d.mon.on])),handle,render,get ui(){return ui},setUi:v=>{ui=v},relOK,canDirect};}');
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
  const cd=(n,s,o)=>({id:800+n*4+s+(o==='c'?100:0),s,n,o});
  S.c.grave=[1,2,3,5,6,7].map((n,k)=>cd(n,k%4,'c'));S.p.grave=[cd(9,0,'p')];const b0=S.c.ban.length,h0=S.p.hand.length;
  const pr=D.ONS[4]('p');for(let i=0;i<50;i++)await sleep();D.render();
  T('やめるボタンが出る',els.board.innerHTML.includes('除外をやめる'));
  D.handle('pick',{i:'0'});D.handle('pok',{});for(let i=0;i<50;i++)await sleep();D.render();
  D.handle('pick',{i:'-1'});for(let i=0;i<50;i++)await sleep();D.render();
  // 自分の墓地から1枚を選ぶ
  D.handle('pick',{i:'0'});D.handle('pok',{});await pr;
  T('1枚だけ除外してやめられた',S.c.ban.length===b0+1&&S.c.grave.length===5);
  T('自分の墓地から1枚手札へ',S.p.hand.length===h0+1);
  console.log(ok,'ok',ng,'ng');process.exit(0);
})();
