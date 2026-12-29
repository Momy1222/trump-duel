// Kの罠【王の裁き】: 反転召喚と罠の発動も無効にできる(2026-12-29)
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,doSummon,doSpell,doAttack,flip,trapQ,CARDS,EVLOG:()=>EVLOG,ai:aiTrap};}');
code=code.replace("if(w==='c')return Promise","if(w==='c'||AUTO)return Promise").replace("else t=await aiTrapQ(o,tr,x,el);","else t=el[0];");
code=code.replace("else if(!SIM&&(o==='p'||MODE==='host')){","else if(!SIM&&!AUTO&&(o==='p'||MODE==='host')){");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<300;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
let id=700;const card=(n,s,o)=>({id:id++,s,n,o}),M=(n,s,o,z)=>({c:card(n,s,o),done:0,...z}),DN={down:true,setTurn:1};
/* p=自分のターンの側。それぞれの場・伏せカードを置く */
async function setup({pm=[],cm=[],pt=[],ct=[],hand=[]}){D.handle('new',{});await idle();const S=D.S;S.turn=5;S.cur='p';S.summoned=false;S.p.lp=S.c.lp=30;S.p.mon=pm;S.c.mon=cm;S.p.trap=pt;S.c.trap=ct;S.p.grave=[];S.c.grave=[];hand.forEach(c=>S.p.hand.push(c));return S}
const inG=(S,w,n)=>S[w].grave.some(c=>c.n===n);
(async()=>{
  let S,m,a,b,c,h;
  /* 反転召喚 */
  S=await setup({pm:[m=M(8,0,'p',DN)],ct:[card(13,1,'c')],cm:[M(5,1,'c')]});await D.flip('p',m);await idle();
  T('反転召喚を無効にして破壊し、リバース効果は発動しない',!S.p.mon.length&&inG(S,'p',8)&&S.c.lp===30&&S.c.mon.length===1&&!S.c.trap.length&&inG(S,'c',13));
  S=await setup({pm:[m=M(13,0,'p',DN)],ct:[card(13,1,'c')],cm:[M(5,1,'c')]});await D.flip('p',m);await idle();
  T('裏側のKは効果耐性でも破壊され、裏側のまま破壊された時の効果も使えない',!S.p.mon.length&&S.c.mon.length===1);
  S=await setup({pm:[m=M(1,0,'p',DN)],ct:[card(9,1,'c')]});h=S.p.hand.length;await D.flip('p',m);await idle();
  T('召喚時の罠(9)は反転召喚に反応しない',S.p.mon.length===1&&S.c.trap.length===1&&S.p.hand.length===h+1);
  S=await setup({pm:[a=M(9,0,'p')],cm:[m=M(1,1,'c',DN)],pt:[card(13,0,'p')]});await D.doAttack('p',a,m);await idle();
  T('攻撃されて表になった時は使えない(攻撃は無効になる)',S.p.trap.length===1&&S.c.mon.length===1&&!m.down);
  S=await setup({pm:[m=M(11,0,'p',DN)],ct:[card(13,1,'c')]});await D.flip('p',m);await idle();
  T('Jは表になった時点で【罠封じ】が働くので無効にされない(召喚と同じ)',S.p.mon.length===1&&S.c.trap.length===1);
  /* 罠 */
  S=await setup({pm:[a=M(9,0,'p')],cm:[M(5,0,'c')],pt:[card(13,0,'p')],ct:[card(8,1,'c')]});await D.doAttack('p',a,S.c.mon[0]);await idle();
  T('反射鏡を無効にして、攻撃はそのまま続く',S.p.lp===30&&S.c.lp===26&&!S.c.mon.length&&S.p.mon.length===1);
  T('無効にした罠もされた罠も墓地へ行く',!S.p.trap.length&&!S.c.trap.length&&inG(S,'p',13)&&inG(S,'c',8));
  const ks=D.EVLOG().map(e=>e.k);T('演出: 無効にされた罠は「止める絵」を出さない',ks.filter(k=>k==='go').length===1&&D.EVLOG().some(e=>e.k==='neg'&&e.s==='罠を無効'&&e.c.n===8));
  S=await setup({pm:[],pt:[card(13,0,'p')],ct:[card(13,1,'c')],hand:[c=card(1,0,'p')]});h=S.p.hand.length;await D.doSummon('p',c.id,[]);await idle();
  T('相手の王の裁きを王の裁きで無効にし、召喚と召喚時効果が通る',S.p.mon.length===1&&S.p.hand.length===h-1+2);
  S=await setup({pm:[],pt:[card(13,0,'p')],ct:[card(13,1,'c'),card(13,3,'c')],hand:[c=card(1,0,'p')]});await D.doSummon('p',c.id,[]);await idle();
  T('さらに王の裁きで無効にし返せる(召喚は無効になる)',!S.p.mon.length&&!S.p.trap.length&&!S.c.trap.length);
  S=await setup({cm:[M(4,1,'c')],pt:[card(13,0,'p')],ct:[card(11,1,'c')],hand:[c=card(12,0,'p')]});await D.doSpell('p',c.id);await idle();
  T('横取りを無効にし、魔法は自分の効果として続く',!S.c.mon.length&&S.p.grave.filter(x=>x.id===c.id).length===1&&!S.c.grave.some(x=>x.id===c.id));
  S=await setup({pm:[a=M(9,0,'p')],cm:[M(11,1,'c')],pt:[card(13,0,'p')],ct:[card(8,1,'c')]});await D.doAttack('p',a,S.c.mon[0]);await idle();
  T('【罠封じ】を受けている間は、罠を無効にできない',S.p.trap.length===1&&S.p.lp<30);
  S=await setup({cm:[M(4,1,'c')],pt:[card(13,0,'p')],ct:[card(4,1,'c')],hand:[c=card(8,0,'p')]});S.c.grave=[card(6,1,'c')];await D.doSpell('p',c.id);await idle();
  T('罠の破壊時の効果には使えない',S.p.trap.length===1);
  /* 表示 */
  T('確認の文: 反転召喚',/裏側の.*表にした/.test(D.trapQ('flp',{w:'c',m:M(8,0,'c')},'p')));
  T('確認の文: 罠',/罠.*【反射鏡】を発動した/.test(D.trapQ('trp',{w:'c',c:card(8,0,'c')},'p')));
  T('カードの説明に反転召喚と罠がある',/反転召喚時.*罠の発動時/.test(D.CARDS[13].trap.text));
  /* CPUも使える */
  T('CPUは罠の発動に王の裁きを使う',(D.ai('c','trp',{w:'p',c:card(8,0,'p')},[b=card(13,0,'c')])||{}).id===b.id);
  T('CPUは強いリバース効果の反転召喚に使い、弱いものには使わない',!!D.ai('c','flp',{w:'p',m:M(7,0,'p')},[b])&&!D.ai('c','flp',{w:'p',m:M(3,0,'p')},[b]));
  console.log(ok,'ok',ng,'ng');
})().catch(e=>{console.error(e);process.exit(1)});
