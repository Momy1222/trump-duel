// 演出の確認(要 Playwright): 本物のブラウザでCPU同士を対戦させ、演出あり/なしで結果が完全に一致するかと、
// 止まり・エラー・演出の残りがないかを見る。使い方: node tools/fx-check.js [index.html] [試合数/並列1本] [並列数]
const fs=require('fs'),{chromium}=require('playwright');
const [,,FILE='index.html',NG='4',PAR='4']=process.argv;
const html=fs.readFileSync(FILE,'utf8'),i=html.indexOf('<script>')+8,j=html.indexOf('</script>',i);
let code=require('./auto.js')(html.slice(i,j));
code=code.replace(/\}\s*$/,()=>"window.__d={get S(){return S},get busy(){return busy},handle,ai,FX,FXS,CFG,seat,get dom(){return B.innerHTML}};}");
const page0=html.slice(0,i)+code+html.slice(j);
// ページの中で動く: 乱数を固定して1試合ずつ進め、ログと最終状態を返す
const run=async ({fx,from,n,eps})=>{
  const D=window.__d;globalThis.EPS=eps;D.CFG.fx=fx;D.CFG.tq='able';D.FXS.std[1]=40;const out=[],bad=[];let frames=0;
  const play=D.FX.frame;D.FX.frame=async function(f){frames++;await play.call(this,f);
    const q=[...document.querySelectorAll('#board .lp')].map(e=>+e.textContent.replace(/\D/g,''));const s=f.snap,me=s.view[0],o=me==='p'?'c':'p';
    if(f.up&&q.length===2&&(q[0]!==s.lp[o]||q[1]!==s.lp[me]))bad.push('ライフの表示がずれた')};
  const sleep=()=>new Promise(r=>setTimeout(r,0)),rnd=Math.random;
  for(let g=from;g<from+n;g++){
    let seed=1000+g;Math.random=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
    D.CFG.deck=g%2?'two37':'color';D.handle('new',{});let t=Date.now(),last=-1;
    const settle=async()=>{for(;;){if(!D.busy&&!D.FX.run&&(D.S.cur==='p'||D.S.over))return;if(!D.busy&&!D.FX.run)D.ai('c');if(D.S.logN!==last){last=D.S.logN;t=Date.now()}if(Date.now()-t>15000)throw new Error(`#${g} 進行停止 turn${D.S.turn} busy=${D.busy} run=${D.FX.run}`);await sleep()}};
    await settle();while(!D.S.over){D.ai('p');await settle()}
    await sleep();const S=D.S,z=w=>['deck','hand','grave','ban','trap'].map(k=>S[w][k].map(c=>c.id).join(',')).join('|')+'|'+S[w].mon.map(m=>m.c.id+':'+(m.mats||[]).map(c=>c.id).join('.')).join(',')+'|'+S[w].lp;
    if(document.querySelectorAll('#fxl .fx').length)bad.push(`#${g} 演出が残った`);
    out.push(JSON.stringify([g,S.over,S.turn,S.logN,S.log.slice(-60),z('p'),z('c')]));
  }
  Math.random=rnd;return {out,bad,frames};
};
(async()=>{
  const b=await chromium.launch();let fail=0,frames=0,games=0;
  await Promise.all(Array.from({length:+PAR},async(_,k)=>{
    const size=[[320,568],[375,667],[390,844],[1280,800]][k%4],res={};
    for(const fx of ['off','std']){
      const p=await b.newPage({viewport:{width:size[0],height:size[1]},reducedMotion:k%8===7?'reduce':'no-preference'});p.on('pageerror',e=>{fail++;console.log('NG エラー',e.message)});p.on('console',m=>{if(m.type()==='error'&&!/Failed to load|ERR_/.test(m.text())){fail++;console.log('NG',m.text().slice(0,300))}});
      await p.route('**/*',r=>r.request().url()==='http://t/'?r.fulfill({contentType:'text/html',body:page0}):r.abort());
      await p.addInitScript(()=>{window.EPS=0;localStorage.setItem('td-tut','{"seen":true}');localStorage.setItem('td-mo','less');const f=window.setTimeout;window.setTimeout=(g,ms,...a)=>f(g,(ms||0)/40,...a)});await p.goto('http://t/');
      try{res[fx]=await p.evaluate(run,{fx,from:k*1000,n:+NG,eps:k%2?.35:0})}catch(e){fail++;console.log(`NG ${size} ${fx}: ${e.message.split('\n')[0]}`);res[fx]={out:[],bad:[],frames:0}}
      await p.close();
    }
    for(const x of [...new Set(res.std.bad)]){fail++;console.log(`NG ${size}: ${x}`)}
    res.off.out.forEach((o,i)=>{games++;if(o!==res.std.out[i]){fail++;console.log(`NG ${size} #${k*1000+i}: 演出あり/なしで結果が違う`)}});frames+=res.std.frames;
  }));
  await b.close();console.log(fail?`== 失敗 ${fail}件`:`== 一致: ${games}試合、演出${frames}コマ、エラー・停止・残りなし`);process.exit(fail?1:0);
})();
