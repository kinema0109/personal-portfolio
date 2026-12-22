"""The study: the home page's room, seen a little wider, just after he got up from the desk. Its parts are the home page's own rectangles
(home_parts.py), moved down 67 rows. The six pictures there that were finer than one unit are redrawn here at 1:1, in a few flat tones.
The left plush in the cabinet, Sparkle, is a sprite of her own and not part of `back()`: a later game takes her away."""
from functools import lru_cache
import numpy as np
from PIL import Image
from hand import FIX, FLOOR, FRONT, TOP, Lamp, Pic, compose, contact, cut, doorway, figure, frame, lit, mask, put as paste, pylon, rgb, stamp
from figures import THO, THO_PAL
from home_parts import DY, GLASS, PARTS, put
from bits import again, sun
import minis2
W, AT = 500, -740                                    # width; world x minus the workshop's
WIN, DESK, CAB = 22, 44, 76                          # how far each group moved to the right of its place on the home page
LAMP = Lamp(228, h=149, open=.82, wall=(44, 64, 86, 112), top=(28, 50, 74, 200)); PYLON = (147, 188); MAN = (342, 158)

# ---- the swords, redrawn
GOLD = {'g': '#dfb23c', 'G': '#96702c', 'h': '#f0d47a'}
def line(q, x0, y0, x1, y1, *cols):
    """a slanted blade: one run of colours for every row"""
    n = y1 - y0
    for i in range(n + 1):
        x = x0 + round((x1 - x0) * i / n)
        for k, c in enumerate(cols): q.dot(c, (x + k, y0 + i))
def alhazard(q, x, y):
    """wavy dark blade wound with gold, a red stone in its guard"""
    q.art(x, y, ['ll.......', '.lml.....', '..lmml...', '...lmmd..', '....lmd..', '....lmd..', '....lmd..', '.....lmd.', '.....lmmd', '......lmd', '......lmm', '.......md'], {'l': '#c4b8c6', 'm': '#8f8394', 'd': '#5b5263'})
    q.art(x + 7, y + 12, ['gd........', 'ggggd.....', '..dgg.....', '...gd.....', '...gg.....', '...dggd...', '.....gg...', '.....dg...', '.....dgd..', '......gg..', '......dgg.', '.......dgg'], {**GOLD, 'd': '#5b5263'})
    q.art(x + 10, y + 23, ['..........gg.g', '.......ggggGg.', '......gGrrgG..', '.....ggrRrg...', '...gg.gGrGg...', '..gG...ggg....', '..g......gG...', '.gg......Gg...', '.G........gG..', '..........Gg..', '...........gg.', '...........grg', '...........ggG'], {**GOLD, 'r': '#d2413a', 'R': '#f08a78'})
def langrisser(q, x, y):
    """straight bright blade, gold guard with one horn up"""
    line(q, x + 23, y, x + 9, y + 22, '#eef1f8', '#cdd6e6', '#8b99b6')
    q.dot('#eef1f8', (x + 24, y - 1), (x + 25, y - 1)); q.dot('#1b1e31', (x + 11, y + 22))
    q.art(x, y + 20, ['...g..........', '...gG.........', '...gg.........', '....ggg.......', '....Ggggh.....', '.....ghhgg....', '.....gghggg.gg', '.....Gggg.ggG.', '.....gg.......', '....gG........', '...gg.........', '...G..........', '.ggg..........', 'ghgG..........', 'gggG..........', '.GG...........'], GOLD)
GRAN = ['..........y..........', '..........y..........', '.........yhy.........', '.....oyyytktyyyo.....', '.........yhy.........', '..........y..........', '.........wwc.........', '.........wwc.........', '.........wwc.........', '.........wwc.........',
        '........wwwcc........', '.......yyyyyyy.......', '......yyoyyyoyy......', '..yyyyyywtytwyyyyyy..', '.yyoooyywtytwyyoooyy.', 'yyo.yyo.wyhyw.oyy.oyy', 'yyo..yo.wtytw.oy..oyy', '.yyoyy..wtytw..yyoyy.', '..yyy...cwyww...yyy..', '........cwyww........',
        '........cwyww........', '........cwkww........', '........cwkww........', '........cwwww........', '........cwkww........', '........cwwww........', '........cwkww........', '........cwwww........', '........cwkww........', '........cwwww........', '........cwkww........',
        '.........cww.........', '.........ckw.........', '........cwkww........', '.......cwwkwww.......', '......cwwwkwwww......', '......cwwwkwwww......', '......cwwwkwwww......', '.......cwwkwww.......', '.......cwwkwww.......', '.......cwwkwww.......', '........cwkww........',
        '........cwwww........', '........cwwww........', '.........cww.........', '.........cww.........', '.........cww.........', '..........w..........', '..........w..........']
def armageddon(q, x, y):
    r = q.r; r(x + 2, y + 3, x + 30, y + 3, '#a0a6b8'); r(x + 1, y + 4, x + 30, y + 4, '#787f96'); r(x + 3, y + 5, x + 30, y + 5, '#4a5068'); q.dot('#c4c9d8', (x, y + 4), (x + 1, y + 4)); r(x + 22, y + 4, x + 30, y + 4, '#5d6379')
    q.art(x + 30, y, ['..g..', '.gh..', '.gG..', 'ggg..', 'ghg..', 'ggg..', '.gG..', '.gh..', '..g..'], GOLD)
    r(x + 33, y + 3, x + 39, y + 4, '#b8343a'); r(x + 33, y + 5, x + 39, y + 5, '#7d2329')
    q.art(x + 40, y + 3, ['gg.', 'hgg', 'gG.'], GOLD)

# ---- groups, left to right
def window_side(q):
    q.z = FIX; put(q, 'window', WIN, hot=GLASS); sunflower(q); put(q, 'shroom_pot', WIN)
def sunflower(q): q.z = FIX; put(q, 'plant', WIN)
def rug(q):
    q.z = FLOOR
    for y in range(206, 224):
        k = (y - 206) // 2; x0, x1 = 180 - k, 338 + k
        q.r(x0, y, x1, y, 'rugL' if y in (208, 221) else 'rug')
        if y % 2: q.r(x0 - 3, y, x0 - 1, y, 'creamX'); q.r(x1 + 1, y, x1 + 3, y, 'creamX')
def on_wall(q):
    q.z = FIX
    for n in ('crest_frame', 'crest', 'sword_frame', 'gran_frame', 'pegs'): put(q, n, DESK)
    alhazard(q, 217 + DESK, 21 + DY); langrisser(q, 217 + DESK, 22 + DY); q.art(262 + DESK, 16 + DY, GRAN, {'y': '#dfb23c', 'o': '#96702c', 'h': '#f0d47a', 't': '#2a6a6c', 'k': '#23262f', 'w': '#efe8d6', 'c': '#b9ae98'})
    armageddon(q, 250 + DESK, 75 + DY)
# from the tower to the pylon, where every lead begins
LEADS = [([(162, 211), (205, 211), (205, 212), (249, 212), (249, 207)], 20)]
def drawers(q, out=0):
    """`out`: how far the lower one is pulled: its inside with the sheet, then its front, lower and a little wider"""
    q.z = FRONT; put(q, 'drawers', DESK)
    if out:
        r = q.r; w = out - 1; r(292, 193, 315, 194 + out, 'woodX'); r(295, 194, 307, 194 + out, 'cream'); r(297, 192, 303, 193, 'creamD')
        r(292 - w, 195 + out, 315 + w, 207 + out, 'wood'); r(292 - w, 195 + out, 315 + w, 195 + out, 'woodL'); r(301, 200 + out, 307, 200 + out, 'handle'); r(292 - w, 208 + out, 315 + w, 208 + out, 'woodD')
def tower(q): q.z = FIX; put(q, 'tower_case', DESK); put_hot(q, 'tower_glow')
def put_hot(q, name): put(q, name, DESK, hot={p[4] for p in PARTS[name]})
def desk(q, out=0):
    drawers(q, out); q.z = FIX; put(q, 'leads', DESK, swap=[('#15171d', '#10131c')]); put(q, 'case', DESK); tower(q)
    q.z = FRONT; r = q.r; put(q, 'desk', DESK); q.z = TOP; r(90 + DESK, 104 + DY, 285 + DESK, 107 + DY, 'woodL')
def on_desk(q):
    q.z = FIX; album(q); laptop(q)
    for n in ('glass', 'notebook'): put(q, n, DESK)
    fan(q)
def album(q): q.z = FIX; put(q, 'album', DESK)
def fan(q): q.z = FIX; put(q, 'fan', DESK)
def leaf(q, k):
    """a page of the album on its way from right to left"""
    r = q.r; q.z = FIX
    if k == 0: r(181, 152, 188, 168, 'cream'); r(188, 152, 188, 168, 'creamD'); r(183, 156, 186, 161, '#5f7aa3')
    elif k == 1: r(177, 149, 180, 168, 'cream'); r(180, 149, 180, 168, 'creamD')
    else: r(169, 152, 176, 168, 'cream'); r(169, 152, 169, 168, 'creamD'); r(171, 156, 174, 161, '#c28b3c')
def laptop(q): q.z = FIX; put(q, 'laptop_case', DESK, hot=('#6d82a6',)); put_hot(q, 'code')
def raw(q, x0, y0, x1, y1, c): q.hot = True; q.r(x0, y0, x1, y1, c); q.hot = False
def cursor_off(q): raw(q, 255, 161, 256, 162, 'screen')
def next_line(q, n, cursor=True):
    """the line that is typed when he uses the laptop, `n` units of it so far, and the cursor behind it instead of behind the line above"""
    cursor_off(q); raw(q, 248, 165, 247 + n, 165, 'cream')
    if cursor: raw(q, 250 + n, 164, 251 + n, 165, 'cream')
def chair(q, on):
    """the swivel chair without him in it, seen from behind. Base from the home page (one tone lighter: it stands on the rug); back, seat and arms are new, he hides them there. It stands under the lamp: its top edges take two steps of light, like the frames"""
    top = '#%02x%02x%02x' % lit(q.c('sill'), 2) if on else 'sill'
    q.z = FIX; r = q.r; put(q, 'chair_base', DESK, swap=[('#333a4d', '#4a5269'), ('#454c63', '#626b85'), ('#2b3040', '#3d4459'), ('#3a4157', '#565e77'), ('#1e2230', '#2c3146')])
    for x in (191, 231): r(x, 171, x + 6, 172, 'sill'); r(x, 171, x + 6, 171, top); r(x + 2, 173, x + 3, 184, '#2c3146')
    r(196, 183, 232, 188, 'frame'); r(196, 183, 232, 183, top); r(196, 188, 232, 188, 'floor'); r(211, 178, 217, 184, '#2c3146')
    r(201, 148, 227, 177, 'frame'); r(203, 146, 225, 179, 'frame'); r(203, 146, 225, 147, top); r(201, 148, 202, 176, 'sill'); r(205, 151, 223, 172, '#333e5a')
    for y in (156, 161, 166): r(206, y, 222, y, 'wall')
def cabinet(q):
    """its middle bay has a light of its own, which stays on without the lamp"""
    q.z = FIX; r = q.r; put(q, 'cabinet', CAB); x0, x1 = 307 + CAB, 382 + CAB; q.hot = True
    r(x0, 71 + DY, x1, 107 + DY, '#212b30'); r(x0, 71 + DY, x1, 87 + DY, '#30383a'); r(x0 + 2, 71 + DY, x1 - 2, 71 + DY, 'glow')      # the strip light: two flat steps below it
    q.hot = False
    for n in ('books', 'sparxie', 'games'): put(q, n, CAB)
    for a, b in ((330, 336), (339, 349), (351, 352), (354, 360)): r(a + CAB, 138 + DY, b + CAB, 138 + DY, '#6b5220')
    q.hot = True; q.art(x0 + 3, 77 + DY, minis2.RAT, minis2.PAINT); q.art(x0 + 26, 81 + DY, minis2.KNIGHT, minis2.PAINT); put(q, 'ball', CAB + 1, hot={p[4] for p in PARTS['ball']})
def frames_in_light(q):
    """the frames hang in the lamp's light: their wood takes it like the wall round them, two steps at most; the pictures stay dark"""
    o = np.asarray(q.im).copy(); lev = np.minimum(LAMP.on_wall(W), 2); wood = rgb('#80674c')
    for x0, y0, x1, y1 in ((168, 79, 202, 136), (250, 79, 296, 136), (302, 79, 330, 136)):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                c = tuple(int(v) for v in o[y, x])
                if c == wood and lev[y, x]: o[y, x] = lit(c, lev[y, x])
    q.take(Image.fromarray(o))
def lamp(q, on=True):
    r = q.r; q.z = FIX; r(228, 20, 229, 61, 'lamp')
    for i, w in enumerate((4, 5, 6, 7, 9, 10, 11)): r(228 - w, 62 + i, 229 + w, 62 + i, 'lamp'); r(228 - w, 62 + i, 229 - w, 62 + i, 'lampL')
    r(220, 69, 237, 69, 'glow' if on else 'greyD')

# ---- the room
FRAMES = [(167, 81, 168, 137), (167, 136, 199, 137), (295, 81, 296, 137), (253, 136, 296, 137), (329, 81, 330, 137), (305, 136, 330, 137)]
SHADES = [(12, 20, 499, 25), (138, 178, 325, 199), (132, 201, 334, 214), (464, 86, 466, 199), (384, 201, 467, 216), (52, 201, 73, 213), (84, 206, 101, 213)]
@lru_cache(None)
def _room(on, out=0):
    q = Pic(W); frame(q, AT); rug(q); on_wall(q); window_side(q); desk(q, out); cabinet(q); doorway(q)
    compose(q, [LAMP] if on else [], shade=mask(W, *SHADES, *FRAMES), dark=mask(W, (134, 175, 330, 299)), tops=[(134, 329, 171, 174, 42, [])], bodies=[(214, 34, 22, 8)] if on else [], moon=(56, 215), glow=(PYLON[0] + 7, PYLON[1] + 10), dark_room=not on)
    if on: frames_in_light(q)
    on_desk(q); pylon(q, *PYLON); chair(q, on); lamp(q, on); return q
def back(on=True): return again(_room(on))
FACE, CAP = (61, 165), (92, 192)                     # where the two suns come out
part = lambda name, dx: lambda q, on: put(q, name, dx)
still = lambda draw: lambda q, on: stamp(q, _room(on), draw)
# What moves, in the order of drawing, for export.py. `sparkle`, `flower`, `shroom` and `fanBoth` are the approved picture; the things of `still` are here for the rim round them. x...: what keeps its colour in the X-ray.
MOVES = {'sparkle': part('sparkle', CAB), 'plant': still(sunflower), 'flower': part('flower', WIN), 'flowerBlink': part('flower_blink', WIN),
         'shroomPot': part('shroom_pot', WIN), 'shroom': part('shroom', WIN), 'shroomBlink': part('shroom_blink', WIN), 'shroomFlash': lambda q, on: put(q, 'shroom', WIN, swap=[(p[4], '#fff6d2') for p in PARTS['shroom']], hot={p[4] for p in PARTS['shroom']}),
         'fan': still(fan), 'fanBoth': lambda q, on: [put(q, n, DESK) for n in ('fan_a', 'fan_b', 'fan_hub')], **{n: lambda q, on, n=n: [put(q, k, DESK) for k in (n, 'fan_hub')] for n in ('fan_a', 'fan_b')},
         'album': still(album), **{f'leaf{k}': lambda q, on, k=k: leaf(q, k) for k in range(3)}, 'studyLaptop': still(laptop), 'cursorOff': lambda q, on: cursor_off(q), **{f'line{n}': lambda q, on, n=n: next_line(q, n) for n in (5, 11, 17)}, 'lineOff': lambda q, on: next_line(q, 17, False),
         'towerOther': lambda q, on: put_hot(q, 'tower_other'), 'drawer': still(drawers), **{f'drawer{k}': lambda q, on, k=k: cut(q, _room(on, k), _room(on)) for k in (1, 2)},
         'studyLamp': lamp, 'pylon': lambda q, on: pylon(q, *PYLON), **{f'sun{k}': lambda q, on, k=k: sun(q, *FACE, False, k) for k in (0, 1)}, **{f'small{k}': lambda q, on, k=k: sun(q, *CAP, True, k) for k in (0, 1)},
         'xTower': lambda q, on: put_hot(q, 'tower_glow'), 'xCode': lambda q, on: put_hot(q, 'code_lines'), 'xCursor': lambda q, on: raw(q, 255, 161, 256, 162, 'cream'), **{f'xLine{n}': lambda q, on, n=n: raw(q, 248, 165, 247 + n, 165, 'cream') for n in (5, 11, 17)}}
def picture(on=True):
    """the approved picture; in the house the packets run on the lead"""
    q = back(on)
    for n in ('sparkle', 'flower', 'shroom', 'fanBoth'): MOVES[n](q, on)
    contact(q, MAN[0] + 2, 229, 24); paste(q, figure(THO, THO_PAL, *MAN, dark_room=q.dim), *MAN); return q.im
