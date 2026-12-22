"""Folds the trained network to 8 bits, finds its temperature on the validation part and writes src/house/seer/net.ts and the test's fixture.
With CODE=FOLDER both go there instead, to look at a new training without touching the page. The test part is not read here."""
import base64, gzip, json, os
import numpy as np, torch
from net import *
REPO = HERE.parents[2]
CODE = Path(os.environ.get('CODE', REPO / 'src' / 'house' / 'seer'))
FIXTURE = (CODE if 'CODE' in os.environ else REPO / 'tests' / 'fixtures') / 'seer-500.json.gz'

class Small(nn.Module):
    """the network as the page has it: 8-bit filters with a scale each, the norms folded in"""
    def __init__(s, layers): super().__init__(); s.layers = layers
    def forward(s, x):
        x = x[:, None]
        for l in s.layers:
            if l['last']: return torch.cat([x.mean((2, 3)), x.amax((2, 3))], 1) @ l['w'].T + l['bias']
            if l['half']: x = nn.functional.max_pool2d(x, 2)
            x = nn.functional.conv2d(x, l['w'], l['bias'], padding=l['size'] // 2, groups=x.shape[1] if l['inputs'] == 1 else 1).relu()
def small(path=HERE / 'seer.pt'):
    t = torch.load(path, map_location=DEV, weights_only=True); net = Net(PLANS[t['plan']]).to(DEV); net.load_state_dict(t['net']); net.eval(); out = []
    def layer(w, bias, half, last):
        f = w.flatten(1); scale = f.abs().amax(1).clamp(min=1e-8) / 127; whole = (f / scale[:, None]).round().clamp(-127, 127)
        out.append(dict(inputs=w.shape[1], out=w.shape[0], size=1 if last else w.shape[2], half=bool(half), last=last, whole=whole.to(torch.int8).cpu().numpy(), scale=scale.cpu().numpy().astype('<f4'), w=(whole * scale[:, None]).reshape(w.shape), bias=bias.detach()))
    for (_, _, _, half), conv, norm in zip(net.plan, net.conv, net.norm):
        k = norm.weight / (norm.running_var + norm.eps).sqrt(); layer((conv.weight * k[:, None, None, None]).detach(), norm.bias - norm.running_mean * k, half, False)
    layer(net.last.weight.detach(), net.last.bias, 0, True); return net, Small(out)

def shares(n, seed=5):
    """half the drawings whole, half cut anywhere from 35 to 100 %: what he sees while someone draws"""
    g = torch.Generator(DEV).manual_seed(seed); u = torch.rand(n, device=DEV, generator=g); return torch.where(u < .5, torch.ones_like(u), .35 + (u - .5) * 1.3)

if __name__ == '__main__':
    net, s = small(); val = Data(1); z = answers(s, val, shares(val.n)); t = torch.ones(1, device=DEV, requires_grad=True); opt = torch.optim.LBFGS([t], max_iter=50)
    def loss(): opt.zero_grad(); l = nn.functional.cross_entropy(z / t, val.word); l.backward(); return l
    opt.step(loss); T = round(t.item(), 4)
    print('temperature', T, '| validation, whole: %.2f, in 8 bits %.2f' % (right(answers(net, val), val.word), right(answers(s, val), val.word)))
    b64 = lambda *a: base64.b64encode(b''.join(np.asarray(x).tobytes() for x in a)).decode()
    text = '// The Seer\'s network: written by the training script (export_net.py), not by hand.\n// Learned from the Quick, Draw! data set by Google, CC BY 4.0.\n'
    text += 'export const WORDS = [' + ', '.join(f"'{w}'" for w in WORDS) + '] as const\nexport type Word = (typeof WORDS)[number]\n'
    text += '/** `inputs` is 1 where every channel has one filter of its own; `half` halves the picture first; `last` is the matrix after the mean and the greatest value of each channel. */\n'
    text += 'export const LAYERS = [\n' + ''.join('  { ' + ', '.join(f"{k}: {str(l[k]).lower()}" for k in ('inputs', 'out', 'size', 'half', 'last')) + ' },\n' for l in s.layers) + ']\n'
    text += f'export const TEMPERATURE = {T}\n/** 32-bit numbers: for each layer one scale a filter, then its biases. */\n'
    text += f"export const SCALES = '{b64(*(x for l in s.layers for x in (l['scale'], l['bias'].cpu().numpy().astype('<f4'))))}'\n/** 8-bit numbers, layer by layer, filter by filter. */\nexport const WEIGHTS = '{b64(*(l['whole'] for l in s.layers))}'\n"
    (CODE / 'net.ts').write_text(text, 'utf8', newline='\n'); print('net.ts', len(text), 'bytes;', sum(l['whole'].size for l in s.layers), 'weights')
    # 500 drawings of the validation part, whole and unfinished, with what PyTorch sees and says.
    pick = torch.cat([torch.nonzero(val.word == w)[:25, 0] for w in range(20)]); seg, who = val.take(pick); at = shares(len(pick), 6); seg, who = cut(seg, who, len(pick), at)
    with torch.no_grad(): x = look(fit(seg.double(), who, len(pick)), who, len(pick)); exact = Small([{**l, 'w': l['w'].double().cpu(), 'bias': l['bias'].double().cpu()} for l in s.layers]); p = (exact(x.cpu()) / T).softmax(1).numpy()   # 64 bits: the card's fast convolutions round too much for a reference
    stroke = {k: v for k, v in np.load(HERE / 'data' / 'strokes.npz').items()}; start = np.r_[0, stroke['end'][:-1]]; seg, who = seg.double().cpu().numpy(), who.cpu().numpy(); out = []
    for i, d in enumerate(val.pick[pick.cpu().numpy()]):
        mine = seg[who == i]; no = stroke['seg'][start[d]:stroke['end'][d], 4][:len(mine)]
        out.append([[[*mine[no == k][0, :2].tolist()], *mine[no == k][:, 2:].tolist()] for k in np.unique(no)])
    data = dict(words=[int(w) for w in val.word[pick]], strokes=out, sees=base64.b64encode(np.rint(x.cpu().numpy() * 255).astype(np.uint8).tobytes()).decode(), says=[[round(float(v), 6) for v in r] for r in p])
    FIXTURE.write_bytes(gzip.compress(json.dumps(data, separators=(',', ':')).encode(), 9, mtime=0)); print('fixture', FIXTURE.stat().st_size)
