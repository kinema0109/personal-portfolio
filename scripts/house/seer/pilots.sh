#!/usr/bin/env bash
# The three plans side by side on the card, the same number of steps each, at most 1 GB each. Judged on the validation part only.
cd "$(dirname "$0")" || exit 1; export PYTHONDONTWRITEBYTECODE=1 STEPS=${1:-900} CARD_GB=1
for p in plain apart mixed; do "${PY:-python}" train.py $p 0 data/pilot_$p.pt > data/pilot_$p.log 2>&1 & done; wait; tail -n 1 data/pilot_*.log
