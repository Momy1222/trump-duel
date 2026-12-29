// 拡張の確認: CARDSに1件足すだけで、新しいカードが召喚・裏側・魔法・罠・表示のすべてで動くか
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
const NEW=`,
T0:{label:'愚者',title:'愚者(0)',val:5,
  mon:{name:'旅立ち',text:'召喚時、カードを1枚引く。相手の場にモンスターがいても直接攻撃できる',tag:'旅',traits:{direct:1},
    on:async w=>{log(\`旅立ち:\${NAME[w]}が\${draws(w,1)}枚引いた\`)}},
  face:{name:'気まぐれ',text:'ライフを3回復',flip:async w=>{log(\`気まぐれ:\${NAME[w]}のライフが\${heal(w,3)}回復\`)}},
  spell:{name:'放浪',text:'カードを2枚引く',ok:w=>S[w].deck.length?'':'山札がない',run:async w=>{log(\`放浪:\${NAME[w]}が\${draws(w,2)}枚引いた\`)}},
  trap:{name:'崖っぷち',text:'相手の攻撃時:攻撃を無効にする',when:['atk'],ok:()=>true,run:async()=>{log('崖っぷち:攻撃を無効にした');return{stop:true}}},
  ai:{ev:4,fv:3,tp:6,spell:()=>true,flip:()=>true,trap:{atk:()=>5}}}
};
/* 定義の読み方をそろえる`;
const a="\n};\n/* 定義の読み方をそろえる";if(code.split(a).length!==2)throw 'anchor';code=code.replace(a,NEW);
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,doSummon,doSet,doSpell,doTrap,flip,doAttack,trapWin,canDirect,render,detH,nm,AIC,get B(){return B.innerHTML+(DP?DP.innerHTML:"")},setView:v=>{view=v}};}');
code=code.replace("if(w==='c')return Promise","if(w==='c'||AUTO)return Promise").replace("if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<300;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const lastLog=()=>D.S.log.map(x=>x[0]);
(async()=>{
  D.handle('new',{});await idle();const S=D.S;S.turn=5;S.cur='p';S.summoned=false;S.p.mon=[];S.c.mon=[];S.c.trap=[];
  const fool=id=>({id,s:0,n:0,k:'T0',o:'p'});
  T('ルール一覧に載る',els.cards.innerHTML.includes('旅立ち')&&els.cards.innerHTML.includes('愚者'));
  T('名前の表示',D.nm(fool(1))==='愚者(0)');
  T('CPU設定に入る',D.AIC.EV.T0===4&&D.AIC.FV.T0===3&&D.AIC.TP.T0===6);
  let c=fool(901);S.p.hand.push(c);const h=S.p.hand.length;await D.doSummon('p',c.id,[]);await idle();
  T('召喚時効果',lastLog().some(t=>t.includes('愚者(0)【旅立ち】')));
  S.c.mon=[{c:{id:950,s:1,n:9,o:'c'},done:0}];
  const m=S.p.mon.find(x=>x.c.k==='T0');m.ss=-1;T('性質(直接攻撃)が効く',D.canDirect('p',m));
  c=fool(902);S.p.hand.push(c);await D.doSpell('p',c.id);await idle();T('魔法',lastLog().some(t=>t.includes('【放浪】')));
  S.summoned=false;S.p.mon=[];c=fool(903);S.p.hand.push(c);await D.doSet('p',c.id,[]);await idle();const dn=S.p.mon[0];
  await D.flip('p',dn);await idle();T('裏側→表',lastLog().some(t=>t.includes('【気まぐれ】')));
  c=fool(904);S.p.hand.push(c);await D.doTrap('p',c.id);await idle();
  S.cur='c';const A={c:{id:960,s:1,n:9,o:'c'},done:0};S.c.mon=[A];S.p.mon=[];await D.doAttack('c',A,null);await idle();
  T('罠(CPUの判断で使う)',lastLog().some(t=>t.includes('【崖っぷち】')));
  D.setView({k:'card',c:fool(905),z:'h',w:'p'});D.render();T('詳細表示',D.B.includes('気まぐれ')&&D.B.includes('崖っぷち'));
  console.log(ok,'ok',ng,'ng');
})().catch(e=>{console.error(e);process.exit(1)});
