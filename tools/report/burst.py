# レポート用の集計。使い方: python3 tools/report/burst.py <color|two37>  (リポジトリの一番上で実行。run-sims.sh の結果を読む)
import json,sys,numpy as np
from collections import Counter,defaultdict
d=sys.argv[1];O=f'out/report/{d}_'
def A(a): return a if isinstance(a,dict) else dict(w=a[0],k=a[1],n=a[2],t=a[3],par=a[4])
def lab(a): return a['k']+('J' if a['n']==99 else str(a['n']))
def fs(ls):
    s=set(ls)
    if any(k[0]=='x' for k in s): s.add('x')
    return s
R={}
flags=['s9','m13','m12','s13','s2','x','s6','s11','m11','s1']
fin_b=Counter();fin_nb=Counter();base=Counter();nfb=0;nfnb=0;nbase=0;combo=Counter()
big=Counter();nbig=0;bigsrc=Counter()
exsame=Counter();exatk=0
for f in ('mirA','mirB','liteA','liteB'):
    for l in open(O+f+'.jsonl'):
        g=json.loads(l)
        acts=[A(a) for a in g['acts']]
        # ターンごとの与ダメージ(攻撃側=ダメージを受けた側の相手)
        per=defaultdict(int)
        for (w,x,i,tn) in g['dmg']: per[(tn,'c' if w=='p' else 'p')]+=x
        top=defaultdict(list)
        for a in acts:
            if a['par']<0: top[(a['t'],a['w'])].append(lab(a))
        for key,x in per.items():
            if x>=20:
                nbig+=1
                s=fs(top.get(key,[]))
                for fl in flags: big[fl]+=fl in s
        if g['end']=='lp' and g['dmg']:
            lt=g['dmg'][-1][3];ww=g['win'];s=fs(top.get((lt,ww),[]))
            x=per[(lt,ww)]
            if x>=20:
                nfb+=1
                for fl in flags: fin_b[fl]+=fl in s
                combo[tuple(sorted(k for k in s if k[0] in 'msx'))]+=1
            else:
                nfnb+=1
                for fl in flags: fin_nb[fl]+=fl in s
        # 勝者の最終ターン以外のターン(基準)
        for (tn,w),ls in top.items():
            if w==g['win'] and not (g['end']=='lp' and g['dmg'] and tn==g['dmg'][-1][3]):
                nbase+=1;s=fs(ls)
                for fl in flags: base[fl]+=fl in s
        # 詳細ログ: EXを作ったターンにそのEXが攻撃した割合
        if isinstance(g['acts'][0] if g['acts'] else None,dict):
            made=set((a['t'],a['w'],a['n']) for a in acts if a['k']=='x')
            for a in g['acts']:
                if a['k']=='a' and a.get('ex'):
                    exatk+=1;exsame['same' if (a['t'],a['w'],a['n']) in made else 'later']+=1
pc=lambda C,N:{k:round(100*C[k]/N,1) for k in flags}
R=dict(n_burst_final=nfb,n_other_final=nfnb,n_base=nbase,burst_final=pc(fin_b,nfb),other_final=pc(fin_nb,nfnb),base=pc(base,nbase),
  big_turns=nbig,big=pc(big,nbig),combo=[(list(k),round(100*v/nfb,1)) for k,v in combo.most_common(12)],ex_attack_same_turn=round(100*exsame['same']/max(1,exatk),1),ex_attacks=exatk)
print(json.dumps(R,ensure_ascii=False))
json.dump(R,open(O+'burst.json','w'),ensure_ascii=False)
