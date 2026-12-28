// 初心者ガイド・履歴・選択・EXの短い説明・練習(2026-12-28)。ルールの結果は変えず、見えない情報を出さないこと
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},get busy(){return busy},get ui(){return ui},setUi(v){ui=v},get pending(){return pending},get TUT(){return TUT},LES,tutStep,tutTick,tutOK,CFG,CARDS,EXK,exAb,parts,atkv,pick,exOpts,handle,render,doAttack,histH,EV:()=>EVLOG,newTerms};}');
const {player}=require('../fake-peer.js')(code,50);
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),until=async(f,ms=4000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(2)}return false};
const card=(n,s,o='p')=>({id:(o==='c'?100:0)+s*13+n,s,n,o}),mon=(n,s,o='p',x={})=>({c:card(n,s,o),done:0,...x});
(async()=>{
  const A=player('Aさん'),D=A.D,H=()=>A.els.board.innerHTML;await until(()=>!D.busy&&D.S.cur==='p');
  const board=()=>{const S=D.S;S.turn=6;S.cur='p';S.summoned=false;S.over='';S.log=[];for(const w of ['p','c']){Object.assign(S[w],{mon:[],trap:[],hand:[],grave:[],ban:[],lp:30});S[w].deck=[5,1,4,2,3].map(n=>card(n,3,w))}D.setUi({m:'idle'});return S};

  /* 攻撃力の内訳 */
  let S=board();S.p.mon=[mon(9,1),mon(8,0,'p',{pb:-2,b:4,cb:1,cbT:9}),{c:{id:1005,s:-1,n:5,o:'p',ex:true},mats:[card(5,0),card(5,1),card(5,2)],done:0},{c:{id:53,s:-2,n:99,o:'p',jk:true},done:0}];S.p.grave=[card(1,0)];
  T('内訳の合計が攻撃力と一致',S.p.mon.every(m=>D.parts(m).reduce((a,x)=>a+x[1],0)===D.atkv(m)));

  /* 予測の内訳と履歴の計算の根拠 */
  S=board();S.p.mon=[mon(9,1),mon(8,0)];S.c.mon=[mon(8,1,'c')];D.render();D.handle('my',{i:1});D.handle('aim',{i:0});
  T('予測に内訳(基本・指揮官・相性)',H().includes('基本8 指揮官+3 相性+3 = 14')&&H().includes('CPUに6ダメージ'));
  D.handle('foe',{i:0});await until(()=>!D.busy);
  T('結果も6ダメージ',S.c.lp===24);T('履歴に計算の根拠',D.histH().includes('基本8 指揮官+3 相性+3 = 14')&&D.histH().includes('差は6'));
  T('矢印を片付ける合図が残る',D.EV().some(e=>e.k==='atkend'));

  /* 攻撃力が変わった理由 */
  S=board();S.p.mon=[mon(8,0)];D.render();S.p.mon.push(mon(9,1));D.render();
  T('履歴に攻撃力の変わった理由',S.log.some(l=>l[1]==='x'&&l[0].includes('8→11(指揮官+3)')));
  S.p.mon.pop();D.render();T('効果が終わった理由も残る',S.log.some(l=>l[0].includes('11→8(指揮官の+3が終了)')));

  /* 相手の裏側: 中身が違っても、画面と履歴が同じ */
  const seen=[2,9,13].map(n=>{const S=board();S.p.mon=[mon(9,1)];S.c.mon=[mon(n,0,'c',{down:true,setTurn:1}),mon(8,1,'c')];S.c.trap=[card(n,2,'c')];D.render();D.handle('log',{});const a=H()+D.histH()+(A.els.over?A.els.over.innerHTML:'');D.handle('vclose',{});return a});
  T('相手の裏側・伏せカードの中身が、履歴や表示に出ない',seen[0]===seen[1]&&seen[1]===seen[2]);

  /* 選択: 仮選択は他のカードを見て戻っても残る。解除と確定は別。山札は数字の順に出す(山札の並びを見せない) */
  S=board();S.p.hand=[card(6,0)];S.p.mon=[mon(9,1)];let got;D.pick('p','テスト:選んでください',S.p.deck.map(c=>({c})),()=>1).then(x=>got=x);
  const order=[...H().split('class="pick"')[1].matchAll(/data-a="pick" data-i="(\d)"/g)].map(m=>D.pending.items[+m[1]].c.n);T('山札の候補は数字の順',order.join()==='1,2,3,4,5');
  D.handle('pick',{i:2});D.handle('info',{w:'p',z:'h',id:card(6,0).id});D.handle('dpclose',{});D.handle('grave',{w:'c'});D.handle('vclose',{});
  T('見て戻っても仮選択が残る',H().includes('data-a="pok"')&&!got);T('選択中も手札が見える',H().includes(`data-k="h-${card(6,0).id}"`));
  D.handle('pback',{});T('選択を解除できる',!H().includes('data-a="pok"')&&!!D.pending);
  D.handle('pick',{i:2});D.handle('pok',{});D.handle('pok',{});await sleep(5);T('確定で1回だけ決まる',got&&got.c.n===4&&!D.pending);

  /* 未行動でのターン終了 */
  S=board();S.p.mon=[mon(9,1)];S.c.mon=[mon(2,0,'c')];D.CFG.gd=true;D.CFG.eq=true;D.render();D.handle('end',{});
  T('ガイドON: 未行動なら確認する',S.cur==='p'&&S.turn===6&&H().includes('まだできることがあります'));
  D.handle('cancel',{});T('戻れる',D.ui.m==='idle');
  D.handle('guide',{});T('ガイドの設定を保存する',D.CFG.gd===false&&A.ls['td-guide']==='0');
  D.handle('my',{i:0});D.handle('aim',{i:0});T('ガイドOFFでも予測は出る',H().includes('予測です。'));D.handle('cancel',{});
  D.handle('end',{});T('ガイドOFF: 確認なしで終わる',S.turn===7||D.S.turn>6);await until(()=>!D.busy&&D.S.cur==='p'||D.S.over);
  D.handle('guide',{});

  /* 用語は1回だけ */
  const t1=D.newTerms('a','逆境なら',2).length,t2=D.newTerms('b','逆境なら',2).length;T('用語の説明は、はじめての1回だけ',t1===1&&t2===0);

  /* EXの短い説明 */
  T('全EXに短い能力の説明',D.EXK.every(n=>[2,3,4].every(k=>D.exAb(n,k).length>0)));
  T('枚数で得る能力を先に出す',D.EXK.every(n=>D.exAb(n,3)[0]==='対象不可'&&D.exAb(n,4)[0]==='効果耐性'));
  T('EX召喚時の効果があるEXには短い文がある',D.EXK.every(n=>!D.CARDS[n].ex.on||!!D.CARDS[n].ex.brief));

  /* 練習: 台本どおりの操作で全場面が終わる。関係のない操作はできない */
  const turn=D.S.turn;
  for(let k=0;k<D.LES.length;k++){
    D.handle('tutgo',{i:k});let t=Date.now(),wrong=0;
    while(!D.TUT.end&&Date.now()-t<5000){
      const s=D.tutStep(),P=D.S.p,ix=id=>P.mon.findIndex(m=>m.c.id===id);D.tutTick();if(D.TUT.end||D.tutStep()!==s){await sleep(1);continue}
      if(s.pick!=null){if(D.pending){D.handle('pick',{i:s.pick?D.pending.items.findIndex(i=>i.c.id===s.pick):0});D.handle('pok',{})}}
      else if(!D.busy&&!D.pending){
        if(!s.end&&D.tutOK('end',{}))wrong++;
        if(s.say)D.handle('tutnext',{});
        else if(s.use){D.handle('hand',{id:s.use[0]});D.handle('use',{k:s.use[1]});D.handle('act',{k:s.use[1]});for(const id of s.tr||[])D.handle('my',{i:ix(id)})}
        else if(s.atk){D.handle('my',{i:ix(s.atk[0])});const i=s.atk[1]==='d'?-1:D.S.c.mon.findIndex(m=>m.c.id===s.atk[1]);D.handle('aim',{i});D.handle(i<0?'plate':'foe',{i})}
        else if(s.flip){D.handle('flipsel',{i:ix(s.flip)});D.handle('flip',{})}
        else if(s.ex){const i=D.exOpts('p').findIndex(o=>o.to===s.ex);D.handle('exsel',{i});D.handle('ex',{i})}
        else if(s.end)D.handle('end',{});
      }
      await sleep(1);
    }
    T(`練習 STEP${k+1} が最後まで進む`,D.TUT.end&&!wrong);
  }
  T('終わった場面を保存する',JSON.parse(A.ls['td-tut']).done.length===9);
  D.handle('tutquit',{});T('途中だった対戦に戻る',!D.TUT&&D.S.turn===turn);
  /* 相手の手札は枚数だけを裏向きで見せ、中身の手がかりを入れない */
  {const oh=()=>/<div class="oh[^]*?<\/div><\/div>/.exec(H())[0];D.S.c.hand=D.S.c.deck.splice(0,3);D.render();const a=oh();D.S.c.hand.reverse();D.render();
   T('相手の手札を枚数分の裏向きで見せる',(a.match(/card bk/g)||[]).length===3&&a.includes('相手の手札3枚'));T('相手の手札の中身や並びが画面に出ない',a===oh()&&!/data-cid|title=/.test(a))}
  console.log(ok,'ok',ng,'ng');process.exit(0);
})();
