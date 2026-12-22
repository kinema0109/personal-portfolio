"""What more than one of the furnished rooms uses: the creatures, the sun, the lantern, digits. One letter a pixel, . = empty."""
import numpy as np
from PIL import Image
from hand import FIX, FLOOR0, FRONT, TOP, Lamp, Pic, grid, lit, rgb, steps

# ---- the home page's slime (src/art/Slime.tsx), larger: same dome, same light spot upper left, same two eyes
SLIME_PAL = {'k': '#2a5aa8', 's': '#4f8fe0', 'l': '#8fc0ff', 'e': '#0e1826'}
SLIME = """
......kkkkkkkk......
....kkssssssssskk...
...kslllssssssssk...
..ksllllssssssssskk.
..ksllssssssssssssk.
.ksllsssssssssssssk.
.kslssseesssseesssk.
ksssssseesssseessssk
ksssssseesssseessssk
kssssssssssssssssssk
kssssssssskksssssssk
kssssssssssssssssskk
.kkssssssssssssskkk.
...kkkkkkkkkkkkk....
""".strip().split('\n')
# in the air: narrower and higher, all corners round, as the home page's slime between two landings
SLIME_AIR = """
......kkkkkk......
....kkssssssskk...
...kslllsssssssk..
..ksllllssssssssk.
..kslllsssssssssk.
.kslllssssssssssk.
.ksllsssssssssssk.
.ksssseessseessskk
.ksssseessseessskk
.ksssseessseessskk
.ksssssssssssssskk
.kssssssskkssssskk
..ksssssssssssskk.
...kssssssssskkk..
....kkkkkkkkkk....
""".strip().split('\n')
SLIME_TV = """
....kkkkkk....
..kksssssskk..
.kslllssssssk.
.ksllsssssssk.
kslssessssessk
kssssessssessk
kssssssssssssk
kssssssssssssk
.kkkkkkkkkkkk.
""".strip().split('\n')

# ---- the home page's sun-shroom (src/art/SunShroom.tsx) asleep, larger: same colours, spots, stem and shut eyes
SHROOM_PAL = {'k': '#2a2119', 'c': '#d89c00', 'h': '#fcd824', 'd': '#a87400', 'o': '#9c4800', 'w': '#f0e4cc', 'v': '#c0a878'}
SHROOM = """
..........kkkkkkkkkk..........
.......kkkccccccccccokk.......
.....kkcchhhhcccccccooockk....
....kcchhhhhcccccccccoocccck..
...kcchhhhccccccccccccccccck..
..kcchhhcccccccccccccccooccck.
..kccccccccccooooccccccoooccck
.kccoocccccooooooocccccccccccK
.kcooocccccooooooocccccccccccK
kcccooccccccooooocccccccccccck
kccccccccccccccccccccccccccdck
kddccccccccccccccccccccccccddk
.kddddddddddddddddddddddddddk.
..kkddddddddddddddddddddddkk..
....kkkkkkkkkkkkkkkkkkkkkk....
......kwwwwwwwwwwwwwwvvk......
......kwwwwwwwwwwwwwwvvk......
......kwkwwkwwwkwwkwwvvk......
......kwwkkwwwwwkkwwwvvk......
......kwwwwwwwwwwwwwwvvk......
......kwwwwwwkkwwwwwwvvk......
......kwwwwwwwwwwwwwvvvk......
......kvvvvvvvvvvvvvvvvk......
.......kkkkkkkkkkkkkkkk.......
""".strip().replace('K', 'k').split('\n')
ZED = [['####', '..#.', '.#..', '####'], ['######', '....#.', '...#..', '..#...', '.#....', '######']]

# ---- the home page's zombie (src/art/Zombie.tsx) seen from nearer: grey hair, staring eyes, slack mouth, brown coat, white shirt, red tie
ZOMBIE_PAL = {'k': '#191923', 'h': '#3a3a3a', 'H': '#55565a', 's': '#8fa68a', 'd': '#6f8a6b', 'l': '#a9bca0', 'w': '#e6e4da', 'p': '#2a2a2a', 'm': '#3a2a2a', 't': '#d9d2c0',
              'c': '#6b4a33', 'C': '#4f3524', 'L': '#85614a', 'i': '#d9d2c0', 'I': '#b3ab98', 'r': '#b8322c', 'R': '#84262a'}
ZOMBIE = """
...........kk..kk..k..........
.......kkkkhhkkhhkkhkk........
.....kkhHHhhhhhHhhhhhhkk......
....khHHhhhshhhhhshhhhhhk.....
....khhhsslsssslssssshhhhk....
...khhslllllssssssssssshhk....
...khslllllsssssssssssdddk....
...ksllsssssssssssssssdddk....
...kssskkkksssssssskkkkddk....
...ksskwwwwksssssskwwwwkdk....
..kkskwwwwwwksssskwwwwwwkkk...
.kssskwwppwwksssskwwwwwwkdsk..
.kdsskwwppwwksssskwwwppwkddk..
.kkdsskwwwwksssssskwwppkddkk..
..kkssskkkkssssssddkkkkdddk...
....ksssssssssssssddssdddk....
....kssssssssssssdddssdddk....
....kssssssssssssssssdddk.....
....ksssskkkkkkkkkksssddk.....
.....ksskmttmmmttmmkssddk.....
.....ksskmmmmmmmmmmksddk......
......ksskmmmmttmmksddk.......
......kdsskkkkkkkksdddk.......
.......kddssssssssdddk........
........kkdddddddddkk.........
..........kkddddddk...........
.....kkkkkkiIddddIikkkkkk.....
...kkLLccckiiirriiikcccCCkk...
..kLLccccckiiirrriikccccCCCk..
.kLLcccccckiiirrriikcccccCCCk.
.kLccccCcckkiirRRikkcCccccCCk.
.kLccccCccckiirrRikccCccccCCk.
.kLccccCccckiirrRikccCccccCCk.
.kLccccCcccckirrRkcccCccccCCk.
.kLccccCcccckirrRkcccCccccCCk.
.kLccccCcccckirrRkcccCccccCCk.
.kLccccCcccckirrRkcccCccccCCk.
""".strip().split('\n')
HAND = """
.kkkkkkkkk.
klsslsslsdk
ksksskssksk
ksksskssksk
ksksskssksk
kdkddkddkdk
.k.kk.kk.k.
""".strip().split('\n')

DIGITS = {'0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['###', '..#', '###', '#..', '###'], '4': ['#.#', '#.#', '###', '..#', '..#'],
          '5': ['###', '#..', '###', '..#', '###'], '8': ['###', '#.#', '###', '#.#', '###']}
def number(q, x, y, text, c):
    for k, ch in enumerate(text): q.art(x + 4 * k, y, DIGITS[ch], {'#': c})

class Lantern(Lamp):
    """a lantern on a wall: it shines to all sides"""
    def on_wall(s, w): Y, X = grid(w); return steps(np.hypot(X - s.x, Y - (FLOOR0 - s.h)), s.wall)
    def on_top(s, w, h, y0): return np.zeros(grid(w)[0].shape, int)
def lantern(q, x, y, on=True):
    """11 wide, 24 high, hung from a bracket; `x` its middle, `y` its top. The light sits at y + 13."""
    r = q.r; r(x - 3, y - 7, x + 3, y - 2, 'lamp'); r(x - 3, y - 7, x + 3, y - 7, 'lampL'); r(x - 1, y - 2, x + 1, y + 3, 'lamp'); r(x - 1, y - 2, x - 1, y + 3, 'lampL'); r(x - 2, y + 3, x + 2, y + 4, 'lamp'); r(x - 4, y + 5, x + 4, y + 6, 'lamp'); r(x - 5, y + 7, x + 5, y + 8, 'lamp'); r(x - 5, y + 7, x + 5, y + 7, 'lampL')
    r(x - 4, y + 9, x + 4, y + 19, 'glow' if on else 'greyD')
    if on: r(x - 1, y + 12, x + 1, y + 17, '#fff0c8')
    for a in (x - 4, x + 4): r(a, y + 9, a, y + 19, 'lamp')
    r(x - 5, y + 20, x + 5, y + 21, 'lamp'); r(x - 2, y + 22, x + 2, y + 23, 'lamp')

# ---- the home page's sun, rectangle for rectangle (src/art/Sunflower.tsx): the large one 14 across, the small one 11 with its rays; two sets of rays, shown in turn
_C, _H, _R = '#ffd94a', '#fff3b0', '#f5b731'
SUN = [(5, 2, 5, 1, _C), (4, 3, 7, 1, _C), (3, 4, 9, 1, _C), (2, 5, 11, 5, _C), (3, 10, 9, 1, _C), (4, 11, 7, 1, _C), (5, 12, 5, 1, _C), (5, 3, 3, 1, _H), (4, 4, 4, 2, _H), (4, 6, 3, 1, _H), (5, 7, 2, 1, _H), (3, 10, 9, 1, _R), (4, 11, 7, 1, _R), (5, 12, 5, 1, _R)]
SUN_RAYS = [(6, 0, 2, 2, _R), (6, 12, 2, 2, _R), (0, 6, 2, 2, _R), (12, 6, 2, 2, _R)], [(1, 1, 2, 2, _R), (11, 1, 2, 2, _R), (1, 11, 2, 2, _R), (11, 11, 2, 2, _R)]
SMALL = [(2, 0, 3, 1, _C), (1, 1, 5, 1, _C), (0, 2, 7, 3, _C), (1, 5, 5, 1, _R), (2, 6, 3, 1, _R), (2, 1, 2, 1, _H), (1, 2, 2, 2, _H)]
SMALL_RAYS = [(3, -2, 1, 1, _R), (3, 8, 1, 1, _R), (-2, 3, 1, 1, _R), (8, 3, 1, 1, _R)], [(-1, -1, 1, 1, _R), (7, -1, 1, 1, _R), (-1, 7, 1, 1, _R), (7, 7, 1, 1, _R)]
def sun(q, x, y, small=False, rays=0):
    """its middle at x, y"""
    q.hot = True
    for a, b, w, h, c in (SMALL + SMALL_RAYS[rays] if small else SUN + SUN_RAYS[rays]): k = 3 if small else 7; q.r(x + a - k, y + b - k, x + a - k + w - 1, y + b - k + h - 1, c)
    q.hot = False
def again(q):
    """a copy of a finished room to draw on, so that `back` can keep its rooms"""
    o = Pic(q.w); o.take(q.im.copy()); o.pl, o.hm, o.z, o.dim = q.pl, q.hm, q.z, q.dim; return o
def shining(q, part, *args): q.hot = True; part(q, *args); q.hot = False

def wash(q, lamps, box, cap=1):
    """the lamps' light on something that stands against the wall (planes TOP and FRONT inside `box`), never more than `cap` steps"""
    x0, y0, x1, y1 = box; o = np.asarray(q.im).copy(); pl = np.asarray(q.pl); lev = np.zeros(pl.shape, int)
    for a in lamps: lev = np.maximum(lev, np.minimum(a.on_wall(q.w), cap))
    inside = np.zeros(pl.shape, bool); inside[y0:y1 + 1, x0:x1 + 1] = True; lev[~(inside & ((pl == TOP) | (pl == FRONT)))] = 0
    for y, x in zip(*np.nonzero(lev)): o[y, x] = lit(tuple(int(v) for v in o[y, x]), lev[y, x])
    q.take(Image.fromarray(o))

def even(*grids):
    for g in grids: assert len({len(r) for r in g}) == 1, [(i, len(r)) for i, r in enumerate(g) if len(r) != len(g[0])]
even(SLIME, SLIME_AIR, SLIME_TV, SHROOM, ZOMBIE, HAND)
