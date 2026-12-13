// 相性の見える化: 攻撃先を選ぶと、有利な相手に「有利+3 / 7→10」、不利な相手に「不利 / 相手+3」。相性の輪を押すと説明が出る
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,render,setUi:v=>{ui=v},pwr,BONUS};}');
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
(async()=>{
  D.handle('new',{});for(let i=0;i<300;i++)await sleep();
  for(let i=0;i<20000&&D.S.cur!=='p';i++)await sleep();
  const S=D.S;S.turn=Math.max(S.turn,3);S.noAtk.p=-1;
  // 効果を持たない仮のカード番号(2〜6は性質なし)で、マークだけ変える: ♠(0)→♥(1)→♣(2)→♦(3)→♠
  const mk=(n,s,o)=>({id:700+n+s*13+(o==='c'?100:0),s,n,o});
  const A={c:mk(2,0,'p'),done:0};S.p.mon=[A];
  const up={c:mk(3,1,'c'),done:0},dn={c:mk(4,3,'c'),done:0},ev={c:mk(5,2,'c'),done:0};S.c.mon=[up,dn,ev];
  D.setUi({m:'atk',atk:A});D.render();
  const h=els.board.innerHTML,cnt=(re)=>(h.match(re)||[]).length;
  T('有利の印が1つ(♠→♥)',cnt(/class="adv up"/g)===1&&h.includes('有利+3<br>2→5'));
  T('不利の印が1つ(♦→♠)',cnt(/class="adv dn"/g)===1&&h.includes('不利<br>相手+3'));
  T('印の数値が戦闘の計算と一致',D.pwr(A,up)===2+D.BONUS&&D.pwr(dn,A)===4+D.BONUS&&D.pwr(A,ev)===2);
  D.setUi({m:'idle'});D.render();
  T('攻撃先を選んでいない時は印なし',!els.board.innerHTML.includes('class="adv'));
  T('相性の説明は最初は閉じている',!els.board.innerHTML.includes('class="affx"'));
  D.handle('affinfo',{});
  T('相性の輪を押すと説明が出る',els.board.innerHTML.includes('class="affx"')&&els.board.innerHTML.includes('矢印の先のマークに攻撃すると'));
  console.log(ok,'ok',ng,'ng');process.exit(0);
})();
