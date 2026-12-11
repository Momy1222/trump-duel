# レポート用の集計。使い方: python3 tools/report/analyze.py <color|two37>  (リポジトリの一番上で実行。run-sims.sh の結果を読む)
import json,sys,math,numpy as np,gc
from collections import defaultdict,Counter
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from model import train,V,PER
from sklearn.metrics import roc_auc_score
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_predict
from scipy.stats import binom
d=sys.argv[1];O=f'out/report/{d}_';R={'deck':d}
KEYS=[1,2,3,4,5,6,7,8,9,10,11,12,13,99]
def load(f): return [json.loads(l) for l in open(f)]
def pr(x):
    x=np.asarray(x,float);n=len(x);p=x.mean() if n else float('nan')
    return dict(p=round(100*p,1),ci=round(196*math.sqrt(p*(1-p)/n),1) if n else None,n=n)
def A(a):  # 行動をdictに揃える(LITEはリスト)
    return a if isinstance(a,dict) else dict(w=a[0],k=a[1],n=a[2],t=a[3],par=a[4])
# ---------- 1. 技量・仕組み除去 ----------
sk={}
for k in ('eps1','eps50','eps25','eps10','nos','notrap','noface','nox'):
    G=load(O+k+'.jsonl');N=len(G);w=sum(g['A'] for g in G)/N
    n90=next((n for n in range(1,2001,2) if binom.sf(n//2,n,w)>=.9),None) if w>.5 else None
    sk[k]=dict(N=N,win=round(100*w,1),ci=round(196*math.sqrt(w*(1-w)/N),1),n90=n90,bad=sum(len(g['bad']) for g in G))
R['skill']=sk;print('skill',sk,flush=True)
# ---------- 2. 通常対戦(詳細ログ) ----------
def addv(G,m):
    X=np.array([s for g in G for s in g['snaps']],float);v=V(m,X);o=0
    for g in G:
        n=len(g['snaps']);g['v']=v[o:o+n];o+=n
MA,MB=load(O+'mirA.jsonl'),load(O+'mirB.jsonl')
mA,mB=train(MA),train(MB);addv(MA,mB);addv(MB,mA);G=MA+MB;N=len(G)
LT=load(O+'liteA.jsonl')+load(O+'liteB.jsonl')
ALL=G+LT;NA=len(ALL)
R['N']=dict(full=N,lite=len(LT),all=NA,bad=sum(len(g['bad']) for g in ALL),bad_ex=[b for g in ALL for b in g['bad']][:10])
yt=np.array([1 if g['win']=='p' else 0 for g in G for i in g['ts']]);pt=np.concatenate([g['v'][g['ts']] for g in G])
t=dict(auc=round(roc_auc_score(yt,pt),3))
dec9=[];dec8=[];cb=[];half=[];trail=[];curves=[];lastlp=[];lastwp=[]
for g in G:
    w=g['win'];S=[g['snaps'][i] for i in g['ts']];turn=[s[0] for s in S]
    wv=np.array([g['v'][i] if w=='p' else 1-g['v'][i] for i in g['ts']]+[1.0]);tt=turn+[g['turns']+1]
    for th,arr in ((0.9,dec9),(0.8,dec8)):
        ok=wv>=th;i=len(wv)-1
        while i>0 and ok[i-1]: i-=1
        arr.append((tt[i]-1)/g['turns'])
    cb.append(wv[:-1].min()<0.25)
    sg=1 if w=='p' else -1
    trail.append(min((s[2]-s[2+PER])*sg for s in S)<=-10)
    mid=[s for s in S if s[0]==max(2,round(g['turns']/2))]
    if mid and mid[0][2]!=mid[0][2+PER]: half.append((mid[0][2]>mid[0][2+PER])==(w=='p'))
    curves.append((np.array([(x-1)/g['turns'] for x in turn]),wv[:-1]))
    if g['end']=='lp':
        s=S[-1];lastlp.append(s[2+PER] if w=='p' else s[2]);lastwp.append(wv[-2])
tu=np.array([g['turns'] for g in ALL])
t.update(dec9=float(np.median(dec9)),dec8=float(np.median(dec8)),comeback=pr(cb),half=pr(half),trail10=pr(trail),
  deck=pr([g['end']=='deck' for g in ALL]),first=pr([g['win']==g['first'] for g in ALL]),
  turns_med=float(np.median(tu)),turns_mean=round(float(tu.mean()),2),turns_q=[float(np.percentile(tu,q)) for q in (10,25,75,90)],
  turns_hist={int(k):int(v) for k,v in zip(*np.unique(np.minimum(tu,30),return_counts=True))},
  loser_lp_med=float(np.median(lastlp)),loser_lp20=pr(np.array(lastlp)>=20),lastwp_lt50=pr(np.array(lastwp)<0.5))
xb=np.linspace(0,1,11);t['curve']=[]
for k in range(10):
    vals=np.concatenate([c[1][(c[0]>=xb[k])&(c[0]<xb[k+1])] for c in curves])
    t['curve'].append(dict(t=int(round(100*(xb[k]+xb[k+1])/2)),mean=round(100*float(vals.mean()),1),q25=round(100*float(np.percentile(vals,25)),1),q75=round(100*float(np.percentile(vals,75)),1)))
R['tension']=t;print('tension',{k:v for k,v in t.items() if k not in('curve','turns_hist')},flush=True)
# 先後×山の終わり方
R['first_by_end']={e:pr([g['win']==g['first'] for g in ALL if g['end']==e]) for e in ('lp','deck')}
# ---------- 3. 判断の密度 ----------
opts=[];dead=0;tot=0;acts=[];hand=[]
for g in G:
    top=Counter((a['t'],a['w']) for a in g['acts'] if a['par']<0 and a['k'] in 'mdstxaf')
    for (tn,w,k) in g['opts']:
        opts.append(k);tot+=1;n=top[(tn,w)];acts.append(n);dead+=n==0
    for i in g['ts']:
        s=g['snaps'][i];hand.append(s[3] if s[1]==1 else s[3+PER])
o=np.array(opts);h=np.array(hand)
R['density']=dict(opt_med=float(np.median(o)),opt_q=[float(np.percentile(o,10)),float(np.percentile(o,90))],le2=round(float(np.mean(o<=2)),3),dead=round(dead/tot,4),acts=round(float(np.mean(acts)),2),hand_med=float(np.median(h)))
print('density',R['density'],flush=True)
# ---------- 4. 運: 初手・色・スート ----------
def hv(c): return [c.get(str(k),0) for k in KEYS]
X=np.array([hv(g['open']['p'])+hv(g['open']['c'])+[1 if g['first']=='p' else 0] for g in ALL],float);y=np.array([1 if g['win']=='p' else 0 for g in ALL])
lr=LogisticRegression(max_iter=2000,C=1.0)
p_all=cross_val_predict(lr,X,y,cv=5,method='predict_proba')[:,1]
p_f=cross_val_predict(lr,X[:,-1:],y,cv=5,method='predict_proba')[:,1]
# 自分の初手だけで(先手後手込み)、手番側から見た予測の幅: 上位10%と下位10%の実際の勝率
q=np.quantile(p_all,[.1,.9]);luck=dict(auc_open=round(roc_auc_score(y,p_all),3),auc_first_only=round(roc_auc_score(y,p_f),3),
  low10=pr(y[p_all<=q[0]]),high10=pr(y[p_all>=q[1]]))
lr.fit(X,y);coef={str(k):round(float(lr.coef_[0][i]),3) for i,k in enumerate(KEYS)}
luck['coef_p']=coef
# 初手の枚数構成(数字の合計など)
def bucket(g,w):
    c=g['open'][w];return sum(int(k)*v for k,v in c.items() if k!='99')
# スート: pから見た相性の期待有利
def adv(g):
    a=np.array(g['su']['p'],float);b=np.array(g['su']['c'],float)
    s=0.0
    for i in range(4):
        for j in range(4):
            s+=a[i]*b[j]*((1 if (i+1)%4==j else 0)-(1 if (j+1)%4==i else 0))
    return s/(a.sum()*b.sum())
if d in('color','tstc'):
    blk=[g['su']['p'][0]>0 for g in ALL]
    luck['black']=pr([(g['win']=='p')==b for g,b in zip(ALL,blk)])  # 黒側の勝率
    luck['black_first']=pr([(g['win']=='p')==b for g,b in zip(ALL,blk) if (g['first']=='p')==b])
    luck['black_second']=pr([(g['win']=='p')==b for g,b in zip(ALL,blk) if (g['first']=='p')!=b])
else:
    ad=np.array([adv(g) for g in ALL]);qs=np.quantile(ad,[.25,.5,.75])
    luck['adv_q']=[round(float(x),4) for x in qs];luck['adv_sd']=round(float(ad.std()),4)
    luck['adv_low25']=pr(y[ad<=qs[0]]);luck['adv_high25']=pr(y[ad>=qs[2]])
    lr2=LogisticRegression(max_iter=1000).fit(np.c_[ad,X[:,-1]],y);luck['adv_coef']=round(float(lr2.coef_[0][0]),3)
    # 有利が1sd大きいと勝率がどれだけ動くか(先手後手は平均)
    base=lr2.intercept_[0]+lr2.coef_[0][1]*X[:,-1].mean();f=lambda z:1/(1+math.exp(-z))
    luck['adv_1sd_pt']=round(100*(f(base+lr2.coef_[0][0]*ad.std())-f(base)),2)
    # スート数の偏り(最多スートの枚数)
    mx=np.array([max(g['su']['p']) for g in ALL]);luck['maxsuit_q']=[int(x) for x in np.quantile(mx,[.1,.5,.9])]
R['luck']=luck;print('luck',luck,flush=True)
# ---------- 5. 決着の仕方・ダメージの出どころ ----------
def src(g,i):
    if i<0: return 'other'
    a=A(g['acts'][i]);n='J' if a['n']==99 else str(a['n'])
    return f"{a['k']}{n}"
dm=Counter();fin=Counter();burst_last=Counter();tot_dm=0;nb=0;nlp=0;lastturn_dm=[]
for g in ALL:
    for (w,x,i,tn) in g['dmg']:
        s=src(g,i);dm[s]+=x;tot_dm+=x
    if g['end']=='lp' and g['dmg']:
        nlp+=1;fin[src(g,g['dmg'][-1][2])]+=1
        lt=g['dmg'][-1][3];lw=g['dmg'][-1][0]
        x=sum(e[1] for e in g['dmg'] if e[3]==lt and e[0]==lw);lastturn_dm.append(x)
        if x>=20:
            nb+=1
            for e in g['dmg']:
                if e[3]==lt and e[0]==lw: burst_last[src(g,e[2])]+=e[1]
fmt=lambda C,T:{k:round(100*v/T,1) for k,v in C.most_common(18)}
lt=np.array(lastturn_dm)
R['finish']=dict(dmg_share=fmt(dm,tot_dm),final_blow=fmt(fin,nlp),burst20=pr(lt>=20),burst_src=fmt(burst_last,sum(burst_last.values())),lastturn_dmg_q=[float(np.percentile(lt,q)) for q in (25,50,75,90)])
print('finish',R['finish'],flush=True)
# ---------- 6. 使用率 ----------
use=defaultdict(Counter);trap_r=Counter();flip=defaultdict(Counter);exn=Counter();trig=Counter();heal=Counter()
for g in ALL:
    for a0 in g['acts']:
        a=A(a0)
        if a['par']<0 and a['k'] in 'mdst': use[a['n']][a['k']]+=1
        if a['k']=='r': trap_r[a['n']]+=1
        if a['k']=='f': flip[a['n']]['own' if a['par']<0 else 'def']+=1
        if a['k']=='x': exn[a['n']]+=1
    for t0 in g['trig']:
        trig[t0.lstrip('♠♥♣♦')]+=1
    for (w,v,i,tn) in g['heal']: heal[src(g,i)]+=1
# 引いたカードのうち使った割合(詳細ログのみ: seen)
seen=Counter();used=Counter()
for g in G:
    for w in ('p','c'):
        for k,v in g['seen'][w].items(): seen[int(k)]+=v
    for a in g['acts']:
        if a['par']<0 and a['k'] in 'mdst': used[a['n']]+=1
CP=lambda n:2 if n==99 else (4 if d!='two37' or n>10 else 6)
U={}
for n in KEYS:
    c=use[n];T=sum(c.values())
    U[n]=dict(total=T,per_game=round(T/NA,2),m=round(100*c['m']/T,1),d=round(100*c['d']/T,1),s=round(100*c['s']/T,1),t=round(100*c['t']/T,1),
      trap_act=round(100*trap_r[n]/c['t'],1) if c['t'] else None,flip_own=round(100*flip[n]['own']/c['d'],1) if c['d'] else None,flip_def=round(100*flip[n]['def']/c['d'],1) if c['d'] else None,
      ex_pg=round(exn[n]/NA,3),per_copy=round(T/(NA*CP(n)),2))
    print(n,U[n])
R['usage']=U;R['trig_pg']={k:round(v/NA,3) for k,v in trig.items()};R['heal_pg']={k:round(v/NA,3) for k,v in heal.most_common(8)}
print('trig',R['trig_pg'],'heal',R['heal_pg'],flush=True)
del LT,ALL;gc.collect()
# ---------- 7. 使い方の価値(探索) ----------
def hz(g,a,k=1):
    S=g['snaps'];me=1 if a['w']=='p' else 0
    nxt=[i for i in g['ts'] if i>a['s1'] and S[i][1]==me]
    return g['v'][nxt[k-1]] if len(nxt)>=k else (1.0 if g['win']=='p' else 0.0)
H=defaultdict(list);H2=defaultdict(list)
for f,m in ((O+'expA.jsonl',mB),(O+'expB.jsonl',mA)):
    E=load(f);addv(E,m)
    for g in E:
        for a in g['acts']:
            if a['x'] and a['s1']>=0 and a['k'] in 'mdst':
                sg=1 if a['w']=='p' else -1
                H[(a['n'],a['k'])].append(sg*(hz(g,a)-g['v'][a['s0']]))
                if a['k']=='d': H2[a['n']].append(sg*(hz(g,a,2)-g['v'][a['s0']]))
    del E;gc.collect()
VA={};many=0;judged=0
for n in KEYS:
    row={k:dict(n=len(H[(n,k)]),v=round(100*float(np.mean(H[(n,k)])),1),ci=round(196*float(np.std(H[(n,k)]))/math.sqrt(len(H[(n,k)])),1)) for k in 'mdst' if H[(n,k)]}
    ok=[k for k in row if row[k]['n']>=200];best=max((row[k]['v'] for k in ok),default=None)
    close=[k for k in ok if row[k]['v']>=best-3]
    if ok and n!=99: judged+=1;many+=len(close)>=2
    d2=dict(n=len(H2[n]),v=round(100*float(np.mean(H2[n])),1)) if H2[n] else None
    VA[n]=dict(row=row,close=close,d2=d2);print('val',n,row,close,d2)
R['value']=VA;R['variety']=dict(judged=judged,many=many);print('variety',many,'/',judged)
json.dump(R,open(O+'R.json','w'),ensure_ascii=False,default=float)
print('saved')
