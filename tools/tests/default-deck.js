// 山札のルールの初期設定(2026-12-29): 選んでいない人はスタンダード(2山)、選んで保存した人はその設定のまま
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
let code=html.split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},get MODE(){return MODE},get NET(){return NET},CFG,handle,render,setDeck,setFx,newGame,toLobby};}');
const vm=require('vm');
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(2)}return false};
/* 山札の設定を渡さず、保存した値だけを変えて1人分を起動する。saved='err' は保存領域が使えない端末 */
function boot(saved){
  const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){},classList:{toggle(){},add(){},remove(){},contains(){return false}}}),els={board:el(),log:el(),new:el(),cards:el(),exs:el(),modes:el()};
  const ls={'td-tut':'{"seen":true}'};if(saved&&saved!=='err')ls['td-deck']=saved;
  const localStorage=saved==='err'?{getItem(){throw Error('x')},setItem(){throw Error('x')},removeItem(){}}:{getItem:k=>k in ls?ls[k]:null,setItem:(k,v)=>{ls[k]=String(v)},removeItem:k=>{delete ls[k]}};
  const ctx={console,TextEncoder,Math,JSON,Date,setTimeout,clearTimeout,setInterval,clearInterval,document:{getElementById:id=>els[id],addEventListener(){}},matchMedia:()=>({matches:true}),localStorage,window:{__CFG:{lv:0}}};
  vm.createContext(ctx);vm.runInContext(code,ctx);return {D:ctx.window.__d,els,ls};
}
const count=S=>['p','c'].map(w=>['deck','hand','trap','grave','ban'].reduce((a,z)=>a+S[w][z].length,0)+S[w].mon.reduce((a,m)=>a+(m.mats?m.mats.length:1),0));
const total=S=>count(S).reduce((a,b)=>a+b);
(async()=>{
  for(const [name,saved,deck,n] of [['保存なし',null,'two37',74],['1山を保存','color','color',54],['2山を保存','two37','two37',74],['知らない値','abc','two37',74],['保存領域が使えない','err','two37',74]]){
    const {D,els,ls}=boot(saved);D.newGame();
    T(`${name}: ${n}枚で始まる`,D.CFG.deck===deck&&total(D.S)===n);
    T(`${name}: ログにルール名`,D.S.log.some(l=>String(l[0]).includes(deck==='two37'?'新しいゲーム:スタンダード(2山)':'新しいゲーム:クラシック(1山)')));
    D.render();T(`${name}: メニューで選ばれている`,els.modes.innerHTML.includes(`<option value="${deck}" selected>`)&&(els.modes.innerHTML.match(/<option value="(two37|color)" selected>/g)||[]).length===1);
    if(!saved){D.setFx('off');D.toLobby();T('対人戦の画面もスタンダード',els.board.innerHTML.includes('ルールはスタンダード(2山)'));T('選んでいないのに保存しない',!('td-deck' in ls))}
  }
  const {D,els,ls}=boot(null);await until(()=>D.S);
  T('名前と説明',els.modes.innerHTML.includes('スタンダード(2山)【おすすめ】')&&els.modes.innerHTML.includes('お互いにトランプ1組ずつを使用する基本ルール'));
  D.setDeck('color');T('選ぶと保存される',ls['td-deck']==='color');T('対戦中の山札は変わらない',total(D.S)===74);
  T('説明も変わる',els.modes.innerHTML.includes('トランプ1組を分け合い、限られたカードで戦うルール'));
  D.newGame();T('次のゲームから変わる',total(D.S)===54);
  T('古い呼び方が画面に残っていない',!els.modes.innerHTML.includes('配り方')&&!html.includes('「1山/2山」'));
  console.log(ok,'ok',ng,'ng');process.exit(0);
})().catch(e=>{console.error(e);console.log(ok,'ok',ng+1,'ng');process.exit(0)});
