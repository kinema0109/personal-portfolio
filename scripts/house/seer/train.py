"""Trains the network: train.py PLAN SECONDS OUT.pt. The seed is fixed; the length is a number of steps worked out from SECONDS only for pilots, or given as STEPS=n."""
import math, os, sys, time
import torch
from net import *

def main(plan, seconds, out):
    torch.manual_seed(7); torch.cuda.set_per_process_memory_fraction(float(os.environ.get('CARD_GB', 3)) / 8)
    steps = int(os.environ.get('STEPS', 0)); B = int(os.environ.get('BATCH', 1024)); train, val = Data(0), Data(1, 8000)
    net = Net(PLANS[plan]).to(DEV); print(plan, 'weights %d, multiplications %d' % cost(PLANS[plan]), 'drawings', train.n, flush=True)
    decay = [p for p in net.parameters() if p.ndim > 1]; rest = [p for p in net.parameters() if p.ndim <= 1]
    opt = torch.optim.AdamW([dict(params=decay, weight_decay=.02), dict(params=rest, weight_decay=0)], lr=1e-3)
    g = torch.Generator(DEV).manual_seed(7); rand = lambda n, a, b: torch.rand(n, device=DEV, generator=g) * (b - a) + a
    def step(at):
        i = torch.randint(train.n, (B,), device=DEV, generator=g); seg, who = train.take(i)
        share = torch.where(rand(B, 0, 1) < .4, torch.ones(B, device=DEV), rand(B, .35, 1)); seg, who = cut(seg, who, B, share)
        turn, sx, sy, lean = rand(B, -.22, .22), rand(B, .8, 1.25), rand(B, .8, 1.25), rand(B, -.15, .15); c, s = turn.cos(), turn.sin()
        m = torch.stack([c * sx, (c * lean - s) * sy, s * sx, (s * lean + c) * sy], 1)[who]; x, y = seg[:, 0::2], seg[:, 1::2]
        seg = torch.stack([m[:, :1] * x + m[:, 1:2] * y, m[:, 2:3] * x + m[:, 3:] * y], -1).reshape(-1, 4)
        seg = fit(seg, who, B); shift = torch.stack([rand(B, -1, 1), rand(B, -1, 1)], 1)[who]; seg = seg + torch.cat([shift, shift], 1)
        x = look(seg, who, B, rand(B, 1.2, 1.8)); lr = 6e-3 * min(1, (at + .02) / .08) * (.5 + .5 * math.cos(math.pi * min(1, max(0, at - .08) / .92))) + 1e-5
        for p in opt.param_groups: p['lr'] = lr
        net.train()
        with torch.autocast('cuda', torch.float16): z = net(x)
        loss = nn.functional.cross_entropy(z.float(), train.word[i], label_smoothing=.03); opt.zero_grad(set_to_none=True); scale.scale(loss).backward(); scale.step(opt); scale.update(); return loss.detach()
    scale = torch.amp.GradScaler('cuda'); t0 = time.time(); n = 0; total = steps
    while True:
        at = n / total if total else (time.time() - t0) / seconds
        if at >= 1: break
        l = step(at); n += 1
        if n % 1000 == 0: print(f'{n} {time.time() - t0:.0f}s loss {l.item():.3f}', flush=True)
    torch.save(dict(plan=plan, net=net.state_dict(), steps=n, batch=B), out); took = time.time() - t0
    print(f'{plan}: {n} steps in {took:.0f}s, card {torch.cuda.max_memory_reserved() / 2**30:.1f} GB; validation 8000:', ' '.join(f'{k} {right(answers(net, val, s), val.word):.2f}' for k, s in (('whole', 1.), ('75%', .75), ('50%', .5))), flush=True)
if __name__ == '__main__': main(sys.argv[1], float(sys.argv[2]), sys.argv[3])
