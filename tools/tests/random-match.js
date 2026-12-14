// ランダムマッチとレートの確認(通信は偽のPeerJSで、2人分のゲームを同じプロセスで動かす)
// - 待つ人は共通IDを登録してCPU戦を続ける / 後から来た人とつながると両方が対人戦になる
// - 見つかった時の画面・対人戦スタートのカウントダウン・対人戦の印 / CPU戦は打ち切り
// - 決着でレートが増減する(勝った側は増え、負けた側は減る) / 探すのをやめると共通IDを手放す
const fs=require('fs'),vm=require('vm');
const SC=20;// 時間を1/20に縮める(タイムアウトやカウントダウンを速く進めるため)
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},get MODE(){return MODE},get MM(){return MM},get NET(){return NET},NAME,handle,render,finish,rateGet,MMID,setNick};}');

/* --- 偽のPeerJS: IDの登録・接続・送信だけをまねる --- */
const reg=new Map();let auto=0;
const later=f=>setTimeout(f,1);
class Ev{constructor(){this.h={}}on(k,f){(this.h[k]=this.h[k]||[]).push(f)}emit(k,...a){(this.h[k]||[]).slice().forEach(f=>f(...a))}}
class Conn extends Ev{
  constructor(peer,other){super();this.peer=other;this.open=false;this.mate=null;this.closed=false}
  send(d){if(!this.open)throw new Error('not open');const m=this.mate,s=JSON.stringify(d);later(()=>{if(!m.closed)m.emit('data',JSON.parse(s))})}
  close(){if(this.closed)return;this.closed=true;this.open=false;later(()=>this.emit('close'));const m=this.mate;if(m&&!m.closed)m.close()}
}
class Peer extends Ev{
  constructor(id,opt){
    super();if(typeof id!=='string'){id='auto-'+(++auto)}this.id=id;this.destroyed=false;this.disconnected=false;this.conns=[];
    later(()=>{if(this.destroyed)return;if(reg.has(id)){this.emit('error',{type:'unavailable-id'});return}reg.set(id,this);this.emit('open',id)});
  }
  connect(to){
    const a=new Conn(this,to);this.conns.push(a);
    later(()=>{const t=reg.get(to);if(!t||t.destroyed){this.emit('error',{type:'peer-unavailable'});return}
      const b=new Conn(t,this.id);t.conns.push(b);a.mate=b;b.mate=a;t.emit('connection',b);
      later(()=>{a.open=b.open=true;b.emit('open');a.emit('open')})});
    return a;
  }
  destroy(){if(this.destroyed)return;this.destroyed=true;if(reg.get(this.id)===this)reg.delete(this.id);this.conns.forEach(c=>c.close())}
}

/* --- 1人分のゲーム --- */
function player(nick){
  const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){},classList:{s:new Set(),toggle(k,v){v?this.s.add(k):this.s.delete(k)},contains(k){return this.s.has(k)}}});
  const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),modes:el()};
  const ls={'td-nick':nick};
  const ctx={console,TextEncoder,Math,JSON,Date,
    setTimeout:(f,ms)=>setTimeout(f,(ms||0)/SC),clearTimeout,setInterval:(f,ms)=>setInterval(f,Math.max(1,(ms||0)/SC)),clearInterval,
    document:{getElementById:id=>els[id],addEventListener(){}},matchMedia:()=>({matches:true}),
    localStorage:{getItem:k=>k in ls?ls[k]:null,setItem:(k,v)=>{ls[k]=String(v)},removeItem:k=>{delete ls[k]}},
    window:{__CFG:{deck:'color'},Peer}};
  vm.createContext(ctx);vm.runInContext(code,ctx);
  const D=ctx.window.__d,seen=new Set();
  // 盤面に出た表示を記録しておく(途中の一瞬の画面も確かめるため)
  const watch=setInterval(()=>{const h=els.board.innerHTML;for(const k of ['対戦相手が見つかりました','対人戦スタート','CPU戦(相手を探し中)'])if(h.includes(k))seen.add(k)},1);
  return {D,els,ls,seen,stop:()=>clearInterval(watch)};
}

let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const until=async(f,ms=3000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(2)}return false};
(async()=>{
  const A=player('Aさん'),B=player('Bさん');
  await sleep(30);
  A.D.handle('mm',{});
  T('A: 探している間はCPU戦のまま',await until(()=>reg.has(A.D.MMID))&&A.D.MODE==='cpu'&&A.D.MM.st==='search'&&!!A.D.S);
  A.D.render();
  T('A: 上の欄に「相手を探しています」',A.els.modes.innerHTML.includes('相手を探しています'));
  T('A: 盤面にCPU戦(相手を探し中)の印',A.els.board.innerHTML.includes('CPU戦(相手を探し中)'));
  const cpuGame=A.D.S;

  A.D.render();
  T('A: 上の欄に名前の入力欄(保存した名前入り)',A.els.modes.innerHTML.includes('data-c="nick"')&&A.els.modes.innerHTML.includes('value="Aさん"'));
  // Bは上の欄で名前を変えてからランダムマッチ、Aは探している最中に名前を変える
  B.D.setNick('<b>びー</b>');
  T('B: 名前を変えると保存される(記号は除く)',B.ls['td-nick']==='bびー/b');
  B.D.setNick('Bさん');
  A.D.setNick('えーさん');A.D.setNick('Aさん');
  T('A: 探している最中の変更も反映',A.D.MM.nick==='Aさん');
  B.D.handle('mm',{});
  T('マッチして A=ホスト・B=ゲストになる',await until(()=>A.D.MODE==='host'&&B.D.MODE==='guest'&&!!B.D.S));
  T('A: CPU戦は打ち切られて別の盤面になる',A.D.S!==cpuGame);
  T('A: 「対戦相手が見つかりました」が出た',A.seen.has('対戦相手が見つかりました'));
  T('相手の名前がわかる',A.D.NAME.c==='Bさん'&&B.D.NAME.c==='Aさん');
  T('ランダムマッチの印が付く',A.D.NET.rnd&&B.D.NET.rnd);
  await until(()=>A.D.MM&&A.D.MM.st==='play'&&B.D.MM&&B.D.MM.st==='play',500);
  A.D.render();B.D.render();
  T('両方に「対人戦スタート」のカウントダウン',A.els.board.innerHTML.includes('対人戦スタート')&&B.els.board.innerHTML.includes('対人戦スタート'));
  T('共通IDは手放されている',await until(()=>!reg.has(A.D.MMID)));
  T('カウントダウンが終わると表示が消える',await until(()=>!A.D.MM&&!B.D.MM)&&(A.D.render(),!A.els.board.innerHTML.includes('対人戦スタート')));
  T('対人戦中は「対人戦」の印と黄色い枠',A.els.board.innerHTML.includes('class="vsb">対人戦')&&A.els.board.classList.contains('pvp'));
  T('上の欄に「ランダムマッチ・相手」',A.els.modes.innerHTML.includes('ランダムマッチ・相手'));

  // 決着: ホスト(A)の勝ち → Aは1500→1516、Bは1500→1484
  A.D.finish('p','テスト');A.D.render();
  T('B: 決着が届く',await until(()=>B.D.S&&B.D.S.over==='c'));
  const ra=A.D.rateGet(),rb=B.D.rateGet();
  T(`レート: 勝ったAは増える(${ra.r})`,ra.r===1516&&ra.n===1&&ra.w===1);
  T(`レート: 負けたBは減る(${rb.r})`,rb.r===1484&&rb.n===1&&rb.w===0);
  A.D.render();A.D.render();
  T('同じ試合は2回数えない',A.D.rateGet().r===1516);
  T('結果欄にレートの変化と「次の相手を探す」',A.els.board.innerHTML.includes('1500 → <b>1516</b>')&&A.els.board.innerHTML.includes('次の相手を探す'));

  // 3人目は共通IDを取って待つ側になる。やめると手放す
  const C=player('Cさん');await sleep(30);
  C.D.handle('mm',{});
  T('C: 次に探す人は待つ側になる',await until(()=>reg.has(C.D.MMID)&&C.D.MM&&C.D.MM.st==='search'));
  C.D.handle('mmstop',{});
  T('C: 探すのをやめると共通IDを手放す',await until(()=>!reg.has(C.D.MMID))&&!C.D.MM&&C.D.MODE==='cpu');

  // 部屋番号の対戦(知り合い)はレートを変えない: Aが部屋を作りCが入る
  A.D.handle('leave',{});B.D.handle('leave',{});await sleep(20);
  A.D.handle('topvp',{});A.D.handle('mkroom',{nick:'Aさん'});
  await until(()=>A.D.NET&&A.D.NET.lob&&A.D.NET.lob.step==='wait');
  C.D.handle('topvp',{});C.D.handle('joinroom',{nick:'Cさん',code:A.D.NET.code});
  T('部屋の対戦もつながる',await until(()=>A.D.MODE==='host'&&C.D.MODE==='guest'&&!!C.D.S));
  T('部屋の対戦にはランダムマッチの印がない',!A.D.NET.rnd&&!C.D.NET.rnd);
  A.D.finish('c','テスト');A.D.render();await until(()=>C.D.S&&C.D.S.over);
  T('部屋の対戦ではレートが変わらない',A.D.rateGet().r===1516&&C.D.rateGet().r===1500);

  [A,B,C].forEach(p=>{p.stop();p.D.handle('leave',{})});
  console.log(ok,'ok',ng,'ng');process.exit(0);
})().catch(e=>{console.error(e);console.log(ok,'ok',ng+1,'ng');process.exit(0)});
