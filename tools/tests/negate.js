// 召喚時効果と無効のルール確認
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,doSummon,doEx,exOpts};}');
code=code.replace("if(w==='c'){let b=null","if(w==='c'||AUTO){let b=null").replace("else t=aiTrap(o,tr,x,el);","else t=el[0];");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<300;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
let id=700;const card=(n,s,o)=>({id:id++,s,n,o});
async function setup(trapN,hand,mons=[]){D.handle('new',{});await idle();const S=D.S;S.turn=5;S.cur='p';S.summoned=false;S.p.mon=mons;S.c.mon=[];S.c.trap=[card(trapN,1,'c')];S.p.grave=[card(9,2,'p'),card(3,2,'p')];hand.forEach(c=>S.p.hand.push(c));return S}
(async()=>{
  let S,c,h;
  S=await setup(7,[c=card(1,0,'p')]);h=S.p.hand.length;await D.doSummon('p',c.id,[]);await idle();
  T('大津波で破壊されてもAの天啓で2枚引く',!S.p.mon.length&&S.p.hand.length===h-1+2);
  S=await setup(9,[c=card(12,0,'p')],[{c:card(4,0,'p'),done:0}]);await D.doSummon('p',c.id,[S.p.mon[0]]);await idle();
  T('落とし穴で破壊されてもQの女王の加護で蘇生',!S.p.mon.some(m=>m.c.n===12)&&S.p.mon.length===1&&S.p.mon[0].c.n<=10);
  S=await setup(6,[c=card(6,0,'p')]);h=S.p.hand.length;await D.doSummon('p',c.id,[]);await idle();
  T('流砂で山札に戻されても6の伝令で1枚引く',!S.p.mon.length&&S.p.hand.length===h-1+1);
  S=await setup(13,[c=card(1,0,'p')]);h=S.p.hand.length;await D.doSummon('p',c.id,[]);await idle();
  T('王の裁きで無効にされたら天啓は使えない',!S.p.mon.length&&S.p.hand.length===h-1);
  S=await setup(13,[],[{c:card(10,0,'p'),done:0},{c:card(10,2,'p'),done:0}]);await D.doEx('p',D.exOpts('p').find(x=>x.k==='make'));await idle();
  T('王の裁きで城塞(EX10)も破壊',!S.p.mon.length);
  S=await setup(13,[],[{c:card(9,0,'p'),done:0},{c:card(9,2,'p'),done:0}]);await D.doEx('p',D.exOpts('p').find(x=>x.k==='make'));await idle();
  T('王の裁きで不壊の双璧(EX9)も破壊',!S.p.mon.length);
  S=await setup(9,[],[{c:card(6,0,'p'),done:0},{c:card(6,2,'p'),done:0}]);h=S.p.hand.length;await D.doEx('p',D.exOpts('p').find(x=>x.k==='make'));await idle();
  T('落とし穴でEX6が破壊されても伝令隊長で3枚引く',!S.p.mon.length&&S.p.hand.length===h+3);
  console.log(ok,'ok',ng,'ng');
})().catch(e=>{console.error(e);process.exit(1)});
