# The Seer guesses: results

Data: Quick, Draw! by Google, CC BY 4.0, the first 12 MB of each word's file, only `recognized` drawings: 559,976. Split by a hash of `key_id` before
anything else: 504,037 training, 27,999 validation, 27,940 test. The network, its temperature and the 500 drawings of the unit test come from training and
validation; the test part was measured once, at the end.

## The network

| | |
|---|---|
| Eyes | 28 x 28 cells; `clamp(1.5 - distance to the nearest line, 0, 1)`; `eyes.py` and `src/house/seer/guess.ts` |
| Layers | nine convolutions (3 x 3, then 3 x 3 for each channel and 1 x 1 in turn), mean and greatest value of 144 channels, one matrix |
| Weights | 35,464 in 8 bits, a scale for each filter |
| In the page | `net.ts` 55.7 KB, of it weights and scales 54 KB (what the panel says) |
| Training | 9,000 steps of 1,024 drawings, 302 s, 1.6 GB of the card, seed 7 |
| 8 bits cost | validation 96.01 % before, 95.98 % after |
| One guess | 2.8 ms (Node 25 on an idle desktop computer; about 6 ms on a busy one); goal under 10 |
| Page against PyTorch | greatest difference of a per cent value 0.0000007 on 500 drawings; goal 0.001 |

## Test part, 27,940 drawings

| Ink | Right at once | Among the first three |
|---|---|---|
| whole drawing | **95.82 %** (goal 90) | **99.09 %** (goal 97) |
| first 75 % | 92.85 % | 98.7 % |
| first 50 % | 79.06 % | 95.25 % |
| while drawing (half whole, half cut at 35 to 100 %) | 91.03 % | 97.78 % |

| Word | Drawings | At once | First three |
|---|---|---|---|
| mouse | 1,238 | 80.2 % | 97.1 % |
| mushroom | 1,494 | 93.2 % | 99.1 % |
| tree | 1,029 | 93.5 % | 99.0 % |
| moon | 1,392 | 94.0 % | 98.2 % |
| cat | 804 | 94.5 % | 98.6 % |
| key | 1,257 | 94.7 % | 98.8 % |
| flower | 978 | 95.0 % | 99.3 % |
| cup | 1,366 | 95.5 % | 99.0 % |
| umbrella | 1,455 | 95.7 % | 99.4 % |
| light bulb | 1,339 | 96.0 % | 99.1 % |
| fish | 1,458 | 96.6 % | 99.3 % |
| book | 1,127 | 96.8 % | 99.6 % |
| eyeglasses | 1,245 | 97.2 % | 98.9 % |
| stairs | 2,173 | 97.5 % | 98.9 % |
| laptop | 1,191 | 97.7 % | 99.5 % |
| star | 1,760 | 98.1 % | 99.5 % |
| sword | 1,595 | 98.2 % | 99.5 % |
| envelope | 1,797 | 98.5 % | 99.7 % |
| house | 1,648 | 98.7 % | 99.5 % |
| crown | 1,594 | 98.7 % | 99.2 % |

Mixed up most (drawn, taken for): mouse, eyeglasses 48 times (3.9 %); mouse, cat 47 times (3.8 %); umbrella, mushroom 36 times (2.5 %); mouse, flower 36 times (2.9 %); tree, mushroom 33 times (3.2 %); mushroom, tree 33 times (2.2 %); mouse, key 31 times (2.5 %); cat, mouse 27 times (3.4 %); moon, mouse 25 times (1.8 %); mushroom, light bulb 24 times (1.6 %).
The data set's "mouse" holds both animals and computer mice, which is part of why it is the hardest word.

## Do the per cent mean something?

Temperature 0.7529, found on the validation part, for drawings as he sees them while someone draws. Test part:

| He says | Drawings | He says on average | He is right |
|---|---|---|---|
| 0 to 35 % | 375 | 30.2 % | 32.5 % |
| 35 to 60 % | 1,907 | 48.9 % | 47.0 % |
| 60 to 70 % | 1,005 | 65.0 % | 60.6 % |
| 70 to 80 % | 1,160 | 75.3 % | 72.0 % |
| 80 to 90 % | 1,731 | 85.4 % | 82.8 % |
| 90 to 100 % | 21,762 | 98.8 % | 99.0 % |

Finished drawings only (he is a little too modest there):

| He says | Drawings | He says on average | He is right |
|---|---|---|---|
| 0 to 35 % | 177 | 29.1 % | 30.5 % |
| 35 to 60 % | 901 | 49.6 % | 50.5 % |
| 60 to 70 % | 545 | 65.2 % | 66.8 % |
| 70 to 80 % | 653 | 75.2 % | 78.4 % |
| 80 to 90 % | 1,139 | 85.4 % | 86.7 % |
| 90 to 100 % | 24,525 | 99.1 % | 99.5 % |

## Through the page

200 drawings of the test part (ten a word, `page-200.json`), drawn as pointer events on the sheet in the built house (`through-page.mjs`): by mouse at 1440 x 900 194 of 200 right, by finger at 390 x 844 194 of 200:
**97.0 %** both times, the same six wrong. The test part gives 95.82 %; allowed were two points less.

## The sixty drawings

Three a word from the test part by chance (seed 11), looked at by eye: none is rude. Three had been given up halfway (`cat 0`, `sword 0`, `star 0`) and gave way to the next in the same order
of chance (`replace.py`). What he makes of them played no part.

## Honest limits

- He knows twenty words and has no "none of these": whatever is drawn, he names one of them. The per cent hold for drawings of these twenty words.
- `I knew at the second line` counts the line under the hand when the guess began; lines drawn within the same tenth of a second count as one step.
- Not tested on a real phone, with a real pen, in Safari or Firefox, or with a real screen reader.
