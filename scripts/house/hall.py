"""The hall: his working life climbs along the stairs as a git graph, one node for every start, one thin branch for every project.
The lantern is always on. The stairs are not in here: shell.py draws them over the room."""
from functools import lru_cache
import numpy as np
from hand import FIX, TOP, Pic, compose, contact, figure, frame, mask, posts, put as paste, stamp
from figures import THO, THO_PAL
from bits import Lantern, again, lantern, number
W, AT = 240, -240                                    # width; world x minus the workshop's
LIGHT = Lantern(224, h=105, wall=(0, 22, 40, 62)); MAN = (112, 158)
# the main line runs parallel to the steps; s counts along it from its foot
FOOT, D = np.array([206., 147.]), np.array([-9, -11]) / 202 ** .5
at = lambda s: FOOT + D * s
LINE, END = '#b9bfd0', 163
STARTS = [(0, '2018', 'cap', '#c9a45c'), (40, '2022', 'note', '#6fb3a6'), (74, '2024', 'bubble', '#c0708a'), (108, '2025', 'code', '#6f9ad0')]
BRANCH = [(40, 27, -1, 'yokara'), (74, 27, -1, 'suzu'), (108, 48, 1, 'cbpo'), (108, 48, 2, 'ca2t'), (108, 48, -1, 'theavotree'), (108, 48, -2, 'singlekey')]     # from, length, lane (right of the main line: +), project
def lane(s, n, k):
    """the corners of a branch: right of the line it leaves upwards and comes back level, left of it the other way round"""
    a, b = at(s), at(s + n); up, side = np.array([0., -11. * abs(k)]), np.array([9. * k, 0.])
    return [a, a + up, b + side, b] if k > 0 else [a, a + side, b - up, b]
HUE = dict(yokara='#6fb3a6', suzu='#c0708a', cbpo='#c9a45c', ca2t='#6f9ad0', theavotree='#7da468', singlekey='#b8685c')
SIGN = {'cap': ['......k......', '....kkkkk....', '..kkkkkkkkk..', 'kkkkkkkkkkkkk', '..kkkkkkkkky.', '...KkkkkkK.y.', '...KKkkkKK.y.', '...KKKKKKK.yy', '....KKKKK..yy'], 'note': ['....kkkkkk', '....kkkkkk', '....k....k', '....k....k', '....k....k', '....k....k', '..kkk..kkk', '.kkkk.kkkk', '.kkk..kkk.'],
        'bubble': ['.ppppppppp.', 'ppppppppppp', 'pppwwpwwppp', 'ppwwwwwwwpp', 'ppwwwwwwwpp', 'pppwwwwwppp', 'ppppwwwpppp', '.ppppwpppp.', '..ppp......', '..pp.......'], 'code': ['...b...n.b...', '..bb...n.bb..', '.bb...nn..bb.', 'bb....n....bb', 'bb...nn....bb', 'bb...n.....bb', '.bb.nn....bb.', '..bbn....bb..', '...bn....b...']}
INKS = {'p': '#8a4a74', 'k': '#23283f', 'K': '#3d4968', 'y': '#a87c20', 'w': '#f4ecd8', 'b': '#2f5a90', 'n': '#6b4a2c'}
def path(q, pts, c, thick=1):
    """a line through the points, whole pixels, `thick` wide"""
    for a, b in zip(pts, pts[1:]):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1]))) + 1
        for i in range(n + 1): x, y = np.rint(a + (b - a) * i / n).astype(int); q.r(int(x), int(y), int(x) + thick - 1, int(y), c)
def node(q, x, y, c, bright=False):
    rows = ['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..']
    if bright: q.art(x - 3, y - 4, ['..#####..', '.#######.', *['#########'] * 5, '.#######.', '..#####..'], {'#': c}); q.art(x - 2, y - 3, rows, {'#': BRIGHT}); return
    q.art(x - 2, y - 3, rows, {'#': LINE}); q.art(x - 1, y - 2, ['.###.', '#####', '#####', '#####', '.###.'], {'#': c})
BRIGHT = '#fff6d2'
def plaque(q, x, y, year, sign, bright=False):
    r = q.r; r(x + 1, y + 23, x + 22, y + 24, '#1f263d'); r(x, y, x + 21, y + 22, 'woodL' if bright else 'wood'); r(x, y, x + 21, y, 'handle' if bright else 'woodL'); r(x, y + 22, x + 21, y + 22, 'wood' if bright else 'woodD'); r(x + 2, y + 2, x + 19, y + 13, BRIGHT if bright else 'cream'); g = SIGN[sign]
    q.art(x + 11 - (len(g[0]) + 1) // 2, y + 3 + (10 - len(g)) // 2, g, INKS); number(q, x + 3, y + 16, year, BRIGHT if bright else 'cream')
PLAQUE = {y: (int(at(s)[0]) + 10, int(at(s)[1]) - 14) for s, y, _, _ in STARTS}
def branch(q, s, n, k, p, bright=False):
    c = lane(s, n, k); path(q, c, SHINE[p] if bright else HUE[p]); x, y = (int(v) for v in ((c[1] + c[2]) / 2).round()); d = 2 if bright else 1
    q.r(x - d, y - 1, x + d, y + 1, SHINE[p] if bright else HUE[p]); q.r(x - 1, y - d, x + 1, y + d, SHINE[p] if bright else HUE[p])
SHINE = dict(yokara='#b4f2e6', suzu='#ffbcd4', cbpo='#ffe3a0', ca2t='#bcd8ff', theavotree='#cdf2b8', singlekey='#ffb8a8')
def start(q, year, *parts, bright=False):
    """`parts`: node, plaque"""
    s, _, sign, c = next(a for a in STARTS if a[1] == year); x, y = (int(v) for v in at(s).round())
    if 'node' in parts: node(q, x, y, c, bright)
    if 'plaque' in parts: plaque(q, *PLAQUE[year], year, sign, bright)
def history(q):
    """the line with all its branches and nodes"""
    q.z = FIX
    for b in BRANCH: branch(q, *b)
    path(q, [at(0), at(END)], LINE, 2)
    for s in STARTS: start(q, s[1], 'node')
def graph(q):
    history(q)
    for s in STARTS: start(q, s[1], 'plaque')
def shelf(q):
    """a low shelf with one pair of shoes"""
    r = q.r; x0, x1 = 26, 72; q.z = TOP; r(x0, 186, x1, 189, 'woodL'); q.z = FIX; r(x0, 190, x1, 191, 'woodM'); r(x0 + 2, 192, x0 + 4, 212, 'woodM'); r(x1 - 4, 192, x1 - 2, 212, 'woodM'); r(x0 + 5, 192, x1 - 5, 203, 'woodX'); r(x0 + 2, 204, x1 - 2, 206, 'wood'); r(x0 + 2, 206, x1 - 2, 206, 'woodD')
    for x in (34, 50): q.art(x, 178, ['rrrrr.........', 'rRRRrr........', 'rrrrrrw.......', 'rrrrrrrwr.....', 'rrrrrrrrwrrr..', 'rrrwwrrrrrrrr.', 'rrrrrrrrrrrwww', 'wwwwwwwwwwwwww', 'WWWWWWWWWWWWWW'], {'r': '#8e4a42', 'R': '#4f2529', 'w': '#dcd6c6', 'W': '#a39a84'})
def umbrella(q):
    """closed, hung on a hook under the stairs"""
    r = q.r; q.z = FIX; x = 92; r(x - 10, 133, x + 9, 138, 'woodM'); r(x - 10, 133, x + 9, 133, 'woodL'); r(x - 10, 138, x + 9, 138, 'woodD'); r(x - 3, 135, x - 2, 141, 'greyL'); r(x - 3, 141, x + 1, 142, 'greyL')
    q.art(x - 5, 139, ['.hhhhh..', 'hhh.hhh.', 'hh...hh.', '......hh', '......hh', '......hh'], {'h': 'handle'}); x += 1; r(x, 145, x + 1, 198, 'handle')
    for i in range(38): w = 1 + (i > 2) + (i > 6) + (i > 11) if i < 24 else max(0, (38 - i) // 4); r(x - w, 154 + i, x + 1 + w, 154 + i, '#3f6f78'); r(x + 1 + max(w - 1, 0), 154 + i, x + 1 + w, 154 + i, '#2c525a'); q.dot('#5f939a', (x - w, 154 + i))
    r(x - 3, 177, x + 4, 178, 'cream')

# ---- the hall
@lru_cache(None)
def _room():
    q = Pic(W); frame(q, AT); shelf(q); posts(q, True, False)
    compose(q, [LIGHT], shade=mask(W, (12, 20, W - 1, 25), (22, 190, 25, 199), (22, 201, 76, 213)))
    graph(q); umbrella(q); lantern(q, 224, 83); return q
def back(on=True): return again(_room())
def spark(q, c): x, y = (int(v) for v in np.rint(FOOT)); q.r(x, y, x + 1, y + 1, c)
# Brighter ones lie over those of `back()` while a thing answers. `spark` lies at the foot of the line; look.ts sends it up. x...: what keeps its colour in the X-ray.
MOVES = {**{f'branch-{b[3]}': lambda q, on, b=b: branch(q, *b) for b in BRANCH}, **{f'bright-{b[3]}': lambda q, on, b=b: branch(q, *b, True) for b in BRANCH},
         **{f'start-{s[1]}': lambda q, on, y=s[1]: start(q, y, 'node', 'plaque') for s in STARTS}, **{f'node-{s[1]}': lambda q, on, y=s[1]: start(q, y, 'node', bright=True) for s in STARTS},
         **{f'plaque-{s[1]}': lambda q, on, y=s[1]: start(q, y, 'plaque', bright=True) for s in STARTS}, 'spark': lambda q, on: spark(q, 'data2'), 'sparkTail': lambda q, on: spark(q, 'data'), 'xHistory': lambda q, on: history(q)}
def picture(on=True):
    """the approved picture without its stand-in for the stairs"""
    q = back(on); contact(q, MAN[0] + 2, 229, 24); paste(q, figure(THO, THO_PAL, *MAN), *MAN); return q.im
