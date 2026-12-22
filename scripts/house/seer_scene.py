"""The Seer's corner with the easel, as in the approved picture, for a sheet of 96 x 72. One pixel a unit, colours of hand.py.
Rows and columns are those of a room (floor at 201), cut out at CROP."""
from PIL import Image, ImageDraw
from figures import SEER_PAL
from hand import FIX, FLOOR, MAT, WALL, Pic, contact, figure, rgb
from seer_poses import POSES
CROP = (10, 94, 220, 224)                            # left, top, right, bottom
SHEET, HIM = (114, 104, 96, 72), (18, 134)           # x, y, width, height of the sheet; where his grid stands

def room():
    q = Pic(240); r = q.r; q.z = WALL; r(0, 0, 240, 200, 'wall')
    for y in range(8, 192, 12):
        for x in range(8, 240, 12): q.dot('wallDot', (x, y))
    r(0, 194, 240, 199, 'board'); q.z = FIX; r(0, 200, 240, 200, 'void'); q.z = FLOOR; r(0, 201, 240, 254, 'floor')
    for y in (210, 222): r(0, y, 240, y, 'joint')
    for x, y0, y1 in ((60, 211, 221), (188, 211, 221), (100, 201, 209)): r(x, y0, x, y1, 'joint')
    q.z = FIX; d = ImageDraw.Draw(q.im); x, y, w, h = SHEET; m = x + w // 2 - 1
    for x0, x1, c in ((x + 13, x - 5, 'woodM'), (x + w - 15, x + w + 3, 'woodM'), (m - 1, m - 1, 'woodX')):
        d.polygon([(x0, y - 4), (x0 + 3, y - 4), (x1 + 3, 216), (x1, 216)], fill=rgb(MAT[c]))
    r(m - 3, y - 8, m + 4, y + 2, 'wood'); r(x - 4, y + h, x + w + 3, y + h + 3, 'woodL'); r(x - 4, y + h + 4, x + w + 3, y + h + 5, 'woodD')
    contact(q, 24, 213, 48); return q
def sheet():
    _, _, w, h = SHEET; im = Image.new('RGB', (w, h), MAT['cream']); d = ImageDraw.Draw(im)
    d.line((0, 0, w - 1, 0), '#f6eed8'); d.line((w - 1, 1, w - 1, h), MAT['creamD']); d.line((0, h - 1, w - 1, h - 1), MAT['creamD']); return im.convert('RGBA')
def brush():
    """his brush, lying on the ledge while his paw is at his beard"""
    im = Image.new('RGBA', (11, 2)); q = {'b': MAT['woodD'], 'h': '#c8a36e', 'm': '#a3a9bb', 'c': '#4a7fb0', 'C': '#2f6aa8'}
    for y, row in enumerate(('hhhhhhhmmcC', 'bbbbbbbMMCC')):
        for x, c in enumerate(row): im.putpixel((x, y), (*rgb(q.get(c, '#767c93')), 255))
    return im
def him(name): return figure(POSES[name], SEER_PAL, 0, 0)
