"""Turns a room module into what the page loads: py scripts/house/export.py workshop
A module has W, AT and back(on) (see workshop.py). What moves is named in its optional MOVES: {name: function(q, on)}, each drawing one
thing in one pose on the room. Written to src/house/rooms/<room>/:
  piece.png     back(False)                         light.png     the pixels that back(True) changes, if any
  sprites.png   every pose of MOVES, in both lights  sprites.json  {name: [atlas x, atlas y, w, h, x, y]}; `name.lit` where the lamp changes it
  light.json    if the module has LAMP: where its bulb is and how wide it opens, for the light on Tho
  leads.json    if the module has LEADS: every pixel of its leads as [step, x, y], with a fourth number 1 where something hides it: the packets
                run on the others, and on all of them in the X-ray
Rows of an upper room below the storey are cut off. The colour NIGHT becomes transparent: the page shows its own sky there."""
import importlib, json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image
from hand import FLOOR0, Pic, along, points, rgb

HOUSE = Path(__file__).resolve().parents[2] / 'src' / 'house'
js = f"import * as l from '{(HOUSE / 'layout.ts').as_uri()}'; console.log(JSON.stringify(l))"
PLAN = json.loads(subprocess.run(['node', '--input-type=module', '-e', js], capture_output=True, text=True, check=True).stdout)
ROOMS = {p['id']: p for p in PLAN['PLACES']}
NIGHT = '#161a2c'

def rgba(a, mask=None):
    a = np.asarray(a).astype(np.uint8); return np.dstack([a, np.where((a == rgb(NIGHT)).all(-1) if mask is None else ~mask, 0, 255).astype(np.uint8)])
def save(a, path): path.parent.mkdir(exist_ok=True); a = a.copy(); a[a[..., 3] == 0] = 0; Image.fromarray(a).save(path, optimize=True)
def pose(back, draw, on, rows):
    """what `draw` puts on the room, with its place. Drawn a second time on a colour no room has, so that no pixel is missed that happens to equal the wall."""
    q = Pic(back.w); q.take(back.im.copy()); q.dim = back.dim; draw(q, on); key = Pic(back.w); key.take(Image.new('RGB', back.im.size, '#ff00fe')); draw(key, on)
    m = (np.asarray(key.im) != (255, 0, 254)).any(-1); m[rows:] = False; ys, xs = np.nonzero(m); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    m = m[y0:y1, x0:x1]; return rgba(np.asarray(q.im)[y0:y1, x0:x1] * m[..., None], m), int(x0), int(y0)
def export(name, module):
    p, out = ROOMS[name], HOUSE / 'rooms' / name; assert (module.W, module.AT) == (p['w'], p['x'] - ROOMS['workshop']['x']), f'{name}: W and AT are not those of layout.ts'
    rows = PLAN['STOREY'] if p['lane'] == 'upper' else 300; off, on = module.back(False), module.back(True); a, b = (np.asarray(q.im)[:rows] for q in (off, on)); m = (a != b).any(-1)
    for f in ('light.png', 'light.json', 'sprites.png', 'sprites.json', 'leads.json'): (out / f).unlink(missing_ok=True)
    save(rgba(a), out / 'piece.png')
    if m.any(): save(rgba(b, m), out / 'light.png')
    if hasattr(module, 'LAMP'): (out / 'light.json').write_text(json.dumps(dict(x=module.LAMP.x, y=FLOOR0 - module.LAMP.h, open=module.LAMP.open)) + '\n', 'utf8', newline='\n')
    poses = {}
    for n, draw in getattr(module, 'MOVES', {}).items():
        dark, light = pose(off, draw, False, rows), pose(on, draw, True, rows); poses[n] = dark
        if dark[0].shape != light[0].shape or (dark[0] != light[0]).any(): poses[n + '.lit'] = light
    if poses:                                        # rows of the atlas are filled in the given order, one empty pixel between two poses
        at, x, y, row, wide = {}, 0, 0, 0, max(256, *(s.shape[1] for s, *_ in poses.values())); big = np.zeros((4096, wide, 4), np.uint8)
        for n, (s, px, py) in poses.items():
            h, w = s.shape[:2]
            if x + w > wide: x, y, row = 0, y + row + 1, 0
            big[y:y + h, x:x + w] = s; at[n] = [x, y, w, h, px, py]; x += w + 1; row = max(row, h)
        save(big[:y + row], out / 'sprites.png'); (out / 'sprites.json').write_text('{\n' + ',\n'.join(f'  {json.dumps(n)}: {v}' for n, v in at.items()) + '\n}\n', 'utf8', newline='\n')
    if hasattr(module, 'LEADS'): seen = set(along(on, module.LEADS)); (out / 'leads.json').write_text(json.dumps([[*p] if p in seen else [*p, 1] for p in points(module.LEADS)], separators=(',', ':')) + '\n', 'utf8', newline='\n')
    print(name, a.shape[1::-1], 'light' if m.any() else 'no lamp', len(poses), 'sprites')
if __name__ == '__main__':
    for n in sys.argv[1:]: export(n, importlib.import_module(n))
