// 「罠の確認」設定: 毎回=伏せていれば使える罠がなくても聞く / 使える時だけ / 確認しない。伏せていなければ聞かない
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},CARDS,CFG,handle,render,trapWin,get pending(){return pending}};}');
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const settle=async()=>{for(let i=0;i<50;i++)await sleep()};
(async()=>{
  D.handle('new',{});for(let i=0;i<300;i++)await sleep();
  for(let i=0;i<20000&&D.S.cur!=='p';i++)await sleep();
  const S=D.S;
  T('初期設定は「毎回確認する」',D.CFG.tq==='always');
  const keys=Object.keys(D.CARDS).map(Number);
  const noAtk=keys.find(k=>!D.CARDS[k].trap.when.includes('atk'));
  const cd=(n,s,o)=>({id:900+n*4+s+(o==='c'?100:0),s,n,o});
  const A={c:cd(5,0,'c'),done:0};S.c.mon=[A];S.p.mon=[];
  const x={w:'c',A,D:null};
  // 罠なし: 聞かない
  S.p.trap=[];let r=D.trapWin('p','atk',x);await settle();
  T('罠を伏せていなければ聞かない',!D.pending);await r;
  // 使えない罠だけ伏せている
  S.p.trap=[cd(noAtk,1,'p')];
  D.CFG.tq='always';r=D.trapWin('p','atk',x);await settle();
  T('毎回: 使える罠がなくても聞く',!!D.pending&&D.pending.items.length===0);
  D.render();T('使える罠がない旨を表示',els.board.innerHTML.includes('いま使える罠はありません'));
  D.handle('pick',{i:'-1'});const res=await r;T('「使わない」で何も起きない',res===null&&S.p.trap.length===1);
  D.CFG.tq='able';r=D.trapWin('p','atk',x);await settle();
  T('使える時だけ: 使える罠がなければ聞かない',!D.pending);await r;
  D.CFG.tq='never';r=D.trapWin('p','atk',x);await settle();
  T('確認しない: 聞かない',!D.pending);await r;
  console.log(ok,'ok',ng,'ng');process.exit(0);
})();
