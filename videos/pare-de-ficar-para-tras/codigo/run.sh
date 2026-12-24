#!/bin/bash
# renderiza os trechos pedidos (0..20, 300 quadros cada) com 4 processos
cd "$(dirname "$0")"
mkdir -p seg; L="${@:-$(seq 0 20)}"
printf '%s\n' $L | xargs -P 4 -I{} bash -c 'a=$(( {}*300 )); b=$(( a+300 )); [ $b -gt 6174 ] && b=6174; python3 render.py $a $b seg/s$(printf %02d {}).mp4 > seg/l{}.txt 2>&1'
echo PRONTO
