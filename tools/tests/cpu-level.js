// CPUの強さの選択(2026-12-30): 初期設定は「普通」。選ぶと保存され、次のゲームから変わる
const fs=require('fs'),vm=require('vm');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,()=>'window.__d={get S(){return S},AIC,AIS,CFG,CLS,setCpu,newGame,render,toLobby,setFx};}');
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
function boot(saved,cfg={}){
  const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(t,f){(this.ev=this.ev||[]).push([t,f])},classList:{toggle(){},add(){},remove(){},contains(){return false}}}),els={board:el(),log:el(),new:el(),cards:el(),exs:el(),modes:el()};
  const ls={'td-tut':'{"seen":true}'};if(saved&&saved!=='err')ls['td-cpu']=saved;
  const localStorage=saved==='err'?{getItem(){throw Error('x')},setItem(){throw Error('x')},removeItem(){}}:{getItem:k=>k in ls?ls[k]:null,setItem:(k,v)=>{ls[k]=String(v)},removeItem:k=>{delete ls[k]}};
  const ctx={console,TextEncoder,Math,JSON,Date,setTimeout,clearTimeout,setInterval,clearInterval,document:{getElementById:id=>els[id],addEventListener(){}},matchMedia:()=>({matches:true}),localStorage,window:{__CFG:cfg}};
  vm.createContext(ctx);vm.runInContext(code,ctx);return {D:ctx.window.__d,els,ls};
}
const sel=h=>((h.split('data-c="cpu"')[1]||'').split('</select>')[0].match(/<option value="(easy|std|hard)" selected>/g)||[]).join();
for(const [name,saved,k,lv] of [['保存なし',null,'std',3],['弱い','easy','easy',1],['普通','std','std',3],['強い','hard','hard',7],['知らない値','abc','std',3],['組み込みの名前','toString','std',3],['保存領域が使えない','err','std',3]]){
  const {D,els,ls}=boot(saved);D.newGame();D.render();
  T(`${name}: 段階${lv}で始まる`,D.AIS.c.lv===lv&&D.CFG.cpu===k);
  T(`${name}: メニューで選ばれている`,sel(els.modes.innerHTML)===`<option value="${k}" selected>`);
  if(!saved)T('選んでいないのに保存しない',!('td-cpu' in ls));
}
const {D,els,ls}=boot(null);D.newGame();
const ch=v=>els.modes.ev.filter(e=>e[0]==='change').forEach(e=>e[1]({target:{dataset:{c:'cpu'},value:v}}));
ch('hard');T('メニューで選ぶと保存される',ls['td-cpu']==='hard'&&D.CFG.cpu==='hard');
T('対戦中の強さは変わらない',D.AIS.c.lv===3);
T('履歴に出る',D.S.log.some(l=>String(l[0]).includes('CPUの強さを「強い」にした(次のゲームから)')));
D.newGame();T('次のゲームから変わる',D.AIS.c.lv===7);
ch('easy');D.newGame();T('弱いにも変えられる',D.AIS.c.lv===1);
ch('xx');T('知らない値は無視',D.CFG.cpu==='easy');
D.setFx('off');D.toLobby();T('対人戦の画面には出ない',!els.modes.innerHTML.includes('CPUの強さ'));
const t=boot('easy',{lv:5});t.D.newGame();T('測定用の指定を優先する',t.D.AIS.c.lv===5);
console.log(ok,'ok',ng,'ng');process.exit(0);
