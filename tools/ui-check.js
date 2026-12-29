// 画面の確認(要 Playwright): 本物のブラウザで、練習9場面を金色の枠だけを順に押して最後まで進め、
// 選択中の閲覧・はみ出し・連打・履歴を確かめる。使い方: node tools/ui-check.js [index.html]
const fs=require('fs'),{chromium}=require('playwright');
const html=fs.readFileSync(process.argv[2]||'index.html','utf8'),at=html.lastIndexOf('}\n</script>');
const page0=html.slice(0,at)+'window.__d={get S(){return S},set S(v){S=v},handle,render,FX,ex:c=>eval(c)};'+html.slice(at);
let ng=0;const bad=t=>{ng++;console.log('NG '+t)};
/* 説明のポップアップが画面からはみ出さず、話題の場所を隠していないか */
const popBad=()=>{const o=document.querySelector('#tutp'),t=__d.ex('TUT');if(!t||o.hidden)return '';const q=o.getBoundingClientRect(),ls=[...document.querySelectorAll('.tutl')].map(e=>e.getBoundingClientRect()).filter(z=>z.width);
  if(q.top<0||q.left<0||q.bottom>innerHeight||q.right>innerWidth)return '画面からはみ出す';if(ls.some(z=>z.bottom>q.top&&z.top<q.bottom))return '話題の場所を隠す';return !t.end&&__d.ex('tutStep()').look&&!ls.length?'話題の場所が見つからない':''};
const setup=()=>{const d=window.__d;d.ex('tutOff();gid++;busy=false;pending=null;view=null;cast=null;ui={m:"idle"}');
  const card=(n,s,o='p')=>({id:(o==='c'?100:0)+s*13+n,s,n,o}),mon=(n,s,o,x={})=>({c:card(n,s,o),done:0,...x}),mk=q=>({lp:40,deck:[],hand:[],mon:[],trap:[],grave:[],ban:[],...q});
  d.S={turn:6,cur:'p',first:'p',summoned:false,noAtk:{p:-1,c:-1},noSpl:{p:-1,c:-1},over:'',log:[],
    p:mk({deck:[card(1,3),card(2,3),card(4,3)],hand:[card(4,1),card(12,2),card(6,0)],mon:[mon(9,1,'p'),mon(8,0,'p')],trap:[card(5,2)],grave:Array.from({length:13},(_,i)=>card(i+1,i===8||i===4?3:i%4)).filter(c=>![17,38,6,22,8,31].includes(c.id))}),
    c:mk({deck:[card(1,3,'c'),card(2,3,'c')],hand:[card(1,1,'c')],mon:[mon(8,1,'c'),mon(3,1,'c',{down:true})]})};d.render()};
const fit=()=>{const r=[];const oh=document.querySelectorAll('.oh .card').length;if(oh!==__d.S.c.hand.length)r.push('相手の手札の枚数が違う');if(document.documentElement.scrollWidth>innerWidth)r.push('横にはみ出す');const f=document.querySelector('.field').getBoundingClientRect();
  for(const e of document.querySelectorAll('.field .row')){const q=e.getBoundingClientRect();if(q.top<f.top-8||q.bottom>f.bottom+8)r.push('盤面の列がはみ出す')}
  for(const b of document.querySelectorAll('.ft .btns button,.ctl button')){const q=b.getBoundingClientRect();if(q.width&&(q.bottom>innerHeight+1||q.right>innerWidth+1))r.push('ボタンがはみ出す:'+b.textContent)}return r};
async function run(b,[w,h],fx,skip){
  const mob=w<1000,tag=`${w}x${h}`,c=await b.newContext({viewport:{width:w,height:h},hasTouch:mob,isMobile:mob}),p=await c.newPage();
  const tap=l=>mob?l.tap({timeout:4000}):l.click({timeout:4000}),E=(f,a)=>p.evaluate(f,a),lay=async t=>{for(const x of await E(fit))bad(`${tag} ${t}: ${x}`)};
  p.on('pageerror',e=>bad(`${tag} エラー ${e.message}`));
  await p.route('**/*',r=>r.request().url()==='http://t/'?r.fulfill({contentType:'text/html',body:page0}):r.abort());
  await p.addInitScript(f=>localStorage.setItem('td-fx',f),fx);await p.addInitScript(`window.popBad=${popBad}`);await p.goto('http://t/');
  /* 初めて開いた時の案内 → 練習 */
  if(!await p.locator('#hello .pri').isVisible())bad(`${tag} 初回の案内が出ない`);
  await tap(p.locator('#hello .pri'));
  for(let k=0;k<9;k++){
    if(k)await E(k=>__d.handle('tutgo',{i:k}),k);const t0=Date.now();let done=false;
    while(Date.now()-t0<25000){
      const s=await E(()=>{const t=__d.ex('TUT'),e=[...document.querySelectorAll('.tutg')].find(e=>e.offsetWidth),b=document.querySelector('#tut');return {k:t.k,i:t.i,end:t.end,on:!!e,pick:!!e&&e.classList.contains('pick'),skip:!t.end&&!!__d.ex('tutStep()').skip,over:b.scrollHeight-b.clientHeight,pop:popBad()}});
      if(s.over>3)bad(`${tag} STEP${k+1}-${s.i} 説明が欄に収まらない`);
      if(s.pop)bad(`${tag} STEP${k+1}-${s.i} 説明のポップアップ: ${s.pop}`);
      if(s.end){done=true;break}if(!s.on){await p.waitForTimeout(50);continue}
      try{await tap(p.locator(skip&&s.skip?'[data-a="pick"][data-i="-1"]':s.pick?'.pick .card':'.tutg:visible').first())}catch(e){/* 描き直しと重なっただけなら次の周で押し直す */}
      await p.waitForTimeout(60);
    }
    if(!done)bad(`${tag} STEP${k+1} が最後まで進まない`);
  }
  await E(()=>__d.handle('tutquit',{}));if(await E(()=>!!__d.ex('TUT')))bad(`${tag} 練習が終わらない`);
  /* 墓地からの回収: 仮選択 → 手札・場を見る → 戻っても残る → 連打しても1枚だけ */
  await E(setup);await lay('手番');await E(()=>{__d.handle('hand',{id:17});__d.handle('act',{k:'spl'})});
  await p.waitForSelector('.pick .card');await lay('選択');const n0=await E(()=>__d.S.p.grave.length);
  await tap(p.locator('.pick .card').nth(2));const id=await E(()=>+document.querySelector('.pick .card.sel').dataset.cid);
  for(const q of ['.hand .card >> nth=0','[data-k="m-p-0"]']){await tap(p.locator(q));if(!await p.locator('#detail .eff3').first().isVisible())bad(`${tag} 選択中に効果を見られない ${q}`);await tap(p.locator('#detail [data-a="dpclose"]'))}
  if(await E(()=>+document.querySelector('.pick .card.sel').dataset.cid)!==id||await E(()=>__d.S.p.grave.length)!==n0)bad(`${tag} 仮選択が残らない`);
  await E(()=>{const b=document.querySelector('[data-a="pok"]');b.click();b.click();b.click()});await p.waitForFunction(()=>!__d.ex('busy||FX.run'));
  if(!await E(id=>__d.S.p.hand.filter(c=>c.id===id).length===1,id)||await E(()=>__d.S.p.grave.length)!==n0)bad(`${tag} 回収が1枚になっていない`);/* 1枚戻り、使った4が墓地へ */
  /* 攻撃: 対象を変えてもライフは動かない。確定の連打で攻撃は1回。演出の後すぐ詳細を開ける */
  await E(setup);await tap(p.locator('[data-k="m-p-1"]'));await tap(p.locator('[data-k="m-c-1"]'));await lay('予測(裏側)');
  if(!(await p.locator('.ft').innerText()).includes('不明'))bad(`${tag} 裏側の予測が不明になっていない`);
  await tap(p.locator('[data-k="m-c-0"]'));await lay('予測');if(!await E(()=>!!document.querySelector('.arw')))bad(`${tag} 矢印が出ない`);
  if(await E(()=>__d.S.c.lp)!==40)bad(`${tag} 確定前にライフが動いた`);
  await E(()=>{const b=document.querySelector('[data-a="foe"]');b.click();b.click();b.click()});await p.waitForFunction(()=>!__d.ex('busy||FX.run'));
  if(await E(()=>__d.S.c.lp)!==34)bad(`${tag} 8+3+3 対 8 の結果が6ダメージでない`);
  if(await E(()=>document.querySelectorAll('.arw').length))bad(`${tag} 矢印が残った`);
  await E(()=>__d.handle('info',{w:'p',z:'m',i:0}));if(!await p.locator('#detail .eff3').first().isVisible())bad(`${tag} 演出の後に詳細を開けない`);
  await E(()=>{__d.handle('dpclose',{});__d.handle('log',{})});const t=await p.locator('.sheet').innerText();
  if(!t.includes('基本8 指揮官+3 相性+3 = 14')||!t.includes('差は6'))bad(`${tag} 履歴に計算の根拠がない`);
  await c.close();
}
/* 手札: 7枚まで全部見える。それより多い時は、2段で全部見えるか、横に動かせると分かる。押せる大きさを保つ。
   攻撃の矢印: 選んでいないカードの上を通らない(画面を回しても) */
async function look(b,[w,h]){
  const tag=`${w}x${h}`,c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();p.on('pageerror',e=>bad(`${tag} エラー ${e.message}`));
  await p.route('**/*',r=>r.request().url()==='http://t/'?r.fulfill({contentType:'text/html',body:page0}):r.abort());await p.addInitScript(()=>{localStorage.setItem('td-tut','{"seen":true}');localStorage.setItem('td-fx','off')});await p.goto('http://t/');
  await p.evaluate(setup);
  await p.evaluate(()=>{const S=__d.S,C=(n,s,o)=>({id:(o==='c'?100:0)+s*13+n,s,n,o}),X=(n,k,o)=>({c:{id:1000+n+(o==='c'?100:0),s:-1,n,o,ex:true},mats:[0,1,2].slice(0,k).map(s=>C(n,s,o)),done:0,b:0});
    window.hands=n=>{S.p.hand=Array.from({length:n},(_,i)=>C(i%13+1,i/13|0,'p'));__d.render()};S.p.mon=[X(8,2,'p'),{c:C(9,1,'p'),done:0},X(3,3,'p')];S.p.trap=[C(5,2,'p')];S.c.mon=[{c:C(1,0,'c'),done:0},X(11,2,'c'),{c:C(2,2,'c'),done:0}];S.c.trap=[C(8,2,'c'),C(5,0,'c')];__d.render()});
  for(const n of [6,7,9,14,18]){const r=await p.evaluate(async n=>{hands(n);await new Promise(r=>setTimeout(r,450));const h=document.querySelector('.hand'),q=h.getBoundingClientRect(),k=[...h.querySelectorAll('.card')].map(e=>e.getBoundingClientRect()),m=document.querySelector('.strip .mv');
      return {all:k.every(z=>z.left>=q.left-1&&z.right<=q.right+1&&z.top>=q.top-1&&z.bottom<=q.bottom+1),y:k.every(z=>z.top>=q.top-1&&z.bottom<=q.bottom+1),w:Math.min(...k.map(z=>z.width)),h:Math.min(...k.map(z=>z.height)),mv:!!m&&m.offsetWidth>0,sc:h.scrollWidth>h.clientWidth+1}},n);
    if(n<8&&!r.all)bad(`${tag} 手札${n}枚が切れる`);if(!r.y)bad(`${tag} 手札${n}枚の上下が切れる`);if(!r.all&&!r.sc)bad(`${tag} 手札${n}枚で見えないカードがある`);if(r.sc&&!r.mv)bad(`${tag} 手札${n}枚で、横に動かせる表示がない`);if(r.w<35.9||r.h<43.9)bad(`${tag} 手札${n}枚が小さすぎる ${r.w}x${r.h}`)}
  const hit=()=>{const a=document.querySelector('.arw path'),v=a&&a.ownerSVGElement.getScreenCTM();if(!a)return ['矢印がない'];const out=new Set(),L=a.getTotalLength(),cs=[...document.querySelectorAll('.mz [data-k^=m-]')].map(e=>[e.dataset.k,(e.querySelector('.card')||e).getBoundingClientRect()]);
    for(let i=0;i<=80;i++){const q=a.getPointAtLength(L*i/80).matrixTransform(v);for(const [k,r] of cs)if(q.x>r.left+3&&q.x<r.right-3&&q.y>r.top+3&&q.y<r.bottom-3)out.add(k)}return [...out]};
  for(const i of [0,1,2])for(const x of [0,1,2,-1]){if(x<0&&i)continue;await p.evaluate(([i,x])=>{__d.ex('ui={m:"idle"}');hands(6);__d.handle('my',{i});__d.handle('aim',{i:x})},[i,x]);await p.waitForTimeout(350);const r=await p.evaluate(hit);if(r.length)bad(`${tag} 矢印 ${i}→${x} がカードの上を通る: ${r}`)}
  await p.setViewportSize({width:h>600?h:w+60,height:Math.min(w+300,h)});await p.waitForTimeout(500);const r=await p.evaluate(hit);if(r.length)bad(`${tag} 画面の大きさが変わった後の矢印: ${r}`);
  await c.close();
}
/* 端末が「動きを減らす」設定の時: 最初の演出の前に一度だけ聞く。「すべて見る」なら固有演出が出て、選択は残り、メニューで戻せる */
async function motion(b,pick){
  const tag=`動きを減らす端末(${pick})`,c=await b.newContext({viewport:{width:320,height:568},reducedMotion:'reduce'}),p=await c.newPage();p.on('pageerror',e=>bad(`${tag} エラー ${e.message}`));
  await p.route('**/*',r=>r.request().url()==='http://t/'?r.fulfill({contentType:'text/html',body:page0}):r.abort());await p.addInitScript(()=>localStorage.setItem('td-tut','{"seen":true}'));await p.goto('http://t/');
  await p.waitForSelector('#moq:not([hidden])',{timeout:5000});await p.waitForTimeout(600);
  const w=await p.evaluate(()=>{const q=document.querySelector('#moq>div').getBoundingClientRect();return [q.top>=0&&q.left>=0&&q.right<=innerWidth&&q.bottom<=innerHeight,__d.ex('FX.run')]});if(!w[0])bad(`${tag} 質問がはみ出す`);if(!w[1])bad(`${tag} 答える前に演出が進んだ`);
  if(process.env.SHOT)await p.screenshot({path:`${process.env.SHOT}-${pick}.png`});
  await p.click(`[data-mo=${pick}]`);
  const cast=()=>p.evaluate(async()=>{const d=__d;d.ex('tutOff();gid++;busy=true;pending=null;view=null;cast=null;ui={m:"idle"};EVQ=[];FX.reset();pick=(w,t,i)=>Promise.resolve(i[0]||null)');const k=(n,s,o)=>({id:(o==='c'?100:0)+s*13+n,s,n,o}),z=q=>({lp:30,deck:[],hand:[],mon:[],trap:[],grave:[],ban:[],...q});
    d.S={turn:6,cur:'p',first:'p',summoned:false,noAtk:{p:-1,c:-1},noSpl:{p:-1,c:-1},over:'',log:[],p:z({deck:[k(4,2,'p')],hand:[k(13,1,'p'),k(2,0,'p')]}),c:z({deck:[k(4,2,'c')],mon:[{c:k(8,1,'c'),done:0}],trap:[k(5,1,'c')]})};d.render();
    let m=0;const t=setInterval(()=>{m=Math.max(m,d.ex('CV.it.length'))},20);await d.ex(`doSpell('p',${13+13})`);while(d.FX.run)await new Promise(r=>setTimeout(r,20));clearInterval(t);return [m,d.S.c.lp,d.S.c.mon.length]});
  let r=await cast();if((r[0]>0)!==(pick==='full'))bad(`${tag} 固有演出の有無が違う(絵の数 ${r[0]})`);if(r[1]!==24||r[2])bad(`${tag} 効果の結果が違う ${r}`);
  await p.reload();await p.waitForTimeout(700);if(await p.locator('#moq:not([hidden])').count())bad(`${tag} 二度聞いた`);
  await p.click('#mbtn');await p.click('[data-a=mo]');r=await cast();if((r[0]>0)!==(pick!=='full'))bad(`${tag} メニューで切り替わらない`);await c.close();
}
(async()=>{const b=await chromium.launch();
  await Promise.all([[[320,568],'fast',true],[[375,553],'fast',false],[[390,664],'std',false],[[1280,800],'off',true]].map(a=>run(b,...a).catch(e=>bad(`${a[0]} ${e.message.split('\n')[0]}`))));
  await Promise.all([[320,568],[375,667],[390,844],[430,932],[1280,800]].map(a=>look(b,a).catch(e=>bad(`見た目 ${a[0]} ${e.message.split('\n')[0]}`))));
  await Promise.all(['full','less'].map(k=>motion(b,k).catch(e=>bad(`動き ${k} ${e.message.split('\n')[0]}`))));
  await b.close();console.log(ng?`== 失敗 ${ng}件`:'== 画面の確認: 問題なし');process.exit(ng?1:0);
})();
