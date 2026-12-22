"""Draws everything of the walkable house that is not a finished room, in the hand of hand.py: every room that has no module of its own yet
as an empty shell, the stairs, the roof and the night with the lawn. Places come from src/house/layout.ts, colours from hand.MAT; the few
colours the page itself needs go into src/house/art/colours.json. Run after a change of either: py scripts/house/shell.py"""
import json
from pathlib import Path
from types import SimpleNamespace
import numpy as np
from PIL import Image
from export import HOUSE, NIGHT, PLAN, ROOMS, export, save
from hand import DIM, FIX, MAT, RAMP, XBLUE, XLEAD, XSTEPS, Pic, compose, doorway, frame, mask, posts, rgb

STOREY, FLOOR, HEIGHT, S, END = PLAN['STOREY'], PLAN['FLOOR'], PLAN['HEIGHT'], PLAN['STAIRS'], PLAN['WORLD']['to']
LEFT, RIGHT, HALL, LAWN = PLAN['WALLS']['left'], PLAN['WALLS']['right'], ROOMS['hall'], 206         # LAWN: the row of the ground floor where grass meets sky
class Sheet:
    """a transparent picture with its own origin in the world; `r` takes world units, ends included"""
    def __init__(s, x, y, w, h): s.x, s.y, s.a = x, y, np.zeros((h, w, 4), np.uint8)
    def r(s, x0, y0, x1, y1, c):
        a, b = max(0, x0 - s.x), max(0, y0 - s.y); s.a[b:max(b, y1 + 1 - s.y), a:max(a, x1 + 1 - s.x)] = [*rgb(MAT.get(c, c)), 255]
    def save(s, name): save(s.a, HOUSE / 'art' / name); print(name, s.a.shape[1::-1])

# ---- rooms
def tufts(r, x0, x1, y0, y1, step, seed):
    """a few blades of grass, far apart"""
    rng = np.random.default_rng(seed)
    for y in range(y0, y1, 13):
        for x in range(x0 + 14 + int(rng.integers(0, step)), x1 - 20, step):
            x += int(rng.integers(-14, 14))
            for i, h in ((0, 1), (2, 3), (4, 2)): r(x + i, y - h, x + i, y, 'grassL')
def empty(p):
    if p['id'] == 'garden': return garden(p)
    def back(on=True):
        q = Pic(p['w']); frame(q, at, p['lane'] == 'ground')
        if p['id'] == 'study': doorway(q)
        else: posts(q, True, p['x'] + p['w'] == RIGHT)
        compose(q, shade=mask(q.w, (12, 20, q.w - 1, 25))); return q
    at = p['x'] - ROOMS['workshop']['x']; return SimpleNamespace(W=p['w'], AT=at, back=back)
def garden(p):
    """lawn and sky up to the study's outer wall; there a porch: the house's floor and foundation run on under a small roof on one post"""
    def back(on=True):
        q = Pic(p['w']); q.z = FIX; r, x = q.r, q.w - 46; r(0, 0, q.w, 299, NIGHT); r(0, LAWN, q.w, 299, 'grass'); tufts(r, 0, x, LAWN + 12, 226, 90, 3); tufts(r, 0, q.w, 252, 294, 120, 4)
        f = Pic(q.w); frame(f, p['x'] - ROOMS['workshop']['x'], True); b = (x - 8, 200, q.w, 300); q.im.paste(f.im.crop(b), b); r(x - 8, 200, x - 8, 256, 'floorEdge')
        r(x, 144, x + 6, 214, 'wood'); r(x, 144, x + 1, 214, 'woodL'); r(x + 5, 144, x + 6, 214, 'woodM'); r(x - 1, 209, x + 7, 214, 'woodM')
        for y in range(116, 139): a = x - 12 + (138 - y) // 2; r(a, y, q.w, y, 'sill' if y < 118 else 'floorCut' if (y - 116) % 8 == 0 else 'board')
        r(x - 12, 139, q.w, 140, 'woodD'); r(x - 4, 141, q.w, 146, 'wood'); r(x - 4, 141, q.w, 141, 'woodL'); r(x - 4, 146, q.w, 146, 'woodD')
        return q
    return SimpleNamespace(W=p['w'], AT=p['x'] - ROOMS['workshop']['x'], back=back)

# ---- the flight and its rails; both pictures lie over the hall and the landing and begin at the hall's corner on the upper floor
T, R, N, GROUND = S['tread'], S['riser'], S['treads'], STOREY + FLOOR - 1                    # GROUND: the row his soles stand on
edge = lambda n: S['start'] - T * n - 4                                                      # left end of tread n
slope = lambda x: GROUND - round((S['start'] - x) * R / T)                                   # through the middles of the treads
HOLE = HALL['x'] + 12, HALL['x'] + 120                                                       # the stair well, wide enough for his head
def rail(p, x, y): p.r(x, y, x, y, 'woodL'); p.r(x, y + 1, x, y + 2, 'wood'); p.r(x, y + 3, x, y + 3, 'woodD')
def newel(p, x, y0, y1): p.r(x, y0, x + 5, y1, 'wood'); p.r(x, y0, x + 1, y1, 'woodL'); p.r(x + 4, y0, x + 5, y1, 'woodM'); p.r(x - 1, y0, x + 6, y0 + 2, 'woodL')
def stairs():
    back, front = (Sheet(HALL['x'], 0, HALL['w'], STOREY * 2) for _ in range(2)); r = back.r
    a, b = HOLE; r(a, FLOOR, b, STOREY + 19, RAMP['wall'][0]); r(a, FLOOR, b, FLOOR + 1, 'floorEdge'); r(a, FLOOR + 2, b, FLOOR + 6, 'floorCut'); r(a, FLOOR + 7, b, FLOOR + 8, 'void')  # the well: a cut in the floor in front of where he walks; the hall's wall goes on behind it
    r(b + 1, FLOOR, b + 1, STOREY + 5, 'floorEdge'); r(HOLE[1] + 1, STOREY + 6, HOLE[1] + 3, STOREY + 19, 'woodM'); r(HOLE[1] + 1, STOREY + 6, HOLE[1] + 1, STOREY + 19, 'woodL')
    for x in range(edge(N - 1), edge(0)):
        n = (S['start'] + 4 - x) // T; y = GROUND + 1 - R * n; low = min(GROUND + 1, slope(x) + 24)
        r(x, y, x, low, 'woodM'); r(x, max(y, low - 3), x, low, 'woodD'); r(x, y, x, y + 1, 'woodL'); r(x, y + 2, x, y + 2, 'woodD')
    for n in range(1, N): x = edge(n) + T - 1; r(x, GROUND + 1 - R * n, x, GROUND - R * (n - 1), 'woodD')
    back.a[:FLOOR] = 0; back.a[:STOREY - 9, :a - HALL['x']] = 0                                # the post beside the well stands in front of the last step
    for n in range(2, N - 2, 2): x = S['start'] - T * n; front.r(x, slope(x) - 28, x + 1, GROUND - R * n, 'woodM')
    for x in range(HOLE[0], edge(0) + 2): rail(front, x, slope(x) - 30)
    newel(front, edge(0), slope(edge(0)) - 34, GROUND)
    for x in range(HOLE[0] + 28, HOLE[1] - 6, 12): front.r(x, FLOOR - 30, x + 1, FLOOR - 1, 'woodM')
    for x in range(HOLE[0], HOLE[1]): rail(front, x, FLOOR - 32)
    newel(front, HOLE[1] - 5, FLOOR - 36, FLOOR - 1)                                         # at the other end both rails run into the house's post
    # Both pictures twice, one below the other. The second holds only what belongs to the landing, for when its lamp is off: the rim of the well, and the rails above its floor.
    rim = np.zeros(back.a.shape[:2], bool); rim[FLOOR:FLOOR + 9, a - HALL['x']:b + 2 - HALL['x']] = True; rim[FLOOR:STOREY, b + 1 - HALL['x']] = True
    for p, own, name in ((back, rim, 'stairs.png'), (front, np.arange(STOREY * 2)[:, None] < FLOOR, 'stairs-front.png')):
        dark = p.a.copy(); dark[..., :3] = (p.a[..., :3] * DIM).astype(np.uint8); p.a = np.vstack([p.a, dark * own[..., None]]).astype(np.uint8); p.save(name)

# ---- roof, night, lawn
SKY, ROOF = 420, 100                                                                         # rows of the two pictures above the house, as in draw.ts
def roof():
    p = Sheet(0, -ROOF, END, ROOF + 6); r = p.r; x = RIGHT - 150; top, slant = -78, lambda y: (y - 3) // -2
    r(x, -98, x + 25, -60, 'plum'); r(x + 20, -98, x + 25, -60, '#443139'); r(x - 3, -98, x + 28, -94, 'slateL'); r(x - 3, -93, x + 28, -93, 'floorCut')
    for y in range(top, 4):
        a, b = LEFT - 16 + slant(y), RIGHT + 15 - slant(y); r(a, y, b, y, 'sill' if y < top + 2 else 'floorCut' if (y - top) % 12 == 0 else 'board')
    r(LEFT - 16, 4, RIGHT + 15, 5, 'woodD'); p.save('roof.png')
CITY = [(12, 22), (10, 30), (14, 18), (12, 34), (10, 24), (16, 28)]                          # width and height of the houses in the home page's window
def night():
    p = Sheet(0, -SKY, END, SKY + HEIGHT + 180); r = p.r; rng = np.random.default_rng(5); ground = STOREY + LAWN; r(0, -SKY, END, HEIGHT + 180, 'sky')
    for _ in range(46):
        x, y = int(rng.integers(6, END - 6)), int(rng.integers(-SKY + 10, ground - 150)); r(x, y, x, y, 'moonDim')
    mx, my = 1316, -164                                                                      # the moon stands upper right, as in the workshop's window
    for y, w in enumerate((3, 5, 7, 8, 8, 9, 9, 10, 10, 10, 10, 10, 10, 9, 9, 8, 8, 7, 5, 3)): r(mx - w, my + y, mx - 1 + w, my + y, 'moon')
    for a, b, c, d in ((-6, 6, -3, 9), (2, 12, 4, 14), (3, 5, 4, 6)): r(mx + a, my + b, mx + c, my + d, 'moonDim')
    x, k = -20, 0
    while x < END:
        w, h = (3 * v for v in CITY[k * 5 % 6 if k // 6 % 2 else k % 6]); r(x, ground - h, x + w - 1, ground, 'city')
        for wx in range(x + 6, x + w - 6, 9):
            for wy in range(ground - h + 8, ground - 12, 12):
                if rng.random() < .3: r(wx, wy, wx + 1, wy + 2, 'cityLight' if rng.random() < .55 else 'cityDim')
        x += w; k += 1
    r(0, ground, END, HEIGHT + 180, 'grass'); tufts(r, RIGHT + 4, END, ground + 20, HEIGHT, 60, 6); p.save('night.png')
if __name__ == '__main__':
    here = Path(__file__).parent
    for n, p in ROOMS.items():
        if not (here / f'{n}.py').exists(): export(n, empty(p))
    stairs(); roof(); night()
    (HOUSE / 'art' / 'colours.json').write_text(json.dumps({**{k: MAT[k] for k in ('sky', 'grass', 'glow', 'data', 'data2')}, 'lead': XLEAD, 'xsteps': XSTEPS, 'xblue': XBLUE}) + '\n', 'utf8', newline='\n')
