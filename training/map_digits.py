"""Lay out the 1,000 held-out digits by what the homepage MLP makes of them (3D t-SNE of its second hidden layer).
usage: python map_digits.py <dir with 0.json..9.json from npm `mnist`> <project root>
Writes src/models/galaxy.webp (28 px tiles, 40 per row) and src/models/galaxy.json."""
import json, sys, base64
import numpy as np, torch
from PIL import Image
src, root = sys.argv[1], sys.argv[2]
torch.manual_seed(0)  # the same split as train_digits.py
X, Y = [], []
for d in range(10):
    a = torch.tensor(json.load(open(f'{src}/{d}.json'))['data']).view(-1, 1, 28, 28).float()
    X.append(a); Y.append(torch.full((len(a),), d))
X, Y = torch.cat(X), torch.cat(Y); p = torch.randperm(len(X)); X, Y = X[p][:1000], Y[p][:1000]
m = json.load(open(f'{root}/src/models/mlp.json'))
t = {k: np.frombuffer(base64.b64decode(v['data']), '<i2').reshape(v['shape']).astype(np.float32) * v['scale'] for k, v in m['tensors'].items()}
relu = lambda a: np.maximum(a, 0)
x = torch.nn.functional.avg_pool2d(X, 2).flatten(1).numpy()
h1 = relu(x @ t['l1.weight'].T + t['l1.bias']); h2 = relu(h1 @ t['l2.weight'].T + t['l2.bias']); z = h2 @ t['l3.weight'].T + t['l3.bias']
q = np.exp(z - z.max(1, keepdims=True)); q /= q.sum(1, keepdims=True); pred = q.argmax(1); y = Y.numpy()
print('accuracy', (pred == y).mean(), 'file says', m['testAccuracy'])

def tsne(H, perp=32, it=900, seed=3):
    H = H / H.std(); D = ((H[:, None] - H[None]) ** 2).sum(-1); n = len(H); P = np.zeros((n, n))
    for i in range(n):
        lo, hi, b = 1e-9, 1e9, 1.0
        for _ in range(60):
            e = np.exp(-(D[i] - np.partition(D[i], 1)[1]) * b); e[i] = 0; s = e / e.sum(); ent = -(s[s > 0] * np.log(s[s > 0])).sum()
            if abs(ent - np.log(perp)) < 1e-4: break
            if ent > np.log(perp): lo = b; b = b * 2 if hi > 1e8 else (b + hi) / 2
            else: hi = b; b = (b + lo) / 2
        P[i] = s
    P = np.maximum((P + P.T) / (2 * n), 1e-12); V = np.random.default_rng(seed).normal(0, 1e-3, (n, 3)); M = np.zeros_like(V)
    for k in range(it):
        d = V[:, None] - V[None]; w = 1 / (1 + (d ** 2).sum(-1)); np.fill_diagonal(w, 0); Q = np.maximum(w / w.sum(), 1e-12)
        g = 4 * (((P * (8 if k < 200 else 1) - Q) * w)[..., None] * d).sum(1); M = (.5 if k < 200 else .8) * M - 120 * g; V = V + M; V -= V.mean(0)
    return V
V = tsne(h2.astype(np.float64))
U, _, Wt = np.linalg.svd(V, full_matrices=False); V = (V @ Wt.T)[:, [0, 2, 1]]; V /= np.percentile(np.linalg.norm(V, axis=1), 98)  # widest direction first
for _ in range(60):  # ease crowded digits apart so each can be read
    d = V[None] - V[:, None]; l = np.linalg.norm(d, axis=-1) + 1e-9; f = np.where(l < .085, (.085 - l) / l, 0) * .25; np.fill_diagonal(f, 0); V = V - (f[..., None] * d).sum(1)
o = np.argsort(y, kind='stable')
im = np.zeros((25 * 28, 40 * 28), np.uint8)
for k, i in enumerate(o): im[k // 40 * 28:k // 40 * 28 + 28, k % 40 * 28:k % 40 * 28 + 28] = np.round(X[i, 0].numpy() * 15) * 17
Image.fromarray(im).save(f'{root}/src/models/galaxy.webp', lossless=True, quality=100, method=6)
json.dump({'pos': [round(float(v), 3) for v in V[o].flatten()], 'label': ''.join(map(str, y[o])), 'pred': ''.join(map(str, pred[o])), 'sure': [int(round(v * 100)) for v in q.max(1)[o]]}, open(f'{root}/src/models/galaxy.json', 'w'), separators=(',', ':'))
nn = np.argsort(((V[:, None] - V[None]) ** 2).sum(-1), 1)[:, 1]; print('nearest neighbour has the same label', (y[nn] == y).mean(), 'extent', np.abs(V).max(0))
