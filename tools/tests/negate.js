// 召喚時効果と無効のルール確認
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,doSummon,doEx,exOpts};}');
code=code.replace("if(w==='c')return Promise","if(w==='c'||AUTO)return Promise").replace("else t=await aiTrapQ(o,tr,x,el);","else t=el[0];");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<300;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
let id=700;const card=(n,s,o)=>({id:id++,s,n,o});
async function setup(trapN,hand,mons=[]){D.handle('new',{});await idle();const S=D.S;S.turn=5;S.cur='p';S.summoned=false;S.p.mon=mons;S.c.mon=[];S.c.trap=[card(trapN,1,'c')];S.p.grave=[card(9,2,'p'),card(3,2,'p')];hand.forEach(c=>S.p.hand.push(c));return S}
const mk=()=>D.doEx('p',D.exOpts('p').find(x=>x.k==='make'));
const two=n=>[{c:card(n,0,'p'),done:0},{c:card(n,2,'p'),done:0}];
(async()=>{
  let S,c,h;
  /* 無効にせず破壊するだけの罠: 7【運命の切札】(山札の一番上をジョーカーにして全部壊す) */
  const fate=async(hand,mons)=>{S=await setup(7,hand,mons);S.c.deck.push({id:id++,s:-2,n:99,o:'c',jk:true});return S};
  await fate([c=card(1,0,'p')]);h=S.p.hand.length;await D.doSummon('p',c.id,[]);await idle();
  T('運命の切札で破壊されてもAの天啓で2枚引く',!S.p.mon.length&&S.p.hand.length===h-1+2);
  await fate([c=card(12,0,'p')],[{c:card(4,0,'p'),done:0}]);await D.doSummon('p',c.id,[S.p.mon[0]]);await idle();
  T('運命の切札で破壊されてもQの女王の加護で蘇生',!S.p.mon.some(m=>m.c.n===12)&&S.p.mon.length===1&&S.p.mon[0].c.n<=10);
  await fate([],two(3));S.c.hand=[card(2,0,'c'),card(4,0,'c'),card(5,0,'c')];await mk();await idle();
  T('運命の切札でEX3が破壊されても大盗賊で2枚捨てさせる',!S.p.mon.length&&S.c.hand.length===2);
  /* 無効: 13【王の裁き】 */
  S=await setup(13,[c=card(1,0,'p')]);h=S.p.hand.length;await D.doSummon('p',c.id,[]);await idle();
  T('王の裁きで無効にされたら天啓は使えない',!S.p.mon.length&&S.p.hand.length===h-1);
  S=await setup(13,[c=card(12,0,'p')],[{c:card(4,0,'p'),done:0}]);await D.doSummon('p',c.id,[S.p.mon[0]]);await idle();
  T('王の裁きで無効にされたらQの女王の加護は使えない',!S.p.mon.length);
  S=await setup(13,[c=card(13,0,'p')],[{c:card(4,0,'p'),done:0},{c:card(3,0,'p'),done:0}]);await D.doSummon('p',c.id,S.p.mon.slice());await idle();
  T('王の裁きは効果耐性のKの召喚も無効にして破壊',!S.p.mon.length);
  for(const [n,t] of [[10,'城塞(EX10)'],[9,'不壊の双璧(EX9)']]){S=await setup(13,[],two(n));await mk();await idle();T(`王の裁きで${t}も破壊`,!S.p.mon.length)}
  S=await setup(13,[],two(3));S.c.hand=[card(2,0,'c'),card(4,0,'c')];await mk();await idle();
  T('王の裁きで無効にされたEX3の大盗賊は使えない',!S.p.mon.length&&S.c.hand.length===2);
  console.log(ok,'ok',ng,'ng');
})().catch(e=>{console.error(e);process.exit(1)});
