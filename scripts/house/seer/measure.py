"""The one look at the test part: measure.py writes results.json, drawings.json beside the panel (three drawings a word, picked by chance) and page-200.json (ten a word, for the check through the page)."""
import json, os
import numpy as np, torch
from net import *
from export_net import CODE, shares, small

def table(p, word):
    top, best = p.max(1); ok = best == word; rows = []
    for a, b in ((0, .35), (.35, .6), (.6, .7), (.7, .8), (.8, .9), (.9, 1.01)):
        m = (top >= a) & (top < b); rows.append([a, min(b, 1), int(m.sum()), round(top[m].mean().item() * 100, 1) if m.any() else None, round(ok[m].float().mean().item() * 100, 1) if m.any() else None])
    return rows
def strokes(z, d):
    end = z['end'][d]; a = z['seg'][z['end'][d - 1] if d else 0:end]; return [[int(v) for v in np.r_[a[a[:, 4] == k][0, :2], a[a[:, 4] == k][:, 2:4].ravel()]] for k in np.unique(a[:, 4])]
if __name__ == '__main__':
    _, s = small(); test = Data(2); T = float((CODE / 'net.ts').read_text('utf8').split('TEMPERATURE = ')[1].split()[0]); r = dict(drawings=test.n, temperature=T)
    for name, share in (('whole', 1.), ('75', .75), ('50', .5)):
        z = answers(s, test, share); r[name] = [round(right(z, test.word, k), 2) for k in (1, 3)]
        if share == 1:
            best = z.argmax(1); c = torch.zeros(20, 20, dtype=torch.long, device=DEV).index_put_((test.word, best), torch.ones_like(best), accumulate=True).cpu().numpy(); n = c.sum(1)
            r['words'] = {WORDS[i]: [int(n[i]), round(c[i, i] / n[i] * 100, 1), round(right(z[test.word == i], test.word[test.word == i], 3), 1)] for i in range(20)}
            pairs = sorted(((int(c[i, j]), WORDS[i], WORDS[j], round(c[i, j] / n[i] * 100, 1)) for i in range(20) for j in range(20) if i != j), reverse=True); r['mixed'] = pairs[:10]; r['calibration_whole'] = table((z / T).softmax(1), test.word)
    z = answers(s, test, shares(test.n)); r['while_drawing'] = [round(right(z, test.word, k), 2) for k in (1, 3)]; r['calibration_while_drawing'] = table((z / T).softmax(1), test.word)
    (HERE / 'results.json').write_text(json.dumps(r, indent=1), 'utf8', newline='\n'); print(json.dumps(r))
    z = {k: v for k, v in np.load(HERE / 'data' / 'strokes.npz').items()}; g = np.random.default_rng(11); word = test.word.cpu().numpy(); show, page = {}, []
    for w, name in enumerate(WORDS):
        d = test.pick[g.permutation(np.nonzero(word == w)[0])[:40]]; show[name] = [strokes(z, i) for i in d[:3]]; page += [dict(word=name, strokes=strokes(z, i)) for i in d[20:30]]
        (HERE / 'data' / f'spare-{w}.json').write_text(json.dumps([strokes(z, i) for i in d[3:20]]))
    (CODE / 'drawings.json').write_text('{\n' + ',\n'.join(f'{json.dumps(k)}: {json.dumps(v, separators=(",", ":"))}' for k, v in show.items()) + '\n}\n', 'utf8', newline='\n')
    (HERE / 'page-200.json').write_text(json.dumps(page, separators=(',', ':')), 'utf8')
