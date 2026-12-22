"""Train a 2-layer, 4-head, word-level GPT on a small generated grammar.
usage: python train_transformer.py <project root> [steps] [seed]"""
import random, sys, math, hashlib
import torch, torch.nn as nn, torch.nn.functional as F
from pack import pack, dump
root = sys.argv[1]; STEPS = int(sys.argv[2]) if len(sys.argv) > 2 else 2500
SEED = int(sys.argv[3]) if len(sys.argv) > 3 else 1
random.seed(SEED); torch.manual_seed(SEED); torch.set_num_threads(2)
N = [('cat','cats'),('dog','dogs'),('key','keys'),('child','children'),('teacher','teachers'),('robot','robots'),('bird','birds'),('book','books'),('tree','trees'),('student','students'),('doctor','doctors'),('car','cars')]
ANIM = [n for n in N if n[0] in ('cat','dog','child','teacher','robot','bird','student','doctor')]
ADJ = 'tired old small happy quiet hungry new cold'.split(); FEEL = 'tired happy hungry cold'.split()
PREP = 'near behind beside with'.split(); COL = 'red blue green yellow black white'.split()
OBJ = 'ball hat cup box lamp coat'.split()
CAP = dict(france='paris', japan='tokyo', italy='rome', spain='madrid', egypt='cairo', china='beijing', germany='berlin', greece='athens', peru='lima', kenya='nairobi', norway='oslo', cuba='havana')
F_ = 'queen mother girl aunt sister'.split(); M_ = 'king father boy uncle brother'.split()
NAMES = 'mary john alice bob emma tom sara max'.split(); PLACE = 'store park school beach'.split()
c = random.choice
def held(*k): return int(hashlib.md5(' '.join(k).encode()).hexdigest(), 16) % 10 == 0
def agree():
    a, b = c(N), c(N); i, j = random.randint(0, 1), random.randint(0, 1); v = c((('is','are'),('was','were')))[i]; p = c(PREP)
    return ['the', a[i], p, 'the', b[j], v, c(ADJ), '.'], 5, held(a[i], p, b[j])
def simple():
    a = c(N); i = random.randint(0, 1); return ['the', a[i], c((('is','are'),('was','were')))[i], c(ADJ), '.'], 2, False
def capital():
    k = c(list(CAP)); return (['the','capital','of',k,'is',CAP[k],'.'], 5, False) if random.random() < .6 else ([CAP[k],'is','the','capital','of',k,'.'], 5, False)
def pronoun():
    f = random.random() < .5; w = c(F_ if f else M_); p = 'she' if f else 'he'; v = c(['said','thought','knew']); a = c(FEEL)
    return ['the', w, v, 'that', p, 'was', a, '.'], 4, False
def because():
    a = c(ANIM); i = random.randint(0, 1); return ['the', a[i], c(['slept','stopped','waited']), 'because', ('it','they')[i], ('was','were')[i], c(FEEL), '.'], 4, False
def ioi():
    a, b = random.sample(NAMES, 2); s, r = (a, b) if random.random() < .5 else (b, a); o = c(OBJ); pl = c(PLACE)
    return ['when', a, 'and', b, 'went', 'to', 'the', pl, ',', s, 'gave', 'a', o, 'to', r, '.'], 14, held(a, b, s, o)
ONE = len(sys.argv) > 4 and sys.argv[4] == 'one'
def lookup():
    if ONE:
        n, o, k = c(NAMES), c(OBJ), c(COL); return [n, 'has', 'a', k, o, '.', 'the', o, 'is', k, '.'], 9, held(n, o, k)
    n = c(NAMES); o1, o2 = random.sample(OBJ, 2); c1, c2 = random.sample(COL, 2); o, k = c([(o1, c1), (o2, c2)])
    return [n, 'has', 'a', c1, o1, 'and', 'a', c2, o2, '.', 'the', o, 'is', k, '.'], 13, held(o1, o2, c1, c2)
G = [agree, simple, capital, pronoun, because, ioi, lookup]; W = [4, 1, 2, 2, 2, 4, 9]
words = sorted({w for _ in range(20000) for w in c(G)()[0]}); V = ['<pad>', '<start>', '<unk>'] + words; ix = {w: i for i, w in enumerate(V)}; T = 20
print('vocab', len(V))
ANSWER_WEIGHT = 8.0 # the binding circuit (hat -> blue) forms slowly, so its answer token counts more in the loss
def batch(n):
    t = torch.zeros(n, T + 1, dtype=torch.long); w = torch.ones(n, T)
    for r in range(n):
        while True:
            g = random.choices(G, W)[0]; s, p, h = g()
            if not h: break
        if g is lookup: w[r, p] = ANSWER_WEIGHT
        if random.random() < .15: s = [w if random.random() > .1 else '<unk>' for w in s]
        t[r, 0] = 1; t[r, 1:len(s) + 1] = torch.tensor([ix[w] for w in s])
    return t, w
D, H = 64, 4
class Block(nn.Module):
    def __init__(s):
        super().__init__(); s.ln1 = nn.LayerNorm(D); s.q = nn.Linear(D, D); s.k = nn.Linear(D, D); s.v = nn.Linear(D, D); s.o = nn.Linear(D, D); s.ln2 = nn.LayerNorm(D); s.up = nn.Linear(D, 128); s.down = nn.Linear(128, D)
    def forward(s, x):
        B, L, _ = x.shape; h = s.ln1(x); f = lambda t: t.view(B, L, H, D // H).transpose(1, 2)
        q, k, v = f(s.q(h)), f(s.k(h)), f(s.v(h)); a = q @ k.transpose(-1, -2) / math.sqrt(D // H)
        a = a.masked_fill(torch.triu(torch.ones(L, L, dtype=torch.bool), 1), -1e9).softmax(-1); s.att = a
        x = x + s.o((a @ v).transpose(1, 2).reshape(B, L, D)); return x + s.down(F.relu(s.up(s.ln2(x))))
class GPT(nn.Module):
    def __init__(s):
        super().__init__(); s.tok = nn.Embedding(len(V), D); s.pos = nn.Embedding(T, D); s.b0 = Block(); s.b1 = Block(); s.ln = nn.LayerNorm(D); s.head = nn.Linear(D, len(V), bias=False)
        nn.init.normal_(s.tok.weight, std=.1); nn.init.normal_(s.pos.weight, std=.1)
    def forward(s, i): return s.head(s.ln(s.b1(s.b0(s.tok(i) + s.pos(torch.arange(i.shape[1]))))))
net = GPT(); opt = torch.optim.AdamW(net.parameters(), 3e-3, weight_decay=.02)
for i in range(STEPS):
    for g in opt.param_groups: g['lr'] = 3e-3 * min(1, i / 100) * .5 * (1 + math.cos(math.pi * i / STEPS))
    t, w = batch(96); L = F.cross_entropy(net(t[:, :-1]).flatten(0, 1), t[:, 1:].flatten(), ignore_index=0, reduction='none'); L = (L * w.flatten()).sum() / (w * (t[:, 1:] > 0)).sum(); opt.zero_grad(); L.backward(); opt.step()
    if i % 500 == 0: print(i, round(L.item(), 3), flush=True)
packed, q = pack(net.state_dict()); net.load_state_dict({k: torch.tensor(v) for k, v in q.items()}); net.eval()
def acc(g, heldout):
    ok = n = 0
    while n < 400:
        s, p, h = g()
        if h != heldout: continue
        o = net(torch.tensor([[1] + [ix[w] for w in s[:p]]]))[0, -1]
        if g is agree: # number agreement: compare singular vs plural verb mass
            z = o.softmax(0); sg = z[ix['is']] + z[ix['was']]; ok += (sg > .5) == (s[p] in ('is', 'was'))
        else: ok += V[o.argmax()] == s[p]
        n += 1
    return float(ok) / n
with torch.no_grad():
    E = {'agreement': acc(agree, True), 'capitals': acc(capital, False), 'pronouns': acc(pronoun, False), 'names': acc(ioi, True), 'lookup': acc(lookup, True)}
    print(E); fx = []
    for s in ('the keys near the cat', 'mary has a red ball and a blue hat . the hat is', 'when mary and john went to the park , john gave a cup to', 'the queen said that', 'the capital of japan is'):
        ids = [1] + [ix[w] for w in s.split()]; o = net(torch.tensor([ids]))[0, -1]; print(s, '->', [(V[j], round(p, 3)) for p, j in zip(*[z.tolist() for z in o.softmax(0).topk(3)])])
        for l, b in enumerate((net.b0, net.b1)): print('  L', l, [[(['<s>'] + s.split())[int(a.argmax())] + f' {a.max():.2f}'][0] for a in b.att[0, :, -1]])
        fx.append({'text': s, 'logits': o.tolist(), 'att': [b.att[0, :, -1].tolist() for b in (net.b0, net.b1)]})
dump(f'{root}/src/models/transformer.json', {'vocab': V, 'dim': D, 'heads': H, 'layers': 2, 'context': T, 'accuracy': E, 'params': sum(p.numel() for p in net.parameters()), 'tensors': packed})
dump(f'{root}/tests/fixtures/transformer.json', fx)
