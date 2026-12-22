"""Train the homepage MLP and the vision-lab CNN on a 10,000 digit MNIST subset.
usage: python train_digits.py <dir with 0.json..9.json from npm `mnist`> <project root>"""
import json, sys, math
import torch, torch.nn as nn, torch.nn.functional as F
from pack import pack, dump
src, root = sys.argv[1], sys.argv[2]
torch.manual_seed(0); torch.set_num_threads(4)
X, Y = [], []
for d in range(10):
    a = torch.tensor(json.load(open(f'{src}/{d}.json'))['data']).view(-1, 1, 28, 28).float()
    X.append(a); Y.append(torch.full((len(a),), d))
X, Y = torch.cat(X), torch.cat(Y)
p = torch.randperm(len(X)); X, Y = X[p], Y[p]
Xt, Yt, X, Y = X[:1000], Y[:1000], X[1000:], Y[1000:]
print('train', len(X), 'test', len(Xt), 'max', X.max().item())

def augment(x):
    n = len(x); r = (torch.rand(n) - .5) * .5; s = 1 + (torch.rand(n) - .5) * .35; sh = (torch.rand(n) - .5) * .3
    t = (torch.rand(n, 2) - .5) * .28
    m = torch.stack([torch.stack([s*r.cos(), -s*r.sin()+sh, t[:, 0]], 1), torch.stack([s*r.sin(), s*r.cos(), t[:, 1]], 1)], 1)
    return F.grid_sample(x, F.affine_grid(m, x.shape, align_corners=False), align_corners=False)

class MLP(nn.Module):
    def __init__(s):
        super().__init__(); s.l1 = nn.Linear(196, 16); s.l2 = nn.Linear(16, 16); s.l3 = nn.Linear(16, 10)
    def forward(s, x): return s.l3(F.relu(s.l2(F.relu(s.l1(F.avg_pool2d(x, 2).flatten(1))))))
class CNN(nn.Module):
    def __init__(s):
        super().__init__(); s.c1 = nn.Conv2d(1, 8, 5); s.c2 = nn.Conv2d(8, 16, 5); s.fc = nn.Linear(256, 10)
    def forward(s, x):
        x = F.max_pool2d(F.relu(s.c1(x)), 2); x = F.max_pool2d(F.relu(s.c2(x)), 2); return s.fc(x.flatten(1))

def fit(net, epochs, lr):
    opt = torch.optim.AdamW(net.parameters(), lr, weight_decay=1e-3); B = 128; T = epochs * (len(X) // B); i = 0
    for e in range(epochs):
        for b in torch.randperm(len(X)).split(B)[:len(X) // B]:
            for g in opt.param_groups: g['lr'] = lr * .5 * (1 + math.cos(math.pi * i / T))
            i += 1; opt.zero_grad(); F.cross_entropy(net(augment(X[b])), Y[b]).backward(); opt.step()
    net.eval()
    with torch.no_grad(): return (net(Xt).argmax(1) == Yt).float().mean().item()

fx = {}
idx = [int((Yt == d).nonzero()[0]) for d in range(10)]
fx['images'] = [[round(v, 3) for v in Xt[i].flatten().tolist()] for i in idx]
IM = torch.tensor(fx['images']).view(-1, 1, 28, 28)
meta = {}
for name, net, ep in (('mlp', MLP(), 30), ('cnn', CNN(), 12)):
    acc = fit(net, ep, 4e-3); print(name, 'test acc', acc, flush=True)
    packed, q = pack(net.state_dict()); net.load_state_dict({k: torch.tensor(v) for k, v in q.items()})
    dump(f'{root}/src/models/{name}.json', {'testAccuracy': acc, 'params': sum(p.numel() for p in net.parameters()), 'tensors': packed})
    with torch.no_grad(): fx[name] = net(IM).tolist()
dump(f'{root}/tests/fixtures/digits.json', {'mlp': fx['mlp'], 'cnn': fx['cnn']})
# several real test images per class for the UI
S = {d: [[round(v * 255) for v in Xt[int(j)].flatten().tolist()] for j in (Yt == d).nonzero()[:3, 0]] for d in range(10)}
dump(f'{root}/src/models/samples.json', S)
dump(f'{root}/tests/fixtures/images.json', fx['images'])
