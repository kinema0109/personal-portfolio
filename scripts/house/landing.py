"""The landing: the line from the hall comes up through the floor and ends in an open ring under the lamp, today. Right, the box that keeps the house on the net.
The rails and the stair well are not in here: shell.py draws them over the room."""
from functools import lru_cache
import numpy as np
from hand import FIX, FRONT, TOP, Lamp, Pic, compose, contact, figure, frame, mask, posts, put as paste, stamp
from figures import THO, THO_PAL
from bits import again, shining
from hall import LINE, path
INKS = {'r': '#b8443c', 'w': '#f4ecd8'}
W, AT = 240, -240                                    # width; world x minus the workshop's
LAMP = Lamp(136, z=9., h=149, open=.62, wall=(46, 72, 104, 160), top=(28, 50, 74, 200)); MAN = (112, 158); NODE = (112, 112)
RING = ['...###...', '.#######.', '.##ooo##.', '##ooooo##', '##ooooo##', '##ooooo##', '.##ooo##.', '.#######.', '...###...']      # an open node: as large as those in the hall
HERE = ['..rrrrr..', '.rrrrrrr.', '.rrwwwrr.', '.rrwwwrr.', '.rrwwwrr.', '..rrrrr..', '...rrr...', '....r....']      # a pin: here he is
def line_up(q):
    """out of the floor where the hall's line arrives, round one bend and into the light"""
    q.z = FIX; x, y = NODE; path(q, [np.array(p, float) for p in ((34, 200), (34, y + 14), (48, y))], LINE, 2); q.r(49, y, x, y + 1, LINE)
def dot(q, k): q.z = FIX; q.r(NODE[0] + 39 + k * 6, NODE[1], NODE[0] + 41 + k * 6, NODE[1] + 1, LINE)          # and goes on
def ring(q, closed=0):
    """open: this is not finished. `closed` 1, 2: what it does when he uses it"""
    q.z = FIX; q.art(NODE[0] - 4, NODE[1] - 4, RING if closed != 1 else SMALL, {'#': LINE, 'o': LINE if closed == 2 else '#2d3653'})
SMALL = ['...###...', '.#######.', '.#######.', '####o####', '###ooo###', '####o####', '.#######.', '.#######.', '...###...']
def now(q):
    """the last plaque"""
    q.z = FIX; x, y = NODE; r = q.r; a, b = x + 12, y - 11
    r(a + 1, b + 23, a + 22, b + 24, '#2a2e43'); r(a, b, a + 21, b + 22, 'wood'); r(a, b, a + 21, b, 'woodL'); r(a, b + 22, a + 21, b + 22, 'woodD'); r(a + 2, b + 2, a + 19, b + 13, 'cream')
    q.art(a + 6, b + 3, HERE, INKS)
    for k, g in enumerate((['#..#', '##.#', '#.##', '#..#', '#..#'], ['###', '#.#', '#.#', '#.#', '###'], ['#...#', '#...#', '#.#.#', '##.##', '#...#'])): q.art(a + 4 + (0, 5, 9)[k], b + 16, g, {'#': 'cream'})
def table(q):
    r = q.r; x0, x1 = 172, 226; q.z = FRONT
    for x in (x0 + 2, x1 - 5): r(x, 172, x + 3, 212, 'woodM'); r(x, 172, x, 212, 'wood')
    r(x0, 168, x1, 172, 'woodM'); r(x0, 172, x1, 172, 'woodD'); r(x0 + 6, 173, x1 - 6, 178, 'wood'); r(196, 175, 202, 175, 'handle'); q.z = TOP; r(x0, 162, x1, 167, 'woodL')
def router(q, on=True):
    """two aerials, three small lights"""
    r = q.r; q.z = FIX; x, y = 178, 154
    for a in (x + 3, x + 22): r(a, y - 16, a + 1, y - 1, '#3a4052'); r(a, y - 16, a, y - 1, '#565d75')
    r(x, y, x + 26, y + 9, '#3a4052'); r(x, y, x + 26, y + 1, '#565d75'); r(x, y + 9, x + 26, y + 9, '#23283a'); r(x + 2, y + 10, x + 5, y + 10, 'lamp'); r(x + 21, y + 10, x + 24, y + 10, 'lamp')
    for i in range(3): light(q, i, ('teal', 'teal', 'data')[i])
def light(q, i, c): q.z = FIX; q.hot = True; q.r(183 + i * 5, 159, 184 + i * 5, 160, c); q.hot = False
def plant(q):
    r = q.r; q.z = FIX; x = 210
    q.art(x - 2, 142, ['......bb......', '.....abba.....', '.bb..abba..bb.', '.abb.abba.bba.', '..abbabbabba..', '...abbabbba...', 'bbb.adabda.bbb', '.abbbadadbbba.', '...aaddddaa...', '.....dddd.....'], {'a': '#47704a', 'b': '#5f8a58', 'd': '#31523a'})
    r(x, 152, x + 9, 153, '#b28b64'); r(x + 1, 154, x + 8, 164, '#946b50'); r(x + 7, 154, x + 8, 164, '#7b5740')
def lamp(q, on=True):
    r = q.r; q.z = FIX; x = LAMP.x; r(x, 20, x + 1, 61, 'lamp')
    for i, w in enumerate((4, 5, 6, 7, 9, 10, 11)): r(x - w, 62 + i, x + 1 + w, 62 + i, 'lamp'); r(x - w, 62 + i, x + 1 - w, 62 + i, 'lampL')
    r(x - 8, 69, x + 9, 69, 'glow' if on else 'greyD')

# ---- the landing
@lru_cache(None)
def _room(on):
    q = Pic(W); frame(q, AT, False); table(q); posts(q, True, False)
    compose(q, [LAMP] if on else [], shade=mask(W, (12, 20, W - 1, 25), (176, 173, 226, 199), (170, 201, 232, 213)), dark=mask(W, (172, 168, 226, 214)), tops=[(172, 226, 162, 167, 42, [])], dark_room=not on)
    line_up(q); now(q); router(q, on); plant(q); lamp(q, on); return q
def back(on=True): return again(_room(on))
def spark(q, c): q.z = FIX; q.hot = True; q.r(34, 199, 35, 200, c); q.hot = False
# In the order of drawing. `ring` and the three dots are the approved picture; `now`, `router` and `landingLamp` are here for their rim. `spark` lies where the line comes out of the floor. x...: what keeps its colour in the X-ray.
MOVES = {**{f'dot{k}': lambda q, on, k=k: dot(q, k) for k in range(3)}, 'now': lambda q, on: now(q), **{n: lambda q, on, k=k: ring(q, k) for k, n in enumerate(('ring', 'ring1', 'ring2'))}, 'router': lambda q, on: router(q, on),
         **{f'off{i}': lambda q, on, i=i: light(q, i, '#2c4a4c') for i in range(3)}, **{f'light{i}': lambda q, on, i=i: light(q, i, ('teal', 'teal', 'data')[i]) for i in range(3)}, **{f'bright{i}': lambda q, on, i=i: light(q, i, '#d8fff6') for i in range(3)},
         'landingLamp': lamp, 'spark': lambda q, on: spark(q, 'data2'), 'sparkTail': lambda q, on: spark(q, 'data'), 'xLine': lambda q, on: shining(q, line_up)}
def picture(on=True):
    """the approved picture without its stand-in for the stairs"""
    q = back(on)
    for n in ('dot0', 'dot1', 'dot2', 'ring'): MOVES[n](q, on)
    contact(q, MAN[0] + 2, 229, 24); paste(q, figure(THO, THO_PAL, *MAN, LAMP if on else None, 1, dark_room=q.dim), *MAN); return q.im
