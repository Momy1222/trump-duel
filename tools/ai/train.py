#!/usr/bin/env python3
"""盤面評価の重み(index.html の NET7)を作る。numpy だけで動く。
使い方: python3 tools/ai/train.py 出力.json 中間の数 回数 学習率 初期値.json(なければ -) 局面ファイル[:重み]...
  局面ファイルは arena.js の FEAT= で書き出す。後ろの8%は確かめ用に使う(:0.25 のように重みを付けたファイルは確かめに使わない)
index.html へ入れる: python3 tools/ai/train.py --put 出力.json index.html"""
import sys, json, os, re, base64, struct
import numpy as np
F=174; K=64
def load(path,skip=1):
    c=path+'.npz'
    if os.path.exists(c) and os.path.getmtime(c)>os.path.getmtime(path):
        z=np.load(c);return z['i'],z['v'],z['y']
    raw=open(path,'rb').read();b=np.frombuffer(raw,np.uint8);pos=[];cnt=[];y=[];i=0;n=len(raw)
    while i<n:
        k=raw[i+1]
        if i+2+k*5>n:break
        y.append(raw[i]);pos.append(i+2);cnt.append(k);i+=2+k*5
    cnt=np.array(cnt);pos=np.array(pos);N=len(y);I=np.full((N,K),F,np.uint8);V=np.zeros((N,K),np.float32)
    row=np.repeat(np.arange(N),cnt);col=np.arange(cnt.sum())-np.repeat(np.cumsum(cnt)-cnt,cnt);off=np.repeat(pos,cnt)+col*5
    ok=col<K;row,col,off=row[ok],col[ok],off[ok]
    I[row,col]=b[off];V[row,col]=np.stack([b[off+j] for j in (1,2,3,4)],1).copy().view(np.float32)[:,0]
    y=np.array(y,np.uint8);np.savez(c,i=I,v=V,y=y);return I,V,y
def put(wj,html):
    j=json.load(open(wj));v=[j['b']]+j['L']+j['a']+j['o']+j['W'];sc=1000
    d=base64.b64encode(b''.join(struct.pack('<h',round(x*sc)) for x in v)).decode();s=open(html).read()
    s,n=re.subn(r"const NET7=\{.*?\};",lambda m:"const NET7={H:%d,s:%d,d:'%s'};"%(j['H'],sc,d),s);assert n==1;open(html,'w').write(s)
def main():
    if sys.argv[1]=='--put':return put(*sys.argv[2:4])
    out,H,EP,LR,init=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),float(sys.argv[4]),sys.argv[5]
    tr=[];te=[]
    for a in sys.argv[6:]:
        p,_,w=a.partition(':');I,V,y=load(p);n=int(len(y)*.92);w=float(w or 1)
        tr.append((I[:n],V[:n],y[:n],np.full(n,w,np.float32)))
        if w>=1:te.append((p,I[n:],V[n:],y[n:]))
    I,V,y,wt=(np.concatenate(z) for z in zip(*tr));y=y.astype(np.float32);rng=np.random.default_rng(0)
    dense=lambda i,v:(lambda X:(X.__setitem__((np.arange(len(i))[:,None],i),v),X[:,:F])[1])(np.zeros((len(i),F+1),np.float32))
    if init!='-':
        j=json.load(open(init));L=np.array(j['L'],np.float32);b=np.float32(j['b']);W=np.array(j['W'],np.float32).reshape(F,H);a=np.array(j['a'],np.float32);o=np.array(j['o'],np.float32)
    else:
        L=np.zeros(F,np.float32);b=np.float32(0);W=rng.normal(0,.15,(F,H)).astype(np.float32);a=np.full(H,.05,np.float32);o=rng.normal(0,.1,H).astype(np.float32)
    ps=[L,np.array([b],np.float32),W,a,o];m=[np.zeros_like(p) for p in ps];v=[np.zeros_like(p) for p in ps];t=0;BS=2048;N=len(y);tot=EP*(N//BS+1)
    def ev():
        r=[]
        for p,i,vv,yy in te:
            z=[]
            for s in range(0,len(yy),20000):
                X=dense(i[s:s+20000],vv[s:s+20000]);h=np.maximum(X@ps[2]+ps[3],0);z.append(X@ps[0]+ps[1][0]+h@ps[4])
            z=np.concatenate(z);r.append(f'{p}:{np.mean(np.logaddexp(0,z)-yy*z):.4f}/{np.mean((z>0)==(yy>.5)):.4f}')
        return ' '.join(r)
    print('N',N,'初め',ev(),flush=True)
    for e in range(EP):
        idx=rng.permutation(N)
        for s in range(0,N,BS):
            ix=idx[s:s+BS];X=dense(I[ix],V[ix]);h0=X@ps[2]+ps[3];h=np.maximum(h0,0);z=X@ps[0]+ps[1][0]+h@ps[4]
            g=((1/(1+np.exp(-z))-y[ix])*wt[ix]/len(ix)).astype(np.float32);gh=(g[:,None]*ps[4])*(h0>0)
            gs=[X.T@g+2e-6*ps[0],np.array([g.sum()],np.float32),X.T@gh+3e-6*ps[2],gh.sum(0),h.T@g+3e-6*ps[4]]
            t+=1;lr=LR*(.5*(1+np.cos(np.pi*t/tot))+.02)
            for k,p in enumerate(ps):
                m[k]=.9*m[k]+.1*gs[k];v[k]=.999*v[k]+.001*gs[k]**2;p-=(lr*(m[k]/(1-.9**t))/(np.sqrt(v[k]/(1-.999**t))+1e-8)).astype(np.float32)
        print(e+1,ev(),flush=True)
    f=lambda x:[round(float(q),3) for q in np.ravel(x)]
    json.dump({'H':H,'b':f(ps[1])[0],'L':f(ps[0]),'a':f(ps[3]),'o':f(ps[4]),'W':f(ps[2])},open(out,'w'))
main()
