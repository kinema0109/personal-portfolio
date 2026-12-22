"""The workshop of a software engineer: approved by the owner on 2026-12-22 (tests/fixtures/house-workshop.png). Machines that each stand for one real
piece of his work: boxes with bar codes, a 3D printer that prints the grey figures, a rack with five drives, the home page's own laptop, and
data leads to the pylon. `picture()` must stay equal to the approved picture, pixel for pixel: `py workshop.py` checks it."""
from functools import lru_cache
import numpy as np
from PIL import Image
from hand import FIX, FLOOR, FRONT, TOP, XLIGHT, XREST, Lamp, Pic, SHADE, box, compose, contact, cut, figure, frame, lead, mask, packets, posts, pot, put, pylon, rgb, lit, stamp, window
import minis2, probe
from figures import SEER_PAL, THO, THO_PAL, seer_pose
W, AT = 480, 0                                       # width; world x minus the workshop's
LAMP = Lamp(258); BENCH = (240, 386); PYLON = (391, 190); PROBE = (351, 84); SEER = (188, 134)
GREY = {'l': 'greyL', 'm': 'grey', 'd': 'greyD'}

# ---- left: rug, boxes, printer
def rug(q):
    r = q.r; q.z = FLOOR
    for y in range(215, 246):
        k = (y - 215) * 14 // 30; x0, x1 = 128 - k, 320 + k
        r(x0, y, x1, y, 'rug'); r(x0 + 9, y, x0 + 12, y, 'rugL'); r(x1 - 12, y, x1 - 9, y, 'rugL')
        if y % 2: r(x0 - 3, y, x0 - 1, y, 'creamX'); r(x1 + 1, y, x1 + 3, y, 'creamX')
def bars(q, x, y, w, h, seed):
    """a bar code: lines of one or two pixels"""
    rng = np.random.default_rng(seed); i = x
    while i < x + w: k = int(rng.integers(1, 3)); q.r(i, y, min(i + k - 1, x + w - 1), y + h - 1, 'ink'); i += k + int(rng.integers(1, 3))
QR = ['###.#.###', '#.#..##.#', '###.#.###', '...#.#...', '#.##.##.#', '.#..#.#..', '###.##.#.', '#.#.#..##', '###..#.#.']
def boxes(q, top=True):
    """`top`: with the smallest parcel, which hops when he uses them"""
    for x0, y0, x1, y1, body, top, side in [(16, 184, 60, 206, 'plum', 'plumL', '#443139'), (20, 168, 60, 183, 'case', 'caseL', '#2e3a36'), (17, 155, 48, 167, 'woodM', 'wood', '#493b2e')][:3 if top else 2]:
        box(q, x0, y0, x1, y1, 4, body, top, side, True)
    q.r(20, 191, 32, 203, 'cream'); q.art(22, 193, QR, {'#': 'ink'}); q.r(37, 192, 56, 201, 'creamD'); bars(q, 39, 194, 16, 6, 3)
    q.r(25, 174, 44, 181, 'creamD'); bars(q, 27, 176, 16, 4, 8)
    if top: q.r(22, 161, 34, 165, 'creamD'); bars(q, 24, 162, 10, 3, 5)
PX, DONE = 68, 9                                     # left edge of the printer; how many of the figure's 15 rows are printed
def printer(q):
    r = q.r; x = PX
    q.z = TOP; r(x, 180, x + 45, 183, 'wood'); q.z = FRONT; r(x, 184, x + 45, 185, 'woodM'); r(x, 186, x + 2, 208, 'woodM'); r(x + 43, 186, x + 45, 208, 'woodM'); r(x + 3, 186, x + 42, 203, 'woodX'); r(x + 3, 204, x + 42, 206, 'woodM')
    for a, c, d in ((x + 5, 'grey', 'greyD'), (x + 18, '#a8713a', '#7d5229'), (x + 31, '#4f8a80', '#38655e')):         # spools, seen from the side
        r(a, 189, a + 9, 203, 'ink'); r(a + 2, 190, a + 7, 202, c); r(a + 2, 199, a + 7, 202, d); r(a + 2, 193, a + 7, 193, d); r(a, 189, a, 203, 'greyD'); r(a + 8, 189, a + 8, 203, 'greyD')
    r(x + 9, 139, x + 36, 171, '#1d2440'); r(x + 9, 139, x + 36, 140, '#171c33')
    r(x + 5, 138, x + 8, 171, 'greyD'); r(x + 5, 138, x + 6, 171, 'grey'); r(x + 37, 138, x + 40, 171, 'greyD'); r(x + 37, 138, x + 38, 171, 'grey'); r(x + 3, 135, x + 42, 138, 'frame'); r(x + 3, 135, x + 42, 135, 'sill')
    r(x + 2, 172, x + 43, 180, 'pc'); r(x + 2, 172, x + 43, 172, 'edge'); r(x + 2, 180, x + 43, 180, 'deep'); r(x + 6, 174, x + 23, 178, 'deep')
    q.hot = True; r(x + 8, 176, x + 21, 176, '#1d3a5c'); r(x + 8, 176, x + 16, 176, 'data2'); r(x + 38, 176, x + 39, 177, 'teal'); q.hot = False
    r(x + 11, 170, x + 34, 171, 'sill'); r(x + 14, 172, x + 31, 172, 'deep')
    top = 170 - DONE; q.art(x + 16, top, minis2.GREY[0][-DONE:], GREY)
    r(x + 6, top - 9, x + 39, top - 7, 'grey'); r(x + 6, top - 9, x + 39, top - 9, 'greyL')                          # the beam its head runs on
def head(q):
    """the printer's head; the nozzle touches the row it lays"""
    r = q.r; x, top = PX, 170 - DONE; r(x + 18, top - 12, x + 26, top - 4, 'ink'); r(x + 18, top - 12, x + 26, top - 12, 'frame')
    r(x + 21, top - 3, x + 23, top - 2, 'greyD')
    q.hot = True; r(x + 22, top - 1, x + 22, top - 1, 'glow'); r(x + 24, top - 9, x + 24, top - 8, 'teal'); q.hot = False

# ---- wall: tools, shelves
def board(q):
    """tools every kit needs: clippers, knife, file, a roll of tape"""
    r = q.r; q.z = FIX; x, y = 150, 52
    r(x, y, x + 51, y + 31, 'woodM'); r(x, y, x + 51, y + 1, 'wood')
    for b in range(y + 5, y + 30, 6):
        for a in range(x + 4, x + 50, 6): q.dot('woodD', (a, b))
    q.art(x + 5, y + 7, ['...ll....', '..lmmd...', '..lm.d...', '...md....', '...dd....', '..r..r...', '.rr..rr..', '.r....r..', '.r....r..', '.rr..rr..', '..r..r...'], {**GREY, 'r': 'rugL'})
    r(x + 19, y + 7, x + 20, y + 13, 'greyL'); r(x + 20, y + 7, x + 20, y + 8, 'woodM'); r(x + 19, y + 14, x + 20, y + 25, 'brass'); r(x + 20, y + 14, x + 20, y + 25, 'brassD')
    r(x + 27, y + 7, x + 28, y + 19, 'grey'); r(x + 27, y + 7, x + 27, y + 19, 'greyL'); r(x + 27, y + 20, x + 28, y + 26, 'rug')
    q.art(x + 36, y + 8, ['..yyyyyy..', '.yyyyyyyo.', 'yyyo..yyoo', 'yyo....yoo', 'yy......oo', 'yy......oo', 'yyo....yoo', 'yyyy..yyoo', '.yyyyyyoo.', '..ooooooo.'], {'y': 'yellow', 'o': 'brassD'})
GREYS = {f'grey{i}': lambda q, i=i, x=x: q.art(x, 97, minis2.GREY[(0, 1, 2, 0, 1)[i]], GREY) for i, x in enumerate((139, 155, 171, 187, 203))}
POTS = {f'pot-{c}': lambda q, x=x, c=c: pot(q, x, 78, c) for x, c in ((386, 'red'), (397, 'orange'), (408, 'yellow'), (419, 'green'), (430, 'blue'))}
def shelves(q, full=True):
    """`full`: with the grey figures waiting for paint and the pots of paint; the small game takes them away"""
    r = q.r; q.z = FIX
    for y, x0, x1 in ((112, 134, 219), (86, 382, 442)):
        r(x0, y, x1, y + 1, 'woodL'); r(x0, y + 2, x1, y + 3, 'woodD')
        for x in (x0 + 6, x1 - 8): r(x, y + 4, x + 2, y + 9, 'woodD')
    for part in [*GREYS.values(), *POTS.values()] if full else (): part(q)

# ---- bench with rack, lamp, laptop
LEADS = [([(390, 213), (386, 213), (386, 208), (115, 208), (115, 177), (112, 177)], 6), ([(356, 208), (356, 200)], 0), ([(388, 211), (388, 166), (381, 166)], 9), ([(406, 213), (411, 213), (411, 208)], 2)]
def rack(q):
    """five drives, one light each"""
    r = q.r; r(334, 176, 366, 200, 'pc'); r(334, 176, 366, 176, 'edge'); r(334, 176, 334, 200, 'edge'); r(336, 178, 364, 198, 'deep')
    for i in range(5):
        y = 178 + i * 4; r(337, y, 363, y + 2, 'drive'); r(337, y, 363, y, 'edge'); r(340, y + 1, 351, y + 1, 'slot')
        q.hot = True; r(359, y + 1, 361, y + 1, 'teal'); r(355, y + 1, 356, y + 1, 'data'); q.hot = False
def bench(q):
    r = q.r; x0, x1 = BENCH
    q.z = FRONT; r(x0 + 10, 173, x0 + 13, 203, 'woodX'); r(x1 - 13, 173, x1 - 10, 203, 'woodX')
    q.z = TOP; r(x0 + 6, 197, x1 - 6, 201, 'woodM'); q.z = FRONT; r(x0 + 6, 202, x1 - 6, 204, 'woodD')
    r(286, 178, 324, 200, 'woodM')
    for y in (180, 190): r(288, y, 322, y + 8, 'wood'); r(301, y + 4, 309, y + 4, 'handle')
    rack(q)
    q.z = FIX
    for p, s in LEADS: lead(q, p, s)
    q.z = FRONT; r(x0 + 3, 178, x0 + 8, 213, 'woodD'); r(x1 - 8, 178, x1 - 3, 213, 'woodD'); r(x0 + 3, 178, x0 + 3, 213, 'woodM'); r(x1 - 8, 178, x1 - 8, 213, 'woodM')
    r(x0, 173, x1, 177, 'woodM'); r(x0, 177, x1, 177, 'woodD')
    q.z = TOP; r(x0, 161, x1, 172, 'woodL'); r(248, 164, 302, 170, 'mat')
def drive_dark(q, i):
    """the light of drive i between two blinks"""
    q.r(355, 179 + i * 4, 356, 179 + i * 4, '#%02x%02x%02x' % lit(rgb('#23507e'), -1))
def desk_lamp(q, on=True):
    r = q.r; q.z = FIX
    r(312, 166, 331, 170, 'lamp'); r(314, 165, 329, 165, 'lampL')
    for i in range(48): x = 322 + i * 9 // 48; r(x - 1, 165 - i, x + 1, 165 - i, 'lamp'); q.dot('lampL', (x - 1, 165 - i))
    for i in range(60): y = 116 - i * 26 // 60; r(331 - i, y - 1, 331 - i, y + 1, 'lamp'); q.dot('lampL', (331 - i, y - 1))
    r(328, 113, 334, 119, 'lamp'); r(330, 115, 331, 116, 'brass'); r(253, 80, 263, 83, 'lamp'); r(253, 80, 263, 80, 'lampL')
    for i, w in enumerate((6, 8, 9, 11, 12, 13, 14, 15, 16, 16, 17, 17)): r(258 - w, 84 + i, 259 + w, 84 + i, 'lamp'); r(258 - w, 84 + i, 260 - w, 84 + i, 'lampL')
    r(243, 96, 274, 97, 'glow' if on else 'greyD')
CODE = ((5, 5, 14, 'cream'), (5, 8, 20, 'mist'), (8, 11, 16, 'ochre'), (8, 14, 22, 'mist'), (5, 17, 10, 'cream'), (8, 20, 18, 'mist'), (5, 23, 8, 'ochre'))
LAPTOP = (335, 133)
def code(q, lines=CODE):
    for a, b, w, c in lines: q.r(LAPTOP[0] + a, LAPTOP[1] + b, LAPTOP[0] + a + w - 1, LAPTOP[1] + b, c)
def next_line(q, n):
    """the line that is typed when he uses the laptop, `n` units of it so far, and the cursor behind it instead of behind the line above"""
    x, y = LAPTOP; q.hot = True; q.r(x + 15, y + 22, x + 16, y + 23, 'screen'); code(q, [(8, 26, n, 'cream')]); q.r(x + 10 + n, y + 25, x + 11 + n, y + 26, 'cream'); q.hot = False
def laptop(q):
    """the home page's laptop, rectangle for rectangle (src/art/ApartmentScene.tsx), showing its code screen"""
    r = q.r; q.z = FIX; x, y = LAPTOP
    r(x, y, x + 43, y + 29, 'sky'); q.hot = True; r(x + 2, y + 2, x + 41, y + 27, 'screen'); code(q)
    r(x + 15, y + 22, x + 16, y + 23, 'cream'); q.hot = False; r(x - 2, y + 30, x + 45, y + 30, 'mist'); r(x - 4, y + 31, x + 47, y + 34, 'sill'); r(x + 3, y + 32, x + 40, y + 33, 'frame'); r(x - 4, y + 35, x + 47, y + 35, 'wall')
def on_bench(q, on=True):
    desk_lamp(q, on); r = q.r
    for x, c in ((276, 'white'), (285, 'ink')): pot(q, x, 158, c)
    for x, y, c, t in ((297, 149, 'wood', 'creamD'), (300, 147, 'rugL', 'creamX'), (302, 150, 'woodL', 'white')): r(x, y, x, 158, c); r(x, y, x, y, t)
    r(295, 156, 304, 166, 'sill'); r(303, 156, 304, 166, 'frame'); r(295, 156, 304, 156, 'frame'); r(305, 159, 306, 159, 'sill'); r(306, 159, 306, 163, 'sill'); r(305, 163, 306, 163, 'sill')
    laptop(q)

# ---- right: six signed drawers
# One sign for each of the robot's functions (src/house/robot.ts), in the order of the drawers: a folder, a sheet with lines, bars, a sheet with a head, an envelope, a map pin.
SIGNS = [['yyy....', 'yyyyyyy', 'OOOOOOO', 'yyyyyyy', 'yyyyyyy', 'yyyyyyy'], ['.kkkkk.', '.......', '.kkk...', '.......', '.kkkk..', '.......'], ['.....g.', '...g.g.', '...g.g.', '.g.g.g.', '.g.g.g.', '.g.g.g.'],
         ['.hhh...', '.fff.kk', '.fff...', '..f..kk', '.jjj...', 'jjjjj..'], ['.......', 'cbbbbbc', 'bcbbbcb', 'bbcbcbb', 'bbbcbbb', 'bbbbbbb'], ['..rrr..', '.rr.rr.', '.rr.rr.', '..rrr..', '..rrr..', '...r...']]
INK = {'r': 'red', 'R': '#8e2f33', 'k': 'greyD', 'h': '#3a2a22', 'f': '#e0a07c', 'j': '#8a4438', 'y': '#c08a2c', 'O': '#7d5a1c', 'g': '#3f7a48', 'b': '#2f6aa8', 'c': 'cream'}
def cabinet(q, open_=None, half=False):
    """`open_`: the drawer that is pulled out: its inside, then its front a little lower and larger, and its shadow on the one below; `half`: on its way"""
    r = q.r; x0, x1, y0 = 408, 464, 146
    box(q, x0, y0, x1, 209, 8, 'case', 'caseL', '#2e3a36'); q.z = FRONT; r(x0 + 2, 210, x0 + 6, 212, 'caseD'); r(x1 - 6, 210, x1 - 2, 212, 'caseD')
    for i in range(6):
        x, y = x0 + 3 + i % 2 * 26, y0 + 11 + i // 2 * 17
        r(x, y, x + 23, y + 14, 'caseD'); r(x + 1, y + 1, x + 22, y + 13, '#45554f'); r(x + 1, y + 1, x + 22, y + 1, 'caseL')
        r(x + 3, y + 3, x + 11, y + 10, 'creamD'); q.art(x + 4, y + 4, SIGNS[i], INK); r(x + 14, y + 7, x + 19, y + 7, 'brass'); r(x + 14, y + 8, x + 19, y + 8, 'brassD')
    if open_ is not None:
        x, y = x0 + 3 + open_ % 2 * 26, y0 + 11 + open_ // 2 * 17
        if half:
            r(x, y, x + 23, y + 1, '#1d2623'); r(x, y + 2, x + 23, y + 16, 'caseD'); r(x + 1, y + 3, x + 22, y + 15, '#4c5d57'); r(x + 1, y + 3, x + 22, y + 3, '#627469'); r(x + 3, y + 5, x + 11, y + 12, 'cream')
            q.art(x + 4, y + 6, SIGNS[open_], INK); r(x + 14, y + 9, x + 19, y + 9, 'glow'); r(x + 14, y + 10, x + 19, y + 10, 'brassD')
    if open_ is not None and not half:
        r(x, y, x + 23, y + 4, '#1d2623'); r(x + 2, y + 3, x + 21, y + 4, 'creamX'); r(x + 2, y + 2, x + 9, y + 3, 'creamD'); r(x + 12, y + 1, x + 19, y + 3, 'cream')
        r(x - 1, y + 5, x + 24, y + 18, 'caseD'); r(x, y + 6, x + 23, y + 17, '#4c5d57'); r(x, y + 6, x + 23, y + 6, '#627469'); r(x + 3, y + 8, x + 11, y + 15, 'cream')
        if y + 20 < y0 + 64: r(x, y + 19, x + 23, y + 20, '#26312d')
        q.art(x + 4, y + 9, SIGNS[open_], INK); r(x + 14, y + 12, x + 19, y + 12, 'glow'); r(x + 14, y + 13, x + 19, y + 13, 'brassD')
    q.z = FIX
    for g, x in ((minis2.RAT, x0 + 3), (minis2.KNIGHT, x0 + 29)): q.art(x, y0 + 6 - len(g), g, minis2.PAINT)

# ---- the room
SHADES = [(12, 20, 467, 25), (151, 84, 200, 86), (135, 116, 218, 118), (383, 90, 441, 92), (12, 188, 15, 199), (16, 172, 19, 183), (13, 159, 16, 167), (13, 201, 58, 209), (61, 176, 67, 199), (64, 201, 113, 211),
          (465, 152, 466, 199), (408, 209, 467, 214), (242, 178, 384, 199), (240, 201, 390, 215)]
@lru_cache(None)
def _room(on, drawer, half, parcel, full=False):
    q = Pic(W); frame(q, AT); window(q); rug(q); boxes(q, parcel)
    for part in (printer, board, lambda q: shelves(q, full), bench): part(q)
    cabinet(q, drawer, half); posts(q)
    compose(q, [LAMP] if on else [], shade=mask(W, *SHADES), dark=mask(W, (240, 173, 386, 299)) & ~mask(W, (374, 197, 377, 201)), tops=[(240, 386, 161, 172, 40, [(276, 165), (285, 165)])], bodies=[(218, 34, 21, 9)] if on else [], moon=(38, 214), glow=(PYLON[0] + 7, PYLON[1] + 10), dark_room=not on)
    on_bench(q, on); pylon(q, *PYLON); return q
def back(on=True, drawer=None, half=False, parcel=False):
    """everything that does not move. `on`: the desk lamp. The drawers, the top parcel and what stands on the shelves move: they are sprites, cut out of the room with them in it"""
    q = _room(on, drawer, half, parcel); o = Pic(W); o.take(q.im.copy()); o.pl, o.hm, o.z, o.dim = q.pl, q.hm, q.z, q.dim; return o
def seer(q, on=True, **pose): put(q, figure(seer_pose(**pose), SEER_PAL, *SEER, LAMP if on else None, 2, dark_room=q.dim), *SEER)
SHINE = 'wbBs'                                       # the robot's eye
def worker(q, x, y, load=True, flip=False):
    """the pylon's worker, facing left as it was drawn, or mirrored; what it carries hangs between two thin beams, in `worker_glow`"""
    g = [r[::-1] for r in probe.FLY] if flip else probe.FLY; w = len(g[0]); px, py = x + w - 16 if flip else x + 10, y + 27
    if load:
        q.hot = True
        for i in (px - 1, px + 6): q.r(i, y + 22, i, py + 9, '#7fd4ff')
        q.hot = False; q.r(px, py, px + 5, py + 8, 'cream'); q.r(px + 1, py + 2, px + 4, py + 2, 'brassD'); q.r(px + 1, py + 4, px + 4, py + 4, 'creamX'); q.r(px + 1, py + 6, px + 3, py + 6, 'creamX')
    put(q, figure(g, probe.PAL, x, y, dark_room=q.dim, shine=SHINE), x, y)
GLOW = '#062642'                                     # what the beams add to whatever is behind them; the page adds it too, so the robot can fly anywhere
def worker_glow(q, x, y, flip=False):
    px = x + len(probe.FLY[0]) - 16 if flip else x + 10; q.hot = True; q.r(px - 1, y + 22, px + 6, y + 36, GLOW); q.hot = False
def raw(q, x0, y0, x1, y1, c): q.hot = True; q.r(x0, y0, x1, y1, c); q.hot = False
def to_come(q):
    """the rows of the figure that are not printed yet, every other pixel"""
    g = minis2.GREY[0]; q.hot = True
    for j, row in enumerate(g[:-DONE]):
        for i, c in enumerate(row):
            if c != '.' and (i + j) % 2 == 0: q.dot(XREST, (PX + 16 + i, 170 - len(g) + j))
    q.hot = False
def in_colour(q, part): q.hot = True; part(q); q.hot = False
# What moves, in the order of drawing, for export.py: one thing in one pose each. `head`, `seer`, `parcel`, `drawer1` and `robot` are the approved picture.
# `boxes`, `printer`, `lamp`, `laptop`, `rack`, `cabinet`, `pylon` stand still and are here for the rim round them. x...: what keeps its colour in the X-ray.
MOVES = {**{n: lambda q, on, p=p: stamp(q, _room(on, None, False, False, True), p) for n, p in {**GREYS, **POTS}.items()}, 'boxes': lambda q, on: stamp(q, _room(on, None, False, False), lambda k: boxes(k, False)), 'parcel': lambda q, on: cut(q, _room(on, None, False, True), _room(on, None, False, False)),
         **{n: lambda q, on, p=p: stamp(q, _room(on, None, False, False), p) for n, p in dict(printer=printer, laptop=laptop, rack=rack, cabinet=cabinet).items()}, 'pylon': lambda q, on: pylon(q, *PYLON),
         **{f'drawer{i}{"half" if h else ""}': lambda q, on, i=i, h=h: cut(q, _room(on, i, h, False), _room(on, None, False, False)) for i in range(6) for h in (False, True)},
         **{f'line{n}': lambda q, on, n=n: next_line(q, n) for n in (5, 11, 17)}, 'head': lambda q, on: head(q), **{f'drive{i}': lambda q, on, i=i: drive_dark(q, i) for i in range(5)}, 'seerFeet': lambda q, on: contact(q, 196, 213, 48), 'lamp': desk_lamp,
         **{n: lambda q, on, p=p: seer(q, on, **p) for n, p in dict(seer={}, seerDab=dict(hand=1), seerNod=dict(head=1), seerNodDab=dict(head=1, hand=1), seerTail=dict(tail=1), seerBlink=dict(blink=True), seerFlinch=dict(head=2, hand=2, tail=1)).items()},
         **{f'robot{b}{c}': lambda q, on, b=b, c=c: worker(q, *PROBE, bool(c), bool(b)) for b in ('', 'Right') for c in ('', 'Card')}, **{f'glow{b}': lambda q, on, b=b: worker_glow(q, *PROBE, bool(b)) for b in ('', 'Right')},
         'xRest': lambda q, on: to_come(q), 'xDisplay': lambda q, on: raw(q, PX + 8, 176, PX + 16, 176, 'data2'), 'xTip': lambda q, on: raw(q, PX + 22, 160, PX + 22, 160, 'glow'),
         'xCode': lambda q, on: in_colour(q, code), **{f'xLine{n}': lambda q, on, n=n: in_colour(q, lambda k: code(k, [(8, 26, n, 'cream')])) for n in (5, 11, 17)},
         'xRack': lambda q, on: [raw(q, 359, 179 + i * 4, 361, 179 + i * 4, XLIGHT) for i in range(5)], **{f'xDrive{i}': lambda q, on, i=i: raw(q, 355, 179 + i * 4, 356, 179 + i * 4, 'data') for i in range(5)}}
def picture(on=True):
    """the approved picture: the room, the Seer, Tho and the worker"""
    q = back(on); packets(q, LEADS)
    for n in (*GREYS, *POTS, 'parcel', 'drawer1', 'head', 'seerFeet', 'seer'): MOVES[n](q, on)
    contact(q, 129, 229, 24); put(q, figure(THO, THO_PAL, 127, 158, dark_room=q.dim), 127, 158)
    glow = Pic(W); MOVES['glow'](glow, on); q.take(Image.fromarray(np.minimum(255, np.asarray(q.im).astype(int) + np.asarray(glow.im)).astype(np.uint8))); MOVES['robotCard'](q, on); return q.im
if __name__ == '__main__':
    from pathlib import Path
    good = np.asarray(Image.open(Path(__file__).resolve().parents[2] / 'tests/fixtures/house-workshop.png').convert('RGB')); n = int((np.asarray(picture()) != good).any(-1).sum())
    print('pixels that differ from the approved picture:', n); raise SystemExit(n > 0)
