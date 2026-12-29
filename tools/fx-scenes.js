// 固有演出の確認(要 Playwright): 全カードの魔法・罠・破壊時効果などを1つずつ本物のブラウザで再生し、
//  ・決めた固有演出が出たか(同じ効果で余分に出ていないか)
//  ・通常/高速/省略/動きを減らす/途中でスキップ/連打/画面の回転/別の画面へ移動 のどれでも、結果が完全に同じか
//  ・止まり・エラー・演出の消し残りがないか を見る。
// 使い方: node tools/fx-scenes.js [index.html] [名前の絞り込み(正規表現)]。カードを足した時は L に場面を足す
const fs=require('fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8'),only=new RegExp(process.argv[3]||'.'),at=html.lastIndexOf('}\n</script>');
const page0=html.slice(0,at)+'window.__d={set S(v){S=v},ex:c=>eval(c)};'+html.slice(at);
/* カードは [数字,マーク(♠♥♣♦=0〜3)]。100+数字はEX(2つ目は素材の枚数。省くとペア)。D=裏側 */
const D={down:true,setTurn:1},id=(n,s,o)=>n===99?(o==='c'?54:53):(o==='c'?100:0)+s*13+n;
const FOE={mon:[[8,1],[13,0],[3,2,D]],trap:[[4,3],[9,0]]};
const sp=(n,fx,p={},c={})=>({name:`魔法${n}`,fx,p:{hand:[[n,1],[2,0],[4,0]],mon:[[7,2]],...p},c:{...FOE,...c},run:`await doSpell('p',${id(n,1,'p')})`});
const ATK="await doAttack('c',S.c.mon[0],S.p.mon[0])",SUM=`await doSummon('c',${id(6,1,'c')},[])`,SPL=`await doSpell('c',${id(5,0,'c')})`;
const tr=(n,fx,run=ATK,c={})=>({name:`罠${n}`,fx,cur:'c',p:{trap:[[n,1]],mon:[[7,2]]},c:{mon:[[8,1],[5,3]],hand:[[6,1],[5,0]],...c},run});
const dt=(n,fx)=>({name:`罠${n}の破壊時`,fx,cur:'c',p:{trap:[[n,1]],mon:[[7,2]]},c:{hand:[[8,0],[3,0]],mon:[[8,1],[4,2]],trap:[[2,2]]},run:`await doSpell('c',${id(8,0,'c')})`});
const df=(n,fx)=>({name:`裏側${n}の破壊時`,fx,cur:'c',p:{mon:[[n,1,D]],hand:[[2,0]]},c:{hand:[[12,0],[3,0]],mon:[[8,1],[4,2]],trap:[[2,2]]},run:`await doSpell('c',${id(12,0,'c')})`});
const fl=(n,fx,x={})=>({name:`裏側${n}`,fx,p:{mon:[[n,1,D]]},c:FOE,run:"await flip('p',S.p.mon[0])",...x});
const ex=(n,fx,x={})=>({name:`EX${n}`,fx,p:{mon:[[n,0],[n,1]]},c:FOE,run:"await doEx('p',exOpts('p')[0])",...x});
/* 絵札EXの必殺技。攻撃は1回目(長い)と2回目(短い)、守り手側・直接攻撃・無効にされた時も見る */
const VOWED="S.p.mon[0].b=29;S.p.lp=1;",ULTS=[{name:'神の鉄槌',fx:'smite',p:{mon:[[111],[7,1],[4,2,D]]},c:FOE,run:"await doSmite('p',S.p.mon[0])"},{name:'神の鉄槌から攻撃',fx:'smite',p:{mon:[[111],[7,1],[4,2]]},c:{mon:[[8,1]]},run:"await doSmite('p',S.p.mon[0]);await doAttack('p',S.p.mon[0],S.c.mon[0])"},{name:'神の鉄槌を受ける(直接攻撃)',fx:'smite',cur:'c',p:{},c:{mon:[[111],[7,1],[4,2]]},run:"await doSmite('c',S.c.mon[0]);await doAttack('c',S.c.mon[0],null)"},{name:'神の鉄槌が裏側のAに無効にされる',fx:'smite',p:{mon:[[111],[7,1],[4,2]]},c:{mon:[[1,1,D]]},run:"await doSmite('p',S.p.mon[0]);await doAttack('p',S.p.mon[0],S.c.mon[0])"},
  {name:'神炎砲で続けて攻撃',fx:'',p:{mon:[[113]]},c:{lp:99,mon:[[8,1],[5,3]]},run:VOWED+"render();await doAttack('p',S.p.mon[0],S.c.mon[0]);await doAttack('p',S.p.mon[0],S.c.mon[0])"},{name:'神炎砲を受ける',fx:'vow',cur:'c',p:{mon:[[7,2]]},c:{mon:[[113]]},run:"await doVow('c',S.c.mon[0]);await doAttack('c',S.c.mon[0],S.p.mon[0])"},{name:'神炎砲が罠で無効にされる',fx:'vow',p:{mon:[[113]]},c:{mon:[[8,1]],trap:[[10,0]]},run:"await doVow('p',S.p.mon[0]);await doAttack('p',S.p.mon[0],S.c.mon[0])"},{name:'神炎砲がターン終了で消える',fx:'vow',p:{mon:[[113]]},c:{},run:"await doVow('p',S.p.mon[0]);S.p.mon[0].b=0;S.turn=7;S.cur='c';log('番');render()"},
  {name:'召雷結界で破壊',fx:'',cur:'c',p:{mon:[[112]]},c:{hand:[[5,0]]},run:`await doSummon('c',${id(5,0,'c')},[])`},{name:'召雷結界の反転召喚',fx:'thread',p:{mon:[[11,1,D]]},c:{mon:[[112]]},run:"await flip('p',S.p.mon[0])"},{name:'召雷結界が消える',fx:'',p:{mon:[[8,1]]},c:{mon:[[112]]},run:"S.c.mon=[];log('退場');render()"}];
const L=[sp(1,'revive'),sp(2,'void',{lp:20}),sp(3,'hand'),sp(4,'spirit'),sp(5,'bolt'),sp(6,'charm'),sp(7,'triad'),sp(8,'sweep'),{...sp(8,'sweep'),name:'魔法8(山札の下へ)',pi:1},sp(9,'sortie'),sp(10,'seal',{lp:20}),sp(11,'thread'),sp(12,'storm'),sp(13,'hammer'),sp(99,'feast'),
  tr(1,'revive'),tr(2,'ambush'),tr(3,'gust'),tr(4,'recall'),tr(5,'armor'),tr(6,'decoy'),{...tr(7,'luck'),p:{trap:[[7,1]],mon:[[7,2]],top:[10,0]}},tr(8,'mirror'),tr(9,'muster',SUM),tr(10,'bulwark'),tr(11,'bolt',SPL),tr(12,'wrath'),tr(13,'verdict',SUM),{...tr(13,'',SPL),name:'罠13(魔法を無効)'},{...tr(13,'verdict',"await flip('c',S.c.mon[0])",{mon:[[8,1,D],[5,3]]}),name:'罠13(反転召喚を無効)'},
  {...tr(8,'',"await doAttack('p',S.p.mon[0],S.c.mon[0])"),name:'罠13(罠を無効。攻撃は続く)',cur:'p',p:{mon:[[8,1]],trap:[[13,0]]},c:{mon:[[7,2]],trap:[[8,0]]}},{name:'罠13(横取りを無効。魔法は続く)',fx:'storm',p:{hand:[[12,1],[2,0]],trap:[[13,0]]},c:{mon:[[8,1]],trap:[[11,0]]},run:`await doSpell('p',${id(12,1,'p')})`},{name:'罠13(罠13を無効)',fx:'',p:{hand:[[1,1],[2,0]],trap:[[13,0]]},c:{trap:[[13,1]]},run:`await doSummon('p',${id(1,1,'p')},[])`},tr(99,'jest'),
  dt(3,'gust'),dt(4,'recall'),{...dt(7,''),name:'罠7の破壊時',p:{trap:[[7,1]],top:[11,0]}},dt(8,'prism'),dt(9,'volley'),df(1,'revive'),df(4,'spirit'),df(7,''),df(11,'dominate'),df(12,'revive'),df(13,'hammer'),
  {...df(11,''),name:'裏側11を自分で破壊(発動しない)',cur:'p',p:{mon:[[11,1,D]],hand:[[2,0]]},run:`await doSpell('p',${id(2,0,'p')})`},
  fl(1,'holy'),fl(2,'whirl'),fl(3,'hand'),fl(4,'spirit'),fl(5,'bolt'),fl(6,'twist',{pi:1}),fl(8,'shot'),fl(9,'muster',{p:{mon:[[9,1,D]],hand:[[9,0]]}}),fl(10,'bulwark'),fl(11,'thread'),fl(12,'revive'),fl(13,'edict'),fl(99,'feast'),
  ex(1,'holy'),ex(3,'hand'),ex(4,'revive'),ex(5,'bolt'),ex(6,'charm'),{...ex(7,'jackpot'),p:{mon:[[7,0],[7,1]],top:[11,1],top2:[4,1]},pick:"/続けますか/.test(t)?(+/合計(\\d+)/.exec(t)[1]===14?items[1]:items[0]):items[0]"},ex(12,'empress'),
  {name:'EX2(スリーカード)',fx:'',p:{mon:[[2,0],[2,1],[2,3]]},c:FOE,run:"await doEx('p',exOpts('p')[0])"},{name:'EXKをスリーカードに強化',fx:'',p:{mon:[[113],[13,2]]},c:FOE,run:"await doEx('p',exOpts('p')[0])"},{name:'EX9をフォーカードに強化',fx:'',p:{mon:[[109,3],[9,2]]},c:FOE,run:"await doEx('p',exOpts('p')[0])"},
  {name:'EX召喚を無効にされる',fx:'verdict',cur:'c',p:{trap:[[13,1]],mon:[[7,2]]},c:{mon:[[10,0],[10,1]]},run:"await doEx('c',exOpts('c')[0])"},{name:'直接攻撃がはね返される',must:1,fx:'mirror',cur:'p',p:{mon:[[13,1]]},c:{trap:[[8,1]]},run:"await doAttack('p',S.p.mon[0],null)"},
  {name:'交換(攻撃力)',fx:'twist',p:{hand:[[6,1]]},c:{mon:[[12,1]]},run:`await doSummon('p',${id(6,1,'p')},[])`},{name:'生贄召喚と召雷結界',fx:'',p:{mon:[[8,0],[7,1]],hand:[[13,1]]},c:{mon:[[112]]},run:`await doSummon('p',${id(13,1,'p')},[...S.p.mon])`},
  {name:'攻撃の制限が解けて鎖が外れる',fx:'',cur:'c',p:{},c:{mon:[[8,1],[13,0]]},run:`S.noAtk.c=6;render();await wait(200);S.turn=7;S.cur='p';log('番');render()`},{...tr(8,'mirror',"await doAttack('p',S.p.mon[0],S.c.mon[0])"),name:'自分の攻撃がはね返される',must:1,cur:'p',p:{mon:[[8,1]]},c:{mon:[[7,2]],trap:[[8,0]]}},{name:'裏側のAが攻撃を無効',fx:'holy',cur:'c',p:{mon:[[1,1,D]]},c:{mon:[[8,1]]},run:ATK},{name:'鉄壁の城壁が立つ',fx:'',p:{hand:[[10,1]],mon:[[7,2],[3,2,D]]},c:FOE,run:`await doSummon('p',${id(10,1,'p')},[])`},{name:'鉄壁の城壁が崩れる',fx:'bolt',p:{hand:[[5,1],[2,0]]},c:{mon:[[10,0],[8,1],[3,2,D]]},run:`await doSpell('p',${id(5,1,'p')})`},
  {name:'道連れ(攻撃した側が巻き込まれる)',fx:'',p:{mon:[[9,1]]},c:{mon:[[2,2]]},run:"await doAttack('p',S.p.mon[0],S.c.mon[0])"},{name:'道連れ(攻撃して巻き込む)',fx:'',p:{mon:[[2,1]]},c:{mon:[[9,2]]},run:"await doAttack('p',S.p.mon[0],S.c.mon[0])"},
  {name:'魅了したモンスターを返す',fx:'charm',p:{hand:[[6,1],[2,0]]},c:{mon:[[8,1]]},run:`await doSpell('p',${id(6,1,'p')});for(const m of S.p.mon.splice(0)){m.ret='';S.c.mon.push(m)}S.turn=7;S.cur='c';log('返却');render()`},
  {name:'傀儡支配の糸が切れる(操った側)',fx:'dominate',cur:'c',p:{mon:[[11,1,D]],hand:[[2,0]]},c:{hand:[[12,0],[3,0]],mon:[[8,1]]},run:`await doSpell('c',${id(12,0,'c')});S.turn=7;S.cur='p';log('番');render()`},{name:'傀儡支配の糸が切れる(操られた側)',fx:'dominate',p:{hand:[[12,1],[3,1]],mon:[[8,0]]},c:{mon:[[11,0,D]],hand:[[2,0]]},run:`await doSpell('p',${id(12,1,'p')});S.turn=7;S.cur='c';log('番');render()`},
  {name:'とどめ(戦闘で相手のライフを0に)',fx:'',p:{mon:[[13,1]]},c:{lp:8,mon:[[5,0]]},run:"await doAttack('p',S.p.mon[0],S.c.mon[0])"},{name:'とどめ(オーバーキル)',fx:'',p:{mon:[[113]]},c:{lp:2},run:"await doAttack('p',S.p.mon[0],null)"},{name:'とどめを刺された(負け)',fx:'',cur:'c',p:{lp:2},c:{mon:[[113]]},run:"await doAttack('c',S.c.mon[0],null)"},
  {name:'罠封じの剣が刺さる',fx:'',p:{mon:[[4,1]],hand:[[11,1]]},c:FOE,run:`await doSummon('p',${id(11,1,'p')},[...S.p.mon])`},{name:'罠封じの剣が抜ける',fx:'bolt',p:{hand:[[5,1],[2,0]],trap:[[3,1],[9,1]]},c:{mon:[[11,0]]},run:`await doSpell('p',${id(5,1,'p')})`},{name:'神炎砲',fx:'vow',p:{mon:[[113]]},c:{},run:"await doVow('p',S.p.mon[0])"},...ULTS].filter(q=>only.test(q.name));
const MODES={off:{fx:'off'},std:{fx:'std'},fast:{fx:'fast'},rm:{fx:'std',rm:1},skip:{fx:'std',act:'skip'},tap:{fx:'std',act:'tap'},turn:{fx:'std',act:'turn'},hide:{fx:'std',act:'hide'}};
/* ページの中: 場面を作って実行し、終わった時の全領域・ライフ・記録文を返す */
const play=async({q,m})=>{
  const d=window.__d,E=d.ex,card=(n,s,o)=>n===99?{id:o==='c'?54:53,s:-2,n:99,o,jk:true}:{id:(o==='c'?100:0)+s*13+n,s,n,o};
  const used=new Set(),mk=(o,x)=>{const c=a=>{const k=card(a[0],a[1],o);used.add(k.id);return k},P={lp:x.lp||30,hand:(x.hand||[[1,0]]).map(c),mon:(x.mon||[]).map(([n,s,z])=>n>100?{c:{id:1000+n-100+(o==='c'?100:0),s:-1,n:n-100,o,ex:true},mats:[0,3,1].slice(0,s||2).map(t=>c([n-100,t])),done:0,b:0}:{c:c([n,s]),done:0,...z}),trap:(x.trap||[]).map(c),ban:[]};
    const free=l=>l.map(a=>card(a[0],a[1],o)).filter(k=>!used.has(k.id)&&used.add(k.id));P.grave=free([[5,2],[8,3],[3,3],[10,3],[2,3]]);P.deck=free([[4,2],[13,2],[12,3],[7,3],[5,1],[3,1],[9,3],[9,2]].concat(x.top2?[x.top2]:[],x.top?[x.top]:[]));return P};
  window.PI=q.pi||0;E(`tutOff();gid++;busy=true;pending=null;view=null;cast=null;ui={m:"idle"};EVQ=[];pick=(w,t,items,score,cancel)=>Promise.resolve(items.length?(${q.pick||'items[Math.min(items.length-1,window.PI)]'})||items[0]:null)`);
  E('window.__tq=window.__tq||aiTrapQ;aiTrapQ='+(q.must?'async(o,t,x,el)=>el[0]||null':'window.__tq'));/* must=CPUの判断によらず罠を使わせる */
  E('FX.reset()');let sd=5;const R0=Math.random;Math.random=()=>{sd=(sd*1103515245+12345)%2147483648;return sd/2147483648};
  d.S={turn:6,cur:q.cur||'p',first:'p',summoned:false,noAtk:{p:-1,c:-1},noSpl:{p:-1,c:-1},over:'',log:[],p:mk('p',q.p),c:mk('c',q.c)};
  E(`CFG.fx=${JSON.stringify(m.fx)}`);E(`FXS.std[1]=${m.act||m.rm?2.4:1}`);/* 速さを見るのは std だけ。ほかは縮めて時間を節約する */if(!window.__w){window.__w=1;const IM=E('IM');for(const k in IM){const f=IM[k].run;IM[k].run=c=>{const r=f(c);if(r)(window.__im[k]=window.__im[k]||[]).push(c.n);return r}}}window.__im={};
  E('render()');const t0=performance.now();let stop=0,err='';const tick=async()=>{while(!stop){await new Promise(r=>setTimeout(r,m.act==='tap'?35:210));if(stop)break;
    if(m.act==='skip')document.querySelector('.field').click();if(m.act==='tap')(document.querySelectorAll('#board [data-a],.field')[Math.floor(performance.now())%7]||document.body).click();
    if(m.act==='turn')window.dispatchEvent(new Event('resize'));if(m.act==='hide'){window.__h=!window.__h;document.dispatchEvent(new Event('visibilitychange'))}}};const tk=m.act?tick():null;
  try{await Promise.race([E(`(async()=>{${q.run};while(FX.run)await new Promise(r=>setTimeout(r,20))})()`),new Promise((r,j)=>setTimeout(()=>j(new Error('進行停止')),24000))])}catch(e){err=e.message||String(e)}
  const ms=performance.now()-t0;stop=1;await tk;window.__h=false;const S=E('S'),z=P=>[P.lp,...['deck','hand','grave','ban','trap'].map(k=>P[k].map(c=>c.id).join()),P.mon.map(x=>[x.c.id,x.down?1:0,x.b||0,x.pb||0,x.cb||0,(x.mats||[]).map(c=>c.id)].join(':')).join()].join('|');
  Math.random=R0;E('view=null;FX.settle()');await new Promise(r=>setTimeout(r,m.fx==='std'&&!m.act?1500:60));const CV=E('CV');
  return {err,ms,st:[z(S.p),z(S.c),JSON.stringify([S.noAtk,S.dom||0,S.over]),S.log.map(l=>l[0]).join('/')].join('\n'),im:window.__im,left:(m.fx==='std'&&!m.act&&CV.it.length?`canvas ${CV.it.length} `:'')+([...document.querySelectorAll('#fxl .fx')].map(e=>e.className).join()),hid:[...document.querySelectorAll('#board [data-k]')].filter(e=>e.style.opacity==='0'||e.style.visibility==='hidden').length};
};
(async()=>{
  const b=await chromium.launch();let ng=0,runs=0;const bad=t=>{ng++;console.log('NG '+t)},SZ=[[320,568],[375,667],[390,844],[1280,800]],tm=[],seen=new Set();let k=0;
  const jobs=L.map((q,i)=>[q,i]);
  await Promise.all(Array.from({length:+(process.env.PAR||5)},async()=>{
    const pages={};const get=async(size,rm)=>{const key=size+'|'+rm;if(pages[key])return pages[key];const p=await b.newPage({viewport:{width:size[0],height:size[1]},reducedMotion:rm?'reduce':'no-preference'});p.on('pageerror',e=>bad('エラー '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_/.test(m.text()))bad(m.text().slice(0,300))});
      await p.route('**/*',r=>r.request().url()==='http://t/'?r.fulfill({contentType:'text/html',body:page0}):r.abort());await p.addInitScript(()=>{localStorage.setItem('td-tut','{"seen":true}');localStorage.setItem('td-mo','less');Object.defineProperty(document,'hidden',{get:()=>!!window.__h})});await p.goto('http://t/');return pages[key]=p};
    while(k<jobs.length){const [q,i]=jobs[k++],size=SZ[i%4];let base;
      for(const [n,m] of Object.entries(MODES)){runs++;const p=await get(size,!!m.rm),r=await p.evaluate(play,{q,m});const tag=`${q.name} ${n} ${size}`;
        if(r.err)bad(`${tag}: ${r.err}`);if(n==='off')base=r.st;else if(r.st!==base)bad(`${tag}: 省略の時と結果が違う\n${base}\n--\n${r.st}`);
        if(r.left)bad(`${tag}: 演出が残った ${r.left}`);if(r.hid)bad(`${tag}: カードが隠れたまま`);
        if(n==='std'){tm.push([q.name,Math.round(r.ms)]);const u=Object.keys(r.im);u.forEach(x=>seen.add(x));if(q.fx&&!u.includes(q.fx))bad(`${tag}: 固有演出 ${q.fx} が出ない(出たもの: ${u})`);for(const x of u)if(new Set(r.im[x]).size!==r.im[x].length&&!['muster','sortie','revive','recall','spirit','hand'].includes(x))bad(`${tag}: ${x} が重複 ${r.im[x]}`)}}}
  }));
  if(process.env.TIME)console.log(tm.map(t=>t.join(' ')).join('\n'));
  console.log(ng?`== 失敗 ${ng}件`:`== 固有演出: ${L.length}場面 × ${Object.keys(MODES).length}通り(${runs}回)、結果はすべて一致。エラー・停止・消し残りなし(出た演出 ${seen.size}種類)`);await b.close();process.exit(ng?1:0);
})();
