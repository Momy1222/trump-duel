#!/usr/bin/env bash
# レポート用のシミュレーションを回す(数万試合・数時間かかる)。
# 使い方: bash tools/report/run-sims.sh <html> <color|two37> <A|B>   (A と B の両方を回してから analyze.py)
# 試しに小さく回すときは QUICK=1 を付ける(各100試合程度)
cd "$(dirname "$0")/../.."; mkdir -p out/report
F=$1; d=$2; L=$3; C=$([ $d = color ] && echo 54 || echo 74)
NOFV='{"cfg":{"FV":{"1":-99,"2":-99,"3":-99,"4":-99,"5":-99,"6":-99,"7":-99,"8":-99,"9":-99,"10":-99,"11":-99,"12":-99,"13":-99,"99":-99},"fdM":{},"fdD":0,"fdN":0}}'
NOTP='{"cfg":{"TP":{"1":0,"2":0,"3":0,"4":0,"5":0,"6":0,"7":0,"8":0,"9":0,"10":0,"11":0,"12":0,"13":0,"99":0},"stuckTP":0}}'
OLD='{"cfg":{"FV":{"1":5,"2":4,"3":4,"4":6,"5":7,"6":8,"7":7,"8":6,"9":6,"10":8,"11":9,"12":7,"13":8,"99":6},"TP":{"11":9,"5":9,"8":8,"99":7,"3":6,"2":6,"12":3,"1":4,"13":4,"7":4,"6":4,"10":4,"4":3,"9":7},"fdD":0,"fdM":{},"exPost":false}}'
export CFGJ="{\"deck\":\"$d\"}" CHECK=$C
Q(){ [ -n "${QUICK:-}" ] && echo $(( ($1+59)/60 )) || echo $1; }
need(){ [ -f out/report/${d}_$1.jsonl ] && [ $(wc -l < out/report/${d}_$1.jsonl) -ge $2 ] && return 1; return 0; }
g(){ local n=$(Q $2); if need $1 $n; then env $3 node tools/sim.js $F $n out/report/${d}_$1.jsonl; echo "$(date +%T) done $d $1"; fi; }
r(){ local n=$(Q ${3:-10000}); if need $1 $n; then LITE=1 SWAP=1 POLP='{}' POLC="$2" node tools/sim.js $F $n out/report/${d}_$1.jsonl; echo "$(date +%T) done $d $1"; fi; }
g mir$L 6000 X=1
g exp$L 6000 EXPLORE=0.2
g lite$L 12000 LITE=1
if [ $L = A ]; then r eps1 '{"eps":1}' 3000; r eps25 '{"eps":0.25}'; r nos '{"nos":1}'; r noface "$NOFV"
else r eps50 '{"eps":0.5}'; r eps10 '{"eps":0.1}'; r notrap "$NOTP"; r nox '{"nox":1}'; r old "$OLD"; fi
