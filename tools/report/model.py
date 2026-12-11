# 局面→勝率モデル(対称化+交差適合)。使い方: python3 model.py a1.jsonl a2.jsonl out.pkl
import json, sys, pickle, numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import log_loss, roc_auc_score

PER = 13  # 1人あたり特徴数
def load(path):
    return [json.loads(l) for l in open(path)]

def mirror(X):
    X = np.asarray(X, float)
    M = X.copy()
    M[:, 1] = 1 - X[:, 1]
    M[:, 2:2+PER] = X[:, 2+PER:2+2*PER]
    M[:, 2+PER:2+2*PER] = X[:, 2:2+PER]
    return M

def feats(X):
    X = np.asarray(X, float)
    p, c = X[:, 2:2+PER], X[:, 2+PER:]
    return np.hstack([X[:, :2], p, c, p - c])

def train(games):
    X, y = [], []
    for g in games:
        lab = 1 if g['win'] == 'p' else 0
        for s in g['snaps']:
            X.append(s); y.append(lab)
    X = np.array(X, float); y = np.array(y)
    Xa = np.vstack([X, mirror(X)]); ya = np.concatenate([y, 1 - y])
    m = HistGradientBoostingClassifier(max_iter=300, learning_rate=0.08, max_leaf_nodes=31, l2_regularization=1.0)
    m.fit(feats(Xa), ya)
    return m

def V(m, X):
    X = np.asarray(X, float)
    a = m.predict_proba(feats(X))[:, 1]
    b = m.predict_proba(feats(mirror(X)))[:, 1]
    return (a + 1 - b) / 2

if __name__ == '__main__':
    A, B = load(sys.argv[1]), load(sys.argv[2])
    mA, mB = train(A), train(B)
    # 交差評価: Aで学習→Bで評価、逆も
    rep = {}
    for name, m, G in [('A->B', mA, B), ('B->A', mB, A)]:
        X = [s for g in G for s in g['snaps']]
        y = [1 if g['win'] == 'p' else 0 for g in G for s in g['snaps']]
        p = V(m, X)
        # ターン開始時点だけでも評価
        Xt = [g['snaps'][i] for g in G for i in g['ts']]
        yt = [1 if g['win'] == 'p' else 0 for g in G for i in g['ts']]
        pt = V(m, Xt)
        bins = np.linspace(0, 1, 11); idx = np.digitize(p, bins) - 1
        cal = [(round(float(p[idx == k].mean()), 3), round(float(np.array(y)[idx == k].mean()), 3), int((idx == k).sum())) for k in range(10) if (idx == k).sum()]
        rep[name] = dict(logloss=log_loss(y, p), auc=roc_auc_score(y, p), base=log_loss(y, np.full(len(y), np.mean(y))),
                         auc_turnstart=roc_auc_score(yt, pt), cal=cal)
    print(json.dumps(rep, ensure_ascii=False, indent=1))
    pickle.dump({'A': mA, 'B': mB}, open(sys.argv[3], 'wb'))
