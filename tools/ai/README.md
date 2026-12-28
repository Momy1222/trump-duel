# tools/ai — CPUの強さを測る・盤面評価を作る

CPUの段階(`AIC.lv`)は `index.html` の「CPUの先読み」の説明を参照。0 が以前のCPU、6 が普段のCPU。

## 強さを比べる
```
A='{lv:6}' B='{lv:0}' node tools/ai/arena.js index.html 400 color      # 1山
A='{lv:6}' B='{lv:0,type:"notrap"}' node tools/ai/arena.js index.html 400 two37   # 2山・罠を使わないCPU
```
- A の勝率(win)と95%の幅(ci)を出す。先手側・後手側は1試合ごとに入れ替わる
- 特殊なCPU(type): `notrap` 罠を使わない / `trap` 罠を積極的に使う / `nine` 9を優先 / `ex` EXを狙う / `spell` 魔法を優先 / `ban` Q召喚と罠ジョーカーを禁止。どれも `lv:0` に付ける。V6 に罠を伏せさせない時は `{lv:6,noSet:1}`
- 目安の速さ(1コア): V0〜V2 どうしは毎秒数百試合、V6 どうしは1試合1秒前後。並べて動かす時はコア数まで
- 考える時間の上限(`ms`・`tms`)は、測定では外している(パソコンの速さで結果が変わらないように)

## 盤面評価(EVW)を作り直す
カードの効果を大きく変えたら、作り直して前の重みと比べる。
```
FEAT=/tmp/a.bin MIX=0.12 A='{lv:2}' B='{lv:2}' node tools/ai/arena.js index.html 9000 color
R='{lv:6,rounds:[[4,5],[12,1]],trounds:[[8,1]]}'
FEAT=/tmp/b.bin MIX=0.06 SEC=540 A="$R" B="$R" node tools/ai/arena.js index.html 99999 color
python3 tools/ai/train.py /tmp/new.txt /tmp/a.bin:0.25 /tmp/b.bin       # two37 の分も同じように足す
A="{lv:6,ev:'/tmp/new.txt'}" B='{lv:6}' node tools/ai/arena.js index.html 600 color   # 勝ち越したら EVW に貼る
```
