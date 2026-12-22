"""Checks of the game's pictures, a few seconds: py scripts/house/check_sparkle.py. It proves names, sizes, colours and floors, not looks."""
import json, re, sys
from pathlib import Path
import numpy as np
from PIL import Image
import sparkle as game, tho
from hand import rgb
SRC = Path(__file__).resolve().parents[2] / 'src'; HERE = SRC / 'house/game'; J = json.loads((HERE / 'game.json').read_text('utf8')); BOTH = np.asarray(Image.open(HERE / 'game.png').convert('RGBA')); SHEET = BOTH[:len(BOTH) // 2]; bad = []
RUN = {n: g for n, g in tho.FRAMES.items() if n.startswith('run')}
def ok(what, good, more=''):
    print(('ok   ' if good else 'FAIL ') + what, more); good or bad.append(what)
def cut(n): x, y, w, h, *_ = J['sprites'][n]; return SHEET[y:y + h, x:x + w]
# 1 names
C = game.COLOURS; IDS = ('umbrella', 'plush', 'flower', 'statue', 'parcel', 'shroom', 'picture', 'plaque', 'book')
want = {'stand0', 'stand1', *(f'run{i}' for i in range(6)), 'jump', 'land', 'bow', 'peek', 'sit', 'sitBlink', 'sitGrin', *(i + k for i in IDS for k in ('0', '1', 'L', 'R', 'Caught')), *(f'pot-{c}{k}' for c in C for k in ('', '-down', '-up')),
        *(f'splash-{c}{k}' for c in C for k in '01'), *(f'{a}{i}' for a in ('fig', 'grey') for i in range(5)), *(f'fig{i}{k}' for i in range(5) for k in 'ab'), 'pop0', 'pop1', 'pop2', 'double0', 'double1', 'double2', 'doubleCaught'}
ok('every name and no other', want == set(J['sprites']), str(want ^ set(J['sprites'])))
her = [n for n in game.TOWER]; ok('towerAt for every frame of the small Sparkle', set(her) == {n for n in want if re.fullmatch(r'(stand|run)\d|jump|land|bow|peek|sit.*', n)})
ok('sway: five numbers for six frames, at most 3', set(J['sway']) == {f'run{i}' for i in range(6)} and all(len(v) == 5 and max(map(abs, v)) <= 3 for v in J['sway'].values()))
ok('headAt for every frame of his', set(J['headAt']) == {*tho.FRAMES})
# 2 atlas: hard edges, one empty pixel between two sprites
ok('hard edges', set(np.unique(SHEET[..., 3])) <= {0, 255}); used = np.zeros(SHEET.shape[:2], int)
for k, (x, y, w, h) in enumerate({tuple(v[:4]) for v in J['sprites'].values()}): used[y:y + h, x:x + w] += 1; used[max(0, y - 1):y + h + 1, max(0, x - 1):x + w + 1] += 0
def apart():
    r = list({tuple(v[:4]) for v in J['sprites'].values()}); return all(a is b or a[0] + a[2] < b[0] or b[0] + b[2] < a[0] or a[1] + a[3] < b[1] or b[1] + b[3] < a[1] for a in r for b in r)
ok('one empty pixel between sprites', used.max() == 1 and apart()); ok('nothing outside the sprites', not SHEET[..., 3][used == 0].any())
ok('the dark copy has the same shapes', ((BOTH[len(SHEET):, :, 3] > 0) == (SHEET[..., 3] > 0)).all())
# 3 the plush: against the home page's own source, not our copy
src = (SRC / 'art/Fumo.tsx').read_text('utf8'); tone = dict(re.findall(r"const (\w+) = '(#\w+)'", src)); body = src[src.index('function sparklePx'):src.index('/** Sparxie')]; plush = np.zeros((18, 17, 4), np.uint8)
for x, y, w, h, c in re.findall(r"\[x(?: \+ (\d+))?, y(?: \+ (\d+))?, (\d+), (\d+), ('#\w+'|\w+)\]", body): x, y, w, h = int(x or 0), int(y or 0), int(w), int(h); plush[y:y + h, x:x + w] = [*rgb(tone.get(c, c.strip("'"))), 255]
ok('sit and plush0 equal the plush', all((cut(n) == plush).all() for n in ('sit', 'plush0')))
def same_head(n, dy):
    """her head in frame n: the plush's rows 0-10, columns 3-13, but for the lighter tone in the crown (and shut eyes)"""
    _, _, w, h, dx, top = J['sprites'][n]; a = cut(n); x0, y0 = -8 - dx, dy - top; got, was = a[y0:y0 + 11, x0 + 3:x0 + 14], plush[:11, 3:14]; d = (got != was).any(-1) & (was[..., 3] > 0); d[1, 2:6] = d[2, 2:4] = False
    if n == 'bow': d[6, 2:9] = False
    return not d.any()
ok('head and face pixel for pixel in every frame', all(same_head(n, J['towerAt'][n][1]) for n in her if not n.startswith('sit')))
# 4 colours, outline, crumbs
def colours(a): return len({tuple(p) for p in a[a[..., 3] > 0]})
over = {n: colours(cut(n)) for n in want if colours(cut(n)) > 12}; ok('at most twelve colours', not {k for k in over if k[:-1] in ('stand', 'run') or not k.startswith(IDS)}, f'more, the thing and its surroundings counted in: {over}')
dark = np.array([*rgb('#191923'), 255])
def closed(a):
    p = np.pad(a, ((1, 1), (1, 1), (0, 0))); full = p[..., 3] > 0; line = (p == dark).all(-1); inner = full & ~line; empty = ~full
    return not (inner[1:] & empty[:-1] | inner[:-1] & empty[1:]).any() and not (inner[:, 1:] & empty[:, :-1] | inner[:, :-1] & empty[:, 1:]).any()
ok('closed outline round Sparkle', all(closed(cut(n)) for n in her if not n.startswith('sit'))); ok('closed outline round his run', all(closed(tho.rgba(g, lambda c: c)) for g in RUN.values()))
def crumbs(a):
    """opaque pixels with no neighbour at all"""
    f = np.pad(a[..., 3] > 0, 1); return int((f & ~sum(np.roll(f, s, (0, 1)) for s in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1))).astype(bool)).sum())
ok('no lone pixels', not [n for n in want if crumbs(cut(n))], str([n for n in want if crumbs(cut(n))]))
ok('painted figures keep the grey shapes', all(((cut(f'fig{i}')[..., 3] > 0) == (cut(f'grey{i}')[..., 3] > 0)).all() for i in range(5)))
# 5 Tho: his head, his soles, the drift of the planted shoe under `lean` of src/house/world.ts
for n, g in RUN.items():
    hx, hy = tho.HEAD_AT[n]; h = tho.S[2:24, 10:39]; m = h != '.'
    if not (g[2 + hy:24 + hy, 10 + hx:39 + hx][m] == h[m]).all(): bad.append('his head ' + n)
ok('his head is unchanged in all eight frames', not [b for b in bad if b.startswith('his head r')])
solid = {n: tho.rgba(g, lambda c: c)[..., 3] > 0 for n, g in RUN.items()}; ok('nothing below his soles', not any(s[73:].any() for s in solid.values())); ok('off the floor in run3 and run7 only', [i for i in range(8) if not solid[f'run{i}'][72].any()] == [3, 7])
def lean(row, past): return round(-past * max(0, min(1, (row - 46) / 20)) + 1e-9)
worst = 0
for first in (0, 4):
    prints = []
    for walked in np.arange(first * 9, (first + 3) * 9, .5):
        f, past = int(walked // 9), walked % 9 - 4; xs = np.nonzero(solid[f'run{f}'][72])[0]; at = [round(float(walked)) + int(x) + lean(72, past) for x in (xs[0], xs[-1])]; prints.append((f - first, at))
    mid = [a for k, a in prints if k == 1]; l, r = mid[0]
    worst = max(worst, max(abs(a[1] - r) if k == 2 else max(abs(a[0] - l), abs(a[1] - r)) for k, a in prints))
ok('the planted shoe stays', worst <= 1, f'drifts {worst} unit(s)')
print('FAILED: ' + ', '.join(bad) if bad else 'all passed'); sys.exit(bool(bad))
