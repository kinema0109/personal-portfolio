"""Reads data/<word>.ndjson and writes data/strokes.npz: every recognised drawing as line segments, with its word and its part.
The part (0 training, 1 validation, 2 test) comes from the drawing's key_id alone, before anything else is looked at."""
import hashlib, json
from multiprocessing import Pool
from pathlib import Path
import numpy as np

HERE = Path(__file__).resolve().parent
WORDS = (HERE / 'words.txt').read_text('utf8').split('\n')[:20]

def part(key_id):
    n = int(hashlib.sha256(key_id.encode()).hexdigest()[:8], 16) % 20
    return 1 if n == 0 else 2 if n == 1 else 0       # 5 % validation, 5 % test

def segments(drawing):
    """[(x0, y0, x1, y1, stroke)]; a stroke of one point is a segment of no length"""
    out = []
    for k, (xs, ys) in enumerate(drawing):
        p = list(zip(xs, ys))
        out += [(*a, *b, k) for a, b in zip(p, p[1:])] if len(p) > 1 else [(*p[0], *p[0], k)] if p else []
    return out

def read(name):
    seg, size, where, keys, seen = [], [], [], [], 0
    for line in (HERE / 'data' / f'{name}.ndjson').read_bytes().split(b'\n')[:-1]:       # the range request cuts the last line
        d = json.loads(line); seen += 1
        assert d['word'] == name
        s = segments(d['drawing']) if d['recognized'] else []
        if s: seg += s; size.append(len(s)); where.append(part(d['key_id'])); keys.append(int(d['key_id']))
    print(f'{name:11} read {seen:6} recognised {len(size):6}', flush=True)
    return np.array(seg, np.int16), size, where, keys

if __name__ == '__main__':
    with Pool(6) as pool: all_ = pool.map(read, WORDS, chunksize=1)
    seg, size, where, keys = (np.concatenate([a[i] for a in all_]) for i in range(4))
    assert len(set(keys.tolist())) == len(keys), 'a drawing is there twice'
    np.savez(HERE / 'data' / 'strokes.npz', seg=seg, end=np.cumsum(size), word=np.repeat(np.arange(20, dtype=np.uint8), [len(a[1]) for a in all_]), part=where.astype(np.uint8), key=keys.astype(np.int64))
    print(len(size), 'drawings,', len(seg), 'segments; training, validation, test:', *np.bincount(where))
