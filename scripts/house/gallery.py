"""The gallery: four pictures of his album, each under its own small brass lamp; the sun-shroom asleep on the bench; a tube TV with a game on.
The picture lamps are always on."""
from functools import lru_cache
import numpy as np
from PIL import Image, ImageDraw
from hand import FIX, FRONT, TOP, Lamp, Pic, compose, contact, cut, figure, frame, grid, mask, posts, put as paste, rgb, stamp, steps
from figures import THO, THO_PAL
from bits import SHROOM, SHROOM_PAL, SLIME_TV, SLIME_PAL, ZED, again
W, AT = 500, -740                                    # width; world x minus the workshop's
TOP_ROW, LEFT = 82, (86, 180, 274, 368)              # the frames: first row, left edges; each 68 x 50
class PictureLamp(Lamp):
    """lights the wall round its frame in two steps, from the lamp's lower edge down"""
    def __init__(s, x, more=0): super().__init__(x); s.more = more
    def on_wall(s, w): Y, X = grid(w); l = steps(np.hypot((X - s.x) / 45, (Y - TOP_ROW - 23) / 39), (.87, 1)); return np.where((Y >= TOP_ROW - 5) & (l > 0), l + s.more, 0)
MAN = (132, 158); BENCH = (212, 312); SHROOM_AT = (247, 158)

# ---- the four pictures, 60 x 42, in flat planes: only the shapes that make each one recognisable
class Leaf:
    def __init__(s, bg): s.im = Image.new('RGB', (60, 42), bg); s.d = ImageDraw.Draw(s.im)
    def r(s, x0, y0, x1, y1, c): s.d.rectangle((x0, y0, x1, y1), fill=c)
    def p(s, c, *xy): s.d.polygon(xy, fill=c)
    def l(s, c, *xy): s.d.line(xy, fill=c)
    def dot(s, c, *xy):
        for a in xy: s.im.putpixel(a, rgb(c))
    def art(s, x, y, rows, key):
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in key and 0 <= x + i < 60 and 0 <= y + j < 42: s.im.putpixel((x + i, y + j), rgb(key[ch]))
def storm_castle():
    p = Leaf('#27232d'); r = p.r
    r(0, 10, 59, 13, '#4a363b'); r(0, 14, 59, 19, '#8a5439'); r(0, 20, 59, 33, '#b87f4a')
    for x, y, w in ((4, 4, 17), (28, 7, 14), (0, 10, 12), (44, 3, 13)): r(x, y, x + w, y + 1, '#3a333d')
    r(0, 17, 8, 18, '#5d4038'); r(44, 17, 59, 18, '#5d4038'); r(0, 24, 7, 25, '#94603c'); r(52, 25, 59, 26, '#94603c')
    p.p('#2b2430', (0, 34), (7, 28), (27, 28), (34, 33), (59, 32), (59, 41), (0, 41))
    p.art(8, 12, ['......k.........', '.....kkk........', '.....kkk........', '.....kkk....k...', '....kkkk...kkk..', '..k.kkkk...kkk..', '..k.kykkk..kyk..', '.kkkkkkkkkkkkk..', '.kkkkkkkkkkkkkk.', '.kykkkykkkkkykk.', 'kkkkkkkkkkkkkkkk', 'kkkkkkkkkkkkkkkk', 'kkkkkkkkkkkkkkkk', 'kkkkkkkkkkkkkkkk', 'kkkkkkkkkkkkkkkk', 'kkkkkkkkkkkkkkkk'], {'k': '#1d1a22', 'y': '#d0944a'})
    p.art(29, 13, ['....hh...........', '...hhhh..........', '...hhhh.....yy...', '...hhhh....yyyy..', '....hh.....yyyy..', '..kkkkkk...yyyy..', '.kkkkkkkk.kyyyyk.', '.kkkKKkkkkkkyykk.', '.kkkKKkkkkkkyykk.', '.kkkKKkkk.kkkkkk.', '.kkkKKkkk.kkkkk..', '.kkkKKkkk..kkkk..', '..kkKKkk..kkkkkk.', '..kkKKkk..kkKKkk.', '..kkKKkkk.kkKKkk.', '.kkkKKkkk.kkKKkkk', '.kkkKKkkkkkkKKkkk', '.kkkKKkkkkkkKKkkk', 'kkkkKKkkkkkkKKkkk', 'kkkkKKkkkkkkKKkkk'], {'k': '#16131b', 'K': '#2c2632', 'h': '#1f181b', 'y': '#e0bd5e'})
    p.l('#f8edc4', 50, 2, 52, 6, 50, 9, 54, 13, 53, 17, 56, 22); p.l('#f8edc4', 52, 11, 48, 13); p.l('#f8edc4', 54, 13, 58, 15)
    for x, y in ((3, 35), (8, 38), (13, 34), (18, 37), (23, 34), (27, 39), (32, 36), (38, 38), (43, 35), (48, 38), (53, 34), (56, 39), (5, 40), (15, 40), (35, 40), (50, 40)): r(x, y, x + 1, y, '#9c3f86'); p.dot('#6b2c60', (x, y + 1))
    return p.im
def golden_field():
    p = Leaf('#8d6688'); r = p.r
    r(0, 8, 59, 15, '#b57568'); r(0, 16, 59, 28, '#cc8f62')
    for x, y, w, c in ((2, 3, 14, '#a97478'), (34, 5, 20, '#a97478'), (0, 11, 16, '#cf8a5e'), (40, 12, 19, '#cf8a5e'), (6, 19, 13, '#e8ae68'), (44, 18, 15, '#e8ae68')): r(x, y, x + w, y + 1, c)
    p.d.ellipse((42, 21, 52, 31), fill='#f6dc94')
    p.p('#7a5868', (0, 27), (7, 24), (15, 27), (30, 28), (50, 28), (59, 25), (59, 29), (0, 29)); r(0, 29, 59, 41, '#b5874a'); r(0, 29, 59, 30, '#e3b04e'); r(40, 29, 54, 31, '#f3d486')
    for x in range(1, 60, 3): h = (5, 8, 6, 9, 5, 7)[x * 5 % 6]; r(x, 41 - h, x, 41, '#8a5a24'); r(x + 1, 42 - h, x + 1, 41, '#cba262')
    p.art(17, 5, ['....................k...', '....................k...', '...........www.....k....', '..........wwwww....k....', '.........vwwwww...sk....', '.........vwwwww...s.....', '.......s..vwww..ii......', '.......s..ggggg.ii......', '........iigggggii.......', 'ggg.....iirgggrii.......', '.gggggg.irrrrrrri.......', '....ggggrrrrrrrr........', '.......rrrrrrrrrr.......', '......rrrrrrrrrrrr......', '.....RrrrrrrRrrrrrr.....', '....RRrrrrrRRrrrr.rr....', '...RRRrrrrRRkkkkr...r...', '..RRR.RrrRR.kkkk........', '..RR...RR...skks........', '............s..s........', '............k..k........', '............k..k........', '............k..k........', '............k..k........', '............k..k........', '............k..k........', '............k..k........', '............k..k........'],
          {'w': '#ece6e2', 'v': '#b9aebc', 's': '#e3b394', 'i': '#efe4d4', 'g': '#a78f86', 'r': '#8e3038', 'R': '#652330', 'k': '#2a2130'})
    for x, y in ((3, 13), (8, 17), (13, 21)):                                            # tall ears of wheat, leaning right
        for j in range(41 - y): p.dot('#7a4c24', (x + max(0, 7 - j) // 3, y + j))
        for j in range(8): r(x + (7 - j) // 3, y + j, x + 1 + (7 - j) // 3, y + j, '#e6bc62' if j % 2 else '#a8712e')
    return p.im
def artanis():
    p = Leaf('#4a5b54'); r = p.r; c, d = '#54405f', '#3b2d47'
    p.p(c, (0, 0), (21, 0), (15, 7), (9, 9), (7, 16), (0, 19)); p.p(c, (0, 27), (7, 30), (12, 36), (20, 41), (0, 41)); p.p(c, (45, 0), (59, 0), (59, 41), (36, 41), (45, 35), (50, 29))
    p.p(d, (0, 0), (11, 0), (6, 6), (0, 9)); p.p(d, (0, 33), (6, 36), (9, 41), (0, 41)); p.p(d, (52, 30), (59, 26), (59, 41), (44, 41))
    p.p('#7d2f33', (46, 5), (52, 1), (59, 2), (59, 22), (53, 20), (47, 14)); p.p('#a24440', (46, 5), (52, 1), (59, 2), (59, 7), (51, 8)); r(49, 8, 50, 8, '#f0b050')     # the beast: brow, eye, teeth, tusk
    for x in (46, 48, 50, 52): p.dot('#e8dcc0', (x, 13), (x, 14))
    p.p('#d9c7a0', (42, 23), (49, 21), (56, 17), (58, 20), (50, 24))
    p.art(12, 2, ['........w......w..........', '.......ww......ww.........', '....w..ww.bbb..ww..w......', '....w..wg.bBb..gw..w......', '....ww.wg.bBb..gw.ww......', '....gw.wgbbBbb.gw.wg......', '.....gwwgbBBBb.gwwg.......', '......gwwwgbgwwwwg........', '...wwwwggwwwwwggwwwww.....', '..wwwwwwgwgwgwgwwwwwww....', '.wwggwwwgwbwbwgwwwggww....', '.wgwwgwwggwgwggwwgwwgw....', '.wwggwwNwwgggwwNwwggww....', '..wwww.NwwwwwwwN.wwww.....', '...NN..gwwbbbwwg..NNN.....', '..NNN..gwwbBbwwg..NNN.....', '..NNN...gwwbwwg...NNN.....', '.gNNg...ggwwwgg...gNNg....', '.gNN....wgggggw....NNg....', '........wwgwgww....bb.....', '.......wwNgwgNww...bB.....', '.......wNNgwgNNw...bBb....', '......wwNNwwwNNww...Bb....', '......wNN.gwg.NNw...Bb....', '......NNN.gwg.NNN...bBb...', '......wNw..g..wNw....Bb...', '.....wwNw.....wNww...Bb...', '.....wgww.....wwgw...bB...', '.....wgw.......wgw....B...', '....wwgw.......wgww...b...', '....wwww.......wwww.......', '...gwwwg.......gwwwg......', '...ggggg.......ggggg......'],
          {'w': '#dcd3be', 'g': '#b98d3e', 'b': '#8cc8f4', 'B': '#e4f4ff', 'N': '#33415f'})
    for i in range(10): r(12 - i, 21 + i, 13 - i + (i < 7), 21 + i, '#8fe07a' if i % 9 else '#d8f7c8')      # the green blade
    return p.im
def moon_lord():
    p = Leaf('#232b4c'); r = p.r
    for xy in ((3, 3), (12, 7), (20, 2), (26, 9), (33, 4), (17, 13), (36, 12), (8, 15), (30, 15)): p.dot('#c9cbe0', xy)
    p.d.ellipse((24, 4, 32, 12), fill='#a99db8'); r(27, 6, 28, 7, '#8a7f9c'); r(29, 9, 30, 9, '#8a7f9c')
    p.p('#4c4a78', (0, 29), (8, 20), (15, 26), (23, 19), (32, 27), (41, 20), (50, 27), (59, 22), (59, 34), (0, 34)); r(0, 32, 59, 41, '#2f5a4a'); r(0, 32, 59, 32, '#4f8a62'); r(0, 38, 59, 41, '#4e3a36'); r(0, 38, 59, 38, '#2a4a3e')
    for x, a, b in ((4, '#4fb898', '#a6e8d0'), (13, '#4a8fd8', '#a8d4f8'), (22, '#d8743c', '#f6c07a'), (31, '#a45ac8', '#dba6ee')):                                         # four pillars of light
        r(x + 1, 17, x + 4, 31, a); r(x, 18, x + 5, 27, a); r(x + 2, 18, x + 3, 28, b); p.dot(a, (x, 15), (x + 2, 15), (x + 5, 15), (x + 2, 16), (x + 4, 16))
    p.art(35, 1, ['.........tttt............', '.......bbtttttbb.........', '......bbbbttbbbbb........', '......bbbbbbbbbbb....b.b.', '......bbkkbbbkkbb..b.b.bb', '......bktgkbkgtkb..bbbbbb', '......bbkkbbbkkbb..bbkkbb', '......bbbbkgkbbbb..bkgtkb', '.......bbbbkbbbb...bbkkbb', '......ttbbbbbbbtt...bbbb.', '.....ttbtbtbtbtbtt..bbb..', '.....t.tt.t.t.t.tt.bbbb..', '....tt.t.tt.t.tt.ttbbb...', '....t.tt.t..tt.t..tbb....', '.b.b..t..t...t.tt.t......', '.bbbb.t.tt...t..t........', 'bbkkbbt.t...tt..t........', 'bkgtkb..t...t............', 'bbkkbb..t................', '.bbbb....................', '..bb.....................'],
          {'b': '#a8977a', 'k': '#4a4238', 't': '#4fc0a0', 'g': '#c8fae4'})
    p.art(1, 26, ['.gg....', '.gk....', 'gggkkkk', '.gg....', '.gg....', 'g..g...'], {'g': '#8fb0b4', 'k': '#3fd0a8'}); p.art(50, 26, ['.yy...', '.yyyy.', 'yyyyyy', '.yyyyy', '.yy.y.', 'y..y..'], {'y': '#e8a83c'}); p.art(41, 27, ['.vv.', 'vvvv', '.vvp', '.vv.', 'v..v'], {'v': '#7a4ab0', 'p': '#e0a0f0'})
    return p.im
PICTURES = (storm_castle, golden_field, artanis, moon_lord)
def frames(q, which=range(4), bright=None):
    r = q.r; q.z = FIX
    for i in which:
        x, paint = LEFT[i], PICTURES[i]
        y = TOP_ROW; r(x, y, x + 67, y + 49, '#80674c'); r(x, y, x + 67, y, '#a08460'); r(x + 2, y + 2, x + 65, y + 47, '#171923'); q.im.paste(paint(), (x + 4, y + 4))
        m = x + 34; r(m - 1, y - 7, m + 1, y - 1, 'brassD'); r(m - 13, y - 9, m + 13, y - 6, 'brass'); r(m - 13, y - 9, m + 13, y - 9, '#e2c078'); r(m - 13, y - 6, m + 13, y - 6, 'brassD'); r(m - 11, y - 5, m + 11, y - 5, '#fff6d2' if i == bright else 'glow')

# ---- floor
LEAF = {'a': '#47704a', 'b': '#5f8a58', 'd': '#31523a'}
# broad leaves, drawn once each
LEVEL = ['....aaaaa.....', '..aaabbbbaa...', '.aabbbbbbbba..', 'aabbbbbbbbbba.', 'aaaaaaaaaaaaad', '.aaaaaaaaaaaad', '..aaaaaaaaad..', '....dddddd....']
DROOP = ['.......aaaaa..', '....aabbbbbaa.', '..aabbbbbbbbaa', '.abbbbbbbbaaad', 'abbbbbbaaaaaad', 'abbbaaaaaaaad.', 'aaaaaaaaadd...', '.aaaaaddd.....', '..ddd.........']
RISING = ['.aaa........', 'aabbaa......', 'abbbbbaa....', 'aabbbbbbaa..', '.aabbbbbbaa.', '..aaaaaaaaa.', '...ddaaaaaad', '.....ddddaad', '..........dd']
UPRIGHT = ['...a....', '..aab...', '..aabb..', '.aaabbb.', '.aaabbb.', 'aaaabbbb', 'aaaabbbb', '.aaabbbb', '.aaabbb.', '..aabb..', '...ab...', '...dd...']
def plant(q):
    """a rubber plant: broad leaves round one stem, the old ones hang, the young ones rise"""
    r = q.r; q.z = FIX; x = 50; r(x, 128, x + 1, 190, '#5a4a34'); q.art(x - 3, 117, UPRIGHT, LEAF)
    for g, y, left, off in ((DROOP, 168, True, 1), (DROOP, 173, False, 0), (LEVEL, 157, False, 2), (DROOP, 156, True, 0), (LEVEL, 146, True, 3), (LEVEL, 144, False, 0), (RISING, 133, True, 0), (RISING, 130, False, 1)):
        w = len(g[0]); k = [l[::-1] for l in g]; q.art(x - w - off if left else x + 2 + off, y, g if left else k, LEAF); s = y + (4 if g is not RISING else 7); r(x - off - 1, s, x, s, LEAF['d']) if left else r(x + 1, s, x + 2 + off, s, LEAF['d'])
    r(x - 13, 189, x + 14, 192, '#b28b64'); r(x - 11, 193, x + 12, 210, '#946b50'); r(x + 8, 193, x + 12, 210, '#7b5740'); r(x - 10, 211, x + 11, 212, '#7b5740')
def bench(q):
    r = q.r; x0, x1 = BENCH; q.z = FRONT
    for x in (x0 + 7, x1 - 12): r(x, 192, x + 5, 212, 'woodM'); r(x, 192, x, 212, 'wood'); r(x + 4, 192, x + 5, 212, 'woodD')
    r(x0 + 3, 190, x1 - 3, 193, 'wood'); r(x0 + 3, 193, x1 - 3, 193, 'woodD'); r(x0, 184, x1, 189, '#8e3f3b'); r(x0, 188, x1, 189, '#6b2f31'); q.z = FIX; r(x0, 179, x1, 183, '#a9524b'); r(x0 + 1, 179, x1 - 1, 179, '#bd675c')
def cabinet(q):
    """a low cabinet; the console stands in its open shelf"""
    r = q.r; x0, x1 = 392, 474; q.z = TOP; r(x0, 176, x1, 180, 'wood'); r(x0, 176, x1, 176, 'woodL'); q.z = FRONT; r(x0, 181, x1, 209, 'woodM'); r(x0, 181, x1, 181, 'woodD'); r(x0 + 3, 210, x0 + 7, 212, 'woodX'); r(x1 - 7, 210, x1 - 3, 212, 'woodX')
    r(x0 + 4, 185, x0 + 45, 206, 'woodX'); r(x0 + 4, 205, x0 + 45, 206, 'wood')
    r(x0 + 50, 185, x1 - 4, 206, 'wood'); r(x0 + 52, 187, x1 - 6, 204, '#7a6041'); r(x0 + 54, 194, x0 + 55, 197, 'handle')
def tv(q):
    """a tube TV; the home page's slime on its screen is a sprite"""
    r = q.r; q.z = FIX; x, y = 395, 140
    for i in range(6): q.dot('grey', (x + 19 - i, y - 1 - i), (x + 25 + i, y - 1 - i))                                   # the aerial
    r(x, y, x + 46, y + 33, '#3a3f52'); r(x, y, x + 46, y + 1, '#565d75'); r(x + 45, y + 2, x + 46, y + 33, '#2a2e3e'); r(x + 3, y + 34, x + 8, y + 35, 'lamp'); r(x + 38, y + 34, x + 43, y + 35, 'lamp')
    r(x + 3, y + 4, x + 34, y + 29, '#1b1e2a'); r(x + 38, y + 5, x + 42, y + 9, 'greyL'); r(x + 40, y + 5, x + 40, y + 6, 'ink'); r(x + 38, y + 12, x + 42, y + 16, 'greyL'); r(x + 41, y + 13, x + 42, y + 13, 'ink')
    for b in range(20, 30, 2): r(x + 38, y + b, x + 42, y + b, '#1b1e2a')
    screen(q)
def screen(q): r = q.r; q.z = FIX; x, y = 395, 140; r(x + 5, y + 6, x + 32, y + 27, '#27406a'); r(x + 24, y + 9, x + 28, y + 12, 'moon'); r(x + 5, y + 23, x + 32, y + 24, '#5c8a55'); r(x + 5, y + 25, x + 32, y + 27, '#6b4f38')
def tv_slime(q): q.z = FIX; q.art(403, 154, SLIME_TV, SLIME_PAL)
def console(q):
    r = q.r; q.z = FIX; x, y = 401, 195
    r(x, y, x + 31, y + 9, 'greyL'); r(x, y, x + 31, y + 1, 'white'); r(x, y + 7, x + 31, y + 9, 'grey'); r(x + 7, y - 1, x + 21, y + 1, '#4d5168'); r(x + 3, y + 4, x + 5, y + 5, 'red'); r(x + 25, y + 4, x + 28, y + 5, 'greyD'); r(x + 12, y + 8, x + 13, y + 8, 'ink'); r(x + 18, y + 8, x + 19, y + 8, 'ink')
    for i, cx in enumerate((444, 460)):                                                                                       # two controllers on the cabinet, their leads
        q.art(cx, 174, ['..ggggggggg..', '.gwwkwwwwwrg.', 'gwwkkkwwwrwwg', 'gwwwkwgwwwwwg', 'ggggg...ggggg'], {'g': '#5d6379', 'w': 'greyL', 'k': 'ink', 'r': 'red'})
    r(440, 180, 465, 180, 'lead'); r(465, 178, 465, 180, 'lead'); r(450, 178, 450, 180, 'lead'); r(440, 180, 440, 200, 'lead'); r(433, 200, 440, 200, 'lead')
def shroom(q, peek=False):
    """the sun-shroom, asleep on the bench; `peek`: one eye open"""
    x, y = SHROOM_AT; g = list(SHROOM)
    if peek:
        for j, c in ((16, 'wkkw'), (17, 'wkkw'), (18, 'wkkw')): g[j] = g[j][:8] + c + g[j][12:]
    paste(q, figure(g, SHROOM_PAL, x, y), x, y)
def zed(q, k): x, y = SHROOM_AT; q.z = FIX; q.art(x + (27, 33)[k], y - (9, 19)[k], ZED[k], {'#': 'cream'})

# ---- the room
SHADES = [(12, 20, 499, 25), (36, 201, 66, 213), (218, 194, 306, 199), (212, 201, 312, 214), (388, 180, 391, 199), (388, 201, 478, 214), (475, 180, 477, 199)] + [(x + 2, TOP_ROW + 50, x + 65, TOP_ROW + 51) for x in LEFT]
@lru_cache(None)
def _room(bright=None):
    q = Pic(W); frame(q, AT, False); bench(q); cabinet(q); posts(q, True, False)
    compose(q, [PictureLamp(x + 33.5, int(i == bright)) for i, x in enumerate(LEFT)], shade=mask(W, *SHADES), dark=mask(W, (212, 190, 312, 214)))
    frames(q, bright=bright); plant(q); tv(q); console(q); return q
def back(on=True): return again(_room())
# `shroom`, the two Zs and `tvSlime` are the approved picture; `picture0` to 3 and `tv` are here for their rim, `bright0` to 3 are a picture under its brighter lamp. x...: what keeps its colour in the X-ray.
MOVES = {**{f'picture{i}': lambda q, on, i=i: stamp(q, _room(), lambda k: frames(k, [i])) for i in range(4)}, **{f'bright{i}': lambda q, on, i=i: cut(q, _room(i), _room()) for i in range(4)},
         'shroom': lambda q, on: shroom(q), 'shroomPeek': lambda q, on: shroom(q, True), 'zed0': lambda q, on: zed(q, 0), 'zed1': lambda q, on: zed(q, 1),
         'tv': lambda q, on: stamp(q, _room(), cabinet, tv, console), 'tvSlime': lambda q, on: tv_slime(q), 'xScreen': lambda q, on: screen(q)}
def picture(on=True):
    """the approved picture"""
    q = back(on)
    for n in ('shroom', 'zed0', 'zed1', 'tvSlime'): MOVES[n](q, on)
    contact(q, MAN[0] + 2, 229, 24); paste(q, figure(THO, THO_PAL, *MAN), *MAN); return q.im
