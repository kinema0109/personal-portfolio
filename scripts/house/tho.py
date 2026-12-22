"""Every frame of Tho, cut and assembled from the approved standing figure (THO in figures.py). His head is never redrawn: it only
moves with the body. Writes src/house/art/tho.png, tho.json and climb.png: py scripts/house/tho.py
Both pictures hold their frames four times, one below the other: as he is, with every colour at lamp level 1 and 2, and for a room whose lamp is off.
The page takes the lit edge from the second and third (src/house/draw.ts). climb.png has one frame per unit of floor: 18 columns, rows 0-2 up, 3-5 down, six groups of
nine: first tread, second, any even one, any odd one, last tread, upper floor. Row 6 has the same twelve groups standing still, both shoes down."""
import json
from pathlib import Path
import numpy as np
from PIL import Image
from figures import THO, THO_PAL
from hand import OUTLINE, dim, lit, rgb

OX, CW, CH, SOLES = 10, 52, 88, 73                   # the 29-wide figure sits at column 10 of a cell; 15 rows below his soles are for the lower tread
RISE, TREAD, TREADS = 11, 9, 24                      # the flight, as in layout.ts
S = np.full((CH, CW), '.'); S[:SOLES, OX:OX + 29] = np.array([list(r) for r in THO])
def blank(): return np.full((CH, CW), '.')
def over(dst, src, dy=0):
    for y, x in zip(*np.nonzero(src != '.')):
        if 0 <= y + dy < CH: dst[y + dy, x] = src[y, x]
def merge(*layers):
    g = blank()
    for l, dy in layers: over(g, l, dy)
    return g

# ---- layers cut from the standing figure
EDGE = {25: 0, 26: 9, 27: 8, 28: 9, 29: 10, 30: 11, 31: 11, 32: 11, 33: 11, 34: 10, 35: 10, 36: 10, 37: 10, 38: 10, 39: 10, 40: 10, 41: 10, 42: 11, 43: 12, 44: 12, 45: 12, 46: 11, 47: 10}
near_arm = blank()
for y, x in EDGE.items(): near_arm[y, OX:OX + x + 1] = S[y, OX:OX + x + 1]
near_arm[47, OX + 11:] = '.'; near_arm[46, OX + 11] = 'k'; near_arm[42:46, OX + 12] = 'k'
far_arm = blank(); far_arm[27:47, OX + 20:OX + 26] = S[27:47, OX + 20:OX + 26]; far_arm[31:41, OX + 20] = 'k'
torso = S.copy(); torso[42:] = '.'; torso[27:, OX + 21:] = '.'; torso[27:42, OX + 20] = 'k'
for y in range(26, 42):                              # the jacket's side, hidden by the near arm while he stands
    torso[y, :OX + (11 if y > 29 else EDGE[y]) + 1] = '.'; x0 = OX + (6 if y < 29 else 7)
    torso[y, x0] = 'k'; torso[y, x0 + 1:x0 + 3] = 'c'; torso[y, x0 + 3:OX + 12] = 'b'
torso[41, OX + 7:OX + 12] = 'k'; torso[25:29, :OX + 12] = S[25:29, :OX + 12]; torso[42, OX + 11:OX + 15] = list('kbck')
def swing(arm, d, top=28):
    """the arm hangs from the shoulder and swings `d` units at the hand; its pixels only slide sideways, and up a little at the end of the swing"""
    out = blank(); gone = {38, 34} if abs(d) >= 8 else {38} if abs(d) >= 5 else set()
    for y in range(CH):
        if not (arm[y] != '.').any() or y in gone: continue
        dx = int(np.sign(d)) * round(abs(d) * (max(0, y - top) / (46 - top)) ** 1.1)
        for x in np.nonzero(arm[y] != '.')[0]: out[y - sum(g < y for g in gone), x + dx] = arm[y, x]
    return out

# ---- legs
def limb(pts, rad, tones):
    """a tapered limb through hip, knee, ankle: dark back edge, one calm light plane, dark front edge"""
    Y, X = np.mgrid[0:CH, 0:CW].astype(float); best = np.full((CH, CW), 9.); side = np.zeros((CH, CW))
    for (x0, y0), (x1, y1), r0, r1 in zip(pts, pts[1:], rad, rad[1:]):
        L = np.hypot(x1 - x0, y1 - y0); t = np.clip(((X - x0) * (x1 - x0) + (Y - y0) * (y1 - y0)) / L ** 2, 0, 1); r = r0 + t * (r1 - r0)
        d = np.hypot(X - x0 - t * (x1 - x0), Y - y0 - t * (y1 - y0)) / r; s = ((X - x0) * (y1 - y0) - (Y - y0) * (x1 - x0)) / L / r
        side = np.where(d < best, s, side); best = np.minimum(best, d)
    g = blank(); m = best <= 1; g[m] = tones[1]; g[m & (side < -.62)] = tones[0]; g[m & (side > .5)] = tones[2]
    return g
def outline(g):
    m = g != '.'; p = np.pad(m, 1); d = np.zeros_like(m)
    for a in (0, 1, 2):
        for b in (0, 1, 2): d |= p[a:a + CH, b:b + CW]
    g[d & ~m] = 'k'; return g
def tidy(g):
    """slivers of cloth under five units, left between two outlines, become outline"""
    cloth = {(y, x) for y, x in zip(*np.nonzero(np.isin(g, ['x', 'y', 'z'])))}
    while cloth:
        patch = [cloth.pop()]
        for y, x in patch:
            for n in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if n in cloth: cloth.remove(n); patch.append(n)
        if len(patch) < 5:
            for p in patch: g[p] = 'k'
    return g
SHOE = {'flat': ['kkkkkkk...', 'khjjjjkkk.', 'kijjjjjjjk', 'kiiijjjjjk', 'khiiiiiiik', 'kkkkkkkkkk'],
        'heel': ['.......kkk', 'kkkkkkkjjk', 'khjjjjjjjk', 'kijjjjjiik', 'khiiiiikk.', 'kkkkkkk...'],
        'toe': ['kkkkkk....', 'khjjjkk...', 'kijjjjjk..', 'kiiijjjjkk', '.khiiijjjk', '..kkkhiiik', '....kkkkkk']}
CX = OX + 14.6
def leg(x, sole, shoe, near, hip, drop, a=11.6, b=10.9):
    """one leg from the hip to a shoe whose heel is at column x and whose sole is on row `sole`"""
    art = SHOE[shoe]; feet = blank(); top = sole - len(art) + 1
    for j, r in enumerate(art):
        for k, ch in enumerate(r):
            if ch != '.' and 0 <= top + j < CH and 0 <= x + k < CW: feet[top + j, x + k] = ch if near else {'j': 'i', 'i': 'h'}.get(ch, ch)
    hip, ank = np.array([CX - 1.6 if near else CX + 2.2, hip]), np.array([x + 3.4, sole - 6.2 - (drop if shoe == 'toe' else 0)])
    v = ank - hip; D = np.hypot(*v); L = max(abs(a - b) + .1, min(D, a + b - .05)); u = v / D
    m = (a * a - b * b + L * L) / (2 * L); knee = hip + u * m + np.sqrt(max(0, a * a - m * m)) * np.array([u[1], -u[0]])
    out = blank(); over(out, feet); over(out, outline(limb([hip, knee, ank], [4.1, 3.4, 2.9], 'zxz' if near else 'zyz'))); return out
ARMS = [-8, -6, 0, 6, 8, 6, 0, -6]                   # how far the near hand has swung in each of the eight phases; the far one swings forward against it and hangs while it is forward: further back it would be hidden
def body(legs, phase, bob): return merge((swing(far_arm, max(0, -ARMS[phase])), bob), (tidy(legs), 0), (torso, bob), (swing(near_arm, ARMS[phase]), bob))

# ---- walking: (shoe x from mid-stance, lift, shoe) for phases 0-7: heel down, flat, under him, behind, toe off, then the swing
POSE = [(10, 0, 'heel'), (5, 0, 'flat'), (0, 0, 'flat'), (-5, 0, 'flat'), (-10, 0, 'toe'), (-7, 3, 'toe'), (-1, 4, 'toe'), (8, 2, 'heel')]
def walk(i):
    bob = 1 if i % 4 in (0, 1) else 0
    def one(phase, near): sx, lift, shoe = POSE[phase % 8]; return leg(int(round(CX - 4.6 + (-1 if near else 2))) + sx, 72 - lift, shoe, near, 44.5 + bob, 2 if lift == 0 else 1, 11.2, 10.5)
    return body(merge((one(i + 4, False), 0), (one(i, True), 0)), i, bob)

# ---- running: two steps cover 72 units of floor, nine a frame; a shoe is down for three frames, then both are off the floor for one
# (shoe x from mid-stance, lift, shoe) for phases 0-7: lands, under him, pushes off, then the swing: kicked up behind, passing, knee forward, reaching
RUN_POSE = [(9, 0, 'flat'), (0, 0, 'flat'), (-9, 0, 'toe'), (-15, 7, 'toe'), (-13, 14, 'toe'), (-5, 13, 'toe'), (6, 9, 'flat'), (13, 4, 'heel')]
RUN_BOB = [1, 2, 0, -2]                                  # how far the body is down; in the fourth frame of a step he is in the air
LEAD = 2                                             # the shoulders lead the hips by two units
def leaned(g, bob):
    """the upper body: every row slides forward the more the higher it is; the head and neck go with the shoulders in one piece"""
    out = blank()
    for y in range(43):
        dx = LEAD if y < 29 else round(LEAD * (42 - y) / 13)
        for x in np.nonzero(g[y] != '.')[0]:
            if 0 <= y + bob < CH: out[y + bob, x + dx] = g[y, x]
    out[26 + bob, OX + 21 + LEAD] = 'k'                                                                                # the collar's tip, which the hanging arm covers
    return out
FIST = ['.kkkk.', 'kttsskk', 'ktsssuk', 'kutsssk', '.kuuuk.', '..kkk..']
def bent_arm(shoulder, elbow, hand, near, held=True):
    """a bent arm in his three jacket tones, as in `reach`, and his fist (`held`: not when it is hidden behind him)"""
    fist = blank(); hx, hy = hand
    if not held: hand = (elbow[0] - 3, elbow[1] + 3)                                                                    # the forearm too is hidden
    for j, r in enumerate(FIST):
        for k, ch in enumerate(r):
            if ch != '.': fist[hy - 3 + j, hx - 3 + k] = ch
    m = limb([shoulder, elbow, hand], (4.1, 3.5, 2.5) if near else (3.4, 3.0, 2.3), 'bba') != '.'; low = np.zeros_like(m); low[:-2] = m[2:]
    a = blank(); a[m] = 'a' if near else 'b'; a[m & ~low] = 'b' if near else 'c'; e = np.array(elbow, float); v = (np.array(shoulder) + hand) / 2 - e; v /= np.hypot(*v)
    for t in (-1, 0, 1): x, y = np.rint(e + v * t).astype(int); a[y, x] = 'b' if near else 'c'                       # the fold in the elbow
    out = blank(); over(out, outline(a)); held and over(out, fist); return out
# elbow and hand from the shoulder, for a swing from 0 (elbow far back, fist at the hip) to 4 (elbow at the side, fist before the chest)
ELBOW = [((-7, 6), (-1, 11)), ((-5, 7), (2, 10)), ((-2, 8), (6, 8)), ((-1, 9), (10, 6)), ((0, 9), (12, 3))]
RUN_ARMS = [0, 0, 2, 3, 4, 4, 2, 1]                     # the near arm swings against the near leg
def one_arm(i, near, bob):
    x, y = (OX + 8 + LEAD, 32 + bob) if near else (OX + 19 + LEAD + (RUN_ARMS[(i + 4) % 8] == 0), 32 + bob); (ex, ey), (hx, hy) = ELBOW[RUN_ARMS[i % 8] if near else RUN_ARMS[(i + 4) % 8]]
    return bent_arm((x, y), (x + ex, y + ey), (x + hx, y + hy), near, near or RUN_ARMS[(i + 4) % 8] > 0)
def run(i):
    bob = RUN_BOB[i % 4]
    def one(phase, near):
        sx, lift, shoe = RUN_POSE[phase % 8]; return leg(int(round(CX - 4.6 + (-1 if near else 2))) + sx, 72 - lift, shoe, near, 44.5 + bob, 2, 11.4, 10.7)
    legs = tidy(merge((one(i + 4, False), 0), (one(i, True), 0)))
    return no_crumbs(merge((one_arm(i, False, bob), 0), (legs, 0), (leaned(torso, bob), 0), (one_arm(i, True, bob), 0)), bob)
def no_crumbs(g, bob):
    """crumbs of jacket, shirt or hand under four units, left between two outlines, become outline"""
    for kind in ('abc', 'ef', 'stu'):
        left = {(y, x) for y, x in zip(*np.nonzero(np.isin(g, list(kind)))) if 25 + bob <= y < 50}
        while left:
            patch = [left.pop()]
            for y, x in patch:
                for n in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                    if n in left: left.remove(n); patch.append(n)
            if len(patch) < 4:
                for p in patch: g[p] = 'k'
    return g

# ---- standing
def breath(g): g = g.copy(); g[1:36] = g[0:35].copy(); return g
def blink(g):
    """the lids come down behind the glasses: the pupil and the skin beside it turn into the shaded skin of the lid"""
    g = g.copy()
    for y, x in zip(*np.nonzero(g == 'E')): g[y, x] = 'u'; g[y, x - 1] = 'u'
    return g
def reach():
    legs = S.copy(); legs[:42] = '.'; legs[42:48, :OX + 12] = '.'; legs[42:48, OX + 20:] = '.'
    legs[42:48, OX + 8] = 'k'; legs[42:48, OX + 9:OX + 12] = 'y'; legs[42:48, OX + 9] = 'z'; legs[43:48, OX + 20] = 'k'; legs[42:48, OX + 12:OX + 14] = 'x'
    base = merge((far_arm, 0), (legs, 0), (torso, 0)); base[25:32, :OX + 7] = '.'; base[41, OX + 19] = 'k'; base[42, OX + 11:OX + 15] = 'k'
    m = limb([(OX + 8., 31.), (OX + 15., 37.), (OX + 24., 33.5)], [4.2, 3.6, 2.8], 'bba') != '.'
    low = np.zeros_like(m); low[:-2] = m[2:]; arm = blank(); arm[m] = 'a'; arm[m & ~low] = 'b'
    for x, y in ((15, 35), (16, 35), (16, 36), (17, 36)): arm[y, OX + x] = 'b'                 # the fold at the elbow
    arm = outline(arm)
    for j, r in enumerate(['.kkkk..', 'kttsskk', 'kttssssk', 'kutssssk', '.kuttskk', '..kkkk..']):
        for k, ch in enumerate(r):
            if ch != '.': arm[30 + j, OX + 25 + k] = ch
    return merge((base, 0), (arm, 0))
FRAMES = {'idle0': S, 'idle1': breath(S), 'idle2': blink(S), 'reach': reach(), **{f'walk{i}': walk(i) for i in range(8)}, **{f'run{i}': run(i) for i in range(8)}}
# how far his head is from where it is in idle0, for what is laid on it (sparkle.py)
HEAD_AT = {'idle0': [0, 0], 'idle1': [0, 1], 'idle2': [0, 0], 'reach': [0, 0], **{f'walk{i}': [0, 1 if i % 4 in (0, 1) else 0] for i in range(8)}, **{f'run{i}': [LEAD, RUN_BOB[i % 4]] for i in range(8)}}

# ---- climbing: a foot stands on tread j while the body is between j + LAND and j + OFF
LAND, OFF = -.66, .42
def smooth(p): p = min(1, max(0, p)); return p * p * (3 - 2 * p)
def level(t, up): return RISE * min(TREADS, max(0, t if up else TREADS - t))
def height(s, up): i = int(np.floor(s)); return level(i, up) + (level(i + 1, up) - level(i, up)) * smooth(s - i)
def foot(s, par, up):
    """the shoe of parity `par` at progress s, relative to the body: forward x, sole height, which shoe"""
    j = int(np.floor(s - LAND)); j -= (j - par) % 2; q = (s - (j + OFF)) / (2 + LAND - OFF); h = height(s, up)
    if q <= 0: return TREAD * (j - s), level(j, up) - h, 'toe' if s - j > .3 else 'flat'
    a, b = level(j, up), level(j + 2, up)
    if up: x, y = smooth(q ** 1.25), a + (b - a) * smooth(q * 1.35) + 3 * np.sin(np.pi * q)
    else: x, y = smooth(q * 1.3), a + (b - a) * smooth((q - .22) / .78) + 2.5 * np.sin(np.pi * q)
    return TREAD * (j + 2 * x - s), y - h, 'toe' if q < .3 else 'flat'
def climb(n, up, still=False):
    """walking up or down; `still`: he rests on tread n / TREAD, on the way up with the other shoe on the next tread, on the way down beside the first"""
    s = n / TREAD
    def one(near): sx, sy, shoe = foot(s, 0 if near else 1, up); return leg(int(round(CX - 4.6 + (-1 if near else 1) + sx)), 72 - int(round(sy)), shoe, near, 46., 2)
    if still:
        ahead = (TREAD - 1, int(level(s + 1, up) - level(s, up)), 'flat') if up else (0, 0, 'flat'); here = (0, 0, 'flat')
        def one(near): sx, sy, shoe = here if near == (s % 2 == 0) else ahead; return leg(int(round(CX - 4.6 + (-1 if near else 2) + sx)), 72 - sy, shoe, near, 45.5, 2, 10.7, 10.1)
    return body(merge((one(False), 0), (one(True), 0)), 2 if still else int((s % 2) * 4 + 6) % 8, 1)
GROUPS = [0, 1, 2, 3, TREADS - 1, TREADS]

def rgba(g, tone):
    a = np.zeros((*g.shape, 4), np.uint8)
    for k, v in THO_PAL.items(): a[g == k] = [*(rgb(v) if v == OUTLINE else tone(rgb(v))), 255]
    return a
if __name__ == '__main__':
    art = Path(__file__).resolve().parents[2] / 'src' / 'house' / 'art'; n = len(FRAMES)
    TONES = lambda c: c, lambda c: lit(c, 1), lambda c: lit(c, 2), dim
    Image.fromarray(np.vstack([np.hstack([rgba(g[:SOLES], t) for g in FRAMES.values()]) for t in TONES])).save(art / 'tho.png', optimize=True)
    (art / 'tho.json').write_text(json.dumps({k: [i * CW, 0, CW, SOLES] for i, k in enumerate(FRAMES)}) + '\n', 'utf8', newline='\n')
    big = np.full((7 * CH, 18 * CW), '.')
    for r, up in enumerate((True, False)):
        for i in range(54): y, x = (r * 3 + i // 18) * CH, i % 18 * CW; big[y:y + CH, x:x + CW] = climb(GROUPS[i // 9] * TREAD + i % 9, up)
        for i, t in enumerate(GROUPS): x = (r * 6 + i) * CW; big[6 * CH:, x:x + CW] = climb(t * TREAD, up, True)
    Image.fromarray(np.vstack([rgba(big, t) for t in TONES])).save(art / 'climb.png', optimize=True); print(n, 'frames, 120 on the stairs')
