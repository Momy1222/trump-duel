// v2.9 ルールの単体確認
const fs=require('fs');
let code=fs.readFileSync(process.argv[2],'utf8').split('<script>')[1].split('</script>')[0];
code='let AUTO=true;'+code.replace(/\}\s*$/,'window.__d={get S(){return S},ONS:Object.fromEntries(Object.values(CARDS).filter(d=>d.mon.on).map(d=>[d.key,d.mon.on])),handle,ai,canDirect,relOK,rel,doEx,exOpts,ssum,sweep,DFX:Object.fromEntries(Object.values(CARDS).filter(d=>d.face.dead).map(d=>[d.key,d.face.dead])),atkv,doAttack,doSummon,NEED,setV:v=>{VIEW=v},canAtk};}');
code=code.replace("if(w==='c')return Promise","if(w==='c'||AUTO)return Promise").replace("if(!SIM&&(o==='p'||MODE==='host')){const it=await pick(o,","if((o==='p'&&!AUTO)||MODE==='host'){const it=await pick(o,");
const el=()=>({innerHTML:'',scrollTop:0,scrollHeight:0,addEventListener(){}});
const els={board:el(),log:el(),new:el(),cards:el(),exs:el(),detail:el()};
global.document={getElementById:id=>els[id],addEventListener(){}};global.setTimeout=f=>setImmediate(f);global.matchMedia=()=>({matches:true});global.window={__CFG:{lv:0,deck:'color'}};
global.localStorage={getItem(){return null},setItem(){},removeItem(){}};
new Function(code)();const D=window.__d;
const sleep=()=>new Promise(r=>setImmediate(r));
let ok=0,ng=0;const T=(name,v)=>{console.log((v?'OK ':'NG ')+name);v?ok++:ng++};
(async()=>{
  D.handle('new',{});for(let i=0;i<200;i++)await sleep();
  const S=D.S;S.turn=5;S.cur='p';
  const card=(n,s,o)=>({id:900+n*4+s,s,n,o});
  const card2=(n,s,o)=>({id:900+n*4+s+(o==='c'?100:0),s,n,o});
  S.c.grave=[1,2,3,5,6,7,8].map((n,k)=>card2(n,k%4,'c'));S.p.grave=[card2(9,0,'p')];const b0=S.c.ban.length,h0=S.p.hand.length;
  await D.ONS[4]('p');for(let i=0;i<300;i++)await sleep();
  T('掃除屋: 相手の墓地から5枚除外',S.c.grave.length===2&&S.c.ban.length===b0+5);
  T('掃除屋: 自分の墓地から1枚手札へ',S.p.hand.length===h0+1&&S.p.grave.length===0);
  S.c.grave=[card2(4,1,'c'),card2(6,1,'c')];const b1=S.c.ban.length;await D.ONS[4]('p');for(let i=0;i<300;i++)await sleep();
  T('掃除屋: 2枚しかなければ2枚',S.c.grave.length===0&&S.c.ban.length===b1+2);
  console.log(ok,'ok',ng,'ng');
})();
