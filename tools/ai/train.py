#!/usr/bin/env python3
"""盤面評価(index.html の EVW)の重みを作る。numpy だけで動く。
使い方: python3 tools/ai/train.py 出力ファイル 局面ファイル...   (局面ファイルは arena.js の FEAT= で書き出す)
  ファイル名の後ろに :0.25 のように付けると、そのファイルの重みを下げられる(弱いCPUの対戦を混ぜる時など)
出てきた {b:..., me:..., op:...} を、そのまま index.html の EVW に貼る"""
import sys
import numpy as np

F, EPOCHS, BS = 152, 6, 1024
PARTS = (('s', 0, 20), ('fd', 20, 14), ('up', 34, 14), ('hand', 48, 14), ('trap', 62, 14))


def load(path):
    raw = open(path, 'rb').read()
    b = np.frombuffer(raw, np.uint8)
    pos, cnt, y, i = [], [], [], 0
    while i < len(raw):
        k = raw[i + 1]
        y.append(raw[i]); pos.append(i + 2); cnt.append(k)
        i += 2 + k * 5
    x = np.zeros((len(y), F), np.float32)
    row = np.repeat(np.arange(len(y)), cnt)
    off = np.concatenate([np.arange(k) for k in cnt]) * 5 + np.repeat(pos, cnt)
    x[row, b[off]] = np.stack([b[off + j] for j in (1, 2, 3, 4)], 1).copy().view(np.float32)[:, 0]
    return x, np.array(y, np.float32)


def main():
    out, tr, te = sys.argv[1], [], []
    for a in sys.argv[2:]:
        path, _, w = a.partition(':')
        x, y = load(path)
        n = int(len(y) * .9)  # 後ろの1割は確かめ用
        tr.append((x[:n], y[:n], np.full(n, float(w or 1), np.float32)))
        if not w:
            te.append((x[n:], y[n:]))
    x, y, wt = (np.concatenate(v) for v in zip(*tr))
    xt, yt = (np.concatenate(v) for v in zip(*(te or [t[:2] for t in tr])))
    rng, L, c = np.random.default_rng(0), np.zeros(F, np.float32), 0.
    m, v, mc, vc, t = np.zeros(F), np.zeros(F), 0., 0., 0
    for e in range(EPOCHS):
        lr, idx = .004 * .5 * (1 + np.cos(np.pi * e / EPOCHS)) + 1e-5, rng.permutation(len(y))
        for s in range(0, len(y), BS):
            ix = idx[s:s + BS]
            g = (1 / (1 + np.exp(-(x[ix] @ L + c))) - y[ix]) * wt[ix] / len(ix)
            gl, gc = x[ix].T @ g + 2e-6 * L, g.sum()
            t += 1
            m, v, mc, vc = .9 * m + .1 * gl, .999 * v + .001 * gl ** 2, .9 * mc + .1 * gc, .999 * vc + .001 * gc ** 2
            f1, f2 = 1 - .9 ** t, 1 - .999 ** t
            L -= (lr * m / f1 / (np.sqrt(v / f2) + 1e-8)).astype(np.float32)
            c -= lr * mc / f1 / (np.sqrt(vc / f2) + 1e-8)
        z = xt @ L + c
        print(f'{e + 1}回目: 確かめ用の損失 {np.mean(np.logaddexp(0, z) - yt * z):.4f}、勝者の的中率 {np.mean((z > 0) == (yt > .5)):.3f}')
    side = lambda a: ',\n'.join(f'    {k}:[' + ','.join(f'{q:.2f}' for q in L[a + o:a + o + n]) + ']' for k, o, n in PARTS)
    open(out, 'w').write('{b:%.2f,\n  me:{\n%s},\n  op:{\n%s}}\n' % (c, side(0), side(76)))


main()
