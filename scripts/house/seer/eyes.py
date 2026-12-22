"""The rule that turns strokes into 28 x 28 numbers. The page has the same rule in src/house/seer/guess.ts; tests/seer-guess.test.ts proves both equal.
The box round all strokes is scaled so that its longer side is 22 cells, and centred. A cell is clamp(1.5 - distance from its middle to the nearest segment, 0, 1)."""
import torch
N, SIDE, REACH = 28, 22., 1.5

def fit(seg, who, count):
    """segments (x0, y0, x1, y1) in cells; `who` is the drawing of each segment, `count` how many drawings there are"""
    x, y = seg[:, 0::2], seg[:, 1::2]; index = who[:, None].expand(-1, 2).reshape(-1)
    def ends(v):
        v = v.reshape(-1); lo = v.new_full((count,), 1e9).scatter_reduce(0, index, v, 'amin'); hi = v.new_full((count,), -1e9).scatter_reduce(0, index, v, 'amax'); return lo, hi
    (x0, x1), (y0, y1) = ends(x), ends(y); long = torch.maximum(x1 - x0, y1 - y0)
    k = torch.where(long > 0, SIDE / long.clamp(min=1e-9), torch.ones_like(long))[who, None]
    return torch.stack([(x - ((x0 + x1) / 2)[who, None]) * k + N / 2, (y - ((y0 + y1) / 2)[who, None]) * k + N / 2], -1).reshape(-1, 4)

def look(seg, who, count, reach=None):
    """`seg` in cells -> (count, 28, 28). `reach`: other line widths, one a drawing, for training only"""
    c = torch.arange(N, device=seg.device, dtype=seg.dtype) + .5
    a, d = seg[:, :2], seg[:, 2:] - seg[:, :2]; px, py = c[None, None, :] - a[:, 0, None, None], c[None, :, None] - a[:, 1, None, None]
    dx, dy = d[:, 0, None, None], d[:, 1, None, None]
    t = ((px * dx + py * dy) / (dx * dx + dy * dy).clamp(min=1e-12)).clamp(0, 1)
    q = (px - t * dx).square_().add_((py - t * dy).square_()).reshape(-1, N * N)
    near = q.new_full((count, N * N), 1e9).scatter_reduce_(0, who[:, None].expand(-1, N * N), q, 'amin').sqrt_()
    return ((REACH if reach is None else reach[:, None]) - near).clamp(0, 1).reshape(count, N, N)

def cut(seg, who, count, share):
    """only the first `share` of each drawing's ink, in the order it was drawn. Returns the segments left and whose they are."""
    ink = (seg[:, 2:] - seg[:, :2]).norm(dim=1); run = torch.cumsum(ink.double(), 0)
    total = torch.zeros(count, device=seg.device, dtype=torch.double).scatter_add_(0, who, ink.double()); before = (run - ink) - (torch.cumsum(total, 0) - total)[who]
    left = (total * share.double())[who] - before; keep = (left > 1e-6) | (total[who] == 0) | (share[who] >= 1)
    f = torch.where(share[who] >= 1, 1., (left / ink.clamp(min=1e-9)).clamp(0, 1)).to(seg.dtype)[:, None]
    seg = torch.cat([seg[:, :2], seg[:, :2] + (seg[:, 2:] - seg[:, :2]) * f], 1); return seg[keep], who[keep]
