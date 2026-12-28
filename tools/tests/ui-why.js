// 自分のモンスターを押した時に「いま攻撃・表にできない理由」が出るか。裏側ボタンの文言。直接攻撃できない理由
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code=code.replace(/\}\s*$/,'window.__d={get S(){return S},handle,render,get ui(){return ui},setUi:v=>{ui=v}};}');
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;const sleep=()=>new Promise(r=>setImmediate(r));
let ok=0,ng=0;const T=(n,v)=>{console.log((v?'OK ':'NG ')+n);v?ok++:ng++};
const H=()=>els.board.innerHTML+els.detail.innerHTML;  // カードの詳細は盤面の外のパネルに出る
(async()=>{
  D.handle('new',{});for(let i=0;i<300;i++)await sleep();
  for(let i=0;i<20000&&D.S.cur!=='p';i++)await sleep();
  const S=D.S;S.turn=Math.max(S.turn,3);S.summoned=false;S.noAtk.p=0;
  const card=(n,s)=>({id:800+n*4+s,s,n,o:'p'});
  // 裏側ボタンの文言
  const h5=card(5,2);S.p.hand.push(h5);D.handle('hand',{id:h5.id});D.render();
  T('裏側ボタンは「表にすると発動:」',H().includes('表にすると発動:')&&!H().includes('次のターン以降に表にすると'));
  D.handle('cancel',{});
  // 裏側で出したターン
  const dn={c:card(6,0),done:0,down:true,setTurn:S.turn},at={c:card(7,0),done:1},fr={c:card(8,0),done:0};
  S.p.mon=[dn,at,fr];S.c.mon=[{c:{id:990,s:1,n:3,o:'c'},done:0}];D.render();
  D.handle('info',{w:'p',z:'m',i:0});D.render();
  T('出したターンの裏側: 次のターンから表にできると出る',H().includes('次の自分のターンから表にできます'));
  D.handle('vclose',{});
  dn.setTurn=S.turn-2;D.render();
  T('次のターン以降の裏側は表にするボタン',H().includes('を表にする'));
  // 攻撃済み
  D.handle('info',{w:'p',z:'m',i:1});D.render();
  T('攻撃済み: 理由が出る',H().includes('このターンはもう攻撃しました'));
  D.handle('vclose',{});
  // 攻撃できるモンスターを押すと攻撃選択になり、注意書きは出ない
  D.handle('my',{i:2});D.render();
  T('攻撃できるモンスターは攻撃先の選択へ',D.ui.m==='atk'&&!H().includes('class="hint warn why"'));
  D.handle('cancel',{});
  // 封鎖結界など
  S.noAtk.p=S.turn;D.handle('info',{w:'p',z:'m',i:2});D.render();
  T('効果で攻撃できない: 理由が出る',H().includes('相手のカードの効果で'));
  D.handle('vclose',{});S.noAtk.p=0;
  // 相手のターンには出さない
  S.cur='c';D.handle('info',{w:'p',z:'m',i:1});D.render();
  T('相手のターンは理由を出さない',!H().includes('class="hint warn why"'));
  D.handle('vclose',{});S.cur='p';
  // 特殊召喚したターン・相手の場が空
  fr.ss=S.turn;S.c.mon=[];D.setUi({m:'atk',atk:fr});D.render();
  T('特殊召喚したターンで相手の場が空: 直接攻撃できない理由',H().includes('特殊召喚したターンは相手に直接攻撃できません'));
  // カードに短い理由を付けて暗くする
  const C=n=>new RegExp(`<div class="card([^"]*)" data-cid="${800+n*4}"[^>]*>[^]*?(?=<div class="card|<div class="slot|$)`).exec(els.board.innerHTML)||['',''];
  const dim=(n,t)=>/ dn/.test(C(n)[1])&&C(n)[0].includes(t);
  D.setUi({m:'idle'});D.render();
  T('特殊召喚直後で相手の場が空: 暗くして理由の札',dim(8,'特殊召喚直後<br>直接攻撃不可'));
  D.handle('info',{w:'p',z:'m',i:2});D.render();T('押すと詳しい理由が出る',H().includes('相手の場は空ですが、特殊召喚したターンは'));D.handle('vclose',{});
  T('攻撃済みも暗くして札',dim(7,'攻撃済み'));
  dn.setTurn=S.turn;D.render();T('出したターンの裏側も暗くして札',dim(6,'次のターンに<br>表にできる'));dn.setTurn=S.turn-2;
  fr.ss=0;fr.noDir=S.turn;D.render();T('コントロールが移った直後の札',dim(8,'移動した直後<br>直接攻撃不可'));fr.noDir=0;
  fr.ss=S.turn;S.c.mon=[{c:{id:990,s:1,n:3,o:'c'},done:0}];D.render();T('相手にモンスターがいれば、特殊召喚直後でも暗くしない',!/ dn/.test(C(8)[1])&&/ can/.test(C(8)[1])&&!C(8)[0].includes('直接攻撃不可'));
  S.noAtk.p=S.turn;D.render();T('効果で攻撃できない時の札',dim(8,'効果で<br>攻撃不可'));S.noAtk.p=0;
  S.c.mon=[];S.cur='c';D.render();T('相手のターンは暗くしない',!/ dn/.test(C(8)[1]));S.cur='p';D.setUi({m:'atk',atk:fr});
  fr.ss=0;D.render();
  T('普段は直接攻撃の案内',H().includes('相手の名札を選ぶと直接攻撃'));
  console.log(ok,'ok',ng,'ng');process.exit(0);
})();
