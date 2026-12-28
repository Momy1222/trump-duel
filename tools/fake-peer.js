// 対人戦のテスト用: 偽のPeerJSで、2人分のゲームを同じプロセスで動かす(random-match.js / puppet.js が使う)
// 使い方: const {reg,player}=require('../fake-peer.js')(ゲームのコード, 時間を何分の1に縮めるか)
const vm=require('vm');
module.exports=(code,SC)=>{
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
return {reg,player};
};
