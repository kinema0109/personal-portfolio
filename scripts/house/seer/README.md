# How the Seer learned to guess

The network behind the Grey Seer's panel (`src/house/seer/`): 20 words, 35,464 weights of 8 bits, run by plain TypeScript in the visitor's browser. `RESULTS.md` has what it can do and what not.

**Data.** [Quick, Draw!](https://github.com/googlecreativelab/quickdraw-dataset) by Google, licence CC BY 4.0: the first 12 MB of each word's file in the simplified form, only drawings marked `recognized`. The data
is not in the repository; of it only `src/house/seer/drawings.json` (sixty drawings for `Draw one for me`), `page-200.json` and `tests/fixtures/seer-500.json.gz` are, under the same licence.

**What is needed.** Python 3.11 with PyTorch 2.11 and numpy, a graphics card with CUDA and 2 GB free, about 1 GB of disk, `bash` and `curl`.

```sh
cd scripts/house/seer
bash fetch.sh                                 # 240 MB into data/, seconds on a fast line
python prepare.py                             # reads and splits by a hash of each drawing's number, half a minute
bash pilots.sh                                # optional: the three plans side by side, 900 steps each
STEPS=9000 python train.py apart 0 seer.pt    # five minutes, seed 7
CODE=/some/folder python export_net.py        # 8 bits, temperature, net.ts; without CODE it replaces the page's network and the test's fixture
python measure.py && python replace.py        # reads the test part: once, at the very end. Writes the sixty and the 200 drawings
```

Then `node --test "tests/seer-*.test.ts"` (the page sees and says what PyTorch does, on 500 drawings), and with the house built and `npx vite preview` running, `node scripts/house/seer/through-page.mjs` (200 drawings by mouse and by finger).

**Is it the same network again?** Yes, on the one card it was tried on (an RTX 5060, PyTorch 2.11 with CUDA 12.8): a second training from the seed gave `net.ts` byte for byte, in 257 s. Another card or another version may add up in another order; then the validation part
should still say about 96 %. That is why the weights file `seer.pt` is not in the repository.

| File | What |
|---|---|
| `words.txt` | The twenty words |
| `eyes.py` | Strokes into 28 x 28 numbers, the same rule as `guess.ts`; cutting a drawing short |
| `net.py` | The three plans that were tried, the data on the card, measuring |
| `train.py`, `pilots.sh` | Training on whole and unfinished drawings, turned, stretched, leaning, shifted, with other line widths |
| `export_net.py` | Folds the norms in, 8 bits with a scale a filter, the temperature from the validation part |
| `measure.py`, `replace.py` | The one look at the test part; the three of the sixty that had been given up halfway |

The pictures come from `scripts/house/export_seer.py` (`seer_poses.py`, `seer_scene.py`): `py scripts/house/export_seer.py src/house/seer`.
