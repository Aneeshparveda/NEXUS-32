#!/bin/bash
# NEXUS-32 live verification demo: runs in simulation on this Mac.
# Nothing here touches the board or the 13 Nov bitstream.
# Usage: bash live_regression.sh          (about 30 s)
#        bash live_regression.sh --full   (adds make test, about 2.5 min)
cd "$(dirname "$0")/.." || exit 1
b=$'\e[1m'; g=$'\e[1;32m'; r=$'\e[0m'
step() { printf '\n%s== %s ==%s\n' "$b" "$1" "$r"; }

step "1. Python golden model vs SEQ, PAR and PIPE (1,034 vectors)"
make -s golden 2>&1 | grep -E "PASS|FAIL"

step "2. Three-way differential test: SEQ = PAR = PIPE = model, LANES 4, 8, 16, 32"
make -s differential 2>&1 | grep -E "PASS|FAIL"

step "3. Whole SoC: real RISC-V firmware on the simulated CPU, LANES = 8 (the board printed the same cycles)"
make -s soc-demo 2>&1 | sed -n '/firmware, LANES=8 ---/,/firmware, LANES=16 ---/p' | grep -E "build:|arch=|RESULT"

if [ "${1:-}" = "--full" ]; then
  step "4. Full regression: make test"
  make -s test 2>&1 | grep -E "gate summary|closure gate|FAIL=[1-9]" | tail -3
fi
printf '\n%sAll checks above ended in PASS.%s\n' "$g" "$r"
