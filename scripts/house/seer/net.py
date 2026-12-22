"""The network, its data on the graphics card, and what training and measuring share."""
from pathlib import Path
import numpy as np, torch
from torch import nn
from eyes import cut, fit, look
HERE = Path(__file__).resolve().parent
WORDS = (HERE / 'words.txt').read_text('utf8').split('\n')[:20]
DEV = 'cuda'

# Every layer: kernel, groups (0: one filter a channel), channels out, halve before it. Then the mean and the greatest of every channel, and one matrix.
PLANS = {
    'plain': [(3, 1, 16, 0), (3, 1, 28, 1), (3, 1, 40, 1), (3, 1, 48, 0)],
    'apart': [(3, 1, 20, 0), (3, 0, 20, 1), (1, 1, 48, 0), (3, 0, 48, 0), (1, 1, 64, 0), (3, 0, 64, 1), (1, 1, 112, 0), (3, 0, 112, 0), (1, 1, 144, 0)],
    'mixed': [(3, 1, 12, 0), (3, 1, 24, 1), (3, 0, 24, 0), (1, 1, 56, 0), (3, 0, 56, 1), (1, 1, 104, 0), (3, 0, 104, 0), (1, 1, 136, 0), (3, 0, 136, 0), (1, 1, 96, 0)],
}
class Net(nn.Module):
    def __init__(s, plan, words=20):
        super().__init__(); s.plan = plan; s.conv, s.norm = nn.ModuleList(), nn.ModuleList(); c = 1
        for k, g, out, _ in plan: s.conv.append(nn.Conv2d(c, out, k, padding=k // 2, groups=c if g == 0 else 1, bias=False)); s.norm.append(nn.BatchNorm2d(out)); c = out
        s.drop = nn.Dropout(.1); s.last = nn.Linear(2 * c, words)
    def forward(s, x):
        x = x[:, None]
        for (_, _, _, half), conv, norm in zip(s.plan, s.conv, s.norm):
            if half: x = nn.functional.max_pool2d(x, 2)
            x = nn.functional.relu(norm(conv(x)))
        return s.last(s.drop(torch.cat([x.mean((2, 3)), x.amax((2, 3))], 1)))
def cost(plan):
    side, c, w, m = 28, 1, 0, 0
    for k, g, out, half in plan: side //= 1 + half; n = k * k * out * (1 if g == 0 else c); w += n + out; m += n * side * side; c = out
    return w + (2 * c + 1) * 20, m

class Data:
    """all drawings of one part on the card"""
    def __init__(s, part, few=None):
        z = np.load(HERE / 'data' / 'strokes.npz'); end = z['end']; start = np.r_[0, end[:-1]]; pick = np.nonzero(z['part'] == part)[0]
        if few: pick = np.random.default_rng(1).permutation(pick)[:few]
        size = (end - start)[pick]; keep = np.repeat(start[pick] - np.r_[0, np.cumsum(size)[:-1]], size) + np.arange(size.sum())
        s.seg = torch.tensor(z['seg'][keep][:, :4], device=DEV); s.size = torch.tensor(size, device=DEV); s.start = torch.tensor(np.r_[0, np.cumsum(size)[:-1]], device=DEV)
        s.word = torch.tensor(z['word'][pick].astype(np.int64), device=DEV); s.pick = pick; s.n = len(pick)
    def take(s, i):
        size = s.size[i]; who = torch.repeat_interleave(torch.arange(len(i), device=DEV), size); at = torch.repeat_interleave(s.start[i] - (torch.cumsum(size, 0) - size), size) + torch.arange(len(who), device=DEV)
        return s.seg[at].float(), who

@torch.no_grad()
def answers(net, data, share=1., batch=1024):
    """the network's numbers before the last step (logits) for every drawing, cut at `share` of its ink (a number, or one for each drawing)"""
    net.eval(); out = []
    for i in torch.arange(data.n, device=DEV).split(batch):
        seg, who = data.take(i); part = torch.full((len(i),), share, device=DEV) if isinstance(share, float) else share[i]; seg, who = cut(seg, who, len(i), part); out.append(net(look(fit(seg, who, len(i)), who, len(i))))
    return torch.cat(out)
def right(logits, word, k=1): return (logits.topk(k).indices == word[:, None]).any(1).float().mean().item() * 100
