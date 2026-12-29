# tools — 検証の道具

すべて Node.js だけで動く(`fx-check.js`・`fx-scenes.js`・`ui-check.js` は Playwright も使う。レポート集計だけ Python + numpy / scikit-learn / scipy)。リポジトリの一番上から実行する。

| やりたいこと | コマンド | 目安 |
|---|---|---|
| 変更のたびの確認(必須) | `bash tools/run-tests.sh` | 1分以内 |
| ルールを変えない作り替えの確認 | `git show HEAD:index.html > /tmp/before.html && bash tools/compare.sh /tmp/before.html` | 15秒前後 |
| 見た目だけの変更の確認(画面の一致を見ない) | `UI=1 bash tools/compare.sh /tmp/before.html` | 15秒前後 |
| 演出の確認(要Playwright) | `NODE_PATH=$(npm root -g) node tools/fx-check.js index.html 2 4` | 1分前後 |
| 固有演出の確認(要Playwright。全カードの魔法・罠・破壊時効果などを、速さ・スキップ・連打・回転など8通りで) | `NODE_PATH=$(npm root -g) node tools/fx-scenes.js index.html '^魔法'`(`'^罠'` `'^裏側'` `'^(EX\|交換\|生贄)'` `'^(神\|召雷)'` も) | 各1〜2分 |
| 画面の確認(要Playwright。練習9場面・選択・攻撃・はみ出しを4つの画面幅で) | `NODE_PATH=$(npm root -g) node tools/ui-check.js` | 1分弱 |
| CPU同士をたくさん対戦させる | `mkdir -p out && CFGJ='{"deck":"color"}' CHECK=54 LITE=1 node tools/sim.js index.html 3000 out/sim.jsonl` | 3000試合で数十秒 |
| CPUの強さを比べる・盤面評価を作り直す | `A='{lv:7}' B='{lv:6}' node tools/ai/arena.js index.html 400 color`(詳しくは `tools/ai/README.md`) | V7 どうしは1試合2〜3秒 |
| バランスのレポート用データ | `bash tools/report/run-sims.sh index.html color A`(B も、two37 も)→ `python3 tools/report/analyze.py color` → `python3 tools/report/burst.py color` | 数時間(試しは `QUICK=1`) |

- 山札: `two37` = スタンダード(2山、74枚。初期設定)、`color` = クラシック(1山、54枚)。`CHECK` にはその枚数を入れる(カードの増減・重複を毎試合チェック)
- 結果は `out/` に出る(コミットしない)

## 中身
- `run-tests.sh` — 下の tests をすべて実行し、さらにCPU同士を 1山・2山 各300試合(速い V2 のCPU)、普段の V7 どうしを各6試合対戦させて異常(カード枚数のずれ・止まり)がないか見る。失敗があれば終了コード1
- `tests/` — ルールと画面の個別テスト。`node tools/tests/○○.js index.html` で単体でも動く
  - `rules.js` v2.9 のルール(Kの直接攻撃・生贄の制限・Qの裏側など)
  - `default-deck.js` 山札のルールの初期設定(2山)と、保存した設定の維持
  - `sweeper.js` 4の掃除屋 / `ui-sweeper.js` その画面操作
  - `ui-attack.js` 生贄選択とKの攻撃ボタン
  - `trap-ask.js` 罠の確認の設定(毎回/使える時だけ/確認しない)
  - `ui-affinity.js` 攻撃先の有利/不利の印と、ログの上の相性の輪
  - `ui-why.js` 攻撃・表にできない理由の注意書きと、裏側ボタンの文言
  - `ui-fx.js` 攻撃の予測・使い方の決定・EXの確認の操作、演出の速さ、予測と対人戦の記録に見えないカードが出ないか
  - `ui-cast.js` 全カードの魔法・罠・破壊時効果に固有演出があるか、名前の書き間違いがないか、効果音の設定
  - `ui-ex.js` 全EXに能力・役名・攻撃力が出るか、攻撃の結果の文(予測どおり/無効/反射)、手札の並べ方、見えない情報が出ないか
  - `ui-guide.js` 予測と履歴の計算の根拠、仮選択の保持、ガイドのON/OFF、EXの短い説明、練習9場面、履歴に見えない情報が出ないか
  - `ui-confirm.js` 効果で選んだ後の確認(これにする/選び直す)
  - `multi-pick.js` 複数の対象をまとめて選ぶ画面。聞かれる回数、上限と下限、処理の途中で候補が変わった時、対人戦のゲストの選択とおかしな返事
  - `swap29.js` 2と9の効果の入れ替え、7の召喚効果
  - `trap-revise.js` 罠の改訂(4・10・Qの通常効果、3・4・7・8・9の破壊時効果と共通ルール)
  - `counter10.js` 10の裏側【反撃の構え】の上昇が「次の自分のターンの終了時まで」で戻るか、上限+5
  - `face-revise.js` 4・7の裏側効果(自分で表/攻撃されて表/裏側のまま効果破壊)と、2026-12-27の表示の不具合4件
  - `spell-revise.js` 魔法効果8種の改訂(2・3・4・5・10・J・Q・K)。通常時と逆境時の違い
  - `negate.js` 召喚の「無効」と「除去」の違い
  - `verdict.js` Kの罠【王の裁き】。反転召喚と罠の発動の無効、無効のし返し、CPUの使いどころ
  - `effects-1228.js` カード効果・EX召喚の改訂(2026-12-28)。EX共通ルール、A・2・3・5〜9・J・Q・K、鉄壁2体のロック
  - `ex-ult.js` 絵札EXの必殺技(神の鉄槌・召雷結界・神炎砲)と【速攻】。条件・攻撃力・戻る時・CPUの使いどころ・演出に渡す記録
  - `puppet.js` Jの【傀儡支配】の完全支配。操作権の移動(CPU戦の両側・対人戦の両側)、見える範囲、罠と効果の選択、EX7の選択肢が届くか
  - `random-match.js` ランダムマッチ(待つ間のCPU戦・見つかった表示・対人戦への切り替え)とレート。偽のPeerJSで2人分を動かす
  - `new-card.js` `CARDS` に1件足すだけで新カードが全モードで動くか(拡張性の確認)
  - `cpu-think.js` CPUの判断。見えないカード(相手の手札・裏側・伏せカード、山札の順番)を入れ替えても同じ手を選ぶか、Q召喚・罠ジョーカー・伏せカードの警戒の条件
- `fake-peer.js` — 対人戦のテスト用の偽PeerJS(`random-match.js` と `puppet.js` が使う)
- `compare.sh` / `compare-games.js` — 同じ乱数でCPU同士を対戦させ、変更前後で「ログ全行・盤面表示・最終状態」が一致するか比べる(CPUは V0 に固定)。`EPS=0.3` のときはCPUがでたらめな手を混ぜるので、普段使われない効果も通る
- `auto.js` — CPU同士で対戦させるための差し替え(`compare-games.js` と `fx-check.js` が使う)
- `fx-check.js` — 本物のブラウザで、演出あり・なしの試合結果が一致するか、止まり・演出の消し残りがないかを見る。引数は 試合数・並列数
- `ui-check.js` — 本物のブラウザで、金色の枠だけを押して練習を最後まで進め、選択・攻撃の連打や画面のはみ出し、手札の見切れ、矢印が他のカードの上を通らないかも見る
- `sim.js` — CPU同士の対戦シミュレーター。1試合1行のJSON(勝者・先攻・ターン数・行動など)を書き出す。主な環境変数: `CFGJ`(山札)、`CHECK`(枚数チェック)、`LITE`(記録を軽く)、`SWAP`(先後入れ替え)、`POLP`/`POLC`(各CPUの設定上書き)、`EXPLORE`(ランダムな召喚を混ぜる)、`LV`(CPUの段階。省略時は速い V2。普段のCPUは6だが1試合に約1秒かかる)
- `ai/` — CPUの強さ比べ(`arena.js`)と盤面評価の作り直し(`train.py`)
- `report/` — テストプレイレポート用。`run-sims.sh` で条件違いの対戦を回し、`analyze.py`(技量差・カードの価値・勝率の推移など)と `burst.py`(大ダメージの原因)で集計する
