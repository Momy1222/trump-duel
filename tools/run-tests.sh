#!/usr/bin/env bash
# 全テストを実行する。1つでも失敗したら終了コード1。
# 使い方(リポジトリのどこからでも): bash tools/run-tests.sh [対象のhtml(省略時 index.html)]
# SIM_GAMES=1000 のように付けると、シミュレーターの試合数を増やせる(省略時 300 試合 × 2山)
set -u
cd "$(dirname "$0")/.."
HTML=${1:-index.html}
fail=0

echo "== ルール・画面のテスト"
for t in tools/tests/*.js; do
  out=$(node "$t" "$HTML" 2>&1); last=$(printf '%s\n' "$out" | tail -1)
  if printf '%s\n' "$last" | grep -q ' 0 ng$'; then
    echo "OK  $t ($last)"
  else
    echo "NG  $t"; printf '%s\n' "$out" | grep -v '^OK ' | tail -20; fail=1
  fi
done

echo "== シミュレーター(CPU同士の対戦で、カード枚数のずれ・止まりがないか)"
for d in color:54 two37:74; do
  deck=${d%%:*}; n=${d##*:}; tmp=$(mktemp)
  if ! CFGJ="{\"deck\":\"$deck\"}" CHECK=$n LITE=1 EXPLORE=0.3 node tools/sim.js "$HTML" "${SIM_GAMES:-300}" "$tmp" 2>/dev/null; then
    echo "NG  $deck: 途中でエラーまたは停止"; fail=1; continue
  fi
  r=$(node -e "const L=require('fs').readFileSync('$tmp','utf8').trim().split('\n').map(JSON.parse);console.log(L.filter(g=>g.bad&&g.bad.length).length+' '+L.length)")
  bad=${r% *}; all=${r#* }
  if [ "$bad" = 0 ]; then echo "OK  $deck: ${all}試合、異常0"; else echo "NG  $deck: ${all}試合中 ${bad}試合で異常"; fail=1; fi
  rm -f "$tmp"
done

echo "== CPUの先読み(「強い」=V7、「普通」=V3 どうしの対戦で、同じことを確認)"
for d in color:54:7 two37:74:7 color:54:3 two37:74:3; do
  IFS=: read -r deck n lv <<< "$d"; tmp=$(mktemp)
  if ! CFGJ="{\"deck\":\"$deck\"}" CHECK=$n LITE=1 LV=$lv node tools/sim.js "$HTML" "${AI_GAMES:-6}" "$tmp" 2>/dev/null; then
    echo "NG  $deck V$lv: 途中でエラーまたは停止"; fail=1; continue
  fi
  bad=$(node -e "const L=require('fs').readFileSync('$tmp','utf8').trim().split('\n').map(JSON.parse);console.log(L.filter(g=>g.bad&&g.bad.length).length)")
  if [ "$bad" = 0 ]; then echo "OK  $deck V$lv: ${AI_GAMES:-6}試合、異常0"; else echo "NG  $deck V$lv: ${bad}試合で異常"; fail=1; fi
  rm -f "$tmp"
done

[ $fail = 0 ] && echo "== すべて合格" || echo "== 失敗あり(コミットしないこと)"
exit $fail
