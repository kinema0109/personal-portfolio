"""Draws everything of the walkable house that is not a finished room, as plain flat shapes at one pixel per unit: the empty
shell of every room, the stairs, roof, outer walls, ground and night. Places come from src/house/layout.ts, colours from
src/house/palette.ts. Run after a change of either: py scripts/house/shell.py   (needs numpy, Pillow, node)"""
import json, subprocess
from pathlib import Path
import numpy as np
from PIL import Image

HOUSE = Path(__file__).resolve().parents[2] / 'src' / 'house'
js = (f"import * as l from '{(HOUSE / 'layout.ts').as_uri()}'; import {{PALETTE}} from '{(HOUSE / 'palette.ts').as_uri()}';"
      "console.log(JSON.stringify({...l, PALETTE, rise: [...Array(20).keys()].map(l.rise)}))")
L = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout)
P, ROOMS, S = L['PALETTE'], {p['id']: p for p in L['PLACES']}, L['STAIRS']
STOREY, FLOOR, HEIGHT, END = L['STOREY'], L['FLOOR'], L['HEIGHT'], L['WORLD']['to']
LEFT, RIGHT = L['WALLS']['left'], L['WALLS']['right']
INK, TIMBER, STONE = P['outline'], P['timber'], P['stone']
PORCH = LEFT - 260

class Pic:
    """a picture with its own origin in the world; every call takes world units, ends included"""
    def __init__(s, x, y, w, h): s.x, s.y, s.a = x, y, np.zeros((h, w, 4), np.uint8)
    def R(s, x0, y0, x1, y1, col):
        a, b, d, e = max(0, x0 - s.x), max(0, y0 - s.y), x1 + 1 - s.x, y1 + 1 - s.y
        if d > a and e > b: s.a[b:e, a:d] = [*(int(col[i:i + 2], 16) for i in (1, 3, 5)), 255]
    def box(s, x0, y0, x1, y1, col): s.R(x0, y0, x1, y1, INK); s.R(x0 + 1, y0 + 1, x1 - 1, y1 - 1, col)
    def save(s, name): Image.fromarray(s.a).save(HOUSE / name, optimize=True); print(name, s.a.shape[1::-1])

# ---- rooms: rows 0-4 course, 5-19 beam, 20-165 wall, 166-181 skirting, 182-200 floor, 201-206 floor edge
def beam(pic, x0, x1, y):
    pic.R(x0, y, x1, y + 4, STONE['main']); pic.R(x0, y + 5, x1, y + 19, TIMBER['main']); pic.R(x0, y + 5, x1, y + 5, TIMBER['light']); pic.R(x0, y + 12, x1, y + 18, TIMBER['dark']); pic.R(x0, y + 19, x1, y + 19, INK)
def room(p, tones=P['wall']):
    y, x0, x1 = 0 if p['lane'] == 'upper' else STOREY, p['x'], p['x'] + p['w'] - 1
    pic = Pic(x0, y, p['w'], STOREY); R = pic.R; beam(pic, x0, x1, y)
    R(x0, y + 20, x1, y + 165, tones['main']); R(x0, y + 20, x1, y + 37, tones['high']); R(x0, y + 166, x1, y + 181, tones['low']); R(x0, y + 166, x1, y + 166, INK)
    R(x0, y + 182, x1, y + 200, P['floor']['main']); R(x0, y + 182, x1, y + 187, P['floor']['back']); R(x0, y + 201, x1, y + 206, P['floor']['edge']); R(x0, y + 206, x1, y + 206, INK)
    return pic
def post(pic, x, y0, y1): pic.box(x, y0, x + 12, y1, TIMBER['main'])
def lamp(pic, x, y): pic.box(x - 4, y - 2, x + 5, y + 14, TIMBER['dark']); pic.box(x - 2, y + 1, x + 3, y + 11, P['light']['lamp'])

# ---- the flight: 19 risers to the left
FIRST, T, H, GROUND, RAIL = S['first'], S['tread'], L['rise'], STOREY + FLOOR, 38
HOLE0, HOLE1 = FIRST - 18 * T + 1, FIRST - 18 * T + 106
slope = lambda x: round(GROUND - (FIRST - x) * 11 / T)             # through the edges of the treads
def flight(pic):
    for x in range(FIRST - 18 * T, FIRST):
        t = GROUND - H[(FIRST - 1 - x) // T + 1]; low = min(GROUND - 1, slope(x) + 25)
        pic.R(x, t, x, low, TIMBER['dark']); pic.R(x, slope(x) + 13, x, low, TIMBER['main']); pic.R(x, low, x, low, INK)
    for i in range(1, 19):
        x, t = FIRST - T * i, GROUND - H[i]; pic.R(x + T - 1, t, x + T - 1, GROUND - H[i - 1], INK); pic.R(x, t, x + T, t + 2, TIMBER['light']); pic.R(x, t + 3, x + T, t + 3, INK)
def newel(pic, x, y0, y1): pic.box(x - 1, y0, x + 6, y1, TIMBER['main']); pic.box(x - 2, y0 - 1, x + 7, y0 + 4, TIMBER['light'])
def slope_rail(pic):
    for i in range(2, 18, 2): x = FIRST - T * i + 4; pic.R(x, slope(x) - RAIL, x + 1, GROUND - H[i] - 1, TIMBER['main'])
    for x in range(HOLE0 + 5, FIRST + 1): y = slope(x) - RAIL; pic.R(x, y - 1, x, y + 5, INK); pic.R(x, y, x, y + 4, TIMBER['light'])
    newel(pic, FIRST, slope(FIRST) - RAIL - 7, GROUND - 1)
def landing_rail(pic):
    for x in range(HOLE0 + 14, HOLE1 - 6, 10): pic.R(x, FLOOR - RAIL, x + 1, FLOOR - 1, TIMBER['main'])
    pic.box(HOLE0, FLOOR - RAIL - 1, HOLE1, FLOOR - RAIL + 5, TIMBER['light']); pic.box(HOLE0, FLOOR - 4, HOLE1, FLOOR - 1, TIMBER['main'])
    newel(pic, HOLE0, FLOOR - RAIL - 7, FLOOR - 1); newel(pic, HOLE1 - 4, FLOOR - RAIL - 7, FLOOR - 1)
def over(a, b): k = b[..., 3] > 0; a[k] = b[k]
def stairs():
    hall, landing = room(ROOMS['hall']), room(ROOMS['landing']); x, w = ROOMS['hall']['x'], ROOMS['hall']['w']
    lamp(hall, x + 133, STOREY + 56); lamp(landing, x + 86, 76)
    top = hall.a[:20].copy(); flight(hall); hall.a[:20] = top      # the ceiling runs in front of the flight
    landing.R(HOLE0, 182, HOLE1, FLOOR - 1, INK)
    # what hides him while he climbs: the rails, the upper floor from its lane down, the ceiling under it
    front = Pic(x, 0, w, STOREY * 2); slope_rail(front); front.a[FLOOR:STOREY + 20] = 0; landing_rail(front)
    over(landing.a, front.a[:STOREY]); over(hall.a, front.a[STOREY:])
    front.a[FLOOR:STOREY] = landing.a[FLOOR:]; front.a[STOREY:STOREY + 20] = top
    hall.save('rooms/hall/shell.png'); landing.save('rooms/landing/shell.png'); front.save('art/stairs-front.png')

# ---- garden: open sky, so transparent there; porch beam, posts, front wall, paving, the doorway through the outer wall
def garden():
    y, wx = STOREY, LEFT - 95; pic = Pic(0, y, LEFT, STOREY)
    pic.a[:, wx:] = room({'x': wx, 'w': LEFT - wx, 'lane': 'ground'}).a
    beam(pic, PORCH - 5, LEFT - 1, y)
    pic.R(PORCH, y + 182, LEFT - 1, y + 206, STONE['main']); pic.R(PORCH, y + 182, LEFT - 1, y + 182, STONE['joint']); pic.R(PORCH, y + 201, LEFT - 1, y + 206, STONE['light']); pic.R(PORCH, y + 206, LEFT - 1, y + 206, INK)
    for x in (PORCH + 8, wx - 12): post(pic, x, y + 20, y + 186)
    post(pic, LEFT - 13, y + 20, y + 93); pic.box(LEFT - 17, y + 93, LEFT - 1, y + 99, TIMBER['light']); pic.R(LEFT - 13, y + 100, LEFT - 1, y + 186, TIMBER['dark'])
    pic.save('rooms/garden/shell.png')

# ---- night, ground, roof, outer walls
SKY, ROOF = 420, 100                                              # rows of the two pictures above the house, as in draw.ts
def night():
    pic = Pic(0, -SKY, END, SKY + HEIGHT + 180); R = pic.R; r = np.random.default_rng(12)
    R(0, -SKY, END, HEIGHT + 180, P['night']['sky'])
    for _ in range(140): x, y = int(r.integers(6, END - 6)), int(r.integers(-SKY + 8, 190)); R(x, y, x, y, P['night']['star'])
    x = -4
    while x < END:
        w, t = int(r.integers(18, 36)), int(r.integers(26, 84)); R(x, 330 - t, x + w - 1, 380, P['night']['town'])
        for wx in range(x + 5, x + w - 5, 8):
            for wy in range(337 - t, 318, 10):
                if r.random() < .2: R(wx, wy, wx + 2, wy + 3, P['night']['window'])
        x += w
    R(0, 330, END, 400, P['night']['trees']); R(0, STOREY + 170, END, HEIGHT + 180, P['garden']['grass'])
    R(PORCH, STOREY * 2, RIGHT + 4, HEIGHT - 1, STONE['main'])
    for k, y in enumerate((STOREY * 2, STOREY * 2 + 9)):
        R(PORCH, y + 8, RIGHT + 4, y + 8, STONE['joint'])
        for x in range(PORCH + k * 9, RIGHT + 5, 18): R(x, y, x, y + 8, STONE['joint'])
    R(END - 38, STOREY + 160, END - 6, STOREY + 192, P['garden']['bush']); R(END - 33, STOREY + 153, END - 11, STOREY + 160, P['garden']['bush'])
    pic.save('art/night.png')
def tiles(pic, y0, y1, left, right):
    for y in range(y0, y1 + 1):
        k = (y - y0) // 6; pic.R(left(y), y, right(y), y, P['roof']['joint' if (y - y0) % 6 == 5 else 'main'])
        for x in range(left(y) // 16 * 16 + k % 2 * 8, right(y), 16):
            if x > left(y): pic.R(x, y, x, y, P['roof']['joint'])
        pic.R(left(y) - 2, y, left(y) - 1, y, INK); pic.R(right(y) + 1, y, right(y) + 2, y, INK)
    pic.R(left(y0) - 2, y0 - 1, right(y0) + 2, y0 - 1, INK)
def roof():
    pic = Pic(0, -ROOF, END, ROOF + STOREY * 2)
    pic.box(RIGHT - 118, -86, RIGHT - 88, -40, P['chimney']['main']); pic.box(RIGHT - 122, -92, RIGHT - 84, -83, P['chimney']['cap'])
    left = lambda y: LEFT - 20 + (-1 - y) * 3 // 2; tiles(pic, -60, -1, left, lambda y: LEFT + RIGHT - left(y)); pic.box(LEFT - 22, 0, RIGHT + 21, 5, TIMBER['light'])
    # the posts between the rooms either side of the stairs, and the outer walls, over the rooms' pictures
    for y in (0, STOREY):
        for x in (ROOMS['hall']['x'] - 17, ROOMS['hall']['x'] + 183): post(pic, x, y + 12, y + 166)
        post(pic, RIGHT - 13, y + 12, y + FLOOR - 1)
    post(pic, LEFT - 13, 5, STOREY - 1)
    eave = lambda y: PORCH - 10 + (STOREY - 1 - y) * 3 // 2; tiles(pic, STOREY - 42, STOREY - 1, eave, lambda y: LEFT - 16); pic.box(PORCH - 12, STOREY, LEFT - 1, STOREY + 5, TIMBER['light'])
    pic.save('art/roof.png')

if __name__ == '__main__':
    stairs(); garden(); night(); roof()
    for n in ('study', 'workshop', 'gallery'): room(ROOMS[n]).save(f'rooms/{n}/shell.png')
    room(ROOMS['library'], P['libraryWall']).save('rooms/library/shell.png')
