// EXの固有デザイン・召喚演出・攻撃の結果の表示・手札の並べ方(2026-12-28)。ルールの結果は変えず、見えない情報を出さないこと
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
let code=html.split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},get busy(){return busy},ex:c=>eval(c)};}');
const {player}=require('../fake-peer.js')(code,50);
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(2)}return false};
const card=(n,s,o='p')=>({id:(o==='c'?100:0)+s*13+n,s,n,o}),mon=(n,s,o='p',x={})=>({c:card(n,s,o),done:0,...x});
const exm=(n,k,o='p')=>({c:{id:1000+n+(o==='c'?100:0),s:-1,n,o,ex:true},mats:[0,1,2,3].slice(0,k).map(s=>card(n,s,o)),done:0});
(async()=>{
  const A=player('Aさん'),D=A.D,E=D.ex,H=()=>A.els.board.innerHTML;await until(()=>!D.busy&&D.S.cur==='p');
  const board=(cur='p')=>{const S=D.S;S.turn=6;S.cur=cur;S.summoned=false;S.over='';S.log=[];S.noAtk={p:-1,c:-1};for(const w of ['p','c']){Object.assign(S[w],{mon:[],trap:[],hand:[],grave:[],ban:[],lp:30});S[w].deck=[5,1,4,2,3].map(n=>card(n,3,w))}E('ui={m:"idle"};EVQ=[];ATR.l=[];ATR.cur=null;ATR.lp=null');return S};
  const last=()=>E('ATR.l[ATR.l.length-1]')||[];
  const EXK=E('EXK'),CARDS=E('CARDS'),EXI=E('EXI');

  /* 固有デザイン */
  const art=EXK.map(n=>CARDS[n].ex.art);
  T('全13種に紋章があり、使い回しがない',EXK.length===13&&art.every(a=>a&&EXI[a])&&new Set(art).size===13);
  T('全EX・全枚数で、カードの能力が1〜2行出る',EXK.every(n=>[2,3,4].every(k=>{const f=E(`exFace(${n},${k})`);return f.length>=1&&f.length<=2&&f.every(Boolean)})));
  T('枚数で得る能力がカードにも出る',EXK.every(n=>E(`exFace(${n},3)`).some(t=>t==='対象不可'||t==='効果耐性')&&E(`exFace(${n},4)`).includes('効果耐性')));
  let S=board();
  T('場のEXに番号・役・宝石・攻撃力が出る',EXK.every(n=>[[2,'ペア'],[3,'3カード'],[4,'4カード']].every(([k,t])=>{S.p.mon=[exm(n,k)];E('render()');const h=H(),L=E(`LAB({n:${n}})`);
    return h.includes(`e${n}-${k}`)&&h.includes(`>EX${L}<`)&&h.includes(t)&&h.includes(`>${'◆'.repeat(k)}<`)&&h.includes(String(E('atkv(S.p.mon[0])')))})));

  /* 攻撃の結果: 予測どおり / 罠で変わった / はね返された */
  const go=async(w,a,x)=>{E(`__q=0;busy=true;doAttack('${w}',S.${w}.mon[${a}],${x===null?'null':`S.${w==='p'?'c':'p'}.mon[${x}]`}).then(()=>{busy=false;render()})`.replace('__q=0;',''));await until(()=>!D.busy)};
  E('aiTrap=(o,t,x,el)=>el[0]||null');
  S=board();S.p.mon=[mon(9,1)];S.c.mon=[mon(5,1,'c')];E('render()');await go('p',0,0);
  T('予測どおりなら、そう出る',/予測どおり、♥5を破壊、CPUに\dダメージ/.test(last()[1]));T('結果が手札の欄と履歴に出る',H().includes('予測どおり')&&E('histH()').includes('予測どおり'));
  S=board();S.p.mon=[mon(9,1)];S.c.mon=[mon(5,1,'c')];S.c.trap=[card(8,2,'c')];E('render()');const n0=S.log.length;await go('p',0,0);
  T('はね返された理由と、実際のダメージが出る',/予測は「♥5を破壊、CPUに\dダメージ」。♣8【反射鏡】で、攻撃は無効。攻撃力9があなたに返った/.test(last()[1])&&S.p.lp===21&&last()[2]);
  T('結果の文は、対戦の記録(S.log)には入れない',S.log.length>n0&&!S.log.some(l=>l[0].includes('予測は')));
  S=board();S.p.mon=[mon(9,1)];S.c.mon=[mon(5,1,'c')];S.c.trap=[card(10,2,'c')];E('render()');await go('p',0,0);
  T('無効にされた理由が出る',/♣10【威圧】で、攻撃は無効。CPUが受けたダメージは0/.test(last()[1])&&S.c.lp===30);
  S=board();S.p.mon=[mon(9,1)];S.c.mon=[mon(13,0,'c',{down:true,setTurn:1})];E('render()');await go('p',0,0);
  T('裏側への攻撃は、予測を「不明」とする',last()[1].includes('予測は「裏側のため不明」'));

  /* 見えない情報: 伏せカード・裏側の中身が違っても、攻撃の前の画面が同じ */
  const seen=[2,8,13].map(n=>{const S=board();S.p.mon=[mon(9,1)];S.c.mon=[mon(n,0,'c',{down:true,setTurn:1}),mon(5,1,'c')];S.c.trap=[card(n,2,'c')];E("render();handle('my',{i:0});handle('aim',{i:1})");const a=H();E("handle('aim',{i:0})");return a+H()+E('histH()')});
  T('伏せカード・裏側の中身が、予測や履歴に出ない',seen[0]===seen[1]&&seen[1]===seen[2]);
  /* 攻撃先を選んだまま詳細を見ても、選択が残る */
  S=board();S.p.mon=[mon(9,1)];S.c.mon=[exm(3,2,'c'),mon(5,1,'c')];E("render();handle('my',{i:0});handle('aim',{i:0});handle('info',{w:'c',z:'m',i:0})");
  T('相手のEXの詳細に、能力と攻撃力の内訳が出る',(H()+Object.values(A.els).map(e=>e.innerHTML||'').join('')).includes('大盗賊'));E("handle('dpclose',{})");T('詳細を閉じても攻撃先が残る',E('ui.m')==='atk'&&H().includes('data-a="foe"'));

  /* 手札 */
  const cls=n=>{const S=board();S.p.hand=Array.from({length:n},(_,i)=>card(i%13+1,i/13|0));E('render()');return /class="hand([^"]*)"/.exec(H())[1]};
  T('手札の枚数で並べ方が変わる',!/n6/.test(cls(5))&&/n6/.test(cls(6))&&!/n8/.test(cls(7))&&/n8/.test(cls(8))&&!/n15/.test(cls(14))&&/n15/.test(cls(15)));
  T('通信のライブラリを消していない',/<script src="[^"]*peerjs/.test(html));
  console.log(ok,'ok',ng,'ng');process.exit(0);
})().catch(e=>{console.log(e.stack);console.log('0 ok 1 ng');process.exit(1)});
