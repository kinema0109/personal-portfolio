"""The house's hand: materials, light, and the frame of a room. Shared by every room of the walkable pixel house.
One pixel is one unit. Every room picture is 300 rows high and as wide as the room. Flat planes, two or three tones a material, no gradients.
Light is worked out, not painted: a lamp, what stands in its way, and four flat steps. See docs/PIXEL_HOUSE_TRIAL.md."""
import numpy as np
from PIL import Image, ImageDraw
H = 300
MAT = dict(
    void='#161a2b', floor='#1f2640', joint='#171c30', floorEdge='#3d4968', floorCut='#2d3653', wall='#2d3653', wallDot='#262e49', board='#3d4968',
    frame='#3d4968', sill='#56658a', sky='#161a2b', city='#1f2640', cityLight='#c28b3c', cityDim='#8a6130', moon='#eadfc3', moonDim='#c9bb98',
    woodL='#95734d', wood='#70573a', woodM='#584631', woodD='#493b2e', woodX='#392e28', handle='#c8a36e', brass='#c9a45c', brassD='#8a6a3a',
    rug='#723a36', rugL='#a3524a', cream='#eadfc3', creamD='#bead90', creamX='#8a7d69', lamp='#17212d', lampL='#2b3a47', glow='#f2d29a',
    case='#3c4a45', caseL='#50625b', caseD='#2e3a36', mat='#4f7a63', greyL='#a3a9bb', grey='#767c93', greyD='#4d5168',
    red='#c4413a', orange='#cf8a3a', yellow='#e0c060', green='#5c8a55', blue='#4a7fb0', white='#dcdde4', ink='#23283f',
    plum='#573e46', plumL='#7c5654', slateL='#56658a', grass='#26352f', grassL='#3c4a45',
    pc='#24272f', edge='#343949', deep='#12151b', slot='#191c23', drive='#2b303c', teal='#6fb3a6', lead='#10131c', data='#3fa7ff', data2='#9fd8ff',
    screen='#6d82a6', mist='#7f8fb0', ochre='#c28b3c', amber='#f2b544')
SHADE = {'red': '#8e2f33', 'orange': '#96602f', 'yellow': '#a8883f', 'green': '#3f6345', 'blue': '#345c86', 'white': '#a3a9bb', 'ink': '#191d30'}
OUTLINE = '#191923'                                 # characters only, never furniture
# The surfaces that carry the light have steps of their own, picked by hand: in shade, room light, lamp 1 to 4.
RAMP = {'wall': ['#252c46', '#2d3653', '#383d54', '#454658', '#57525c', '#6b6062'], 'board': ['#333d59', '#3d4968', '#484e68', '#56566a', '#68626a', '#7a6d6a'],
        'wallDot': ['#1f263d', '#262e49', '#31364d', '#3e3f52', '#504b56', '#63595c'], 'floor': ['#181e33', '#1f2640', '#2a2e43', '#373747', '#46424b', '#564e50'],
        'joint': ['#12172a', '#171c30', '#202437', '#2c2c3b', '#3a363f', '#494144'], 'rug': ['#592f30', '#723a36', '#85453b', '#9a5342', '#b0644b', '#c27757'],
        'rugL': ['#834443', '#a3524a', '#b56150', '#c87458', '#da8a66', '#e69c74'], 'woodL': ['#785d41', '#95734d', '#a98455', '#c39c66', '#dcb87c', '#eccb90'],
        'mat': ['#3f6151', '#4f7a63', '#5d8a6c', '#719c78', '#88af86', '#9cbf92']}
# With a room's lamp off everything in it is one flat step darker; what shines by itself keeps its strength (`hot`, or `shine` for a character).
DIM = (.70, .72, .76)
def dim(c): return tuple(int(v * k) for v, k in zip(c, DIM))
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def lit(c, l):
    """colour c at light level l: -1 in shade, 0 room light, 1 to 4 lamp"""
    l = int(max(-1, min(4, l)))
    for v in RAMP.values():
        if rgb(v[1]) == c: return rgb(v[l + 1])
    if l < 0: return tuple(int(v * k) for v, k in zip(c, (.80, .82, .88)))
    a = (0, .16, .34, .54, .76)[l]
    return tuple(int(min(255, v * (1 + a * k) + a * w)) for v, k, w in zip(c, (1, .82, .5), (26, 16, 4)))

# What a pixel belongs to decides which light it takes. FIX keeps its colour (things that glow, glass, small objects, characters).
FIX, WALL, FLOOR, TOP, FRONT = 0, 1, 2, 3, 4
class Pic:
    """a picture and, beside it, the plane of every pixel; `z` is the plane being drawn, `ox` a sideways shift, `hot` whether it shines by itself.
    `dim`: `compose` has turned the lamp off, so whatever is drawn from now on is darker too"""
    def __init__(s, w): s.w = w; s.im = Image.new('RGB', (w, H)); s.pl = Image.new('L', (w, H)); s.pd = ImageDraw.Draw(s.pl); s.hm = Image.new('L', (w, H)); s.hd = ImageDraw.Draw(s.hm); s.z = WALL; s.ox = 0; s.hot = s.dim = False; s.take(s.im)
    def take(s, im): s.im = im; s.d = ImageDraw.Draw(im)
    def c(s, c): c = rgb(MAT.get(c, c)); return dim(c) if s.dim and not s.hot else c
    def r(s, x0, y0, x1, y1, c): x0 += s.ox; x1 += s.ox; s.d.rectangle((x0, y0, x1, y1), fill=s.c(c)); s.pd.rectangle((x0, y0, x1, y1), fill=s.z); s.hd.rectangle((x0, y0, x1, y1), fill=int(s.hot))
    def dot(s, c, *xy):
        for x, y in xy:
            x += s.ox
            if 0 <= x < s.w and 0 <= y < H: s.im.putpixel((x, y), s.c(c)); s.pl.putpixel((x, y), s.z); s.hm.putpixel((x, y), int(s.hot))
    def art(s, x, y, rows, key):
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in key: s.dot(key[ch], (x + i, y + j))

# ---- light. x along the room, z away from the back wall, h height above the floor; one unit of z is TILT rows of floor.
TILT, FLOOR0 = .4, 201
def grid(w): return np.mgrid[0:H, 0:w].astype(float)
def steps(r, cuts): return sum((r < c).astype(int) for c in cuts)
def edge(q, lim, l):
    """the rim of the light is one step weaker"""
    return np.where(q > lim, 0, np.where(q > lim * .9, np.maximum(l - 1, np.minimum(l, 1)), l))
class Lamp:
    """a bulb in a shade that opens downwards: `open` is the tangent of its half angle. The bulb sits at the shade's rim, so the light starts there."""
    def __init__(s, x, z=14., h=123., open=.85, wall=(37, 54, 72, 104), top=(24, 42, 58, 200)): s.x, s.z, s.h, s.open, s.wall, s.top = x, z, h, open, wall, top
    def on_wall(s, w):
        Y, X = grid(w); dy = Y - (FLOOR0 - s.h); l = steps(np.hypot(X - s.x, dy), s.wall)
        return np.where(dy > 0, edge(np.hypot(X - s.x, s.z) / np.maximum(dy, .1), s.open, l), 0)
    def on_top(s, w, h, y0):
        """a level surface at height h whose back edge is row y0"""
        Y, X = grid(w); r = np.hypot(X - s.x, (Y - y0) / TILT - s.z); return edge(r / (s.h - h), s.open, steps(r, s.top))
    def body(s, w, x, z, hw, hd, upto=40):
        """the short floor shadow of someone who stands in the light: their section, thrown from the bulb, for every height up to `upto`"""
        Y, X = grid(w); Z = (Y - FLOOR0) / TILT; m = np.zeros((H, w), bool)
        for k in range(0, upto, 2): f = s.h / (s.h - k); m |= ((X - s.x - (x - s.x) * f) / (hw * f)) ** 2 + ((Z - s.z - (z - s.z) * f) / (hd * f)) ** 2 < 1
        return m
def mask(w, *boxes):
    """boxes (x0, y0, x1, y1) as a mask: where not even the room light reaches"""
    m = np.zeros((H, w), bool)
    for x0, y0, x1, y1 in boxes: m[y0:y1 + 1, x0:x1 + 1] = True
    return m
MOON = (('floor', '#2b3452', '#4d5a80'), ('joint', '#232b46', '#414d70'), ('rug', '#7c4445', '#a06a62'), ('rugL', '#a35c56', '#c08a7e'), ('creamX', '#8a8278', '#b0a898'))
def compose(q, lamps=(), shade=None, dark=None, tops=(), bodies=(), moon=None, glow=None, day=False, dark_room=False):
    """Turns the flat picture into the lit one.
    lamps   the lamps that are ON                      shade   mask on wall and floor: under beams, shelves and furniture, beside what stands away from the lamp
    dark    mask on TOP and FRONT planes in shade      tops    (x0, x1, y0, y1, h, small) level surfaces the lamps reach; small: left edges x of the little things on them (row of their feet y)
    bodies  (x, z, half width, half depth) of those who stand in the light
    moon    (x, y) of the window's patch on the floor  glow    (x, y) of a pylon's crystal: two faint blue steps around it
    dark_room  the room's own lamp is off: a flat step darker, except what is `hot`, the moon's patch and the pylon's glow"""
    w = q.w; Y, X = grid(w); pl, base = np.asarray(q.pl), np.asarray(q.im); none = np.zeros((H, w), bool); shade = none if shade is None else shade; dark = none if dark is None else dark
    wall = np.zeros((H, w), int); over = none.copy(); lev = wall.copy()
    for a in lamps: wall = np.maximum(wall, a.on_wall(w))
    for a in lamps:
        for b in bodies: over |= a.body(w, *b)
    lev = np.where(pl == WALL, np.where(shade, -1, wall), lev); lev = np.where(pl == FLOOR, np.where(over | shade, -1, 0), lev)
    for x0, x1, y0, y1, h, small in tops:
        t = np.zeros((H, w), int)
        for a in lamps:
            l = a.on_top(w, h, y0)
            for x, y in small:                       # their short shadows, away from the bulb
                for k in range(4):
                    s = np.s_[y + k, x + 4 + k:x + 7 + 2 * k] if x + 3 > a.x else np.s_[y + k, x - 1 - 2 * k:x + 2 - k]
                    l[s] = np.maximum(l[s] - 1, 0)
            t = np.maximum(t, l)
        lev = np.where((pl == TOP) & (Y >= y0) & (Y <= y1) & (X >= x0) & (X <= x1), t, lev)
    lev = np.where(dark & ((pl == TOP) | (pl == FRONT)), -1, lev)
    o = base.copy()
    for l in np.unique(lev[lev != 0]):               # level 0 is the colour as it is
        for c in np.unique(base[lev == l], axis=0): o[(lev == l) & (base == c).all(-1)] = lit(tuple(int(v) for v in c), l)
    hot = np.asarray(q.hm) > 0
    if moon:                                         # four panes, leaning away from the moon as on the home page
        z = Y - moon[1]; p = none.copy()
        for y0, y1 in ((0, 11), (14, 27)):
            for a, b in ((0, 24), (27, 51)): p |= (z >= y0) & (z <= y1) & (X >= moon[0] + a - z * .55) & (X <= moon[0] + b - z * .55)
        for c, n, d in MOON: m = p & (pl == FLOOR) & (base == rgb(MAT[c])).all(-1) & (lev <= 0); o[m] = rgb(d if day else n); hot = hot | m
    room = o
    if dark_room: q.dim = True; hot = hot.copy(); hot[263:] = True; o = np.where(hot[..., None], o, o * DIM).astype(int)    # below the floor's edge is outdoors: no lamp of the house reaches it
    if glow:
        r = np.where(pl == FLOOR, np.hypot(X - glow[0], (Y - 213) * 1.9), np.hypot((X - glow[0]) * 1.15, Y - glow[1])); k = np.where(pl != FIX, steps(r, (13, 23)), 0)[..., None]
        o = np.minimum(255, o + np.where(k == 2, 1.7, k) * np.array([0, 9, 21]) * (.6 + room / 170.)).astype(int)
    q.take(Image.fromarray(o.astype(np.uint8)))

def figure(g, pal, x, y, lamp=None, light=0, reach=3, dark_room=False, shine=''):
    """a character's grid as an RGBA picture. Standing at x, y in the light of `lamp`, its edge that faces the bulb is lighter.
    `dark_room` (pass the room's `q.dim`): a step darker with the room, except the letters in `shine`; the outline stays"""
    g = np.array([list(r) for r in g]); h, w = g.shape; a = np.zeros((h, w, 4), np.uint8); rim = np.zeros((h, w), bool)
    if lamp and light:
        yy, xx = np.mgrid[y:y + h, x:x + w].astype(float); by = FLOOR0 - lamp.h; vx, vy = lamp.x - xx, by - yy; n = np.hypot(vx, vy) + .1; pad = np.pad(g, 8, constant_values='.'); jj, ii = np.mgrid[0:h, 0:w]
        for k in range(1, reach + 1): rim |= pad[jj + 8 + np.rint(vy / n * k).astype(int), ii + 8 + np.rint(vx / n * k).astype(int)] == '.'
        rim &= (yy > by) & (np.abs(xx - lamp.x) < lamp.open * (yy - by) + 6)
    for k, v in pal.items():
        m = g == k; a[m] = [*(dim(rgb(v)) if dark_room and v != OUTLINE and k not in shine else rgb(v)), 255]
        if v != OUTLINE: a[m & rim] = [*lit(rgb(v), light), 255]
    return Image.fromarray(a)
def contact(q, x, y, w):
    """contact shadow of someone standing: the floor one step darker, right under the feet, on every light"""
    a = np.asarray(q.im).copy()
    for j, k in ((0, 0), (1, 3), (2, 0)):
        for i in range(x - k + 3, x + w + k - 3): a[y + j, i] = [int(int(v) * f) for v, f in zip(a[y + j, i], (.78, .78, .82))]
    q.take(Image.fromarray(a))
def put(q, im, x, y): q.im.paste(im, (x, y), im)
def cut(q, room, base):
    """onto q, what the finished picture `room` has and `base` has not: a pose of something that takes the room's light, a drawer for instance"""
    a, b, o = np.asarray(room.im), np.asarray(base.im), np.asarray(q.im).copy(); m = (a != b).any(-1); o[m] = a[m]; q.take(Image.fromarray(o))
def stamp(q, room, *parts):
    """onto q, those pixels of the finished picture `room` that the functions `parts` draw: a thing of `back()` that needs a rim when it is pointed at"""
    key = Pic(q.w); key.take(Image.new('RGB', q.im.size, '#ff00fe'))
    for p in parts: p(key)
    m = (np.asarray(key.im) != (255, 0, 254)).any(-1); o = np.asarray(q.im).copy(); o[m] = np.asarray(room.im)[m]; q.take(Image.fromarray(o))

# ---- the frame of a room, and what more than one room has
SEAMS = [(66, 201, 209), (178, 201, 209), (420, 201, 209), (30, 211, 221), (142, 211, 221), (300, 211, 221), (404, 211, 221), (92, 223, 236), (236, 223, 236), (372, 223, 236), (20, 238, 254), (170, 238, 254), (318, 238, 254), (446, 238, 254)]
def frame(q, at=0, ground=True, wall='wall', dot='wallDot'):
    """wall, beam, skirting, floor, stone. `at`: the room's world x minus the workshop's, so that dots, joints and stones run on from room to room"""
    r, w = q.r, q.w; run = lambda first, step: range((first - at) % step, w, step)
    q.z = WALL; r(0, 20, w, 200, wall)
    for y in range(32, 192, 12):
        for x in run(20, 12):
            if 12 <= x < w - 8: q.dot(dot, (x, y))
    r(0, 194, w, 199, 'board'); q.z = FIX; r(0, 200, w, 200, 'void')
    r(0, 0, w, 5, 'void'); r(0, 6, w, 8, 'woodL'); r(0, 9, w, 15, 'wood'); r(0, 16, w, 19, 'woodD')
    for x in run(92, 152): r(x, 9, x, 15, 'woodM'); q.dot('woodD', (x - 3, 11), (x + 3, 11))
    q.z = FLOOR; r(0, 201, w, 254, 'floor')
    for y in (210, 222, 237): r(0, y, w, y, 'joint')
    for x, y0, y1 in SEAMS: r(x, y0, x, y1, 'joint')
    q.z = FIX; r(0, 255, w, 256, 'floorEdge'); r(0, 257, w, 261, 'floorCut'); r(0, 262, w, H, 'void')
    if ground:
        for k, (y0, y1) in enumerate(((263, 269), (271, 277), (279, 286))):
            r(0, y0, w, y1, 'floor')
            for x in run((20, 48, 6)[k], 56): r(x, y0, x, y1, 'void')
        r(0, 287, w, H, 'grass')
        for i in range((at - 14) // 11, (at + w) // 11 + 1):
            h = (2, 3, 1, 2, 3, 1, 2)[i * 5 % 7]; x = 3 + 11 * i + i * 7 % 5 - at; r(x, 287 - h, x + 1, 287, 'grass')
def posts(q, left=True, right=True):
    """the posts at a room's ends. In the house the post between two rooms is the LEFT post of the right-hand room; only the outermost room has a right one."""
    q.z = FIX; r = q.r
    for on, x0, s in ((left, 0, 1), (right, q.w - 12, -1)):
        if not on: continue
        a, b = (x0 + 10, x0) if s > 0 else (x0, x0 + 9)
        r(x0, 20, x0 + 11, 254, 'wood'); r(a, 20, a + 1, 254, 'woodL'); r(b, 20, b + 2, 254, 'woodM'); r(x0 - 2, 20, x0 + 13, 23, 'woodD'); r(x0 - 2, 246, x0 + 13, 254, 'woodM'); r(x0 - 2, 246, x0 + 13, 246, 'wood')
def doorway(q):
    """the study's left post, open below a lintel: the outer wall where he walks in from the garden. Instead of posts(left=True)"""
    im, pl = q.im.copy(), q.pl.copy(); posts(q, True, False); b = (0, 147, 14, 255); q.im.paste(im.crop(b), b); q.pl.paste(pl.crop(b), b); q.z = FIX; q.r(0, 143, 13, 144, 'wood'); q.r(0, 145, 13, 146, 'woodD')
def window(q, x=34, y=62, day=False):
    """58 x 62, with its sill 64 wide. The moon stands upper right, so its patch on the floor (compose, moon=(x + 4, 214)) leans left."""
    r = q.r; q.z = FIX; r(x, y, x + 57, y + 61, 'frame'); q.hot = True; gx0, gy0, gx1, gy1 = x + 3, y + 3, x + 54, y + 57
    if day:
        r(gx0, gy0, gx1, gy0 + 13, '#84b0d6'); r(gx0, gy0 + 14, gx1, gy0 + 31, '#9cc3e2'); r(gx0, gy0 + 32, gx1, gy1, '#b6d6ea')
        r(x + 41, y + 8, x + 49, y + 16, '#ffe9a8'); r(x + 43, y + 7, x + 47, y + 17, '#ffe9a8'); r(x + 43, y + 10, x + 47, y + 14, '#fff6d2')
        for a, b, w in ((7, 11, 11), (32, 23, 12)): r(x + a, y + b, x + a + w, y + b + 2, '#eef4f9'); r(x + a + 3, y + b - 2, x + a + w - 4, y + b - 1, '#eef4f9')
    else:
        r(gx0, gy0, gx1, gy1, 'sky'); r(x + 43, y + 8, x + 48, y + 15, 'moon'); r(x + 42, y + 9, x + 49, y + 14, 'moon'); r(x + 45, y + 11, x + 46, y + 12, 'moonDim')
        q.dot('moonDim', (x + 10, y + 9), (x + 22, y + 17), (x + 36, y + 6), (x + 14, y + 24), (x + 51, y + 22))
    for a, b, w, c, t in ((3, 40, 8, '#7d93ad', '#9db1c7'), (11, 33, 8, '#8ea3bb', '#a3b6ca'), (19, 44, 9, '#7688a0', '#93a5bb'), (28, 29, 9, '#93a8c0', '#a7bacd'), (37, 38, 7, '#8398b0', '#9aaec4'), (44, 34, 11, '#8ba0b8', '#a2b5c9')):
        r(x + a, y + b, x + a + w - 1, gy1, c if day else 'city')
        if day: r(x + a, y + b, x + a + w - 1, y + b, t)
    if day:
        for a, b in ((14, 38), (31, 35), (31, 45), (48, 40), (6, 46), (22, 50)): r(x + a, y + b, x + a, y + b + 1, '#5d7091')
    else:
        q.dot('cityLight', (x + 14, y + 38), (x + 31, y + 34), (x + 32, y + 44), (x + 48, y + 40), (x + 47, y + 50), (x + 22, y + 49))
        q.dot('cityDim', (x + 6, y + 46), (x + 34, y + 39), (x + 40, y + 45), (x + 15, y + 48), (x + 52, y + 45))
    q.hot = False; bar = 'sill' if day else 'frame'
    r(x + 28, y + 3, x + 29, y + 57, bar); r(x + 3, y + 27, x + 54, y + 28, bar); r(x - 3, y + 58, x + 60, y + 61, 'sill'); r(x - 3, y + 62, x + 60, y + 62, 'void')
def pylon(q, x, y):
    """the home page's own pylon, rectangle for rectangle (src/art/Pylon.tsx), 15 x 23; its glow: compose(glow=(x + 7, y + 10))"""
    q.z = FIX
    for a, b, w, h, c in [(0, 19, 15, 4, '#6b5220'), (1, 18, 13, 1, '#c9a45c'), (2, 20, 11, 1, '#a8843a'), (4, 21, 2, 1, 'data'), (9, 21, 2, 1, 'data'), (7, 0, 1, 1, 'data'), (6, 1, 3, 2, 'data'), (5, 3, 5, 3, 'data'),
                          (4, 6, 7, 4, 'data'), (5, 10, 5, 3, 'data'), (6, 13, 3, 1, 'data'), (7, 14, 1, 1, 'data'), (6, 3, 1, 6, '#b8e4ff'), (9, 4, 1, 6, '#2a6fc0')]: q.hot = c in ('data', '#b8e4ff', '#2a6fc0'); q.r(x + a, y + b, x + a + w - 1, y + b + h - 1, c)
    q.hot = False
def box(q, x0, y0, x1, y1, d, body, top, side, left=False):
    """a box with its lid visible: d rows of lid, front below, its darker side away from the lamp"""
    q.z = TOP; q.r(x0, y0, x1, y0 + d - 1, top); q.z = FRONT; q.r(x0, y0 + d, x1, y1, body); q.r(x0 if left else x1 - 1, y0 + d, x0 + 1 if left else x1, y1, side)
def pot(q, x, y, c):
    r = q.r; r(x, y, x + 5, y + 1, 'lamp'); r(x, y + 2, x + 5, y + 7, c); r(x + 4, y + 2, x + 5, y + 7, SHADE[c])
def lead(q, pts, seed=0, base='lead'):
    """a dark lead along floor and wall; what runs on it is drawn by `packets`"""
    for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
        for i in range(max(abs(x1 - x0), abs(y1 - y0))): q.dot(base, (x0 + int(np.sign(x1 - x0)) * i, y0 + int(np.sign(y1 - y0)) * i))
def points(leads):
    """every pixel of the leads [(points, seed)], as (step, x, y)"""
    for pts, k in leads:
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            for i in range(max(abs(x1 - x0), abs(y1 - y0))): yield k, x0 + int(np.sign(x1 - x0)) * i, y0 + int(np.sign(y1 - y0)) * i; k += 1
def along(q, leads, base='lead'):
    """those that nothing in the finished room covers"""
    c = q.c(base); return [p for p in points(leads) if q.im.getpixel(p[1:]) == c]
def packets(q, leads):
    """packets of light on their way to the pylon, where every lead begins: one every 44 units, its head first"""
    seen = along(q, leads); q.hot = True
    for k, x, y in seen:
        if k % 44 < 4: q.dot('data' if k % 44 else 'data2', (x, y))
    q.hot = False

# ---- X-ray: the picture as a blueprint; what is running is then drawn on it in full colour
XSTEPS = (16, 27, 37, 47, 62, 84, 112, 150, 200)
XBLUE = ['#0a0f1f', '#0f1730', '#14203f', '#1a2a51', '#223866', '#2d4d84', '#3d68a6', '#5a8fcb', '#93c3ee', '#d3ebff']
XLEAD, XREST, XLIGHT = '#2f6fb5', '#5aa8e8', '#7fe0c8'       # leads, what is still to come, a steady light: brighter than in the room
def xray(im):
    l = (np.asarray(im.convert('RGB')).astype(float) * [.299, .587, .114]).sum(-1); return Image.fromarray(np.array([rgb(c) for c in XBLUE], np.uint8)[steps(-l, [-s for s in XSTEPS])])
