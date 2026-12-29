// 魔法効果8種の改訂(2026-12-27: 2・3・4・5・10・J・Q・K)の確認
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;let ASKED=[];'+code.replace(/\}\s*$/,'window.__d={get S(){return S},get ASKED(){return ASKED},setAsked(){ASKED=[]},get NET(){return NET},setHost(){NET=netNew("host",null,"1234","");NET.gp="x";MODE="host"},setCpu(){NET=null;MODE="cpu"},hostView,gBuild,setS(x){S=x},handle,DEF,doSpell,doSummon,doAttack,endTurn,sok,canDirect,canAtk,noDirWhy};}');
code=code.replace("if(w==='c')return Promise","ASKED.push(items.length);if(w==='c'||AUTO)return Promise").replace("if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
// ターン終了でCPUの手番を動かさない
code=code.replace("if(w==='c'&&MODE==='cpu')ai('c');else save();","save();");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<100;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
let id=800;const card=(n,s,o)=>({id:id++,s,n,o});
const mon=(n,o,x={})=>({c:card(n,0,o),done:0,...x});
let S,c;
// n の魔法を手札に持った状態を作る。adv=逆境(自分20・相手30)
async function setup(n,adv){
  D.handle('new',{});await idle();S=D.S;S.turn=5;S.cur='p';S.summoned=false;S.over='';
  for(const w of ['p','c']){S[w].mon=[];S[w].trap=[];S[w].hand=[];S[w].grave=[]}
  S.p.lp=adv?20:30;S.c.lp=adv?30:20;c=card(n,0,'p');S.p.hand=[c];D.setAsked();return S;
}
const cast=async()=>{await D.doSpell('p',c.id);await idle()};
(async()=>{
  // 2 虚無
  for(const a of [false,true]){
    await setup(2,a);S.p.mon=[mon(6,'p')];S.c.mon=[mon(9,'c')];S.p.grave=[card(3,0,'p'),card(5,0,'p'),card(4,0,'p')];await cast();
    T(`2 ${a?'逆境: 破壊して2体蘇生':'通常: 破壊だけで蘇生しない'}`,!S.c.mon.length&&S.p.mon.length===(a?2:0));
  }
  // 3 検問
  await setup(3,true);S.c.hand=[card(5,0,'c'),card(6,0,'c'),card(7,0,'c')];await cast();
  T('3 逆境でも捨てさせるのは1枚',S.c.hand.length===2&&S.c.grave.length===1);
  // 4 回収者
  await setup(4,false);const back=card(7,0,'p'),same=card(7,1,'p');S.p.grave=[back];S.p.hand.push(same);await cast();
  T('4 戻したカードはこのターン魔法に使えない',S.p.hand.includes(back)&&D.sok('p',back).includes('回収者'));
  T('4 同じ数字の別のカードは魔法に使える',!D.sok('p',same));
  const tid=back.id;
  // 対人戦のゲストにも制限を送る(ホストから見て'c'の手札)
  S.c.hand=[card(7,2,'c')];S.c.hand[0].id=133;S.noMag={t:S.turn,ids:[133]};D.setHost();
  const v=D.hostView();D.setCpu();const gs=D.gBuild(v),hs=D.S;D.setS(gs);
  T('4 対人戦のゲスト側でも魔法に使えないと分かる',D.sok('p',gs.p.hand[0]).includes('回収者'));D.setS(hs);
  S.noMag={t:S.turn,ids:[tid]};
  D.endTurn();await idle();D.endTurn();await idle();
  T('4 次の自分のターンには魔法に使える',!D.sok('p',back));
  await setup(4,false);const b2=card(7,0,'p');S.p.grave=[b2];await cast();await D.doSummon('p',b2.id,[]);await idle();
  T('4 戻したカードの召喚はできる',S.p.mon.some(m=>m.c===b2));
  // 5 雷撃
  await setup(5,false);S.c.mon=[mon(9,'c',{down:true,setTurn:3})];
  T('5 通常: 裏側だけなら使えない',!!D.sok('p',c));
  S.c.mon.push(mon(6,'c'),mon(8,'c'));await cast();
  T('5 通常: 選べるのは表側だけで1体破壊',D.ASKED[0]===2&&S.c.mon.length===2&&S.c.mon.some(m=>m.down));
  await setup(5,true);S.c.mon=[mon(3,'c',{down:true,setTurn:3}),mon(6,'c')];await cast();
  T('5 逆境: 裏側も含めて2体破壊',D.ASKED[0]===2&&!S.c.mon.length);
  // 10 封鎖結界
  for(const a of [false,true]){
    await setup(10,a);const m=mon(6,'c');S.c.mon=[m];await cast();
    D.endTurn();await idle();const t1=D.canAtk(m,'c');D.endTurn();await idle();D.endTurn();await idle();const t2=D.canAtk(m,'c');D.endTurn();await idle();D.endTurn();await idle();
    T(`10 ${a?'逆境: 2回':'通常: 1回'}の相手ターンだけ攻撃できない`,!t1&&t2===!a&&D.canAtk(m,'c'));
  }
  // J 支配
  await setup(11,false);S.c.mon=[mon(9,'c',{down:true,setTurn:3})];
  T('J 裏側だけなら使えない',!!D.sok('p',c));
  const st=mon(8,'c');S.c.mon.push(st);await cast();
  T('J 表側を奪う',S.p.mon.includes(st)&&S.c.mon.length===1);
  T('J 奪ったターンもモンスターを攻撃できる',D.canAtk(st,'p'));
  S.c.mon=[];
  T('J 奪ったターンは直接攻撃できない(理由も出る)',!D.canDirect('p',st)&&D.noDirWhy(st).includes('コントロールが移った'));
  D.endTurn();await idle();D.endTurn();await idle();S.c.mon=[];
  T('J 次の自分のターンは直接攻撃でき、相手に戻らない',S.p.mon.includes(st)&&D.canDirect('p',st));
  // Q 女王の雷
  for(const a of [false,true]){
    await setup(12,a);S.c.mon=[mon(6,'c'),mon(8,'c')];await cast();
    T(`Q ${a?'逆境: 2体破壊しても引くのは1枚':'通常: 引かない'}`,!S.c.mon.length&&S.p.hand.length===(a?1:0));
  }
  await setup(12,true);const ex9={c:{id:1109,s:-1,n:9,o:'c',ex:true},done:0,mats:[card(9,0,'c'),card(9,2,'c')]};S.c.mon=[ex9];await cast();
  T('Q 逆境でも1体も破壊できなければ引かない',S.c.mon.length===1&&!S.p.hand.length);
  // K 王の鉄槌
  for(const a of [false,true]){
    await setup(13,a);S.c.mon=[mon(6,'c')];S.c.trap=[card(5,0,'c')];const lp=S.c.lp;await cast();
    T(`K ${a?'逆境: 6ダメージと1枚ドロー':'通常: 6ダメージだけ'}`,S.c.lp===lp-6&&S.p.hand.length===(a?1:0));
  }
  await setup(13,true);S.p.lp=28;S.c.mon=[mon(6,'c')];await cast();
  T('K 使った時に逆境なら、ダメージで逆転しても引く',S.c.lp===27&&S.p.hand.length===1);
  console.log(`${ok} ok ${ng} ng`);process.exit(ng?1:0);
})().catch(e=>{console.error(e);process.exit(1)});
