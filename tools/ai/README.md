# tools/ai — CPUの強さを測る・盤面評価を作る

CPUの段階(`AIC.lv`)は `index.html` の「CPUの先読み」の説明を参照。0 が最初のCPU、1・3・7 が画面の「弱い・普通・強い」(`CLS`)。

## 強さを比べる
```
A='{lv:7}' B='{lv:6}' SEED=1 node tools/ai/arena.js index.html 400 two37 [結果ファイル]   # 2山(スタンダード)。1山は color
R='rounds:[[4,5],[12,1]],trounds:[[8,1]]'; A="{lv:7,$R}" B="{lv:6,$R,pol:'B'}" node tools/ai/arena.js index.html 400 two37   # 先読みを軽くした設定で、罠を伏せないV6と
```
- A の勝率(win)と95%の幅(ci)を出す。2試合ずつ、同じ配布・同じ先攻で席だけを入れ替える。`SEED` を決めると同じ対戦を再現できる(開発に使った番号と、最終評価の番号は分ける)
- 伏せる方針(`pol`): `B` 罠を伏せない / `C` J・Kだけ伏せる / `D` 攻撃に反応する罠を積極的に伏せる(`type:'atk'` で一式)
- 一部の判断だけ比べる: `{lv:6,part:'A',old:{lv:6},nw:{lv:7}}`。A=罠を伏せる判断 / B=罠を発動する判断 / C=相手に伏せカードがある時の攻撃と除去
- 特殊なCPU(type): `notrap` 罠を使わない / `trap` 罠を積極的に使う / `nine` 9を優先 / `ex` EXを狙う / `spell` 魔法を優先 / `ban` Q召喚と罠ジョーカーを禁止。どれも `lv:0` に付ける
- 目安の速さ(1コア): V0〜V2 どうしは毎秒数百試合、先読みを軽くした V6・V7 は1試合1秒前後、普段の設定は2〜3秒。並べて動かす時はコア数まで
- 考える時間の上限(`ms`・`tms`)は、測定では外している(パソコンの速さで結果が変わらないように)
- 待ち時間がないので async/await を外して動かしている(結果は同じ)。`ASYNC=1` で元のまま動かせる

## 盤面評価(NET7)を作り直す
カードの効果を大きく変えたら、作り直して前の重みと比べる。V7 は次の手順を、対戦データを足しながら3回くり返して作った。
```
FEAT=/tmp/a.bin MIX=0.08 SEC=60 A='{lv:2}' B='{lv:2}' node tools/ai/arena.js index.html 999999 two37        # 速いCPUの対戦(下地)
R='{lv:7,rounds:[[2,3],[6,1]],trounds:[[4,1]]}'
FEAT=/tmp/b.bin MIX=0.04 SEC=2400 A="$R" B="$R" node tools/ai/arena.js index.html 999999 two37               # 普段のCPUを軽くした対戦。1山の分も足す
python3 tools/ai/train.py /tmp/n0.json 32 5 .004 - /tmp/a.bin
python3 tools/ai/train.py /tmp/n1.json 32 7 .0015 /tmp/n0.json /tmp/b.bin
A="{lv:7,net:'/tmp/n1.json'}" B='{lv:7}' node tools/ai/arena.js index.html 1000 two37                          # 勝ち越したら入れる
python3 tools/ai/train.py --put /tmp/n1.json index.html
```
