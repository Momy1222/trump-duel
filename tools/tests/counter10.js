// 10の裏側【反撃の構え】の上昇を「ずっと」から「次の自分のターンの終了時まで」に変えた(2026-12-15)の確認
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,render,DEF,flip,endTurn,atkv,encMon};}');
// ターン終了でCPUの手番を動かさない(このテストではターンの切り替えだけ見る)
code=code.replace("if(w==='c'&&MODE==='cpu')ai('c');else save();","save();");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));const idle=async()=>{for(let i=0;i<300;i++)await sleep()};
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
let id=800;const card=(n,s,o)=>({id:id++,s,n,o});
const grave=k=>Array.from({length:k},()=>card(3,1,'p'));
async function setup(cur){D.handle('new',{});await idle();const S=D.S;S.over=false;S.turn=5;S.cur=cur;S.p.mon=[];S.c.mon=[];S.p.trap=[];S.c.trap=[];S.p.hand=[];S.c.hand=[];S.p.grave=grave(3);S.c.grave=[];return S}
(async()=>{
  T('効果文: 次の自分のターンの終了時まで',D.DEF(10).face.text.includes('次の自分のターンの終了時まで持続する')&&!D.DEF(10).face.text.includes('ずっと'));
  let S,m;
  const det=()=>{D.handle('info',{w:'p',z:'m',i:0});D.render();const h=els.board.innerHTML+els.detail.innerHTML;D.handle('vclose',{});return h};
  // 自分のターンに表にした: 相手の次のターンと、次の自分のターンの終了時まで上がったまま
  S=await setup('p');m={c:card(10,0,'p'),done:0,down:true,setTurn:3};S.p.mon=[m];
  await D.flip('p',m,null);await idle();
  T('自分のターンに表にした: すぐに墓地3枚分上がる',D.atkv(m)===13);
  S.p.grave.push(...grave(2));
  T('上がる量は表にした時の墓地の枚数のまま',D.atkv(m)===13);
  D.endTurn();await idle();
  T('そのターンの終了時はそのまま',D.atkv(m)===13&&S.cur==='c');
  T('詳細に「次のあなたのターンの終了時まで」と出る',det().includes('【反撃の構え】+3(次のあなたのターンの終了時まで)'));
  D.endTurn();await idle();
  T('相手のターンの終了時もそのまま',D.atkv(m)===13&&S.cur==='p');
  T('詳細に「このターンの終了時まで」と出る',det().includes('【反撃の構え】+3(このターンの終了時まで)'));
  D.endTurn();await idle();
  T('次の自分のターンの終了時に元に戻る',D.atkv(m)===10&&!m.cb);
  // 上昇の上限(2026-12-27)
  for(const [k,v] of [[5,15],[6,15],[12,15]]){
    S=await setup('p');m={c:card(10,0,'p'),done:0,down:true,setTurn:3};S.p.mon=[m];S.p.grave=grave(k);
    await D.flip('p',m,null);await idle();
    T(`墓地${k}枚: 攻撃力${v}(上限+5)`,D.atkv(m)===v);
  }
  // 相手のターンに(攻撃されて)表にした: 直後の自分のターンの終了時まで
  S=await setup('c');m={c:card(10,0,'p'),done:0,down:true,setTurn:3};S.p.mon=[m];
  await D.flip('p',m,null);await idle();
  T('相手のターンに表にした: すぐに上がる',D.atkv(m)===13);
  D.endTurn();await idle();
  T('そのターン(相手)の終了時はそのまま',D.atkv(m)===13);
  D.endTurn();await idle();
  T('直後の自分のターンの終了時に元に戻る',D.atkv(m)===10);
  // ほかの「ずっと」の変化は残る
  S=await setup('p');m={c:card(10,0,'p'),done:0,down:true,setTurn:3,pb:-2};S.p.mon=[m];
  await D.flip('p',m,null);await idle();D.endTurn();await idle();D.endTurn();await idle();D.endTurn();await idle();
  T('ほかの効果の「ずっと」の変化(-2)は残る',D.atkv(m)===8);
  // 対人戦で送る盤面にも入る
  S=await setup('p');m={c:card(10,0,'p'),done:0,down:true,setTurn:3};S.p.mon=[m];
  await D.flip('p',m,null);await idle();
  const e=D.encMon(m,true);
  T('対人戦の送信に上昇分と期限が入る',Array.isArray(e.v)&&e.v[0]===7&&e.v[1]===3);
  console.log(`${ok} ok ${ng} ng`);process.exit(ng?1:0);
})();
