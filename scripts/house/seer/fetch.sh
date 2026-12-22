#!/usr/bin/env bash
# First 12 MB of each word's file of the Quick, Draw! data set (CC BY 4.0).
cd "$(dirname "$0")" && mkdir -p data && cd data || exit 1
for w in cat mouse fish mushroom flower tree house stairs book key sword umbrella crown star moon eyeglasses laptop cup envelope "light bulb"; do
  curl -sS -f -r 0-11999999 -o "$w.ndjson" "https://storage.googleapis.com/quickdraw_dataset/full/simplified/${w// /%20}.ndjson" &
done
wait
ls -l | awk '{s+=$5} END {print NR-1, "files", s, "bytes"}'
