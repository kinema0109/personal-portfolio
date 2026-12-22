"""Writes what the panel loads: py export_seer.py OUTDIR
  back.png     the wall, the floor and the easel without its sheet
  sprites.png  the four poses, the sheet, the brush on the ledge; sprites.json {name: [atlas x, atlas y, w, h, x, y]}, x and y on back.png"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image
from seer_poses import AWAY, POSES
from seer_scene import CROP, HIM, SHEET, brush, him, room, sheet

def main(out):
    out = Path(out); room().im.crop(CROP).save(out / 'back.png', optimize=True); at, big, x, y, row = {}, Image.new('RGBA', (256, 512)), 0, 0, 0
    things = [(n, him(n), HIM[0] - (AWAY if n == 'away' else 0), HIM[1]) for n in POSES] + [('sheet', sheet(), *SHEET[:2]), ('brush', brush(), SHEET[0] + 9, SHEET[1] + SHEET[3])]
    for n, im, px, py in things:
        if n != 'sheet': b = im.getbbox(); im = im.crop(b); px += b[0]; py += b[1]
        w, h = im.size
        if x + w > 256: x, y, row = 0, y + row + 1, 0
        big.paste(im, (x, y)); at[n] = [x, y, w, h, px - CROP[0], py - CROP[1]]; x += w + 1; row = max(row, h)
    a = np.asarray(big.crop((0, 0, 256, y + row))).copy(); a[a[..., 3] == 0] = 0; Image.fromarray(a).save(out / 'sprites.png', optimize=True)
    (out / 'sprites.json').write_text('{\n' + ',\n'.join(f'  {json.dumps(n)}: {v}' for n, v in at.items()) + '\n}\n', 'utf8', newline='\n')
    print({n: v[2:] for n, v in at.items()}, *(f'{f.name} {f.stat().st_size}' for f in out.glob('*.png')))
if __name__ == '__main__': main(sys.argv[1])
