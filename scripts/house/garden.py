"""The garden, outside the house: what the visitor knows from the home page's window and sill is out here. Open air: the free sky is SKY and nothing else is;
the page shows its own night there. The lantern is always on. The zombie looks over the fence, so a piece of it is drawn over him again."""
from functools import lru_cache
from hand import FIX, FLOOR, FRONT, WALL, Pic, compose, contact, figure, frame, mask, put as paste, stamp
from figures import THO, THO_PAL
from bits import HAND, Lantern, SLIME, SLIME_AIR, SLIME_PAL, ZOMBIE, ZOMBIE_PAL, again, lantern, sun
from home_parts import put
from workshop import bars
W, AT, SKY = 360, -1100, '#161a2c'                   # width; world x minus the workshop's; the free sky
LIGHT = Lantern(296, h=60, wall=(0, 16, 29, 42)); MAN = (66, 158); ZOMBIE_AT = (112, 118); SLIME_AT = (224, 202)
C = dict(leaf='#2c4a38', leafL='#3a5f45', leafD='#213729', turf='#26352f', turfL='#31453a', bark='#4a3b32', barkL='#5e4b3d', stone='#424a63', stoneL='#56607c', stoneD='#343b52', plank='#4f4136', plankL='#625142', plankD='#3a3029',
         wall='#3a4562', seam='#323c56', trim='#56658a', roof='#5a4048', roofL='#74545a', roofD='#46323a', door='#6c533b', doorL='#846748', doorD='#4e3c2c', soil='#3c2e29', soilL='#4d3c34')
def lawn(q):
    r = q.r; q.z = FIX; r(0, 0, W, 199, SKY); q.z = FLOOR; r(0, 200, W, 262, C['turf']); r(0, 200, W, 201, C['turfL'])
    for x, y in ((8, 212), (52, 216), (96, 214), (134, 211), (214, 208), (246, 216), (20, 248), (74, 251), (128, 247), (190, 250), (252, 248), (306, 251), (342, 247)): r(x, y, x, y + 2, C['turfL']); r(x + 2, y - 1, x + 2, y + 2, C['turfL']); r(x + 4, y + 1, x + 4, y + 2, C['turfL'])
    for y, h, first in ((221, 9, 0), (232, 9, 17)):                                                     # the path: two rows of flat stones; the lane runs on it
        for x in range(-first, W, 34): r(max(x, 0), y, x + 31, y + h - 1, C['stone']); r(max(x, 0), y, x + 31, y, C['stoneL']); r(max(x, 0), y + h - 1, x + 31, y + h - 1, C['stoneD'])
    q.z = FIX; r(0, 259, W, 262, C['turfL']); r(0, 262, W, 262, C['leafD'])
def fence(q, x0=0, x1=285):
    """`x0`, `x1`: only the boards between them"""
    r = q.r; q.z = FIX
    for x in range(x0, x1 + 1, 11):
        r(x, 160, x + 9, 203, C['plank']); r(x + 1, 158, x + 8, 159, C['plank']); r(x + 3, 157, x + 6, 157, C['plank']); r(x, 160, x, 203, C['plankL']); r(x + 9, 160, x + 9, 203, C['plankD']); r(x + 10, 162, x + 10, 203, '#1d2621')
    for y in (170, 192): r(x0, y, x1, y + 3, C['plankL']); r(x0, y + 4, x1, y + 4, C['plankD'])
def tree(q):
    """a trunk and three flat masses of leaves"""
    r = q.r; q.z = FIX
    r(33, 128, 43, 207, C['bark']); r(33, 128, 35, 207, C['barkL']); r(30, 203, 46, 209, C['bark']); r(30, 203, 32, 209, C['barkL']); r(27, 207, 49, 210, C['bark']); r(43, 138, 56, 141, C['bark']); r(20, 132, 33, 135, C['bark'])
    def mass(boxes, c):
        for x0, y0, x1, y1 in boxes: r(x0, y0, x1, y1, C[c]); r(x0 + 3, y0 - 2, x1 - 3, y1 + 2, C[c]); r(x0 - 2, y0 + 3, x1 + 2, y1 - 3, C[c])
    mass(((8, 104, 72, 132), (4, 112, 40, 138), (42, 110, 82, 136)), 'leafD'); mass(((6, 82, 48, 118), (40, 90, 78, 120)), 'leaf'); mass(((18, 60, 58, 92), (26, 54, 50, 70)), 'leafL')
    for x, y, c in ((4, 100, 'leaf'), (2, 90, 'leaf'), (78, 96, 'leaf'), (78, 106, 'leaf'), (56, 86, 'leaf'), (68, 87, 'leaf'), (15, 68, 'leafL'), (56, 72, 'leafL'), (22, 57, 'leafL'), (32, 50, 'leafL'), (38, 49, 'leafL'), (56, 82, 'leafL'), (2, 128, 'leafD'), (12, 137, 'leafD'), (28, 139, 'leafD'), (58, 137, 'leafD'), (72, 136, 'leafD'), (82, 118, 'leafD'), (82, 128, 'leafD')): r(x, y, x + 5, y + 3, C[c]); r(x + 1, y - 1, x + 4, y + 4, C[c])
    for x, y, c in ((14, 122, 'leaf'), (30, 126, 'leaf'), (56, 126, 'leaf'), (72, 120, 'leaf'), (12, 92, 'leafL'), (24, 104, 'leafL'), (62, 98, 'leafL'), (50, 108, 'leafL'), (70, 108, 'leafL'), (30, 72, 'leaf'), (46, 80, 'leaf'), (40, 64, 'leaf')): r(x, y, x + 4, y + 1, C[c]); r(x + 2, y + 2, x + 6, y + 3, C[c])
def bed(q):
    """two of the home page's sunflowers, planted out"""
    r = q.r; q.z = FIX; r(158, 206, 214, 214, C['soil']); r(162, 204, 210, 205, C['soil']); r(164, 206, 208, 207, C['soilL'])
    for x in range(156, 216, 8): r(x, 212, x + 6, 217, 'greyD'); r(x, 212, x + 6, 212, 'grey')
    for at in FLOWERS: put(q, 'stem', *at)
FLOWERS = (132, 80), (161, 84)
def mailbox(q):
    r = q.r; q.z = FIX; x = 252; r(x + 9, 183, x + 12, 213, 'wood'); r(x + 9, 183, x + 9, 213, 'woodL'); r(x + 12, 183, x + 12, 213, 'woodD'); r(x + 6, 212, x + 15, 214, C['leafD'])
    r(x + 2, 166, x + 19, 167, 'greyL'); r(x + 1, 168, x + 20, 169, 'greyL'); r(x, 170, x + 21, 182, 'grey'); r(x, 170, x + 7, 182, 'greyL'); r(x + 1, 168, x + 7, 169, 'white'); r(x, 181, x + 21, 182, 'greyD'); r(x + 3, 174, x + 4, 175, 'greyD')
def flag(q, down=0):
    """`down`: how far it has dropped"""
    r = q.r; q.z = FIX; x, y = 268, 160 + down; r(x, y, x + 1, 174, 'red'); r(x + 2, y, x + 7, y + 4, 'red'); r(x + 2, y + 4, x + 7, y + 4, '#8e2f33')
def porch(q):
    """a piece of the house's outer wall: door, step, small roof"""
    r = q.r; q.z = WALL; r(286, 102, W, 208, C['wall'])
    for y in range(110, 200, 9): r(286, y, W, y, C['seam'])
    q.z = FIX; r(284, 102, 287, 208, C['trim']); r(287, 102, 287, 208, C['stoneD']); r(284, 200, W, 210, C['stone']); r(284, 200, W, 200, C['stoneL'])
    for x in (298,): r(x, 201, x, 210, C['stoneD'])
    for i in range(24): x = 298 - i; r(x, 76 + i, W, 76 + i, C['roof'])
    for y in (82, 88, 94): r(298 - (y - 76), y, W, y, C['roofD']); [r(x, y + 1, x, y + 5, C['roofD']) for x in range(300 + y % 4 * 3 - (y - 76), W, 13)]
    r(297, 75, W, 76, C['roofL']); r(273, 100, W, 101, 'woodL'); r(273, 102, W, 103, 'woodD')
    q.z = FRONT; r(306, 126, 342, 209, 'woodL'); r(308, 128, 340, 209, C['doorD']); r(310, 130, 338, 209, C['door'])
    for y0, y1 in ((134, 158), (178, 203)):
        for x in (313, 326): r(x, y0, x + 9, y1, C['doorD']); r(x + 1, y0 + 1, x + 9, y1, C['doorL']); r(x + 2, y0 + 2, x + 8, y1 - 1, C['door'])
    q.z = FIX; r(316, 165, 331, 171, 'brass'); r(316, 165, 331, 165, '#e2c078'); r(318, 167, 329, 169, 'ink'); r(334, 173, 336, 175, 'brass')
    r(298, 210, W, 212, C['stoneL']); r(298, 213, W, 219, C['stone']); r(298, 219, W, 219, C['stoneD'])
def parcel(q):
    """from the same sender as the boxes in the workshop: same bar code"""
    r = q.r; q.z = FIX; x, y = 328, 191; r(x, y, x + 27, y + 3, 'plumL'); r(x, y + 4, x + 27, y + 19, 'plum'); r(x + 26, y + 4, x + 27, y + 19, '#443139'); r(x + 12, y, x + 15, y + 3, 'creamX'); r(x + 4, y + 7, x + 23, y + 16, 'creamD'); bars(q, x + 6, y + 9, 16, 6, 3)

# ---- who is out here
def zombie(q, blink=False):
    x, y = ZOMBIE_AT; g = ZOMBIE + ZOMBIE[-1:] * 8
    if blink:                                        # his lids: the skin round the eyes, with a dark line where they meet
        g = list(g)
        for j in range(9, 14): g[j] = g[j].replace('ww', 'ss').replace('w', 's').replace('p', 's')
        g[12] = g[12][:7] + 'kkkk' + g[12][11:18] + 'kkkkk' + g[12][23:]
    paste(q, figure(g, ZOMBIE_PAL, x, y), x, y)
def hands(q):
    x, y = ZOMBIE_AT
    for hx in (x - 1, x + 20): paste(q, figure(HAND, ZOMBIE_PAL, hx, 154), hx, 154)
def slime(q, air=False): x, y = SLIME_AT; g = SLIME_AIR if air else SLIME; x, y = x + (20 - len(g[0])) // 2, y + 14 - len(g); paste(q, figure(g, SLIME_PAL, x, y), x, y)

# ---- the garden
@lru_cache(None)
def _room():
    q = Pic(W); frame(q, AT); lawn(q); fence(q); tree(q); porch(q)
    compose(q, [LIGHT], shade=mask(W, (286, 102, W - 1, 106), (343, 128, 345, 199), (288, 210, W - 1, 222), (24, 209, 52, 212), (156, 217, 216, 218), (258, 214, 268, 215)))
    bed(q); mailbox(q); lantern(q, 296, 128); return q
def back(on=True): return again(_room())
# In the order of drawing: the zombie, the boards in front of him, his hands on them. x...: none, nothing out here runs.
MOVES = {'zombie': lambda q, on: zombie(q), 'zombieBlink': lambda q, on: zombie(q, True), 'boards': lambda q, on: stamp(q, _room(), lambda k: fence(k, 99, 153)), 'hands': lambda q, on: hands(q),
         'stems': lambda q, on: [put(q, 'stem', *a) for a in FLOWERS], **{f'flower{i}{b}': lambda q, on, a=a, n=n: put(q, n, *a) for i, a in enumerate(FLOWERS) for b, n in (('', 'flower'), ('Blink', 'flower_blink'))},
         'slimeShadow': lambda q, on: contact(q, SLIME_AT[0], SLIME_AT[1] + 12, 20), 'slime': lambda q, on: slime(q), 'slimeAir': lambda q, on: slime(q, True), 'mailbox': lambda q, on: mailbox(q), **{f'flag{k}': lambda q, on, k=k: flag(q, k * 4) for k in range(3)}, 'parcel': lambda q, on: parcel(q),
         **{f'sun{k}': lambda q, on, k=k: sun(q, FLOWERS[0][0] + 39, FLOWERS[0][1] + 98, False, k) for k in (0, 1)}}
def picture(on=True):
    """the approved picture, with SKY where the page's night is"""
    q = back(on)
    for n in ('zombie', 'boards', 'hands', 'flower0', 'flower1', 'flag0', 'parcel', 'slimeShadow', 'slime'): MOVES[n](q, on)
    contact(q, MAN[0] + 2, 229, 24); paste(q, figure(THO, THO_PAL, *MAN), *MAN); return q.im
