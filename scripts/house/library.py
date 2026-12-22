"""The library: his six projects stand in the bookcase as six big volumes. The terminal on the small desk lists the same six."""
from functools import lru_cache
import numpy as np
from PIL import Image
from hand import FIX, FRONT, RAMP, TOP, WALL, Lamp, Pic, compose, contact, figure, frame, lit, mask, posts, put as paste, rgb, stamp, window
from figures import THO, THO_PAL
from bits import again, shining, wash
W, AT = 480, 0                                       # width; world x minus the workshop's
RAMP['wall green'] = ['#21322f', '#293c39', '#35463f', '#444f45', '#54594c', '#676555']
RAMP['dot green'] = ['#1c2b28', '#22332f', '#2e3e38', '#3b473e', '#4b5145', '#5d5c4e']
RAMP['board green'] = ['#2f423e', '#384e49', '#455850', '#56625a', '#686d60', '#7a786a']
LAMP = Lamp(340, h=92, open=.85, wall=(36, 52, 70, 98), top=(20, 34, 50, 70)); MAN = (85, 158); WINDOW = (401, 62)
CASE = (112, 82)                                     # left top corner of the bookcase; 208 wide, 131 high
BAY, UP, SHELF = 64, 4, (86, 117, 148, 179)          # width of a bay, of an upright; first row of each shelf's 27 rows
C = dict(back='#1b2321', amber='#e8a23c', amberD='#96642a', tube='#191511', shell='#a39a84', shellL='#bdb49c', shellD='#7c745f', red='#8e3f3b', redL='#a9524b', redD='#6b2f31', redX='#4f2529', leaf='#47704a', leafL='#5f8a58', leafD='#31523a')

# ---- books: calm blocks of three to six equal ones (count, width, height, colour); a number alone is a gap
SPINE = {'plum': ('#5f424b', '#48323a', '#9a7f76'), 'slate': ('#465977', '#35445d', '#8d9ab3'), 'moss': ('#4d6350', '#3a4c3d', '#94a287'), 'rust': ('#7a4a3c', '#5e382f', '#b88f72'), 'sand': ('#8f8268', '#70654f', '#c4b798'), 'teal': ('#3d636a', '#2e4b52', '#86a5a6'), 'bark': ('#5d4a37', '#46382b', '#a08a68')}
ROWS = {(0, 0): [(5, 4, 22, 'slate'), (4, 3, 19, 'sand'), 6, (5, 5, 21, 'moss')], (1, 0): [(6, 4, 20, 'plum'), 8, (4, 5, 23, 'bark'), (4, 3, 18, 'slate')], (2, 0): [(4, 5, 22, 'teal'), (6, 3, 19, 'rust'), (5, 4, 21, 'sand')],
        (0, 1): [(5, 3, 20, 'rust'), 15, (3, 5, 22, 'teal'), (5, 3, 18, 'plum')], (1, 1): [21, (4, 4, 21, 'slate'), 15, (4, 3, 18, 'moss')], (2, 1): [(4, 4, 21, 'plum'), 15, (6, 3, 19, 'slate'), (3, 4, 22, 'bark')],
        (0, 2): [(4, 4, 21, 'sand'), (4, 4, 18, 'slate'), 15, (4, 4, 22, 'bark')], (1, 2): [21, (5, 4, 22, 'teal'), 15, 1], (2, 2): [(5, 3, 19, 'moss'), (4, 4, 22, 'rust'), 15, (4, 4, 20, 'teal')],
        (0, 3): [(6, 5, 23, 'plum'), 4, (6, 5, 21, 'bark')], (1, 3): [21, (5, 5, 22, 'moss'), (4, 4, 19, 'rust')], (2, 3): [(4, 5, 20, 'slate'), (5, 4, 23, 'sand'), 5, (5, 3, 19, 'plum')]}
# the six volumes: project, bay, shelf, x in the bay, cloth, its dark side, sign
VOLUMES = [('cbpo', 0, 1, 15, '#a5813f', '#7c5f2e', 'parcel'), ('ca2t', 0, 2, 32, '#4f6f9c', '#3a5478', 'shield'), ('theavotree', 1, 1, 38, '#5d8350', '#45633d', 'avocado'), ('singlekey', 1, 2, 42, '#9c4c44', '#763835', 'key'), ('suzu', 2, 1, 16, '#7a5a8a', '#5c436a', 'bubble'), ('yokara', 2, 2, 31, '#3f8580', '#2f6562', 'note')]
SIGN = {'parcel': ['..bbbttbbb', '.bbbttbbbB', 'bbbttbbbBB', 'BBBBttBBBB', 'aaaattaaBB', 'aaaattaaBB', 'aaaaaaaaBB', 'akkkaaaaB.', 'aaaaaaaa..'],
        'shield': ['nnnnnnnnnn', 'nllllllNNn', 'nlllllkNNn', 'nllllkkNNn', 'nlkllkNNNn', 'nlkkkkNNNn', '.nlkkNNNn.', '..nllNNn..', '...nnnn...'],
        'avocado': ['...ggg....', '..gvvvg...', '..gvvvg...', '.gvvvvvg..', '.gvrrvvg..', 'gvrrrrvvg.', 'gvrrRrvvg.', 'gvvrrvvvg.', '.ggvvvgg..', '...ggg....'],
        'key': ['...yyyy...', '..yy..yy..', '..yy..yy..', '...yyyy...', '....yy....', '....yy....', '....yyyy..', '....yy....', '....yyyy..', '....yyy...'],
        'bubble': ['.pppppppp.', 'pppppppppp', 'ppwwppwwpp', 'pwwwwwwwwp', 'ppwwwwwwpp', 'pppwwwwppp', 'ppppwwpppp', '.pppppppp.', '..ppp.....', '..pp......'],
        'note': ['....kkkkkk', '....kkkkkk', '....k....k', '....k....k', '....k....k', '....k....k', '..kkk..kkk', '.kkkk.kkkk', '.kkk..kkk.']}      # the same sign as on the plaque of 2022 in the hall
INKS = {'b': '#c09a66', 'B': '#7d5a34', 'a': '#a87e4c', 't': '#5e4226', 'y': '#a87c20', 'Y': '#7a591a', 'k': '#23283f', 'n': '#2f4a72', 'N': '#4f76ac', 'l': '#7f9fca', 'g': '#33552f', 'v': '#9ab05c', 'p': '#8a4a74', 'w': '#f4ecd8', 'r': '#83502c', 'R': '#5a3520'}
def volume_at(v): return CASE[0] + UP + v[1] * (BAY + UP) + v[3], SHELF[v[2]] + 1
def volume(q, v):
    """each a sprite of its own: it comes out of its gap when he uses it"""
    r = q.r; q.z = FRONT; x, y = volume_at(v); c, d = v[4:6]
    r(x, y, x + 13, y + 25, c); r(x + 13, y, x + 13, y + 25, d); r(x, y + 2, x + 12, y + 2, 'brass'); r(x, y + 22, x + 12, y + 22, 'brass'); r(x + 1, y + 6, x + 12, y + 17, 'cream'); g = SIGN[v[6]]; q.art(x + 2, y + 7 + (10 - len(g)) // 2, g, INKS)
def bookcase(q):
    r = q.r; x0, y0 = CASE; x1, y1 = x0 + 207, 212
    q.z = FRONT; r(x0, y0, x1, y1, C['back'])
    for (b, s), row in ROWS.items():
        x, foot = x0 + UP + b * (BAY + UP), SHELF[s] + 26; end = x + BAY
        for k in row:
            if isinstance(k, int): x += k; continue
            n, w, h, c = k; a, d, l = SPINE[c]
            for _ in range(n):
                if x + w > end: break
                r(x, foot - h + 1, x + w - 1, foot, a); r(x + w - 1, foot - h + 1, x + w - 1, foot, d); r(x, foot - h + 4, x + w - 2, foot - h + 4, l); x += w
    for b in range(4): x = x0 + b * (BAY + UP); r(x, y0, x + 3, y1, 'wood'); r(x + 3, y0, x + 3, y1, 'woodM')
    for y in SHELF[1:]: r(x0 + 4, y - 4, x1 - 4, y - 3, 'woodL'); r(x0 + 4, y - 2, x1 - 4, y - 1, 'woodD')
    r(x0 - 2, y0, x1 + 2, y0 + 1, 'woodL'); r(x0 - 2, y0 + 2, x1 + 2, y0 + 3, 'wood'); r(x0, 206, x1, y1, 'wood'); r(x0, 206, x1, 206, 'woodL'); r(x0, 211, x1, 212, 'woodM')
    r(x0 + 2, 113, x1 - 2, 113, 'brass'); r(x0 + 2, 114, x1 - 2, 114, 'brassD')
def ladder(q):
    """hangs with two hooks on the brass rail, stands on two wheels"""
    r = q.r; q.z = FIX; x = CASE[0] + 72
    for a in (x, x + 16): r(a, 108, a + 2, 211, 'handle'); r(a + 2, 108, a + 2, 211, 'brassD'); r(a - 1, 111, a + 3, 115, 'lamp'); r(a, 211, a + 2, 214, 'lamp')
    for y in range(122, 210, 12): r(x + 3, y, x + 15, y + 1, 'handle'); r(x + 3, y + 2, x + 15, y + 2, 'brassD')
PLANT = """
..............aa..............
.......aa....abba....aa.......
......abba..abbba...abba......
.......abba.abba...abba.......
..aaa...abbaabba..abba..aaa...
.abbbaa..abbabba.abba.aabbba..
..aabbba.dabbaabbabaabbbaa....
.....abbbadabbabbaabbba.......
...aaaadabbabbaabbbadaaaaa....
..abbbbaaadabbabbadaaabbbbba..
.abaaaadddddadadadddddaaaaaba.
.aa...dd..ddddddddddd...dd.aa.
.a....d...................d.a.
.....dd...................dd..
.....ad....................da.
....aad....................daa
....aa......................aa
.....a......................a.
""".strip('\n').split('\n')
def plant(q):
    """a trailing plant on top of the bookcase"""
    r = q.r; q.z = FIX; x = 282
    q.art(x - 5, 58, PLANT, {'a': C['leaf'], 'b': C['leafL'], 'd': C['leafD']}); r(x, 69, x + 19, 71, '#b28b64'); r(x + 1, 72, x + 18, 81, '#946b50'); r(x + 15, 72, x + 18, 81, '#7b5740')
def terminal_desk(q):
    r = q.r; x0, x1 = 24, 86
    q.z = FRONT; r(x0 + 3, 176, x0 + 6, 212, 'woodD'); r(x1 - 6, 176, x1 - 3, 212, 'woodD'); r(x0 + 3, 176, x0 + 3, 212, 'woodM'); r(x1 - 6, 176, x1 - 6, 212, 'woodM')
    r(x0, 172, x1, 176, 'woodM'); r(x0, 176, x1, 176, 'woodD'); q.z = TOP; r(x0, 163, x1, 171, 'woodL')
def terminal(q):
    """an old tube terminal: a prompt, six short lines, a cursor"""
    r = q.r; q.z = FIX; x, y = 33, 121
    r(x + 6, y + 37, x + 37, y + 40, C['shellD']); r(x, y, x + 43, y + 36, C['shell']); r(x, y, x + 43, y + 1, C['shellL']); r(x + 41, y + 2, x + 43, y + 36, C['shellD']); r(x, y + 35, x + 43, y + 36, C['shellD'])
    r(x + 4, y + 4, x + 37, y + 29, C['shellD']); q.hot = True; r(x + 5, y + 5, x + 36, y + 28, C['tube']); r(x + 32, y + 31, x + 36, y + 32, C['amber']); text(q); cursor(q); q.hot = False
    r(x + 1, 165, x + 40, 169, C['shell']); r(x + 1, 165, x + 40, 165, C['shellL']); r(x + 1, 169, x + 40, 169, C['shellD'])
    for j in (166, 168):
        for i in range(x + 3, x + 38, 3): r(i, j, i + 1, j, C['shellD'])
def text(q):
    r = q.r; x, y = 33, 121; q.art(x + 8, y + 7, ['#..', '.#.', '#..'], {'#': C['amber']}); r(x + 13, y + 8, x + 20, y + 8, C['amber'])
    for i, w in enumerate((15, 11, 18, 14, 9, 16)): r(x + 8, y + 11 + i * 2 + i // 3, x + 8 + w, y + 11 + i * 2 + i // 3, C['amberD'] if i % 2 else C['amber'])
def cursor(q, n=0, c=C['amber']): q.r(41 + n, 146, 43 + n, 147, c)
def typed(q, n, blink=True):
    """the line he adds, `n` units of it so far, with the cursor behind it"""
    cursor(q, 0, C['tube']); q.r(41, 147, 40 + n, 147, C['amber']); cursor(q, n + 2, C['amber'] if blink else C['tube'])
def floor_lamp(q, on=True):
    r = q.r; q.z = FIX; x = LAMP.x
    r(x - 1, 127, x + 1, 209, 'lamp'); r(x - 1, 127, x - 1, 209, 'lampL'); r(x - 8, 209, x + 8, 212, 'lamp'); r(x - 7, 208, x + 7, 208, 'lampL'); r(x - 3, 107, x + 3, 109, 'lamp')
    for i in range(16): w = 7 + i * 11 // 16; r(x - w, 110 + i, x + w, 110 + i, 'lamp'); r(x - w, 110 + i, x - w + 1, 110 + i, 'lampL')
    r(x - 16, 126, x + 16, 127, 'glow' if on else 'greyD')
def armchair(q, on=True):
    """from the front, a little turned to the lamp"""
    r = q.r; q.z = FIX; x, c = 353, C
    for a in (x + 4, x + 43): r(a, 208, a + 3, 212, 'woodX')
    r(x + 7, 150, x + 43, 192, c['red']); r(x + 9, 148, x + 41, 149, c['redL']); r(x + 7, 150, x + 8, 188, c['redL']); r(x + 42, 150, x + 43, 190, c['redD']); r(x + 11, 153, x + 39, 154, c['redL'])
    for a in (x + 17, x + 25, x + 33):
        for b in (162, 172): r(a, b, a + 1, b + 1, c['redX'])
    r(x + 10, 184, x + 40, 193, c['redL']); r(x + 10, 184, x + 40, 184, '#bd675c'); r(x + 10, 192, x + 40, 193, c['redD']); r(x + 9, 194, x + 41, 207, c['red']); r(x + 9, 194, x + 41, 195, c['redX'])
    for a, l in ((x, True), (x + 39, False)): r(a + 1, 174, a + 10, 176, c['redL']); r(a, 177, a + 11, 207, c['red'] if l else c['redD']); r(a, 177, a + 11, 178, c['redL'] if l else c['red']); r(a + (11 if l else 0), 179, a + (11 if l else 0), 207, c['redX'])
    r(x, 206, x + 50, 207, c['redX'])
    if on:                                           # what faces the standing lamp takes its light
        o = np.asarray(q.im).copy(); red = rgb(c['redL']); m = (o == red).all(-1); m[:, :x] = m[:, x + 52:] = m[:140] = m[208:] = False
        yy, xx = np.nonzero(m); k = np.abs(xx - LAMP.x) < LAMP.open * (yy - (201 - LAMP.h)); o[yy[k], xx[k]] = lit(red, 1); q.take(Image.fromarray(o))
def table(q):
    r = q.r; q.z = FIX; x = 434
    r(x - 1, 191, x + 1, 209, 'woodM'); r(x - 8, 210, x + 8, 212, 'woodM'); r(x - 4, 208, x + 4, 209, 'wood')
    r(x - 12, 184, x + 12, 184, 'woodL'); r(x - 15, 185, x + 15, 187, 'woodL'); r(x - 15, 188, x + 15, 189, 'wood'); r(x - 12, 190, x + 12, 190, 'woodD')
    q.art(x - 11, 177, ['..wwwwww...wwwwww..', '.wwwwwwwwowwwwwwww.', '.wgggggwwogggggwww.', 'rwwwwwwwwowwwwwwwwr', 'rwggggwwwogggggwwwr', 'rwwwwwwwwowwwwwwwwr', 'rrwwwwwwwowwwwwwwrr', '.rrrrrrrrrrrrrrrrr.'], {'w': '#eadfc3', 'o': '#8a7d69', 'g': '#a89a80', 'r': '#345c86'})

# ---- the room
SHADES = [(12, 20, 467, 25), (28, 177, 82, 199), (22, 201, 90, 214), (108, 201, 326, 216), (108, 88, 111, 199), (405, 180, 408, 199), (352, 201, 414, 214), (424, 201, 446, 213)]
@lru_cache(None)
def _room(on):
    q = Pic(W); frame(q, AT, False, '#293c39', '#22332f'); q.z = WALL; q.r(0, 194, W, 199, '#384e49'); window(q, *WINDOW)
    bookcase(q); terminal_desk(q); posts(q)
    compose(q, [LAMP] if on else [], shade=mask(W, *SHADES), dark=mask(W, (24, 172, 86, 214)), moon=(WINDOW[0] + 4, 214), dark_room=not on)
    if on: wash(q, [LAMP], (315, 82, 321, 212))
    plant(q); ladder(q); terminal(q); floor_lamp(q, on); armchair(q, on); table(q); return q
def back(on=True): return again(_room(on))
# The six volumes are the approved picture; `terminal` and `libraryLamp` are here for their rim. x...: what keeps its colour in the X-ray.
MOVES = {**{f'vol-{v[0]}': lambda q, on, v=v: volume(q, v) for v in VOLUMES}, 'terminal': lambda q, on: stamp(q, _room(on), terminal), 'cursorOff': lambda q, on: shining(q, lambda k: cursor(k, 0, C['tube'])),
         **{f'typed{n}': lambda q, on, n=n: shining(q, typed, n) for n in (5, 10, 16)}, 'typedOff': lambda q, on: shining(q, typed, 16, False), 'libraryLamp': floor_lamp, 'xText': lambda q, on: shining(q, text), 'xCursor': lambda q, on: shining(q, cursor), **{f'xTyped{n}': lambda q, on, n=n: shining(q, lambda k: k.r(41, 147, 40 + n, 147, C['amber'])) for n in (5, 10, 16)}}
def picture(on=True):
    """the approved picture"""
    q = back(on)
    for v in VOLUMES: MOVES[f'vol-{v[0]}'](q, on)
    contact(q, MAN[0] + 2, 229, 24); paste(q, figure(THO, THO_PAL, *MAN, dark_room=q.dim), *MAN); return q.im
