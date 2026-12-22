"""The Grey Seer at his easel: four poses, every pixel from the approved grid SEER (scripts/house/figures.py).
Nothing is drawn by hand but the closed outline: head, horns, robe and paws are the grid's own, moved.
`watch` is he as in the approved picture of this idea, pixel for pixel."""
from figures import SEER, SEER_PAL, seer_pose
AWAY = 3
W, H = 86, 82                                        # nine columns more than SEER, for the arm that points
BRUSH = 'shhhhhmcC'                                   # row 32 from column 54: a finger, the shaft, the ferrule, blue paint

def _watch(**pose):
    """without the miniature on his paw; the brush out of the lamp's light"""
    g = [[('.' if c in 'mMK' else c) for c in r] + ['.'] * (W - 77) for r in (seer_pose(**pose) if pose else SEER)]
    g[32][54:65] = [*BRUSH, '.', '.']; return g
def _no_brush(g):
    """the paw lets go of it: the robe's own outline closes again"""
    g[31][56:63] = '.' * 7; g[32][54:63] = 'Nk.......'; g[33][56:63] = 'Nk.....'; return g
def _outline(g, x0, y0, x1, y1):
    """closes the outline round what stands on the wall in this box"""
    old = [r[:] for r in g]
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            if old[y][x] == '.' and any(old[y + b][x + a] not in '.k' for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1))): g[y][x] = 'k'
PAW = [(33, 51, 54), (34, 50, 56), (35, 49, 55), (36, 49, 55), (37, 48, 53), (38, 49, 52)]     # row, first and last column
CUFF = [(37, 47, 47), (38, 44, 48), (39, 44, 48), (40, 46, 49), (41, 46, 48), (42, 45, 47)]

def beard(up=3, left=4):
    """his paw at his beard, thinking. The brush lies on the easel."""
    g = _no_brush(_watch()); part = [(y, x, g[y][x]) for y, a, b in PAW + CUFF for x in range(a, b + 1)]
    for y, x, _ in part: g[y][x] = 'N' if y < 37 else 'P' if y < 40 or x < 46 else 'O'
    for y in range(33, 37):                          # the raised sleeve hides the clasp
        for x in range(38, 41): g[y][x] = 'P'
    for y, x, c in part: g[y - up][x - left] = c
    return g
def point(right=17, down=0):
    """sure: the far arm holds the brush out towards the sheet"""
    g = _no_brush(_watch())
    for y in range(33, 42):
        for x in range(61 if y < 38 else 67, 74): g[y][x] = '.'
    src = _watch(); part = [(y, x, src[y][x]) for y, a, b in PAW for x in range(a, b + 1)] + [(32, 54 + i, c) for i, c in enumerate(BRUSH)]
    for y, x, c in part: g[y + down][x + right] = c
    _outline(g, 58, 30, W - 2, 44); return g
def away():
    """no idea: he has turned his back on the sheet, head down, eyes shut. Mirrored; AWAY columns to the left of the others he stands on the same feet."""
    g = _watch(head=1, blink=True); return [[r[72 - x] if x <= 72 else '.' for x in range(W)] for r in g]
POSES = {n: [''.join(r) for r in g] for n, g in dict(watch=_watch(), beard=beard(), point=point(), away=away()).items()}
