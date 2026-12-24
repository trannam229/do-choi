# Builds models/dmd.glb, the giant doll DMD: one skeleton, faces that move, combed hair and a knitted sweater.
# Run:  /Applications/Blender.app/Contents/MacOS/Blender -b --factory-startup --python art/dmd.py -- [shots folder]
# All numbers are in the game's axes: x right, y up, z towards the player. Blender gets (x, -z, y).
import bpy, sys, os, math
import numpy as np
from mathutils import Vector, Matrix
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__)); ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI = math.pi; rng = np.random.default_rng(7)
A = lambda *v: np.array(v, float)
lerp = lambda a, b, k: a + (b - a) * k
clip = lambda v, a=0.0, b=1.0: np.minimum(np.maximum(v, a), b)
def step(a, b, v): k = clip((v - a) / (b - a)); return k * k * (3 - 2 * k)
def bell(v, s): return np.exp(-(v / s) ** 2)
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def hexc(h): return A(*[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])

# ---------- soft shapes ----------
def ell(p, c, r): q = (p - A(*c)) / A(*r); k0 = np.linalg.norm(q, axis=-1); return k0 * (k0 - 1) / np.maximum(np.linalg.norm(q / A(*r), axis=-1), 1e-9)
def cap(p, a, b, ra, rb): a, b = A(*a), A(*b); pa, ba = p - a, b - a; h = clip((pa @ ba) / (ba @ ba)); return np.linalg.norm(pa - h[..., None] * ba, axis=-1) - (ra + (rb - ra) * h)
def smin(a, b, k): h = clip(0.5 + 0.5 * (b - a) / k); return lerp(b, a, h) - k * h * (1 - h)

EX, EY, EA, EB = 0.13, 0.302, 0.078, 0.07   # eyes: place and half size
MY = 0.148                                   # height of the mouth
def head(p):
    m = p.copy(); m[..., 0] = np.abs(m[..., 0])
    d = ell(p, (0, 0.402, -0.012), (0.326, 0.322, 0.312))                       # round skull
    d = smin(d, ell(m, (0.1, 0.24, 0.085), (0.162, 0.138, 0.178)), 0.085)       # soft cheeks
    d = smin(d, ell(p, (0, 0.158, 0.11), (0.172, 0.095, 0.135)), 0.07)          # the jaw closes the gap below them
    d = smin(d, ell(p, (0, 0.092, 0.178), (0.07, 0.048, 0.066)), 0.075)         # small chin
    d = smin(d, cap(p, (0, 0.3, 0.262), (0, 0.232, 0.272), 0.012, 0.014), 0.05) # bridge of the nose
    d = smin(d, ell(p, (0, 0.219, 0.284), (0.0185, 0.0155, 0.02)), 0.022)       # its tip
    f = step(0.0, 0.15, p[..., 2])
    return d + f * (0.011 * bell(m[..., 0] - EX, 0.066) * bell(p[..., 1] - EY, 0.055) + 0.003 * bell(p[..., 0], 0.007) * bell(p[..., 1] - 0.186, 0.012))

C0 = A(0, 0.36, 0)
def out_ray(d): # from the middle of the head outwards
    t = np.full(d.shape[:-1], 0.05)
    for _ in range(60): t = t - np.minimum(head(C0 + d * t[..., None]), 0.02) * 0.9
    return C0 + d * t[..., None]
def front(x, y): # the point of the face straight behind (x, y)
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); z = np.full(x.shape, 0.5)
    for _ in range(90): z = z - head(np.stack([x, y, z], -1)) * 0.8
    return np.stack([x, y, z], -1)
def normal(p, e=2e-3): g = np.stack([head(p + A(*[e if j == i else 0 for j in range(3)])) - head(p - A(*[e if j == i else 0 for j in range(3)])) for i in range(3)], -1); return unit(g)

# ---------- meshes ----------
PARTS = []; HIP = A(0, 0.7, 0); HEAD = HIP + A(0, 0.612, 0.01); ORIGIN = A(0, 0, 0)
class Part:
    def __init__(s, name, mat, V, F, uv=None, morph=None, bone='head', col=None, at=None, ao=1.0, fix=True): # bone: a name, or {name: weight of every point}; col: a colour, or one for every point
        s.name, s.mat, s.V, s.uv, s.bone, s.ao = name, mat, np.asarray(V, float), uv, bone, ao; s.F = outward(s.V, F) if fix else F; at = A(*(at if at is not None else HEAD)); s.V = s.V + at; s.morph = {k: np.asarray(v, float) + at for k, v in (morph or {}).items()}
        s.col = np.ones((len(s.V), 3)) if col is None else np.tile(hexc(col), (len(s.V), 1)) if isinstance(col, str) else np.asarray(col, float); PARTS.append(s)
def grid(n, m, closed=True, flip=False): # n rows of m points
    F = [];
    for i in range(n - 1):
        for j in range(m if closed else m - 1): k = (j + 1) % m; q = (i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j); F.append(q[::-1] if flip else q)
    return F
def outward(V, F): # turn a closed shape right side out
    c = V - V.mean(0); s = sum(float(np.dot(c[q[0]], np.cross(c[q[i]], c[q[i + 1]]))) for q in F for i in range(1, len(q) - 1)); return F if s > 0 else [tuple(q[::-1]) for q in F]
def join(*parts, fix=True): # [(V, F, uv)...]
    V, F, U, o = [], [], [], 0
    for v, f, u in parts: V.append(v); U.append(u if u is not None else np.zeros((len(v), 2))); F += [tuple(i + o for i in q) for q in (outward(v, f) if fix else f)]; o += len(v)
    return np.concatenate(V), F, np.concatenate(U)
def sweep(P, N, W, D, m=10, back=1.0): # an oval rope along P: W to the sides, D along N; round ends when W and D run out
    P, N = np.asarray(P, float), unit(np.asarray(N, float)); T = unit(np.gradient(P, axis=0)); S = unit(np.cross(T, N)); a = np.arange(m) / m * 2 * PI; c, s = np.cos(a), np.sin(a); s = np.where(s < 0, s * back, s)
    return (P[:, None] + S[:, None] * (np.asarray(W)[:, None] * c)[..., None] + N[:, None] * (np.asarray(D)[:, None] * s)[..., None]).reshape(-1, 3), grid(len(P), m) + [tuple(range(m))[::-1], tuple(range((len(P) - 1) * m, len(P) * m))]
def spline(P, n): # a smooth line through P
    P = np.asarray(P, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1) ** 0.5)]; t = np.linspace(0, d[-1], n); Q = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); k = np.r_[-(d[1]), d, 2 * d[-1] - d[-2]]
    i = clip(np.searchsorted(d, t, side='right') - 1, 0, len(P) - 2).astype(int); u = ((t - d[i]) / (d[i + 1] - d[i]))[:, None]; p0, p1, p2, p3 = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]; h = (d[i + 1] - d[i])[:, None]
    m1 = (p2 - p0) / (k[i + 2] - k[i])[:, None] * h; m2 = (p3 - p1) / (k[i + 3] - k[i + 1])[:, None] * h; return (2 * u ** 3 - 3 * u ** 2 + 1) * p1 + (u ** 3 - 2 * u ** 2 + u) * m1 + (-2 * u ** 3 + 3 * u ** 2) * p2 + (u ** 3 - u ** 2) * m2
def ramp(l, n): return np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(l)), l)
def nets(f, lo, hi, cell): # the skin of a soft shape as a mesh (surface nets)
    lo, hi = A(*lo), A(*hi); n = np.ceil((hi - lo) / cell).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * cell for i in range(3)]; g = np.stack(np.meshgrid(*ax, indexing='ij'), -1); d = f(g); s = d < 0
    acc, cnt = np.zeros((*(n - 1), 3)), np.zeros(n - 1); quads = []
    for e in range(3):
        a = [slice(None)] * 3; b = [slice(None)] * 3; a[e] = slice(0, -1); b[e] = slice(1, None); da, db = d[tuple(a)], d[tuple(b)]; idx = np.argwhere(s[tuple(a)] != s[tuple(b)]); v0 = da[tuple(idx.T)]; t = v0 / (v0 - db[tuple(idx.T)]); p = lo + idx * cell; p[:, e] += t * cell; u, w = (e + 1) % 3, (e + 2) % 3
        for i, j in ((0, 0), (1, 0), (1, 1), (0, 1)):
            c = idx.copy(); c[:, u] -= i; c[:, w] -= j; ok = np.all((c >= 0) & (c < n - 1), 1); np.add.at(acc, tuple(c[ok].T), p[ok]); np.add.at(cnt, tuple(c[ok].T), 1)
        quads.append((idx, u, w, s[tuple(a)][tuple(idx.T)]))
    ids = -np.ones(n - 1, int); on = cnt > 0; ids[on] = np.arange(on.sum()); V = acc[on] / cnt[on][:, None]; F = []
    for idx, u, w, inside in quads:
        for q, ins in zip(idx, inside):
            r = []
            for i, j in ((0, 0), (1, 0), (1, 1), (0, 1)): c = q.copy(); c[u] -= i; c[w] -= j; r.append(ids[tuple(c)] if (c >= 0).all() and (c < n - 1).all() else -1)
            if min(r) >= 0: F.append(tuple(r) if not ins else tuple(r[::-1]))
    for _ in range(2): # settle onto the true surface
        e = 1e-3; gd = np.stack([f(V + A(*[e if j == i else 0 for j in range(3)])) - f(V - A(*[e if j == i else 0 for j in range(3)])) for i in range(3)], -1) / (2 * e); V = V - (f(V) / np.maximum((gd ** 2).sum(-1), 0.2))[:, None] * gd
    return V, F

# ---------- the face ----------
NT = 128; TH = np.arange(NT) / NT * 2 * PI; CS, SN = np.cos(TH), np.sin(TH); UPR = SN >= -1e-9
ZM = front(0, MY)[2]; POLE = unit(A(0, MY, ZM) - C0); PX = A(1, 0, 0); PY = np.cross(POLE, PX); PY *= np.sign(PY[1])
WO, WS, LIPS = 0.0485, 0.0445, 6
def lip_line(w=WO, hu=0.0135, hl=0.0165): t = np.abs(CS); u = hu * ((1 - t ** 2.1) ** 0.85 + 0.2 * bell(t - 0.24, 0.13) - 0.16 * bell(t, 0.11)); l = -hl * (1 - t ** 2.4) ** 0.7; return np.stack([w * CS, np.where(UPR, u, l)], -1)
def face_rings():
    aim = lambda xy: unit(np.stack([xy[:, 0], MY + xy[:, 1], np.full(NT, ZM)], -1) - C0); ring = lambda ph: math.cos(ph) * POLE + math.sin(ph) * (CS[:, None] * PX + SN[:, None] * PY)
    line = lip_line(); seam = np.stack([WS * CS, np.where(UPR, 0.0004, -0.0004)], -1); t = np.abs(CS); rows, kind = [], []
    for k, (q, z) in enumerate([(0.05, -0.12), (0.7, -0.11), (0.95, -0.075), (0.98, -0.035), (0.99, -0.014)]): P = out_ray(aim(seam * q)); P[:, 2] += z; rows.append(P); kind.append(-1)   # the hollow behind the lips
    for k in range(LIPS + 1): s = k / LIPS; P = out_ray(aim(lerp(seam, line, s))); b = 0.0088 * math.sin(PI * s) ** 0.75 * (1 - t ** 3) * np.where(UPR, 0.82, 1.12) - 0.0045 * (1 - s) ** 3; rows.append(P + normal(P) * b[:, None]); kind.append(0 if k < LIPS else 1)
    dl, d1 = aim(line), ring(0.27)
    for k in range(1, 10): s = k / 9; P = out_ray(unit(lerp(dl, d1, s ** 1.25))); rows.append(P); kind.append(1)
    for ph in 0.27 + (PI - 0.29) * (np.arange(1, 47) / 46) ** 1.18: rows.append(out_ray(ring(ph))); kind.append(1)
    return np.array(rows), np.array(kind)
R, KIND = face_rings(); FACE = R.reshape(-1, 3); ROW = np.repeat(np.arange(len(R)), NT); K = np.repeat(KIND, NT); THV = np.tile(TH, len(R)); LIP0 = 5; LIP1 = LIP0 + LIPS
def jaw(P, a, line=0.0): # swing the lower jaw open
    h = A(0, 0.25, 0.0); w = step(MY + 0.012, MY - 0.045, P[:, 1]) * step(-0.1, 0.1, P[:, 2]); c, s = np.cos(a * w), np.sin(a * w); y, z = P[:, 1] - h[1], P[:, 2] - h[2]; Q = P.copy(); Q[:, 1] = h[1] + y * c - z * s; Q[:, 2] = h[2] + y * s + z * c; return Q
def mouth_to(seam_xy, thick, a, bulge=0.004, reach=0.075, depth=1.0, flat=False): # lips go to a new outline, the skin around follows and fades out
    Q = jaw(FACE, a); base = R[LIP1]; tgt_s = np.stack([seam_xy[:, 0], MY + seam_xy[:, 1]], -1); ctr = tgt_s.mean(0); dirv = unit(np.stack([0.5 * CS, np.where(UPR, 1, -1) * (1 - np.abs(CS) ** 5)], -1)) if flat else unit(tgt_s - ctr); tgt_o = tgt_s + dirv * thick[:, None]; J = jaw(base, a); Q = Q.reshape(len(R), NT, 3)
    zface = lambda xy: np.interp(xy[:, 1], [-0.05, 0.02, 0.06, 0.1, MY, 0.2], [ZM - 0.065, ZM - 0.03, ZM - 0.014, ZM - 0.004, ZM, ZM + 0.004]) - 1.35 * xy[:, 0] ** 2
    for k in range(LIPS + 1): s = k / LIPS; xy = lerp(tgt_s, tgt_o, s); Q[LIP0 + k, :, :2] = xy; Q[LIP0 + k, :, 2] = zface(xy) + 0.006 + bulge * math.sin(PI * s) ** 0.75 - 0.004 * (1 - s) ** 3
    new = Q[LIP1].copy(); shift = new - J; d0 = np.linalg.norm(R - base[None], axis=-1)
    for r in range(LIP1 + 1, len(R)): w = bell(d0[r], reach) * step(0.3, 0.05, d0[r]); Q[r] += shift * w[:, None]
    for k, (q, z) in enumerate([(0.05, -0.12), (0.85, -0.115), (1.12, -0.08), (1.12, -0.04), (1.02, -0.016)]): xy = ctr + (tgt_s - ctr) * q; Q[k, :, :2] = xy; Q[k, :, 2] = zface(tgt_s) + z * depth
    return Q.reshape(-1, 3)
def yell(): c, s = CS, SN; return np.stack([np.sign(c) * np.abs(c) ** 0.82 * np.where(UPR, 0.071, 0.071 * (1 + 0.16 * s)), np.where(UPR, 0.02 * np.abs(s) ** 0.9, -0.118 * np.abs(s))], -1)
def grin(): t = np.abs(CS); return np.stack([0.068 * CS, 0.019 * t ** 2.0 - 0.004 + np.where(UPR, 0.002, -0.026 * (1 - t ** 2.2) ** 0.8)], -1)
def frown(): t = np.abs(CS); return np.stack([0.037 * CS, -0.0095 * t ** 2 + 0.004 + np.where(UPR, 0.0004, -0.0004)], -1)
OPEN = mouth_to(yell(), np.where(UPR, 0.0095, 0.0125), 0.24, 0.0055)
SMILE = mouth_to(grin(), np.where(UPR, 0.0105, 0.0125) * (1 - np.abs(CS) ** 4 * 0.8), 0.03, 0.006, flat=True); m = np.abs(FACE[:, 0]); SMILE += normal(FACE) * (0.012 * bell(m - 0.15, 0.06) * bell(FACE[:, 1] - 0.212, 0.045) * step(0.02, 0.12, FACE[:, 2]))[:, None]
FROWN = mouth_to(frown(), np.where(UPR, 0.0125, 0.0185) * (1 - np.abs(CS) ** 3 * 0.85), 0.0, 0.0125, 0.05, flat=True)
PUFF = FACE + normal(FACE) * (0.034 * bell(m - 0.17, 0.085) * bell(FACE[:, 1] - 0.175, 0.07) * step(-0.05, 0.12, FACE[:, 2]))[:, None]
UVF = np.stack([0.5 + FACE[:, 0] / 0.8, (FACE[:, 1] + 0.05) / 0.8], -1); UVF[ROW < LIP0] = (0.01, 0.99)
Part('face', 'skin', FACE, grid(len(R), NT), UVF, dict(open=OPEN, smile=SMILE, frown=FROWN, puff=PUFF), ao=0.75)

# teeth and tongue
def teeth(y0, w, h, z, drop=0.0): u = np.linspace(-1, 1, 23); rows = [(0, -0.012), (0, 0.0), (0.45, 0.0028), (0.92, 0.0012), (1.0, -0.004), (0.98, -0.012)]; return np.array([[x * w * (1 - 0.06 * t), y0 - h * t * (1 - 0.35 * abs(x) ** 3) + drop * abs(x) ** 2, z + dz - 1.6 * (x * w) ** 2] for t, dz in rows for x in u])
TF = grid(6, 23, False, True); a, b = np.meshgrid(np.linspace(0, PI, 12), np.arange(20) / 20 * 2 * PI, indexing='ij'); BALL = np.stack([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)], -1).reshape(-1, 3); BF = grid(12, 20, True, True)
tongue = lambda c, r: BALL * A(*r) + A(*c) + np.stack([0 * BALL[:, 0], -0.006 * bell(BALL[:, 0], 0.25) * (BALL[:, 1] > 0), 0 * BALL[:, 0]], -1)
def inside(t, g): v, f, _ = join((teeth(*t), TF, None), (tongue(*g), BF, None), fix=False); return v, f
v, f = inside((MY + 0.012, 0.036, 0.016, ZM - 0.03), ((0, MY - 0.004, ZM - 0.075), (0.03, 0.008, 0.03))); n = len(TF) and 6 * 23
Part('mouth', 'teeth', v, f, np.r_[np.tile([[0.25, 0.5]], (n, 1)), np.tile([[0.75, 0.5]], (len(v) - n, 1))], dict(open=inside((MY + 0.022, 0.062, 0.023, ZM - 0.012), ((0, MY - 0.098, ZM - 0.05), (0.046, 0.026, 0.044)))[0], smile=inside((MY + 0.006, 0.066, 0.0275, ZM - 0.0035, 0.019), ((0, MY - 0.035, ZM - 0.05), (0.03, 0.008, 0.03)))[0]), ao=0.0, fix=False)

# ---------- eyes, lashes, brows ----------
def rim(u, mode=''): # lower and upper edge of an eye at u: -1 near the nose, 1 at the temple; in half heights
    a = np.abs(u); c = lerp(-0.16, 0.1, (u + 1) / 2); hi = c + 0.98 * np.maximum(1 - a ** 2.5, 0) ** 0.6; lo = c - 0.82 * np.maximum(1 - a ** 2.4, 0) ** 0.68; soft = np.maximum(1 - a ** 4, 0)
    if mode == 'angry': hi, lo = hi - (0.36 - 0.24 * u) * soft, lo + 0.1 * soft
    if mode == 'blink': hi = lo + 0.03
    if mode == 'joy': j = c + 0.62 * np.maximum(1 - a ** 2.1, 0) - 0.2; hi, lo = j + 0.012, j - 0.012
    if mode == 'smile': lo = lo + 0.2 * soft
    return lo, hi
def on_eye(side, u, y, lift): x = side * (EX + EA * u); P = front(x, EY + EB * y); return P + normal(P) * np.asarray(lift)[..., None] if np.ndim(lift) else P + normal(P) * lift
NU, NV = 33, 15; UU = np.linspace(-1, 1, NU); VV = np.linspace(0, 1, NV)
def ball_of(side, mode=''):
    lo, hi = rim(UU, mode); y = lo[:, None] + (hi - lo)[:, None] * VV[None]; u = np.repeat(UU[:, None], NV, 1); d = 0.003 + 0.021 * np.sqrt(np.maximum(1 - u ** 2, 0)) * np.maximum(1 - (y / 1.05) ** 2 * 0.75, 0); d = np.where(hi[:, None] - lo[:, None] < 0.1, d * 0.4, d); return on_eye(side, u, y, d).reshape(-1, 3)
def lashes(side, mode=''):
    out = []; add = lambda P, N, W, D: out.append((*sweep(P, N, W, D, 8), None)); lo, hi = rim(UU, mode); front_n = lambda P: unit(normal(P) + A(0, 0.15, 0.4))
    u = np.linspace(-0.985, 1, 30); y = np.interp(u, UU, hi); lift = 0.012 + 0.012 * np.sqrt(np.maximum(1 - u ** 2, 0)); P = on_eye(side, u, y, lift); tail = P[-1] + np.array([[side * 0.006, 0.004, -0.002], [side * 0.0125, 0.0105, -0.005], [side * 0.018, 0.018, -0.009]]); P = np.vstack([P, tail]); w = np.r_[np.interp(u, [-1, -0.7, 0, 0.6, 1], [0.0008, 0.0034, 0.0056, 0.0072, 0.0068]), 0.0052, 0.0032, 0.0006]; add(P, front_n(P), w, w * 0.75 + 0.0008)  # the line
    for q, l, lean in ((0.95, 0.03, 0.95), (0.78, 0.029, 0.62), (0.56, 0.024, 0.36), (0.3, 0.017, 0.16)): # single lashes, longest at the temple
        b = on_eye(side, np.array([q]), np.array([np.interp(q, UU, hi)]), 0.02)[0]; up = -0.35 if mode in ('blink', 'joy') else 1; d = unit(A(side * lean, 0.75 * up, 0.62)); e = unit(A(side * lean * 1.1, 1.15 * up, 0.12)); L = spline([b, b + d * l * 0.5, b + d * l * 0.5 + e * l * 0.55], 7); add(L, np.tile(A(0, 0.4, 1), (7, 1)), ramp([0.0034, 0.0026, 0.0002], 7), ramp([0.0028, 0.002, 0.0002], 7))
    u = np.linspace(0.05, 0.99, 14); P = on_eye(side, u, np.interp(u, UU, lo), 0.0045); add(P, front_n(P), ramp([0.0002, 0.0012, 0.0019, 0.0022], 14), ramp([0.0004, 0.001, 0.0014, 0.0014], 14))  # a fine line below
    return out
def brow(side, mode=''): t = np.linspace(0, 1, 18); x = lerp(0.052, 0.212, t); y = 0.408 + 0.021 * np.sin(PI * clip(t * 0.94 + 0.04)) ** 1.0 - 0.012 * t; di = {'angry': -0.03, 'joy': 0.012, 'smile': 0.01}.get(mode, 0); do = {'angry': 0.008, 'joy': 0.012, 'smile': 0.008}.get(mode, 0); y = y + lerp(di, do, step(0, 0.75, t)); x = x - (0.007 * (1 - t) if mode == 'angry' else 0); P = front(side * x, y); N = normal(P); P = P + N * 0.0035; w = np.interp(t, [0, 0.12, 0.5, 1], [0.0035, 0.0068, 0.0062, 0.0008]); return (*sweep(P, N, w, w * 0.42 + 0.0006, 8), None)
eyes = lambda mode='': np.concatenate([ball_of(s, mode) for s in (-1, 1)]); lines = lambda mode='': join(*[q for s in (-1, 1) for q in (*lashes(s, mode), brow(s, mode))])
E = eyes(); ef = grid(NU, NV, False); EF = ef[:] + [tuple(i + NU * NV for i in q[::-1]) for q in ef]; s0 = np.repeat([-1, 1], NU * NV); UVE = np.stack([0.5 + (E[:, 0] - s0 * (EX - 0.004)) / 0.2, 0.5 + (E[:, 1] - EY - 0.002) / 0.2], -1); MODES = ('angry', 'blink', 'joy', 'smile')
Part('eyes', 'eye', E, EF, UVE, {q: eyes(q) for q in MODES}, col=lerp(A(1, 1, 1), hexc('#a99cc4'), step(0.6, 1.0, np.tile(VV, 2 * NU))[:, None] * 0.85), ao=0.25, fix=False); v, f, _ = lines(); Part('lines', 'line', v, f, None, {q: lines(q)[0] for q in MODES}, col='#2f1b1c', ao=0.0, fix=False)
exec(open(os.path.join(HERE, 'dmd_body.py')).read()) if os.path.exists(os.path.join(HERE, 'dmd_body.py')) else None
exec(open(os.path.join(HERE, 'dmd_out.py')).read())
