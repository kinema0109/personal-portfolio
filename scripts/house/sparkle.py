"""Every picture of the small game: Sparkle, her nine disguises, the pots, the figures, the double. One letter a pixel, . = empty, 1 pixel = 1 unit.
`SPRITES[name] = (RGBA picture, dx, dy)`, dx and dy from the anchor to its top left corner. The anchor is the foot point (between the feet, the row under the
soles) for what walks, hops or stands on a shelf, the room's top left corner for a disguise, the top left corner of his cell for the double.
Writes src/house/game/game.png and game.json: py scripts/house/sparkle.py. The picture holds everything twice, one below the other: as it is, and for a room whose lamp is off."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from hand import MAT, OUTLINE, SHADE, dim, rgb
from minis2 import GREY, PAINT
from bits import SHROOM, SHROOM_PAL
from home_parts import DY, PARTS
from gallery import golden_field
import tho
SPRITES, TOWER = {}, {}

# ---- tools
def cells(rows): return np.array([list(r) for r in rows])
def rows(text): return text.strip('\n').split('\n')
def empty(w, h): return np.full((h, w), '.')
def lay(dst, src, x, y):
    """src over dst, its corner at x, y"""
    for j, i in zip(*np.nonzero(src != '.')):
        if 0 <= y + j < dst.shape[0] and 0 <= x + i < dst.shape[1]: dst[y + j, x + i] = src[j, i]
    return dst
def ring(g):
    """the dark outline of a character: one unit round everything, corners left open"""
    m = np.pad(g != '.', 1); d = m[:-2, 1:-1] | m[2:, 1:-1] | m[1:-1, :-2] | m[1:-1, 2:]; g = g.copy(); g[d & (g == '.')] = 'k'; return g
def paint(g, pal):
    a = np.zeros((*g.shape, 4), np.uint8)
    for k in np.unique(g):
        if k != '.': a[g == k] = [*rgb(pal[k]), 255]
    return a
def add(name, a, ax, ay):
    """keeps the picture `a`, cut to its pixels; ax, ay: the anchor in it"""
    y, x = np.nonzero(a[..., 3]); y0, x0 = y.min(), x.min(); SPRITES[name] = (Image.fromarray(a[y0:y.max() + 1, x0:x.max() + 1]), int(x0 - ax), int(y0 - ay))
class Leaf:
    """a transparent sheet as large as a room, drawn on with rectangles and rows like `hand.Pic`"""
    def __init__(s, w=500, h=264): s.a = np.zeros((h, w, 4), np.uint8)
    def r(s, x0, y0, x1, y1, c): s.a[y0:y1 + 1, x0:x1 + 1] = [*rgb(MAT.get(c, c)), 255]
    def dot(s, c, *xy):
        for x, y in xy: s.r(x, y, x, y, c)
    def art(s, x, y, g, pal):
        for j, row in enumerate(g):
            for i, ch in enumerate(row):
                if ch in pal: s.r(x + i, y + j, x + i, y + j, pal[ch])
    def keep(s, name): add(name, s.a, 0, 0)

# ---- Sparkle. The sitting plush of the cabinet (src/art/Fumo.tsx), letter for letter; everything else starts from it.
SHE = {'k': OUTLINE, 'h': '#1b1b26', 'H': '#2c2c3c', 'l': '#4c4c68', 's': '#f2dccb', 't': '#d9c0ad', 'b': '#e8a09c', 'm': '#c98d86', 'r': '#b02a34', 'R': '#7d1c25', 'g': '#d8a94a', 'w': '#efe9e4'}
PLUSH = cells(rows("""
....hhhhhhhhh....
...hhhhhhhhhww...
.rrrhhhhhhhhrwrr.
.rrrhhhhhhhhwwrr.
...hhhhhhhhhwr...
hh.hssssssssshyhh
hh.hsbhsssbhshyhh
hh.hshhssshhshyhh
hh.sbsssssssbsyhh
hh.sssssmsssssyhh
hh.sssssssssssyhh
hh...rwrrrwr...hh
hh.RRrrwrwrrRRyhh
hh.RRrrrwrrrRRyhh
hh.sshhhghhhssyhh
HHH..rrrrrrr..HHH
..wwwwwrrrwwwww..
..ttttt...ttttt..
""".replace('y', '.')))
FACE = {'open': [], 'shut': [(5, 6, 's'), (6, 6, 's'), (10, 6, 's'), (11, 6, 's')],
        'left': [(6, 6, 's'), (6, 7, 's'), (11, 6, 's'), (11, 7, 's'), (5, 6, 'h'), (4, 6, 'b'), (4, 7, 'h'), (10, 6, 'h'), (9, 6, 'b'), (9, 7, 'h')],
        'right': [(5, 6, 's'), (5, 7, 's'), (10, 6, 's'), (10, 7, 's'), (6, 6, 'b'), (7, 6, 'h'), (7, 7, 'h'), (11, 6, 'b'), (12, 6, 'h'), (12, 7, 'h')],
        'wide': [(x, y, 'w') for a in (4, 10) for x in range(a, a + 3) for y in (5, 6, 7)] + [(5, 6, 'h'), (11, 6, 'h'), (5, 7, 'h'), (11, 7, 'h'), (7, 9, 'R'), (8, 9, 'R'), (9, 9, 'R'), (8, 10, 'R')],
        'grin': [(5, 6, 's'), (6, 6, 'h'), (5, 7, 'h'), (6, 7, 's'), (10, 6, 'h'), (11, 6, 's'), (10, 7, 's'), (11, 7, 'h'), (6, 9, 'R'), (7, 9, 'w'), (8, 9, 'w'), (9, 9, 'w'), (10, 9, 'R'), (7, 10, 'R'), (8, 10, 'R'), (9, 10, 'R')]}
def face(g, look):
    """the plush with another look: only eyes and mouth change"""
    g = g.copy()
    for x, y, c in FACE[look]: g[y, x] = c
    return g
def head(look='open'):
    """her head without the tails, rows 0 to 10; the crown has the one lighter tone"""
    g = face(PLUSH, look)[:11].copy(); g[5:, :3] = '.'; g[5:, 14:] = '.'; g[1, 5:9] = 'l'; g[2, 5:7] = 'l'; return g
W, FEET, X0 = 64, 44, 24                             # the sheet: soles end above row FEET, the plush's column 0 stands at X0
MID = X0 + 8
def tail(path, back=False):
    """a twintail: the plush's own strip, two wide and lighter at its end, laid along `path` (one point a unit), its upper or left edge in the lighter tone"""
    g = empty(W, FEET + 4); n = len(path); up = abs(path[-1][0] - path[0][0]) < n / 2
    for i, (x, y) in enumerate(path): g[y:y + 2, x:x + 2] = 'H' if back or i > n - 3 else 'h'
    for x, y in path[1:n * 2 // 3]:
        if up: g[y, x] = 'l'
        elif g[y - 1, x] == '.': g[y, x] = 'l'
    return g
def hang(x, y, n, sway=0):
    """hanging down from x, y; `sway`: how far its end is swung"""
    return [(x + round(sway * (i / n) ** 1.6), y + i) for i in range(n)]
def stream(x, y, n, rise, wave):
    """trailing behind her: to the left, falling `rise` rows in all, with one shallow wave"""
    return [(x - i, y + round(rise * i / n + wave * np.sin(i / n * np.pi * 1.5))) for i in range(n)]
def put_on(parts, dy=0, look='open', outline=True):
    """layers (grid, x, y) from back to front on the sheet"""
    g = empty(W, FEET + 4)
    for a, x, y in parts: lay(g, a, x, y + dy)
    return ring(g) if outline else g
DRESS = PLUSH[11:15].copy(); DRESS[:, :3] = '.'; DRESS[:, 14:] = '.'          # collar, sleeves, hands, obi
CHEST = DRESS.copy(); CHEST[1:, :5] = '.'; CHEST[1:, 12:] = '.'
STAND = cells(rows("""
....rrrrrrrrr....
...RrrrrrrrrrR...
.....ss...ss.....
.....www..www....
.....ttt..ttt....
"""))
UP = cells(rows("""
...ss.......ss...
...ss.......ss...
..ss.........ss..
.ss...........ss.
.................
.................
RRR...........RRR
rRR...........RRr
.RR...........RR.
.RR...........RR.
.rRR.........RRr.
.RRR.........RRR.
..RRR.......RRR..
...RR.......RR...
"""))
RUN_LEGS = [cells(rows(t)) for t in ("""
....rrrrrrrr.....
...rrrrrrrrrr....
..Rrrrrrrrrrr....
.tt..R....sww....
ttt........www...
t...........ww...
""", """
....rrrrrrrr.....
...rrrrrrrrr.....
..Rrrrrrrrrr.....
.ttt...sww.......
.tt....www.......
.......wwww......
""", """
....rrrrrrrr.....
...rrrrrrrrrr....
..Rrrrrrrrrrtt...
....sww...ttt....
...www....tt.....
..www............
.ww..............
""")]
SWAP = {'w': 't', 't': 'w'}
def other(g): return np.vectorize(lambda c: SWAP.get(c, c))(g)
def small(name, parts, dy=0, look='open', tower=0):
    """one frame of the small Sparkle; `dy`: how far she is off the floor; `tower`: row on her head where the lowest pot stands"""
    g = put_on(parts, dy, look); add(name, paint(g, SHE), MID, FEET); TOWER[name] = [0, tower + dy - FEET]; return g
def upright(name, d=0, look='open'):
    y = FEET - 20
    return small(name, [(tail(hang(X0, y + 5 + d, 11)), 0, 0), (tail(hang(X0 + 15, y + 5 + d, 11)), 0, 0), (STAND, X0, y + 15), (DRESS, X0, y + 11 + d), (head(look), X0, y + d)], look=look, tower=y + d)
def run(i):
    y = FEET - 20; k = i % 3; d = (0, 1, -2)[k]; legs = RUN_LEGS[k] if i < 3 else other(RUN_LEGS[k]); h = y + (1 if k == 1 else 0)
    near, far = stream(X0, h + 2, 13, (1, 0, 3)[k], (1.6, -2.4, 1.6)[k]), stream(X0 + 1, h + 8, 9, (1, 1, 3)[k], (1.4, -1.6, 1)[k])
    return small(f'run{i}', [(tail(far, True), 0, 0), (tail(near), 0, 0), (legs, X0, y + 14), (CHEST, X0, h + 11), (UP, X0, h - 2), (head(), X0, h)], min(d, 0), tower=h)
AIR = cells(rows("""
....rrrrrrrr.....
..rrrrrrrrrrrr...
.RrrrrrrrrrrrrR..
..wwt......twww..
...www......www..
"""))
SPLAY = cells(rows("""
...rrrrrrrrrrr...
..RrrrrrrrrrrrR..
.www.........www.
wwwt.........twww
"""))
CURTSY = cells(rows("""
..RRrrrrrrrrrRR..
.RRR.........RRR.
.RRr.........rRR.
RRR...........RRR
ssRrrrrrrrrrrrRss
ssrrrrrrrrrrrrrss
..RRrrrrrrrrrRR..
......www.tt.....
......ttt..tt....
"""))
def poses():
    y = FEET - 20
    small('jump', [(tail([(X0 - i, y + 4 - i * 2 // 3) for i in range(9)]), 0, 0), (tail([(X0 + 15 + i, y + 4 - i * 2 // 3) for i in range(9)]), 0, 0), (AIR, X0, y + 14), (CHEST, X0, y + 11), (UP, X0, y - 2), (head(), X0, y)], tower=y)
    y += 3
    small('land', [(tail([(X0 - i, y + 5 + i * i // 9) for i in range(9)]), 0, 0), (tail([(X0 + 15 + i, y + 5 + i * i // 9) for i in range(9)]), 0, 0), (SPLAY, X0, y + 13), (CHEST[:3], X0, y + 11), (UP, X0, y - 2), (head(), X0, y)], tower=y)
    y = FEET - 16
    small('bow', [(tail(hang(X0, y + 5, 10, -4)), 0, 0), (tail(hang(X0 + 15, y + 5, 10, 4)), 0, 0), (CURTSY, X0, FEET - 9), (head('shut'), X0, y)], look='shut', tower=y)
    y = FEET - 17                                    # on the shelf, behind the pots: these stand in front of all but her crown and eyes
    small('peek', [(tail(hang(X0, y + 5, 11)), 0, 0), (tail(hang(X0 + 15, y + 5, 11)), 0, 0), (DRESS, X0, y + 11), (STAND[:2], X0, y + 15), (head(), X0, y)], tower=y)
def sprites_of_her():
    add('sit', paint(PLUSH, SHE), 8, 18)
    for n, look in (('sitBlink', 'shut'), ('sitGrin', 'grin')): add(n, paint(face(PLUSH, look), SHE), 8, 18)
    for n in ('sit', 'sitBlink', 'sitGrin'): TOWER[n] = [0, -18]
    upright('stand0'); upright('stand1', 1)
    for i in range(6): run(i)
    poses()
sprites_of_her()

# ---- pots and figures
COLOURS = ('red', 'orange', 'yellow', 'green', 'blue')
def pot(w, h, c):
    """`hand.pot` in another width and height: a dark lid of two rows, the paint, its shaded side"""
    g = empty(w, h); g[:2] = 'o'; g[2:] = 'c'; g[2:, -2:] = 'd'; return paint(g, {'o': MAT['lamp'], 'c': MAT[c], 'd': SHADE[c]})
# The five on the shelf in the Seer's paints: the grey silhouettes, every pixel of them, by material.
KNIGHT = """
.s...........
.s...sSS.....
.s...sfT.....
.s...ffT.....
.s..LMMDD....
jjj.LMMDD.sS.
.j.LLMMDDDsMD
..ff.MMMD.sjD
.....njnN.sMD
.....MMMDD.D.
....NN..KN...
....nn..NK...
....nn..NKK..
...KKK..KKK..
.qqqqqqqqqqq."""
WIZARD = """
......L......
.....LMD..jj.
....LMMDD.jjJ
...LLLMDDD.n.
....ffTD...n.
....fwvD...n.
...LMwvMD..n.
..LLMwMMDDfn.
..LM.MMMD.fN.
..ff.jjJD..N.
...fMMMMD..N.
....LMMMDD.N.
...LLMMMDD.N.
...LMMMMMDDN.
.qqqqqqqqqqq."""
BRUTE = """
..........sS.
...LMM...sssS
..LMMMD..sSSS
..ffTTD...nN.
.LMMMMDDD.n..
LMMMMMMDffn..
fTDMMMMD.nN..
ff.MMMMD.n...
TT.njjND.N...
...MMMDD.N...
...nn.NN.....
...nn.NN.....
..nnn.NNN....
..KKK.KKK....
.qqqqqqqqqqq."""
METAL = {'s': '#a3a9bb', 'S': '#6d7389', 'f': '#d0977f', 'T': '#94594f', 'n': '#7a5230', 'N': '#4a3421', 'K': '#59412f', 'w': '#d8d4cc', 'v': '#a9a496', 'q': '#3f4656'}
CLOTH = {'red': ('#c85a4a', '#b03c38', '#7c2a2f'), 'orange': ('#dc9f58', '#c47c34', '#8a5428'), 'yellow': ('#e6cc7e', '#cda844', '#927530'), 'green': ('#7dab68', '#578a4c', '#3a6238'), 'blue': ('#6d9cca', '#437cae', '#2d5480')}
GOLD = {'j': '#cfa23a', 'J': '#8a6a3a'}
FIGURES = [(KNIGHT, 'red', GOLD), (WIZARD, 'orange', {'j': '#6fb3a6', 'J': '#3f7a70'}), (BRUTE, 'yellow', {'j': '#a3a9bb'}), (KNIGHT, 'green', {'j': '#cfa23a'}), (WIZARD, 'blue', GOLD)]
def step(g, i, k):
    """one step of the march, off the base: foot k (0 left, 1 right) two units up; with the right one up the body is one unit higher"""
    if i in (0, 2, 3):                               # two legs
        legs = 10; cut = {0: 7, 3: 7, 2: 6}[i]; out = empty(13, 15); body, leg = g[:legs], g[legs:14]
        lay(out, leg[2:, :cut] if k == 0 else leg[:, :cut], 0, 10 + (0 if k == 0 else 1) + 0); lay(out, leg[2:, cut:] if k == 1 else leg[:, cut:], cut, 10 + (0 if k == 1 else 1)); lay(out, body, 0, 1 - k)
        if k == 1: out[10] = np.where(out[10] == '.', leg[0], out[10])
        return out
    out = empty(13, 15); lay(out, g[:14], 0, 1 - k); hem = 14 - k      # the robe: a boot comes out under the lifted hem
    a = [3, 4, 5] if k == 0 else [6, 7, 8]; b = [6, 7, 8] if k == 0 else [3, 4, 5]
    out[hem, a] = '.'; out[hem - 1, a] = 'K'; out[14, b] = 'K'; return out
def drops(n):
    """a few flat drops, thrown up and out, then lower and wider"""
    g = empty(20, 18)
    for x, y, w, h in (((5, 6, 2, 2), (9, 3, 2, 3), (14, 5, 2, 2), (3, 10, 1, 2), (17, 10, 1, 2)), ((2, 8, 2, 2), (6, 4, 1, 2), (12, 2, 2, 2), (17, 7, 2, 2), (0, 14, 1, 2), (19, 13, 1, 2)))[n]:
        g[y:y + h, x:x + w] = 'c'; g[y + h - 1, x:x + w] = 'd' if h > 2 or w > 1 else 'c'
    return g
PUFF = [((7, 9, 16, 17), (5, 11, 18, 15), (9, 7, 14, 9)), ((3, 7, 20, 17), (1, 9, 22, 15), (5, 4, 11, 8), (13, 3, 18, 8), (6, 17, 17, 18)),
        ((1, 10, 5, 13), (5, 3, 9, 5), (15, 2, 19, 5), (19, 11, 22, 14), (4, 16, 7, 18), (14, 16, 18, 18))]
def puff(n):
    """flat and round-cornered like the leaves in the garden: light above, one grey below, then it falls apart"""
    g = empty(24, 20)
    for x0, y0, x1, y1 in PUFF[n]: g[y0:y1 + 1, x0:x1 + 1] = 'w'
    if n == 2:
        for x0, y0, x1, y1 in PUFF[n]: g[y1, x0:x1 + 1] = 'v'; g[y0, [x0, x1]] = '.'
    else:
        g[14 + n % 2:][g[14 + n % 2:] == 'w'] = 'v'; g[9:12, 15 + 2 * n:][g[9:12, 15 + 2 * n:] == 'w'] = 'v'
        if n: g[8, 9:14] = 'v'
    return paint(g, {'w': MAT['white'], 'v': MAT['greyL']})
def small_things():
    for c in COLOURS:
        for n, w, h in (('', 6, 8), ('-down', 7, 6), ('-up', 5, 10)): add(f'pot-{c}{n}', pot(w, h, c), w // 2, h)
        for n in (0, 1): add(f'splash-{c}{n}', paint(drops(n), {'c': MAT[c], 'd': SHADE[c]}), 10, 18)
    for i, (art, c, metal) in enumerate(FIGURES):
        grey = GREY[(0, 1, 2, 0, 1)[i]]; add(f'grey{i}', paint(cells(grey), {'l': MAT['greyL'], 'm': MAT['grey'], 'd': MAT['greyD']}), 6, 15)
        g = cells(rows(art)); assert ((g != '.') == (cells(grey) != '.')).all(), (i, [(y, x) for y, x in zip(*np.nonzero((g != '.') != (cells(grey) != '.')))])
        pal = {**METAL, **metal, **dict(zip('LMD', CLOTH[c]))}; add(f'fig{i}', paint(g, pal), 6, 15)
        for k in (0, 1): add(f'fig{i}{"ab"[k]}', paint(step(g, i, k), pal), 6, 15)
    for n in (0, 1, 2): add(f'pop{n}', puff(n), 12, 20)
small_things()

# ---- the nine disguises: `<id>0` still, 1 gives her away, L and R her eyes follow him, Caught it slips
LOOKS = {'0': 'open', '1': 'shut', 'L': 'left', 'R': 'right', 'Caught': 'wide'}
def features(look):
    """only eyes, blush and mouth, to be laid on something that is not her skin: rows 5 to 10, columns 4 to 12 of the plush"""
    g = face(PLUSH, look)[5:11, 4:13].copy(); g[g == 's'] = '.'; return g
def hair(q, x, y, path):
    """a twintail on a room-sized sheet: `path` counts from x, y"""
    x0, y0 = min(a for a, _ in path), min(b for _, b in path); q.art(x + x0 - 1, y + y0 - 1, tail([(a - x0 + 1, b - y0 + 1) for a, b in path]), SHE)
def umbrella(k):
    """upside down beside the green one: feet at the hook, the kimono closed like its cloth, her head where the tip would be"""
    q = Leaf(); r = q.r; x, out = 110, k == 'Caught'; r(102, 133, 118, 138, 'woodM'); r(102, 133, 118, 133, 'woodL'); r(102, 138, 118, 138, 'woodD'); r(x - 3, 135, x - 2, 141, 'greyL'); r(x - 3, 141, x + 1, 142, 'greyL')
    w, t, s, red, dark, light = SHE['w'], SHE['t'], SHE['s'], SHE['r'], SHE['R'], MAT['red']
    r(x - 4, 139, x - 1, 141, w); r(x - 4, 141, x - 4, 141, t); r(x - 1, 140, x, 146, w); r(x, 142, x, 146, t); r(x - 1, 147, x, 153, s)                                # one leg, its foot over the hook
    if out: r(x + 5, 143, x + 9, 145, w); r(x + 5, 145, x + 9, 145, t); r(x + 4, 144, x + 5, 149, w); r(x + 2, 149, x + 4, 153, s)                     # the other one has come off
    else: r(x + 1, 139, x + 4, 140, w); r(x + 1, 140, x + 2, 146, w); r(x + 2, 141, x + 2, 146, t); r(x + 1, 147, x + 2, 153, s); r(x + 2, 147, x + 2, 153, t)
    for i in range(26):
        n = 2 + (i > 2) + (i > 6) + (i > 11) + ((3, 3, 3, 2, 2, 1, 1, 0)[i] if out and i < 8 else 0); y = 153 + i; r(x - n, y, x + 1 + n, y, red); r(x + n - 1, y, x + 1 + n, y, dark); q.dot(light, (x - n, y))
    r(x - 5, 171, x + 6, 172, SHE['h']); r(x, 171, x + 1, 172, SHE['g'])
    for j in range(4): q.dot(w, (x - 3 + j, 178 - j), (x + 4 - j, 178 - j))
    g = face(PLUSH, LOOKS[k])[:11][::-1].copy(); g[:6, :3] = '.'; g[:6, 14:] = '.'; swing = 2 if out else 1 if k == '1' else 0
    for a, d in ((0, swing), (15, swing)): hair(q, x - 8 + a, 187, hang(0, 0, 11, d))
    q.art(x - 8, 179, g, SHE)
    for a in (x - 6, x + 6): r(a, 188, a, 192, red); r(a + 1, 190, a + 1, 193, dark)
    q.keep('umbrella' + k)
def plush(k): add('plush' + k, paint(face(PLUSH, LOOKS[k]), SHE), -424, -115)
LEAF = [(0, 0), (-1, 0), (-2, 0), (-3, 1), (-4, 1), (-5, 2), (-6, 3), (-6, 4), (-7, 5), (-7, 6), (-7, 7), (-7, 8)]
def flower(k):
    """the study's sunflower with its pot; the leaves are her twintails"""
    q = Leaf(); dx, dy, out = 104, 69, k == 'Caught'; slip = 4 if out else 0; green = ('#4b8f43', '#356b31')
    if out: q.art(137, 87 + dy - 2, head(), SHE)
    for x, y, w, h, c in PARTS['sunflower']:
        if c in green or c in ('#2a2119', '#f6e6c0'): continue
        up = y < 106 and c not in ('#3f7a3a', '#2e5c2b'); q.r(x + dx + (2 if up and out else 0), y + dy + (slip if up else 0), x + dx + w - 1 + (2 if up and out else 0), y + dy + h - 1 + (slip if up else 0), c)
    swing = 1 if k == '1' else 0
    hair(q, 34 + dx, 112 + dy + swing, LEAF); hair(q, 42 + dx, 115 + dy, [(-a, b) for a, b in LEAF[:9]])
    for x, y in ((34, 112 + swing), (41, 115)): q.r(x + dx, y + dy, x + dx + 2, y + dy + 1, SHE['r']); q.dot(SHE['R'], (x + dx + 1, y + dy + 1))
    q.art(35 + dx + (2 if out else 0), 95 + dy + slip, features(LOOKS[k]), SHE); q.keep('flower' + k)
# the approved grey figure, letter for letter
STATUE = rows("""
..rr.......rr....
.rRr.lllll.rRr...
.lmmlllmmmdmmd...
lmm.llmmmmd.lmd..
lmd.lemmemd.lmd..
lmd.lmmmmdd.lmmd.
.md..lmmmd..lmmd.
.lmd..lmd....lmd.
..md.llmmdd..md..
....lm.lmd.d.....
....m.llmmd......
.....llmmmdd.....
....llmmmmmdd....
......lm.md......
......lm.md......
......lm.md......
.....llm.mmd.....
...ddddddddddd...
""")
def statue(k):
    pal = {'l': 'greyL', 'm': 'grey', 'd': 'greyD', 'r': 'red', 'R': '#8e2f33', 'e': 'red', **{a: SHE[a] for a in 'hHswb'}, 'i': SHE['h']}; g = cells(STATUE)
    if k in 'LR':
        d = -1 if k == 'L' else 1; g[4, [5, 8]] = 'm'; g[4, [5 + d, 8 + d]] = 'e'
    if k == '1': g[1:13, 1:] = g[1:13, :-1].copy(); g[1:13, 0] = '.'; g[0, 1:] = g[0, :-1].copy()
    if k == 'Caught':                                # the grey runs off from the top
        for y in range(1, 9):
            for x in range(17):
                if g[y, x] in 'lmd' and not (y > 6 and 4 < x < 11): g[y, x] = ('H' if g[y, x] == 'l' else 'h') if x < 4 or x > 10 or y < 3 else 's'
        g[4, 4:11] = list('wiswish'[:7]); g[4, 4:11] = list('siwswih'); g[3, 4] = g[3, 10] = 'h'; g[3, 5:7] = 'w'; g[3, 8:10] = 'w'; g[4, 5:7] = list('wi'); g[4, 8:10] = list('iw'); g[4, 7] = 's'; g[5, 4] = g[5, 10] = 'h'
    q = Leaf(); q.art(184, 94, g, pal); q.keep('statue' + k)
def parcel(k):
    """the top box with its lid up on her head"""
    q = Leaf(); r = q.r; out = k == 'Caught'; g = face(PLUSH, LOOKS[k]); x0, x1 = 17, 48; top = 145 if out else 149
    r(x0, 155 if out else 153, x1, 158, '#1d1715')
    for a, side in ((x0 - 4, 0), (x1 + 3, 1)): hair(q, a, 157, hang(0, 0, 10, 0 if k != '1' else (-1, 1)[side]))
    if out: q.art(24, 149, head('wide'), SHE)
    else: q.art(27, 153, g[4:10, 3:14], SHE)
    d = 4 if out else 0; r(x0 + d, top, x1 + d, top + 3, 'wood')
    r(x0, 159, x1, 167, 'woodM'); r(x0, 159, x0 + 1, 167, '#493b2e'); r(22, 161, 34, 165, 'creamD')
    for a, b in BARS: r(a, 162, b, 164, 'ink')
    for a in (x0 - 3, x1 + 1): r(a, 155, a + 2, 156, SHE['r']); q.dot(SHE['R'], (a + 1, 156))
    q.keep('parcel' + k)
def bars():
    """the bars on the room's own label, `workshop.bars(q, 24, 162, 10, 3, 5)`"""
    rng = np.random.default_rng(5); i = 24; o = []
    while i < 34: n = int(rng.integers(1, 3)); o.append((i, min(i + n - 1, 33))); i += n + int(rng.integers(1, 3))
    return o
BARS = bars()
def shroom(k):
    """a second mushroom beside the sleeping one"""
    g = cells(SHROOM); out = k == 'Caught'; w = empty(38, 34); up = 3 if out else 0
    for a, b, c, d in ((17, 8, 'k', 0), (17, 11, 'k', 0), (18, 9, 'k', 0), (18, 10, 'k', 0)):
        if k != '0': g[a, b] = 'w'
    if k in ('1', 'L', 'R'): x = {'1': 9, 'L': 8, 'R': 10}[k]; g[17:19, x:x + 2] = 'i'; g[17, x + (k == 'R')] = 'b'
    if out:
        g[17, [15, 18]] = g[18, [16, 17]] = 'w'
        for x in (8, 15): g[16:19, x:x + 3] = 'W'; g[17:19, x + 1] = 'i'
        g[20:22, 12:15] = 'k'; g[21, 13] = 'R'
    ties = empty(38, 34)
    for a, b in ((5, 3), (28, 32)):
        t = tail([(b + round((1 if a > 9 else -1) * (2 if out else k == '1') * (i / 8) ** 2), 19 + i) for i in range(9)])[:34, :38]; lay(ties, t, 0, 0)
    for a in (5, 28): ties[18:20, a:a + 4] = 'r'; ties[19, a + 1:a + 3] = 'R'
    ties = ring(ties); lay(w, ties, 0, 0); lay(w, g[14:], 4, 18)
    if out: w[15:18, 9:28] = 'h'; w[15:18, 8] = w[15:18, 28] = 'k'
    cap = g[:15]; lay(w, cap, 4 + (2 if out else 0), 4 - up)
    pal = {**SHROOM_PAL, **{a: SHE[a] for a in 'rRb'}, 'i': SHE['h'], 'W': SHE['w'], 'l': SHE['l'], 'H': SHE['H']}
    w = np.where(np.isin(w, ['h']) & (np.arange(34)[:, None] > 17), 'i', w) if out else w
    a = paint(w, {**pal, 'h': SHROOM_PAL['h']}); m = ties == 'h'; keep = (w == ties) & m; a[keep] = [*rgb(SHE['h']), 255]
    if out: a[15:18, 9:28] = np.where((w[15:18, 9:28] == 'h')[..., None], [*rgb(SHE['h']), 255], a[15:18, 9:28])
    add('shroom' + k, a, -277, -154)
SHE_FIELD = rows("""
....................k...
........rr.....rr...k...
.......rRhhhhhhhRr..k...
......hhhhllhhhhhhh.k...
......hh.hhhhhhh.hh.k...
......hh.hhhhhhh.hh.s...
......hh.hhhhhhh.hhss...
......hh..hhhhh..hrr....
......hh.rrwwwrr.rrr....
......hhrrrrrrrrrrr.....
......HHrrrrrrrrrhh.....
......HH.kkkkkkk.HH.....
.......rrrrrrrrrrHH.....
......rrrrrrrrrrrr......
.....RrrrrrrRrrrrrr.....
....RRrrrrrRRrrrr.rr....
...RRRrrrrRRkkkkr...r...
..RRR.RrrRR.kkkk........
..RR...RR...skks........
............s..s........
............k..k........
............k..k........
............k..k........
............k..k........
............k..k........
............k..k........
............k..k........
............k..k........
""")
def picture(k):
    """in the golden field, where the white-haired woman stood: seen from behind like her, until she turns her head"""
    import gallery
    g = cells(SHE_FIELD)
    if k == '0': g[8, 11:14] = 'r'                   # no white collar seen from behind: it reads as a mouth
    if k != '0':                                     # 1 is the turn of the head itself: half a face
        g[4:7, 10:15] = 's'; d = {'1': 1, 'L': -1, 'R': 1, 'Caught': 0}[k]
        if k == 'Caught': g[4:6, [10, 14]] = 'h'; g[4, [11, 13]] = 'w'; g[5:7, 12] = 'R'
        else: g[4:6, [11 + d, 13 + d]] = 'h'; g[6, [10, 14]] = 'b'
        if k == '1': g[4:7, 10] = 'h'
    if k == 'Caught': g[:5, 20] = '.'; g[5, 20] = 's'; g[4, 21] = 's'; g[17:19, 19:22] = 'k'
    plain = gallery.Leaf.art
    gallery.Leaf.art = lambda s, x, y, old, key: plain(s, x, y, g, {a: SHE[a] if a != 'k' else '#2a2130' for a in set(g.flat) - {'.'}})
    try: im = np.asarray(golden_field().convert('RGBA'))
    finally: gallery.Leaf.art = plain
    a = np.zeros((264, 500, 4), np.uint8); a[86 + 4:86 + 35, 184 + 15:184 + 43] = im[4:35, 15:43]; add('picture' + k, a, 0, 0)
NEXT = (['#..#', '##.#', '#.##', '#..#', '#..#'], ['###', '#..', '##.', '#..', '###'], ['#.#', '#.#', '.#.', '#.#', '#.#'], ['###', '.#.', '.#.', '.#.', '.#.'])
def plaque(k):
    """one more plaque at the end of the dotted line: her portrait"""
    q = Leaf(); r = q.r; a, b, out = 172, 101, k == 'Caught'
    r(a + 1, b + 23, a + 22, b + 24, '#252c46'); r(a, b, a + 21, b + 22, 'wood'); r(a, b, a + 21, b, 'woodL'); r(a, b + 22, a + 21, b + 22, 'woodD'); r(a + 2, b + 2, a + 19, b + 13, 'cream')
    g = face(PLUSH, LOOKS[k])[:11].copy(); g[1, 5:9] = 'l'; q.art(a + 2, b + 2, g, SHE); r(a + 2, b + 13, a + 3, b + 13, SHE['h']); r(a + 17, b + 13, a + 18, b + 13, SHE['h'])
    for x, l in zip((3, 8, 12, 16), NEXT): q.art(a + x, b + 16, l, {'#': 'cream'})
    if out: q.a = np.stack([np.roll(q.a[:, x], max(0, (x - a + 4) // 7), 0) for x in range(q.a.shape[1])], 1)          # one nail has come out
    red, dark = SHE['r'], SHE['R']; y = 1 if k == '1' else 0
    for x, s, d in ((a, -1, 0), (a + 21, 1, 3 if out else 0)):
        for i, (u, v, w, h) in enumerate(((-2, 3, 4, 3), (2, 5, 2, 4), (3, 8, 2, 3))):
            x0, x1 = sorted((x + s * u, x + s * (u + w - 1))); r(x0, b + v + d - (y if i else 0), x1, b + v + h - 1 + d - (y if i else 0), red if i < 2 else dark)
    q.keep('plaque' + k)
def book(k):
    """a big red volume between the small ones, as wide as itself: the rim goes round it"""
    q = Leaf(); r = q.r; out = k == 'Caught'; x, y = 204, 87; r(x, y, x + 13, y + 25, '#1b2321')
    if out: hair(q, x - 1, y + 1, hang(0, 0, 16, -3)); hair(q, x + 13, y + 1, hang(0, 0, 16, 3)); y -= 1
    r(x, y, x + 13, y + 25, '#a03338'); r(x + 13, y, x + 13, y + 25, '#6f2229'); r(x, y + 2, x + 12, y + 2, 'brass'); r(x, y + 22, x + 12, y + 22, 'brass'); r(x + 1, y + 6, x + 12, y + 17, 'cream')
    r(x + 1, y + 6, x + 12, y + 7, SHE['h']); r(x + 1, y + 8, x + 1, y + 10, SHE['h']); r(x + 12, y + 8, x + 12, y + 10, SHE['h']); q.art(x + 2, y + 9, features(LOOKS[k]), SHE)
    for a, h in ((x + 5, 8), (x + 8, 5 + (k == '1'))): r(a, 113, a + 1, 113 + h, SHE['r']); r(a + 1, 113, a + 1, 113 + h, SHE['R'])
    q.keep('book' + k)
DISGUISES = dict(umbrella=umbrella, plush=plush, flower=flower, statue=statue, parcel=parcel, shroom=shroom, picture=picture, plaque=plaque, book=book)
for _make in DISGUISES.values():
    for _k in LOOKS: _make(_k)

# ---- the double: what is laid over Tho, in his own cell; tails and mask move with his head (HEAD)
MASK = cells(rows("""
.w.....w.
.wr...rw.
.wwwwwww.
wwrwwwrww
wwwrwrwww
.wwwwwww.
..wwRww..
...www...
"""))
HIS = {**SHE, 'h': tho.THO_PAL['J'], 'H': tho.THO_PAL['I'], 'l': tho.THO_PAL['H']}      # the tails take the tones of his hair: she plays him to the last strand
STILL = tho.S[:tho.SOLES] != '.'
SWUNG = {'0': (0, 0), '1': (-6, 3), '2': (3, -3), 'Caught': (0, 0)}
def double(k):
    ox, size = tho.OX, (tho.CW, tho.SOLES + 4); near, far = SWUNG[k]; g = empty(*size)
    def strand(path):
        """his head is larger, so her strip is three wide here, two at its end"""
        t = empty(*size); n = len(path)
        for i, (x, y) in enumerate(path): t[y:y + 2, x:x + (3 if 1 < i < n - 3 else 2)] = 'H' if i > n - 3 else 'h'
        for x, y in path[2:n * 2 // 3]: t[y, x] = 'l'
        return t
    def on_him(t):
        """outlined; where the outline falls on his head it is only as dark as his hair, so the thing sits in it and not on it"""
        t = ring(t); inside = np.zeros(t.shape, bool); inside[:tho.SOLES] = STILL; t[(t == 'k') & inside] = 'h'; lay(g, t, 0, 0)
    if k == 'Caught': a, b = [(ox - i, 11 - i * 2 // 3 - i * i // 24) for i in range(9)], [(ox + 23 + i, 6 - i * 2 // 3) for i in range(8)]
    else: a, b = [(ox - 1 - (0 < i < 6) + round(near * (i / 10) ** 1.4), 10 + i) for i in range(11)], [(ox + 23 + (i > 0) + (1 < i < 6) + round(far * (i / 9) ** 1.4), 5 + i) for i in range(10)]
    t = ring(strand(b)); t[:tho.SOLES][STILL] = '.'; lay(g, t, 0, 0); on_him(strand(a))                                    # the far one behind his head
    for x, y in ((ox, 8), (ox + 20, 4)): tie = empty(*size); tie[y:y + 3, x:x + 4] = 'r'; tie[y + 1, x + 1:x + 3] = 'R'; on_him(tie)
    m = empty(*size); lay(m, MASK, ox + 5, 3); on_him(m)
    if k == 'Caught':
        for x, art in ((11, 'wiiw'), (20, 'iiw')): g[12, ox + x:ox + x + len(art)] = g[13, ox + x:ox + x + len(art)] = list(art)
    add('double' + k, paint(g, {**HIS, 'i': SHE['h']}), 0, 0)
for _k in SWUNG: double(_k)

# ---- the tower of five pots leans the later and the farther the higher a pot stands; positive is the way she runs
SWAY = {f'run{i}': [round((0, .5, 1.1, 2, 3)[n] * float(np.sin(2 * np.pi * (i / 6 - .06 * n)))) for n in range(5)] for i in range(6)}

# ---- the atlas
WIDTH = 256
def pack(sprites):
    """shelves of falling height, one empty pixel between two sprites; equal pictures share their place"""
    seen, place, x, y, row = {}, {}, 0, 0, 0
    for n, (im, _, _) in sorted(sprites.items(), key=lambda s: (-s[1][0].height, s[0])):
        key = (im.size, im.tobytes())
        if key not in seen:
            if x + im.width > WIDTH: x, y, row = 0, y + row + 1, 0
            seen[key] = (x, y); x += im.width + 1; row = max(row, im.height)
        place[n] = seen[key]
    sheet = Image.new('RGBA', (WIDTH, y + row))
    for n, p in place.items(): sheet.paste(sprites[n][0], p)
    return sheet, {n: [*place[n], *im.size, dx, dy] for n, (im, dx, dy) in sprites.items()}
def dark(im):
    """the flat step darker of a room without its lamp, as in tho.py; the outline is dark enough"""
    a = np.asarray(im).copy()
    for c in {tuple(p) for p in a[a[..., 3] > 0][:, :3].tolist()} - {rgb(OUTLINE)}: a[(a[..., :3] == c).all(-1) & (a[..., 3] > 0), :3] = dim(c)
    return a
if __name__ == '__main__':
    out = Path(__file__).resolve().parents[2] / 'src' / 'house' / 'game'; sheet, place = pack(SPRITES)
    Image.fromarray(np.vstack([np.asarray(sheet), dark(sheet)])).save(out / 'game.png', optimize=True)
    parts = {'sprites': place, 'towerAt': TOWER, 'sway': SWAY, 'headAt': tho.HEAD_AT}
    lines = [f'  "{k}": {{\n' + ',\n'.join(f'    "{n}": {json.dumps(v)}' for n, v in d.items()) + '\n  }' for k, d in parts.items()]
    (out / 'game.json').write_text('{\n' + ',\n'.join(lines) + '\n}\n', 'utf8', newline='\n'); print(len(place), 'sprites', sheet.size)
