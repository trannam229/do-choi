# ---------- glasses ----------
def way(q, e): q, e = math.radians(q), math.radians(e); return A(math.sin(q) * math.cos(e), math.sin(e), math.cos(q) * math.cos(e)) # q: 0 is the face, 90 her left; e: height
def on_head(q, e, lift=0.0): d = way(q, e); return out_ray(d[None])[0] + d * lift
def loop(P, r, m=8): P = np.asarray(P, float); n = len(P); T = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); c = P.mean(0); O = unit(P - c); O = unit(O - (O * T).sum(1, keepdims=True) * T); B = np.cross(T, O); a = np.arange(m) / m * 2 * PI; V = (P[:, None] + r * (O[:, None] * np.cos(a)[:, None] + B[:, None] * np.sin(a)[:, None])).reshape(-1, 3); return V, [(i * m + j, i * m + (j + 1) % m, (i + 1) % n * m + (j + 1) % m, (i + 1) % n * m + j) for i in range(n) for j in range(m)], None
GR = 0.103; GZ = front(EX, EY)[2] + 0.052; G = []; glass = []
for s in (-1, 1):
    a = np.arange(64) / 64 * 2 * PI; tilt = s * 0.2; X, Y = GR * np.sign(np.cos(a)) * np.abs(np.cos(a)) ** 0.94, GR * 0.95 * np.sign(np.sin(a)) * np.abs(np.sin(a)) ** 0.94; rim3 = np.stack([s * EX + X * math.cos(tilt), EY - 0.006 + Y, GZ - X * math.sin(tilt)], -1); G.append(loop(rim3, 0.0043)); hinge = A(s * EX + s * GR * math.cos(tilt), EY + 0.018, GZ - GR * math.sin(abs(tilt)))
    ear = [hinge + A(-s * 0.003, 0, 0.002), hinge + A(s * 0.016, 0.001, -0.02), A(s * 0.292, EY + 0.02, 0.13), A(s * 0.333, EY + 0.012, 0.0), A(s * 0.33, EY - 0.03, -0.06)]; P = spline(ear, 20); G.append((*sweep(P, np.tile(A(s, 0, 0.2), (20, 1)), np.full(20, 0.0052), np.full(20, 0.0032), 8), None))
    rr = np.linspace(0, 1, 7)[:, None]; disc = np.stack([(X[None] * rr * 0.975).ravel(), (Y[None] * rr * 0.975).ravel()], -1); glass.append((np.stack([s * EX + disc[:, 0] * math.cos(tilt), EY - 0.006 + disc[:, 1], GZ - disc[:, 0] * math.sin(tilt) + 0.006 * (1 - (disc ** 2).sum(1) / GR ** 2)], -1), grid(7, 64, True, True), 0.5 + disc / (2.1 * GR)))
b = EX - GR; G.append((*sweep(spline([(-b - 0.002, EY + 0.012, GZ + 0.017), (-b * 0.5, EY + 0.024, GZ + 0.021), (0, EY + 0.028, GZ + 0.0225), (b * 0.5, EY + 0.024, GZ + 0.021), (b + 0.002, EY + 0.012, GZ + 0.017)], 16), np.tile(A(0, 0, 1), (16, 1)), np.full(16, 0.0042), np.full(16, 0.0042), 8), None))
v, f, _ = join(*G); Part('specs', 'gold', v, f, None, col='#f0b795', ao=0.4); v, f, u = join(*glass, fix=False); Part('glass', 'glass', v, f, u, ao=0.0, fix=False)

# ---------- ears and neck ----------
v, f = nets(lambda p: np.maximum(smin(ell(p, (0.33, 0.268, -0.012), (0.026, 0.058, 0.034)), ell(p, (0.332, 0.217, 0.002), (0.017, 0.021, 0.018)), 0.02), -ell(p, (0.352, 0.276, 0.008), (0.014, 0.034, 0.02))), (0.29, 0.18, -0.06), (0.37, 0.34, 0.04), 0.0065); ev = np.concatenate([v, v * A(-1, 1, 1)]); ef2 = f + [tuple(i + len(v) for i in q[::-1]) for q in f]; Part('ears', 'skin', ev, ef2, np.tile([[0.72, 0.6]], (len(ev), 1)), ao=0.45)
y = np.linspace(-0.17, 0.13, 14); a = np.arange(32) / 32 * 2 * PI; r = np.interp(y, [-0.17, -0.1, -0.03, 0.05, 0.13], [0.1, 0.066, 0.056, 0.055, 0.06]); v = np.stack([r[:, None] * np.cos(a), np.repeat(y[:, None], 32, 1), r[:, None] * np.sin(a) * 0.96 + np.interp(y, [-0.17, 0.13], [-0.01, 0.02])[:, None]], -1).reshape(-1, 3); Part('neck', 'skin', v, grid(14, 32, True, True), np.tile([[0.5, 0.92]], (len(v), 1)), bone={'head': step(-0.07, 0.03, v[:, 1]), 'chest': 1 - step(-0.07, 0.03, v[:, 1])})
pearl = lambda c, r, sq=(1, 1, 1): (BALL * r * A(*sq) + A(*c), BF, None); BITS = []; bit = lambda g, c, bone='head', at=None: BITS.append(((g[0], outward(g[0], g[1])), c, bone, HEAD if at is None else at))
for s in (-1, 1): bit(pearl((s * 0.35, 0.203, 0.012), 0.0145), '#fff3e4'); bit(pearl((s * 0.35, 0.219, 0.01), 0.006), '#f3c27c')

# ---------- hair ----------
def lock(path, W, D, n=30, m=18, hug=1.35, seed=None, up=None): # path: points of the middle line; the flat side lies on the head
    global LOCK; LOCK += 1; P = spline(path, n); T = unit(np.gradient(P, axis=0)); O = unit((P - A(0, 0.34, -0.02)) * A(1, 0.55, 1)) if up is None else np.tile(A(*up), (n, 1)); O = unit(O - (O * T).sum(1, keepdims=True) * T); S = np.cross(T, O); w, d = ramp(W, n), ramp(D, n); a = np.arange(m) / m * 2 * PI; c, sn = np.cos(a), np.sin(a); ph = rng.uniform(0, 6.28); out = np.where(sn > 0, sn ** 0.8, -0.35 * np.abs(sn))[None] * (1 - 0.1 * (0.5 + 0.5 * np.cos(c * 9 + ph)))[None]
    V = P[:, None] + S[:, None] * (w[:, None] * c)[..., None] + O[:, None] * (d[:, None] * out - (w[:, None] * c) ** 2 * hug)[..., None]; L = np.linalg.norm(np.diff(P, axis=0), axis=1).sum(); u = (w[:, None] * c) / 0.24 + LOCK * 0.377; vv = np.repeat(np.linspace(0, 1, n)[:, None], m, 1) * clip(L / 0.85, 0.35, 1)
    return V.reshape(-1, 3), grid(n, m) + [tuple(range(m))[::-1], tuple(range((n - 1) * m, n * m))], np.stack([u.ravel(), vv.ravel()], -1)
LOCK = 0; PART0 = (12, 51); CROWN = (172, 72)
def slerp(a, b, k): w = np.arccos(clip(a @ b, -1, 1)); return unit(a * math.sin((1 - k) * w) + b * math.sin(k * w)) if w > 1e-3 else a
def root(q): # where hair of this side leaves the parting: the front for the sides, the crown for the back
    return unit(lerp(way(*PART0), way(*CROWN), step(40, 165, abs((q + 180) % 360 - 180))))
def sides(q, y): # which of the nine hair bones carry a point
    q = (q + 180) % 360 - 180; a = np.abs(q); back = step(105, 150, a); s = np.where(q > 0, 1, 0); j1, j2 = step(0.36, 0.14, y), step(0.12, -0.12, y); J = [1 - j1, j1 * (1 - j2), j1 * j2]; out = {'head': J[0]}
    for n, w in (('B', back), ('L', (1 - back) * s), ('R', (1 - back) * (1 - s))):
        for j in (1, 2): out[f'hair{n}{j}'] = w * J[j]
    return out
def shell(q0=60, q1=300, NQ=171, clumps=19, low=-0.19): # the sides and the back in one piece: smooth over the head, soft clumps further down, tips turned in
    qs = np.linspace(q0, q1, NQ); pos = np.linspace(0, 1, NQ); e = np.r_[0, np.cumsum(rng.uniform(0.75, 1.3, clumps))]; e /= e[-1]; k = np.clip(np.searchsorted(e, pos, side='right') - 1, 0, clumps - 1); s = np.sin(PI * (pos - e[k]) / (e[k + 1] - e[k])) ** 0.62; edge = step(0, 0.05, np.minimum(pos, 1 - pos)); long = rng.uniform(-0.018, 0.02, clumps)[k]
    out, inn, vv = [], [], []; fine = 0.5 + 0.5 * np.cos(pos * 2 * PI * clumps * 3.3)
    for t in np.linspace(0, 1, 24): dr = np.array([slerp(root(q), way(q, -5), t) for q in qs]); l = np.interp(t, [0, 0.1, 0.35, 0.7, 1], [-0.008, 0.014, 0.03, 0.036, 0.038]) + (0.013 * s + 0.0025 * fine) * step(0.05, 0.7, t); P = out_ray(dr); out.append(P + dr * l[:, None]); inn.append(P + dr * (np.minimum(l, 0.004))[:, None]); vv.append(0.42 * t)
    top = out[-1]; ti = inn[-1]; R0, Ri = np.hypot(top[:, 0], top[:, 2]), np.hypot(ti[:, 0], ti[:, 2]); H = np.stack([np.sin(np.radians(qs)), 0 * qs, np.cos(np.radians(qs))], -1); end = low - long + 0.06 * (1 - s) ** 1.3
    for u in np.linspace(0, 1, 27)[1:]: r = R0 + 0.01 * math.sin(PI * min(1, u * 1.1)) - 0.1 * step(0.45, 1.05, u) ** 1.2 - (0.013 * s + 0.0025 * fine) * step(0.8, 1, u); y = lerp(top[:, 1], end, u); P = H * r[:, None]; P[:, 1] = y; out.append(P); th = lerp(R0 - Ri, 0.03, min(1, u * 3)) * (1 - step(0.72, 1, u)) * edge; Q = H * (r - th)[:, None]; Q[:, 1] = y; inn.append(Q); vv.append(0.42 + 0.58 * u)
    n = len(out); V = np.concatenate(out + inn[14:]); g = grid(n, NQ, False); m = n - 14; h = grid(m, NQ, False); F = g + [tuple(i + n * NQ for i in q[::-1]) for q in h] + [(((n - 1) * NQ + j), ((n - 1) * NQ + j + 1), (n * NQ + (m - 1) * NQ + j + 1), (n * NQ + (m - 1) * NQ + j)) for j in range(NQ - 1)]
    for j, c in ((0, 1), (NQ - 1, -1)): F += [((14 + i) * NQ + j, (14 + i + 1) * NQ + j, n * NQ + (i + 1) * NQ + j, n * NQ + i * NQ + j)[::c] for i in range(m - 1)]
    vv = np.array(vv); U = np.stack([np.tile(pos * 6.2, n + m), np.repeat(np.r_[vv, vv[14:]], NQ)], -1); return V, F, U, np.tile(qs, n + m)
sv, sf, su, sq = shell(); hairs = [((sv, sf, su), sq)]
def bang(pts, w, d, n=26, tail=(), back=0.05, **k): o = slerp(way(*PART0), way(*CROWN), back); return lock([out_ray(o[None])[0] - o * 0.012] + [on_head(*p) for p in pts] + [A(math.sin(math.radians(q)) * r, y, math.cos(math.radians(q)) * r) for q, y, r in tail], w, d, n=n, m=18, **k)
W1, D1 = [0.022, 0.06, 0.078, 0.074, 0.05, 0.002], [0.01, 0.024, 0.03, 0.027, 0.02, 0.002]; WL, DL = [0.02, 0.055, 0.075, 0.08, 0.078, 0.07, 0.05, 0.004], [0.01, 0.022, 0.028, 0.03, 0.03, 0.027, 0.02, 0.002]; ww = lambda W, k: np.array(W) * k
for side, pts in ((-1, [(2, 53, 0.02), (-20, 46, 0.038), (-42, 29, 0.046), (-56, 8, 0.05)]), (1, [(22, 50, 0.02), (38, 39, 0.036), (52, 22, 0.045), (60, 4, 0.05)])): # the two long locks that frame the face, and a lighter one in front of each
    for w, dq, dr, low in ((1.0, 0, 0.0, -0.2), (0.55, -6 if side > 0 else 6, 0.012, -0.12)):
        P = [(q + dq * i / 3, e, l + dr) for i, (q, e, l) in enumerate(pts)]; q = side * 63 + dq; hairs.append((bang(P, ww(WL, w), ww(DL, 0.6 + 0.4 * w), 44, [(q, 0.2, 0.372 + dr), (q + side * 1, 0.06, 0.374 + dr), (q + side * 2, lerp(0.06, low, 0.6), 0.352 + dr), (q + side * 3, low, 0.29)], 0.26 - 0.08 * (w < 1)), np.full(44 * 18, side * 70.0)))
hv, hf, hu = join(*[h for h, q in hairs]); hq = np.concatenate([q for h, q in hairs]); Part('hair', 'hair', hv, hf, hu, bone=sides(hq, hv[:, 1]))
fringe = [bang([(4, 52, 0.028), (-13, 44, 0.05), (-30, 31, 0.057), (-42, 17, 0.056), (-50, 5, 0.05)], ww(W1, 0.8), D1, 30, back=0.14), bang([(7, 51, 0.032), (-5, 43, 0.052), (-17, 32, 0.058), (-26, 21, 0.055), (-33, 12, 0.047)], ww(W1, 0.66), D1, 28, back=0.08), bang([(9, 50, 0.032), (2, 42, 0.05), (-5, 33, 0.055), (-11, 25, 0.051), (-15, 18, 0.044)], ww(W1, 0.46), ww(D1, 0.8), 24, back=0.03), bang([(13, 48, 0.03), (12, 41, 0.044), (9, 33, 0.049), (4, 26, 0.047), (-1, 21, 0.042)], ww(W1, 0.2), ww(D1, 0.5), 22, back=0.02),
    bang([(19, 50, 0.03), (29, 42, 0.05), (39, 30, 0.057), (46, 17, 0.055), (51, 6, 0.05)], ww(W1, 0.72), D1, 28, back=0.12), bang([(16, 50, 0.032), (22, 42, 0.05), (28, 32, 0.055), (33, 22, 0.052), (37, 14, 0.045)], ww(W1, 0.45), ww(D1, 0.85), 26, back=0.05)]
qs = np.arange(72) / 72 * 360 - 180; aq = np.abs(qs); low = np.interp(aq, [0, 25, 45, 60, 80, 110, 180], [50, 46, 32, 10, -14, -40, -46]); rows = []; top = way(14, 80)
for k in np.linspace(0, 1, 16): dr = unit(np.stack([top * (1 - k) + way(q, l) * k + top * 0.35 * k * (1 - k) for q, l in zip(qs, low)])); rows.append(out_ray(dr) + dr * (0.012 * (1 - 0.85 * k ** 6)))
cv = np.concatenate(rows); fringe.append((cv, grid(16, 72), np.stack([np.tile(qs / 40, 16), np.repeat(np.linspace(0, 0.5, 16), 72)], -1)))
v, f, u = join(*fringe); Part('fringe', 'hair', v, f, u)
def star(c, r, d, x, y): # a little gold star, soft edges
    P = [];
    for k, (s, h) in enumerate(((0.0, 1.0), (0.8, 0.9), (1.0, 0.45), (1.0, -0.2), (0, -0.2))):
        for i in range(10): t = PI / 2 + i * PI / 5; q = r * s * (1 if i % 2 == 0 else 0.5); P.append(A(*c) + x * math.cos(t) * q + y * math.sin(t) * q + np.cross(x, y) * h * d)
    return np.array(P), grid(5, 10), None
o = way(36, 41); X = unit(np.cross(A(0, 1, 0), o)); Y = np.cross(o, X); bit(star(on_head(36, 41, 0.088), 0.044, 0.016, X * math.cos(0.3) + Y * math.sin(0.3), Y * math.cos(0.3) - X * math.sin(0.3)), '#ffcf5e')

# ---------- sweater ----------
ROWS, RIBS = 64, 10; REST = math.radians(48); NA = 112
def around(a, b, y, th, p=2.2, z0=0): c, s = np.cos(th), np.sin(th); return np.stack([a[:, None] * np.sign(c) * np.abs(c) ** (2 / p), np.repeat(y[:, None], len(th), 1), b[:, None] * np.sign(s) * np.abs(s) ** (2 / p) + z0], -1)
th = -PI / 2 + np.arange(NA + 1) / NA * 2 * PI; y = np.r_[np.linspace(-0.104, -0.018, 13), np.linspace(-0.008, 0.566, 58)]; prof = [(-0.104, 0.194, 0.142), (-0.098, 0.206, 0.152), (-0.06, 0.212, 0.157), (-0.02, 0.215, 0.16), (0.002, 0.237, 0.181), (0.03, 0.243, 0.186), (0.09, 0.235, 0.177), (0.17, 0.221, 0.165), (0.27, 0.213, 0.158), (0.36, 0.212, 0.152), (0.42, 0.204, 0.143), (0.465, 0.184, 0.128), (0.505, 0.145, 0.108), (0.54, 0.1, 0.087), (0.566, 0.076, 0.074)]
yy, aa, bb = np.array(prof).T; from_y = lambda v: np.interp(v, yy, v * 0 + 0 if False else yy); sm = lambda q: np.convolve(np.pad(q, 2, 'edge'), [0.1, 0.22, 0.36, 0.22, 0.1], 'valid'); aw, bw = sm(np.interp(y, yy, aa)), sm(np.interp(y, yy, bb)); T0 = around(aw, bw, y, th); TT, YY = np.meshgrid(th, y)
fold = 0.0052 * np.sin(YY * 62 + 1.6 * np.sin(TT * 2 + 0.6) + 0.8 * np.sin(TT * 5)) * step(0.0, 0.03, YY) * step(0.17, 0.05, YY) + 0.004 * np.sin(YY * 30 + TT * 3 + 1.1 * np.sin(TT * 4)) * step(0.1, 0.2, YY) * step(0.5, 0.34, YY) * (0.35 + 0.65 * np.abs(np.cos(TT))); o = unit(T0 * A(1, 0, 1.35)); T0 = T0 + o * fold[..., None]
vr = np.where(y < -0.013, np.interp(y, [-0.104, -0.013], [0, RIBS / ROWS]), np.interp(y, [-0.013, 0.566], [RIBS / ROWS, 1])); vr = np.minimum(vr, 62 / 64); tv = T0.reshape(-1, 3); shw = lambda s: 0.42 * step(0.12, 0.215, s * tv[:, 0]) * step(0.3, 0.42, tv[:, 1]); ch = step(0.06, 0.3, tv[:, 1]); wl, wr = shw(1), shw(-1)
Part('torso', 'knit', tv, grid(len(y), NA + 1, False, True), np.stack([np.tile(np.linspace(0, 26, NA + 1), len(y)), np.repeat(vr, NA + 1)], -1), bone={'chest': ch * (1 - wl - wr), 'hip': (1 - ch) * (1 - wl - wr), 'shL': wl, 'shR': wr}, at=HIP)
SH = A(0.196, 0.452, 0.0); EL = 0.205; NS = 56
def arm_frame(s): d = A(s * math.sin(REST), -math.cos(REST), 0); x = A(math.cos(REST), s * math.sin(REST), 0); return SH * A(s, 1, 1), d, x # start, along the arm, its x
def arm(P, s): S, d, x = arm_frame(s); return S + P[..., [0]] * x - P[..., [1]] * d + P[..., [2]] * A(0, 0, 1) # from the straight arm that hangs down
def sleeve(s):
    l = np.r_[np.linspace(-0.07, 0.338, 52), np.linspace(0.345, 0.388, 9), 0.386]; r = np.interp(l, [-0.07, -0.03, 0.02, 0.08, 0.15, 0.205, 0.27, 0.315, 0.338, 0.345, 0.388], [0.012, 0.058, 0.086, 0.087, 0.079, 0.075, 0.079, 0.078, 0.066, 0.049, 0.046]); r = sm(r); r[-1] = 0.034; t = -PI / 2 + np.arange(NS + 1) / NS * 2 * PI; TT, LL = np.meshgrid(t, l)
    f = 0.0046 * np.sin(LL * 118 + 1.5 * np.sin(TT + 0.4) + 0.7 * np.sin(TT * 3)) * step(0.24, 0.3, LL) * step(0.343, 0.32, LL) + 0.0038 * np.sin(LL * 70 + 1.8 * np.sin(TT)) * step(0.12, 0.19, LL) * step(0.27, 0.21, LL) + 0.003 * np.sin(TT * 5 + 9 * LL) * step(0.1, 0.03, LL); R = r[:, None] + f; P = np.stack([R * np.cos(TT), -LL, R * np.sin(TT)], -1)
    vv = np.where(l > 0.341, np.interp(l, [0.341, 0.388], [RIBS / ROWS, 0]), RIBS / ROWS + (0.341 - l) / 0.0109 / ROWS); L = np.repeat(l, NS + 1); w2 = step(EL - 0.055, EL + 0.055, L); w0 = 1 - step(-0.05, 0.045, L); n = 'L' if s > 0 else 'R'; return arm(P, s).reshape(-1, 3), grid(len(l), NS + 1, False, s < 0 or False), np.stack([np.tile(np.linspace(0, 10, NS + 1), len(l)), np.repeat(vv, NS + 1)], -1), {'chest': w0, 'sh' + n: (1 - w0) * (1 - w2), 'el' + n: w2}
for s, n in ((-1, 'R'), (1, 'L')): v, f, u, w = sleeve(s); Part('sleeve' + n, 'knit', v, f, u, bone=w, at=HIP)
def ribbed(P, flip=False, uu=8, thick=0.0085, v0=0.02, v1=0.14): # a ribbed strip with some thickness: rows run across, columns along
    n, m = P.shape[:2]; N = unit(np.cross(np.gradient(P, axis=1), np.gradient(P, axis=0))) * (-1 if flip else 1); lay = [P - N * thick * 0.5, P + N * thick * 0.5]; V = np.concatenate([q.reshape(-1, 3) for q in lay]); g = grid(n, m, False); F = [tuple(i + n * m for i in (q if flip else q[::-1])) for q in g] + [(q[::-1] if flip else q) for q in g]; e = [i * m for i in range(n)] + [(n - 1) * m + j for j in range(1, m)] + [i * m + m - 1 for i in range(n - 2, -1, -1)] + [j for j in range(m - 2, 0, -1)]; F += [((e[i], e[(i + 1) % len(e)], e[(i + 1) % len(e)] + n * m, e[i] + n * m) if not flip else (e[i] + n * m, e[(i + 1) % len(e)] + n * m, e[(i + 1) % len(e)], e[i])) for i in range(len(e))]
    U = np.stack([np.tile(np.linspace(0, uu, m), n), np.repeat(np.linspace(v0, v1, n), m)], -1); return V, F, np.concatenate([U, U])
ph = np.radians(np.linspace(11, 349, 61)); fr = 1 - np.abs(ph - PI) / PI; k = step(0.0, 0.42, fr); s0 = np.stack([0.078 * np.sin(ph), np.full(61, 0.552), 0.076 * np.cos(ph)], -1); s1 = np.stack([(0.083 + 0.004 * k) * np.sin(ph), 0.578 + 0.022 * k, (0.084 + 0.0 * k) * np.cos(ph) - 0.004], -1); tip = np.exp(-(fr / 0.13) ** 2); rad = 0.118 + 0.01 * k; s2 = np.stack([rad * np.sin(ph) * (1 - 0.0 * tip) + np.sign(np.sin(ph)) * 0.036 * tip, 0.53 + 0.02 * k - 0.052 * tip, (rad - 0.004) * np.cos(ph) + 0.03 * tip], -1)
C = np.array([(1 - t) ** 2 * s0 + 2 * t * (1 - t) * (2 * s1 - 0.5 * (s0 + s1)) * 0 + (2 * t * (1 - t)) * s1 + t * t * s1 if False else lerp(s0, s1, t) for t in np.linspace(0, 1, 4)] + [lerp(s1, s2, t) + np.stack([np.sin(ph), 0 * ph + 0.55, np.cos(ph)], -1) * 0.013 * math.sin(PI * t) ** 0.8 for t in np.linspace(0.12, 1, 9)]); v, f, u = ribbed(C, True, 16); Part('collar', 'knit', v, outward(v, f), u, bone='chest', at=HIP, ao=0.6)
py = np.linspace(0.556, 0.352, 12); px = np.linspace(-0.0185, 0.0185, 5); tz = lambda x, yv: np.interp(yv, y, bw) * np.sqrt(np.maximum(1 - (np.abs(x) / np.interp(yv, y, aw)) ** 2.2, 0)) ; C = np.array([[A(x, q, tz(x, q) + 0.0065) for x in px] for q in py]); v, f, u = ribbed(C, False, 1.5, 0.008); Part('placket', 'knit', v, outward(v, f), u, bone='chest', at=HIP, ao=0.6)
def button(c, r, n): n = unit(A(*n)); x = unit(np.cross(A(0, 1, 0), n)); q = np.cross(n, x); a = np.arange(20) / 20 * 2 * PI; pr = ((0.0, 0.35), (0.55, 0.35), (0.7, 0.6), (0.92, 0.6), (1.0, 0.25), (1.0, -0.3), (0, -0.3)); return np.concatenate([A(*c) + (np.cos(a)[:, None] * x + np.sin(a)[:, None] * q) * r * k + n * h * r for k, h in pr]), grid(7, 20), None
for q in (0.5, 0.445, 0.39): bit(button((0, q, tz(0, q) + 0.013), 0.0105, (0, 0.18, 1)), '#fff6e8', 'chest', HIP)

# ---------- trousers ----------
def trouser(s):
    y = np.r_[np.linspace(0.63, 0.1, 52), np.linspace(0.092, 0.068, 5)]; t = -PI / 2 + np.arange(73) / 72 * 2 * PI; TT, YY = np.meshgrid(t, y); k = clip((0.63 - YY) / 0.56); r = np.interp(YY, [0.068, 0.085, 0.1, 0.2, 0.34, 0.5, 0.63], [0.112, 0.127, 0.136, 0.137, 0.124, 0.112, 0.1]); amp = 0.036 + 0.1 * k ** 1.2 * step(0.06, 0.13, YY); q = s * TT if s > 0 else PI - TT
    r = r * (1 + amp * (0.55 * np.cos(5 * q + 0.8 + 0.7 * np.sin(YY * 7)) + 0.38 * np.cos(8 * q - 1.1 + 1.2 * np.sin(YY * 5 + 1)) + 0.2 * np.cos(13 * q + 2.3 * YY * 6))) + 0.0035 * np.cos(26 * q) * step(0.13, 0.085, YY); r += 0.004 * np.sin(YY * 55 + 2 * np.sin(q)) * step(0.3, 0.12, YY) * step(0.08, 0.13, YY); cx = np.interp(YY, [0.068, 0.35, 0.63], [0.118, 0.108, 0.098]); X = s * cx + r * np.cos(TT) * 0.98; inn = 0.004 + 0.004 * np.sin(YY * 14); X = np.where(s * X < inn + 0.02, s * (inn + 0.02 * np.exp((s * X - inn - 0.02) / 0.02)), X); V = np.stack([X, YY, r * np.sin(TT) * 0.96 - 0.004], -1).reshape(-1, 3); w = step(0.64, 0.5, V[:, 1]); n = 'L' if s > 0 else 'R'; return V, grid(len(y), 73, False, False), np.stack([np.tile(np.linspace(0, 6, 73), len(y)), np.repeat(y * 9, 73)], -1), {'hip': 1 - w, 'leg' + n: w}
for s, n in ((-1, 'R'), (1, 'L')): v, f, u, w = trouser(s); Part('leg' + n, 'cotton', v, f, u, bone=w, at=ORIGIN)
v = BALL * A(0.198, 0.12, 0.145) + A(0, 0.625, 0); Part('waist', 'cotton', v, BF, np.zeros((len(v), 2)), bone='hip', at=ORIGIN)

# ---------- hands and feet ----------
def fist(p): # in the straight arm: fingers curl to the front, the thumb across them
    d = smin(ell(p, (0, -0.415, 0.0), (0.041, 0.043, 0.027)), cap(p, (0, -0.36, 0), (0, -0.4, 0), 0.028, 0.032), 0.02)
    for i, x in enumerate((-0.0285, -0.0095, 0.0095, 0.0285)): l = (0.93, 1, 0.98, 0.88)[i]; d = smin(d, np.minimum(cap(p, (x, -0.437, 0.006), (x * 1.04, -0.452 * lerp(1, l, 0.15), 0.034), 0.0145, 0.014), cap(p, (x * 1.04, -0.452 * lerp(1, l, 0.15), 0.034), (x, -0.424, 0.05), 0.014, 0.0125)), 0.007)
    d = smin(d, cap(p, (-0.036, -0.392, 0.012), (-0.029, -0.402, 0.05), 0.0165, 0.0145), 0.014); return smin(d, cap(p, (-0.029, -0.402, 0.05), (0.004, -0.41, 0.0605), 0.0142, 0.0122), 0.006)
hv0, hf0 = nets(fist, (-0.065, -0.485, -0.045), (0.06, -0.335, 0.085), 0.0052)
for s, n in ((-1, 'R'), (1, 'L')): V = hv0 * A(-s, 1, 1); F = hf0 if s < 0 else [q[::-1] for q in hf0]; Part('hand' + n, 'skin', arm(V, s), F, np.tile([[0.5, 0.92]], (len(V), 1)), bone='el' + n, at=HIP); bit((arm(BALL * A(0.0075, 0.0078, 0.0045) * 1.0 + A(s * -0.0045, -0.408, 0.0705), s), BF, None), '#d3223a', 'el' + n, HIP)
def finger(p): return smin(cap(p, (0, 0.012, 0), (0, -0.05, 0.001), 0.0135, 0.0128), cap(p, (0, -0.05, 0.001), (0, -0.092, -0.001), 0.0128, 0.0112), 0.004)
v, f = nets(finger, (-0.024, -0.115, -0.024), (0.024, 0.036, 0.024), 0.0045); Part('finger', 'skin', v, f, np.tile([[0.5, 0.92]], (len(v), 1)), bone=None, at=ORIGIN); Part('nail', 'bits', BALL * A(0.0082, 0.0125, 0.004) + A(0, -0.088, 0.0092), BF, None, bone=None, at=ORIGIN, col='#d3223a')
def foot(p):
    d = smin(cap(p, (0, 0.11, -0.03), (0, 0.05, -0.032), 0.036, 0.036), ell(p, (0, 0.045, 0.035), (0.045, 0.025, 0.1)), 0.04)
    for i, (x, z, r) in enumerate(((-0.034, 0.124, 0.0185), (-0.009, 0.131, 0.0145), (0.0125, 0.125, 0.0135), (0.031, 0.114, 0.0125), (0.0455, 0.099, 0.0115))): d = smin(d, cap(p, (x * 0.8, 0.04, z - 0.05), (x, 0.0385, z), r * 0.95, r), 0.008)
    return d
fv, ff = nets(foot, (-0.075, 0.008, -0.085), (0.075, 0.14, 0.165), 0.0068)
def sole(k, y0, y1, r=0.006): # the outline of a slipper, wider at the ball of the foot
    a = np.arange(48) / 48 * 2 * PI; z = 0.03 + 0.128 * np.sin(a) * k; w = np.interp(z, [-0.1, -0.05, 0.0, 0.07, 0.12, 0.16], [0.044, 0.047, 0.047, 0.061, 0.06, 0.045]); x = w * np.cos(a) * k; ring = lambda q, y: np.stack([x * q, np.full(48, y), 0.03 + (z - 0.03) * q], -1); L = [ring(0, y0), ring(0.93, y0), ring(1, y0 + r), ring(1, y1 - r), ring(0.94, y1), ring(0, y1)]; return np.concatenate(L), grid(6, 48), None
def strap(): a = np.linspace(-0.12, PI + 0.12, 26); z = np.linspace(-0.036, 0.036, 7); P = np.array([[A(math.cos(t) * (0.063 - 0.004 * (q / 0.036) ** 2 + 0.002), 0.018 + max(math.sin(t), -0.1) * (0.06 - 0.011 * (q / 0.036)), 0.066 + q + 0.012 * math.sin(t)) for t in a] for q in z]); return ribbed(P, True, 1, 0.012)
for s, n in ((-1, 'R'), (1, 'L')):
    at = A(s * 0.118, 0, 0.006); m = A(s, 1, 1); fl = lambda F: F if s > 0 else [q[::-1] for q in F]; Part('foot' + n, 'skin', fv * m, fl(ff), np.tile([[0.5, 0.92]], (len(fv), 1)), bone='leg' + n, at=at)
    for g, c in ((sole(1.0, 0.0, 0.02), '#3569c4'), (sole(0.93, 0.016, 0.0245), '#bcd9ff'), (strap(), '#4d8df0')): bit((g[0] * m, fl(g[1]), None), c, 'leg' + n, at)
    for i, (x, z, r) in enumerate(((-0.034, 0.124, 0.0185), (-0.009, 0.131, 0.0145), (0.0125, 0.125, 0.0135), (0.031, 0.114, 0.0125), (0.0455, 0.099, 0.0115))): bit(((BALL * A(r * 0.62, r * 0.32, r * 0.55) + A(x, 0.0385 + r * 0.86, z + r * 0.35)) * m, fl(BF), None), '#d3223a', 'leg' + n, at)
    hrt = np.arange(24) / 24 * 2 * PI; hx = 0.0165 * np.sin(hrt) ** 3; hy = 0.0013 * (13 * np.cos(hrt) - 5 * np.cos(2 * hrt) - 2 * np.cos(3 * hrt) - np.cos(4 * hrt)); H = np.concatenate([np.stack([hx * k, 0.083 + q + 0.0 * hx, 0.082 - hy * k], -1) for k, q in ((0, 0.0045), (0.8, 0.0045), (1, 0.001), (1, -0.006), (0, -0.006))]); bit((H * m, fl(grid(5, 24)), None), '#fff6e8', 'leg' + n, at)
for g, c, bone, at in BITS: Part('bits', 'bits', g[0], g[1], None, bone=bone, col=c, at=at)
