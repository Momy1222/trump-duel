#!/usr/bin/env bash
# ルールを変えない作り替え(整理・データ化など)の確認。
# 同じ乱数でCPU同士を対戦させ、変更前と変更後で「ログの全行・盤面の表示・最終状態」が完全に一致するかを見る。
# 使い方: git show HEAD:index.html > /tmp/before.html && bash tools/compare.sh /tmp/before.html [変更後=index.html]
# GAMES=3000 のように付けると試合数を増やせる(省略時 1000 試合 × 2山 × 2通り)
# UI=1 を付けると、盤面の表示(HTML)は比べず、ログと最終状態だけを比べる(見た目だけを変えた時)
set -u
cd "$(dirname "$0")/.."
BEFORE=$1; AFTER=${2:-index.html}; N=${GAMES:-1000}; tmp=$(mktemp -d); fail=0
for deck in color two37; do
  for eps in 0 0.3; do   # eps=0.3 はCPUがわざとでたらめな手を混ぜる(普段使われない効果も通す)
    EPS=$eps node tools/compare-games.js "$BEFORE" "$N" "$deck" "$tmp/a" || { echo "NG 変更前が動かない"; exit 1; }
    EPS=$eps node tools/compare-games.js "$AFTER" "$N" "$deck" "$tmp/b" || { echo "NG 変更後が動かない"; exit 1; }
    if cmp -s "$tmp/a" "$tmp/b"; then echo "一致  $deck eps=$eps (${N}試合)"
    else echo "不一致 $deck eps=$eps"; diff "$tmp/a" "$tmp/b" | head -8; fail=1; fi
  done
done
rm -rf "$tmp"
[ $fail = 0 ] && echo "== 前後で完全に一致" || echo "== 不一致あり(ルールが変わっている)"
exit $fail
