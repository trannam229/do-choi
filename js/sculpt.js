// Toy making: soft shapes melted together from simple ones (signed distances, meshed once), hard plastic parts, and the material they all wear.
import * as THREE from 'three';
// The toy box palette. It lives here so that files of toys may use it while they load.
export const RED = '#f2382c', BLUE = '#1f6df2', YEL = '#ffc81f', GRN = '#2fbf5b', ORG = '#ff8420', PNK = '#ff7ab0', VIO = '#8455f0', WHT = '#eee8dc', INK = '#262238', GRY = '#9aa6b8', SKY = '#4cc3f7';

export const rng = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a, b, k) => a + (b - a) * k;
export function noise3(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w); const h = (a, b, c) => hash(i + a, j + b, k + c);
  return lerp(lerp(lerp(h(0, 0, 0), h(1, 0, 0), u), lerp(h(0, 1, 0), h(1, 1, 0), u), v), lerp(lerp(h(0, 0, 1), h(1, 0, 1), u), lerp(h(0, 1, 1), h(1, 1, 1), u), v), w);
}

/* ---------- shapes. o: { m: mirrored in x, k: how softly it melts in, e: glow 0..1, cut: carve away, rz/rx/ry: turn } ---------- */
export const E = (p, r, c, o = {}) => ({ t: 0, p, r: [].concat(r, r, r).slice(0, 3), c, R: Math.max(...[].concat(r)), ...o });
export const C = (a, b, ra, rb, c, o = {}) => ({ t: 1, a, b, ra, rb, c, p: a.map((v, i) => (v + b[i]) / 2), R: Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 + Math.max(ra, rb), ...o });
export const B = (p, h, r, c, o = {}) => ({ t: 2, p, h, r, c, R: Math.hypot(...h) + r, ...o });
// S: a fat line through points [x, y], pressed flat: w half the width, h half the depth, r the rounding of its edges. For digits and letters.
export const S = (pts, w, h, r, c, o = {}) => { const X = pts.map((q) => q[0]), Y = pts.map((q) => q[1]), a = Math.min(...X), b = Math.max(...X), d = Math.min(...Y), e = Math.max(...Y); return { t: 3, pts, w, h, r, c, p: [(a + b) / 2, (d + e) / 2, 0], R: Math.hypot((b - a) / 2 + w, (e - d) / 2 + w, h), ...o }; };
function dist(s, x, y, z) {
  if (s.m) x = Math.abs(x);
  if (s.t === 3) { let d = 1e3; for (let i = 1; i < s.pts.length; i++) { const [ax, ay] = s.pts[i - 1], bx = s.pts[i][0] - ax, by = s.pts[i][1] - ay, h = Math.min(1, Math.max(0, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, Math.hypot(x - ax - bx * h, y - ay - by * h)); } const u = d - s.w + s.r, v = Math.abs(z) - s.h + s.r; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - s.r; }
  if (s.t === 1) { const [ax, ay, az] = s.a, bx = s.b[0] - ax, by = s.b[1] - ay, bz = s.b[2] - az; x -= ax; y -= ay; z -= az; const h = Math.min(1, Math.max(0, (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(x - bx * h, y - by * h, z - bz * h) - (s.ra + (s.rb - s.ra) * h); }
  x -= s.p[0]; y -= s.p[1]; z -= s.p[2];
  if (s.rz) { const c = Math.cos(s.rz), n = Math.sin(s.rz); [x, y] = [c * x + n * y, c * y - n * x]; } if (s.rx) { const c = Math.cos(s.rx), n = Math.sin(s.rx); [y, z] = [c * y + n * z, c * z - n * y]; } if (s.ry) { const c = Math.cos(s.ry), n = Math.sin(s.ry); [x, z] = [c * x - n * z, c * z + n * x]; }
  if (s.t === 0) { const [a, b, c] = s.r, k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / (a * a), y / (b * b), z / (c * c)); return k1 < 1e-6 ? -Math.min(a, b, c) : (k0 * (k0 - 1)) / k1; }
  const qx = Math.abs(x) - s.h[0], qy = Math.abs(y) - s.h[1], qz = Math.abs(z) - s.h[2]; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - s.r;
}
function melt(shapes, K, rough = 0, freq = 6) {
  const L = shapes.map((s) => ({ ...s, rgb: new THREE.Color(s.c), em: s.e ?? -(s.fur ?? 1) })), col = new THREE.Color(); let em = 0;
  const field = (x, y, z, paint, solid) => {
    let d = 1e3; if (paint) { em = 0; col.copy(L[0].rgb); }
    for (const s of L) { const k = s.k ?? K; if (s.dye) { if (paint) { const e = dist(s, x, y, z), g = s.soft ? Math.min(1, Math.max(0, -e / s.soft)) : e < 0 ? 1 : 0; if (g) { col.lerp(s.rgb, g); if (s.e || s.fur !== undefined) em = lerp(em, s.em, g); } } continue; } if (s.cut && solid) continue; if (!paint && !s.m && !s.cut && Math.hypot(x - s.p[0], y - s.p[1], z - s.p[2]) - s.R * 1.05 > d + k) continue; const e = dist(s, x, y, z);
      if (s.cut) { const h = Math.max(k - Math.abs(-e - d), 0) / k; const was = d; d = Math.max(d, -e) + h * h * k * 0.25; if (paint && -e > was) { col.copy(s.rgb); em = s.em; } continue; }
      const h = Math.min(1, Math.max(0, 0.5 + (0.5 * (d - e)) / k)); d = lerp(d, e, h) - k * h * (1 - h); if (paint) { const g = s.soft ? h * h * (3 - 2 * h) : h > 0.5 ? 1 : 0; col.lerp(s.rgb, g); em = lerp(em, s.em, g); } }
    return rough ? d + (noise3(x * freq, y * freq, z * freq) - 0.5) * rough : d;
  };
  return { L, field, col, glow: () => em };
}
// Where the front of a shape lies: face(shapes)(x, y) is the point on it, out: how far to stand off. line() lays a cord on it, for mouths, seams and piping.
export function face(shapes, k = 0.07, back = false) { const { field } = melt(shapes, k), s = back ? -1 : 1; return (x, y, out = 0) => { let z = 4; for (let i = 0; i < 90; i++) { const d = field(x, y, z * s); if (d < 0.0006) break; z -= Math.max(0.001, d * 0.9); if (z < -4) break; } return [x, y, (z + out) * s]; }; }
export const line = (f, pts, r, c, o = {}) => tube(pts.map(([x, y]) => f(x, y, o.out ?? 0)), r, c, { n: 7, ...o });
// Naive surface nets over the melted field, then three things that make it look moulded: every point is pulled onto the true surface,
// creases are darkened, and where two colours meet the triangles are cut along the seam, so the border is a clean line at any size.
// cell = size of the grid in metres. coat(x, y, z, ny, colour) paints a pattern on top. A shape with soft: 1 fades into its neighbours.
// fur: how long the pile grows on that shape when the toy is plush (1 by default, 0 bald). It is kept in em as a negative number.
// dye: 1 only colours what lies inside it and adds no shape; with soft: 0.05 it is airbrushed (cheeks).
export function sculpt(shapes, cell = 0.05, { k: K = 0.07, rough = 0, freq = 6, coat, ao: AO = 0.6 } = {}) {
  const { L, field, col, glow } = melt(shapes, K, rough, freq), lo = [9, 9, 9], hi = [-9, -9, -9];
  for (const s of L) if (!s.cut && !s.dye) for (let i = 0; i < 3; i++) { const v = s.p[i]; lo[i] = Math.min(lo[i], (i === 0 && s.m ? -Math.abs(v) : v) - s.R); hi[i] = Math.max(hi[i], (i === 0 && s.m ? Math.abs(v) : v) + s.R); }
  const pad = cell * 2 + rough, N = lo.map((v, i) => Math.ceil((hi[i] - v + pad * 2) / cell) + 1), [nx, ny, nz] = N, O = lo.map((v) => v - pad);
  let em = 0; const paint = (x, y, z, n) => { field(x, y, z, true); em = glow(); coat?.(x, y, z, n, col); };
  const F = new Float32Array(nx * ny * nz).fill(1), id = (i, j, k) => i + nx * (j + ny * k), Q = 4, far = cell * Q * 0.87 * 1.35 + rough + K * 0.5; // whole blocks of empty air are skipped
  for (let c = 0; c < nz; c += Q) for (let b = 0; b < ny; b += Q) for (let a = 0; a < nx; a += Q) { const m = (Q - 1) / 2; if (field(O[0] + (a + m) * cell, O[1] + (b + m) * cell, O[2] + (c + m) * cell, false, true) > far) continue;
    for (let k = c; k < Math.min(c + Q, nz); k++) for (let j = b; j < Math.min(b + Q, ny); j++) for (let i = a; i < Math.min(a + Q, nx); i++) F[id(i, j, k)] = field(O[0] + i * cell, O[1] + j * cell, O[2] + k * cell); }
  const at = new Int32Array(F.length).fill(-1), P = [], tri = [], corner = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => [c & 1, (c >> 1) & 1, c >> 2]), edges = [], step = corner.map(([a, b, c]) => a + nx * (b + ny * c)), v = new Float32Array(8); for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) edges.push([a, a | b]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const o = id(i, j, k); let m = 0; for (let n = 0; n < 8; n++) if ((v[n] = F[o + step[n]]) < 0) m |= 1 << n; if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of edges) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]), A = corner[a], Q = corner[b]; x += lerp(A[0], Q[0], t); y += lerp(A[1], Q[1], t); z += lerp(A[2], Q[2], t); n++; } at[o] = P.length / 3; P.push(O[0] + (i + x / n) * cell, O[1] + (j + y / n) * cell, O[2] + (k + z / n) * cell); }
  const S = [1, nx, nx * ny]; for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const o = id(i, j, k), a = F[o] < 0; for (let ax = 0; ax < 3; ax++) if (F[o + S[ax]] < 0 !== a) { const u = S[(ax + 1) % 3], w = S[(ax + 2) % 3], q = [at[o], at[o - u], at[o - u - w], at[o - w]]; if (!a) q.reverse(); tri.push(q[0], q[1], q[2], q[0], q[2], q[3]); } }
  const M = [], W = [], G = [], D = [], h = cell * 0.5, a1 = cell * 1.6, a2 = cell * 4.5; let n = P.length / 3;
  for (let i = 0; i < n; i++) { let x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; let a = field(x + h, y, z) - field(x - h, y, z), b = field(x, y + h, z) - field(x, y - h, z), c = field(x, y, z + h) - field(x, y, z - h), l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l;
    const q = Math.max(-0.6 * cell, Math.min(0.6 * cell, (field(x, y, z) * 2 * h) / l)); P[i * 3] = x -= a * q; P[i * 3 + 1] = y -= b * q; P[i * 3 + 2] = z -= c * q; M.push(a, b, c);
    D.push(AO ? 1 - AO * Math.min(1, Math.max(0, 1 - field(x + a * a1, y + b * a1, z + c * a1) / a1) * 0.45 + Math.max(0, 1 - field(x + a * a2, y + b * a2, z + c * a2) / a2) * 0.75) : 1); paint(x, y, z, b); W.push(col.r, col.g, col.b); G.push(em); }
  const far2 = (a, b) => (Math.abs(Math.sqrt(W[a * 3]) - Math.sqrt(W[b * 3])) + Math.abs(Math.sqrt(W[a * 3 + 1]) - Math.sqrt(W[b * 3 + 1])) + Math.abs(Math.sqrt(W[a * 3 + 2]) - Math.sqrt(W[b * 3 + 2]))) > 0.4 || G[a] !== G[b], idx = [], cuts = new Map();
  const add = (p, m, like, d) => { P.push(...p); M.push(...m); W.push(W[like * 3], W[like * 3 + 1], W[like * 3 + 2]); G.push(G[like]); D.push(d); return n++; };
  const seam = (a, b) => { const A = Math.min(a, b), B = Math.max(a, b), key = A * 4194304 + B; let c = cuts.get(key); if (!c) { let u = 0, w = 1; const L3 = (H, t) => [0, 1, 2].map((q) => lerp(H[A * 3 + q], H[B * 3 + q], t)), like = (i) => Math.abs(col.r - W[i * 3]) + Math.abs(col.g - W[i * 3 + 1]) + Math.abs(col.b - W[i * 3 + 2]) + Math.abs(em - G[i]); for (let i = 0; i < 6; i++) { const t = (u + w) / 2, p = L3(P, t); paint(p[0], p[1], p[2], lerp(M[A * 3 + 1], M[B * 3 + 1], t)); if (like(A) <= like(B)) u = t; else w = t; }
    const t = Math.min(0.96, Math.max(0.04, (u + w) / 2)), p = L3(P, t), m = L3(M, t), l = Math.hypot(...m) || 1; m.forEach((_, q) => (m[q] /= l)); const d = lerp(D[A], D[B], t); cuts.set(key, (c = [add(p, m, A, d), add(p, m, B, d)])); } return a < b ? c : [c[1], c[0]]; };
  for (let i = 0; i < tri.length; i += 3) { let [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]], e = [far2(a, b), far2(b, c), far2(c, a)]; const m = e[0] + e[1] + e[2]; if (!m) { idx.push(a, b, c); continue; }
    if (m === 3) { const p = [0, 1, 2].map((q) => (P[a * 3 + q] + P[b * 3 + q] + P[c * 3 + q]) / 3), r = [0, 1, 2].map((q) => (M[a * 3 + q] + M[b * 3 + q] + M[c * 3 + q]) / 3), d = (D[a] + D[b] + D[c]) / 3, ab = seam(a, b), bc = seam(b, c), ca = seam(c, a), x = add(p, r, a, d), y = add(p, r, b, d), z = add(p, r, c, d); idx.push(a, ab[0], x, a, x, ca[1], b, bc[0], y, b, y, ab[1], c, ca[0], z, c, z, bc[1]); continue; }
    while (!(m === 1 ? e[0] : !e[1])) { [a, b, c] = [b, c, a]; e = [e[1], e[2], e[0]]; } // one seam: along a-b. two: a stands alone
    const ab = seam(a, b); if (m === 1) idx.push(a, ab[0], c, ab[1], b, c); else { const ac = seam(a, c); idx.push(a, ab[0], ac[0], ab[1], b, c, ab[1], c, ac[1]); } }
  for (let i = 0; i < n; i++) { const d = D[i], q = 1 + (1 - d) * 0.5; for (let j = 0; j < 3; j++) W[i * 3 + j] = Math.pow(W[i * 3 + j], q) * d; } // a crease is darker and richer, not greyer
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(M, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(W, 3)); g.setAttribute('em', new THREE.Float32BufferAttribute(G, 1)); g.setIndex(idx); return g;
}
// Give an ordinary three.js shape the same attributes, so it can be merged and wear the same material.
export function clay(geo, color, { t, r, s, e = 0 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.deleteAttribute('uv'); if (s) g.scale(...[].concat(s, s, s).slice(0, 3)); if (r) { g.rotateX(r[0]); g.rotateY(r[1]); g.rotateZ(r[2]); } if (t) g.translate(...t);
  const n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('em', new THREE.BufferAttribute(new Float32Array(n).fill(e), 1)); return g;
}

// Everything round and hard: a profile [radius, height] from bottom to top, spun around y, each corner rounded by f.
const flat = (pos, nor) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return g; };
export const sides = (r) => Math.round(Math.min(44, 9 + 38 * Math.sqrt(r)));
export function turned(pts, color, { f = 0.02, n, fine = 2, ...o } = {}) {
  const q = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-5), ring = [], out = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y); return [y / l, -x / l]; };
  q.forEach((p, i) => { const a = q[i - 1], b = q[i + 1]; if (!a || !b) { ring.push([...p, ...out(a ?? p, b ?? p)]); return; } const u = out(a, p), v = out(p, b), turn = u[0] * v[1] - u[1] * v[0], half = Math.acos(Math.min(1, Math.max(-1, u[0] * v[0] + u[1] * v[1]))) / 2; if (half < 0.02) { ring.push([...p, ...u]); return; }
    const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), t = Math.min(f * Math.tan(half), la * (q[i - 2] ? 0.48 : 0.96), lb * (q[i + 2] ? 0.48 : 0.96)), r = t / Math.tan(half), w = turn > 0 ? 1 : -1, cx = p[0] - (u[0] * r) * w - ((p[0] - a[0]) / la) * t, cy = p[1] - (u[1] * r) * w - ((p[1] - a[1]) / la) * t, k = Math.max(1, Math.ceil((fine * half * 2) / 1.2));
    for (let j = 0; j <= k; j++) { const s = j / k, A = Math.sin((1 - s) * half * 2), B2 = Math.sin(s * half * 2), l = Math.sin(half * 2) || 1; let nx = half > 1.55 ? u[0] : (u[0] * A + v[0] * B2) / l, ny = half > 1.55 ? u[1] : (u[1] * A + v[1] * B2) / l; ring.push([cx + nx * r * w, cy + ny * r * w, nx, ny]); } });
  const m = n ?? sides(Math.max(...q.map((p) => p[0]))), P = [], N = []; for (let i = 1; i < ring.length; i++) { const [r0, y0, a0, b0] = ring[i - 1], [r1, y1, a1, b1] = ring[i]; if (Math.hypot(r1 - r0, y1 - y0) < 1e-6) continue; for (let j = 0; j < m; j++) { const s = (j / m) * 6.283185, t = ((j + 1) / m) * 6.283185, S = [Math.sin(s), Math.cos(s)], T = [Math.sin(t), Math.cos(t)], V = [[S, r0, y0, a0, b0], [T, r0, y0, a0, b0], [T, r1, y1, a1, b1], [S, r1, y1, a1, b1]]; for (const z of r0 < 1e-6 ? [[0, 2, 3]] : r1 < 1e-6 ? [[0, 1, 2]] : [[0, 1, 2], [0, 2, 3]]) for (const c of z) { const [d, r, y, a, b] = V[c]; P.push(d[0] * r, y, d[1] * r); N.push(d[0] * a, b, d[1] * a); } } }
  return clay(flat(P, N), color, o);
}
// A round tube along a smooth line through pts; r: one radius for each point. Both ends are closed and round. Horns, tails, cords, eyebrows.
export function tube(pts, r, color, { n, m, ...o } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), R = [].concat(r), big = Math.max(...R), rad = (t) => { const x = t * (R.length - 1), i = Math.min(R.length - 2, Math.floor(x)); return R.length < 2 ? R[0] : lerp(R[i], R[i + 1], x - i); }, len = c.getLength(), M = m ?? Math.min(40, Math.max(4, Math.round(len / (big * 0.55 + 0.012)))), k = n ?? Math.max(7, Math.round(sides(big) * 0.8)), F = c.computeFrenetFrames(M, false), rings = [];
  const cap = (t, i, s) => { const p = c.getPointAt(t), q = rad(t); for (const a of s < 0 ? [1.5, 1.1, 0.6] : [0.6, 1.1, 1.5]) rings.push({ p: p.clone().addScaledVector(F.tangents[i], s * q * Math.sin(a)), r: q * Math.cos(a), i, e: s * Math.sin(a), c: Math.cos(a) }); };
  cap(0, 0, -1); for (let i = 0; i <= M; i++) { const t = i / M, d = (rad(Math.min(1, t + 0.02)) - rad(Math.max(0, t - 0.02))) / (0.04 * len); rings.push({ p: c.getPointAt(t), r: rad(t), i, e: -d, c: 1 }); } cap(1, M, 1);
  const P = [], N = [], V = rings.map(({ p, r: q, i, e, c: w }) => Array.from({ length: k }, (_, j) => { const a = (j / k) * 6.283185, v = F.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); return [p.clone().addScaledVector(v, q), v.multiplyScalar(w).addScaledVector(F.tangents[i], e).normalize()]; }));
  for (let i = 1; i < V.length; i++) for (let j = 0; j < k; j++) { const z = (j + 1) % k; for (const [a, b] of [[i - 1, j], [i - 1, z], [i, z], [i - 1, j], [i, z], [i, j]]) { P.push(...V[a][b][0]); N.push(...V[a][b][1]); } } for (const [i, s] of [[0, 1], [V.length - 1, 0]]) for (let j = 2; j < k; j++) for (const b of s ? [0, j, j - 1] : [0, j - 1, j]) { P.push(...V[i][b][0]); N.push(...V[i][b][1]); }
  return clay(flat(P, N), color, o);
}

/* ---------- plastic, plush and paper ---------- */
export const NOISE = `
  float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float n3(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export const clock = { value: 0 }, pile = { value: 14 }; // pile: how many layers of fur are drawn, fewer on slow machines
// Fur is the skin drawn many times, each layer a little further out, with only the strands left of it. This is that skin: the furry part of a shape, with about a third of its triangles.
const pelts = new WeakMap();
export function pelt(g) {
  let out = pelts.get(g); if (out !== undefined) return out; const A = g.attributes, I = g.index, n = I ? I.count : A.position.count, ix = (i) => (I ? I.getX(i) : i), use = []; for (let i = 0; i < n; i += 3) { const t = [ix(i), ix(i + 1), ix(i + 2)]; if (t.every((j) => A.em.getX(j) < -0.02)) use.push(t); }
  if (!use.length) { pelts.set(g, null); return null; } const P = A.position, N = A.normal, K = A.color; let len = 0; for (const [a, b] of use) len += Math.hypot(P.getX(a) - P.getX(b), P.getY(a) - P.getY(b), P.getZ(a) - P.getZ(b)); const cell = (len / use.length) * 1.7, ids = new Map(), sum = [], idx = [];
  const at = (i) => { const k = [P.getX(i) / cell, P.getY(i) / cell, P.getZ(i) / cell, N.getX(i), N.getY(i), N.getZ(i)].map(Math.round).join(); let j = ids.get(k); if (j === undefined) { ids.set(k, (j = sum.length)); sum.push(new Float32Array(11)); } const q = sum[j]; [P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), K.getX(i), K.getY(i), K.getZ(i), A.em.getX(i), 1].forEach((v, m) => (q[m] += v)); return j; };
  for (const t of use) { const [a, b, c] = t.map(at); if (a !== b && b !== c && c !== a) idx.push(a, b, c); }
  out = new THREE.InstancedBufferGeometry(); const put = (name, from, size) => out.setAttribute(name, new THREE.Float32BufferAttribute(sum.flatMap((q) => Array.from(q.subarray(from, from + size), (v) => v / q[10])), size)); put('position', 0, 3); put('normal', 3, 3); put('color', 6, 3); put('em', 9, 1); out.setIndex(idx); pelts.set(g, out); return out;
}
// Trim the pile round everything hard that sits on it (eyes, mouth, buttons), so that nothing is buried. list: meshes that belong to the same joint.
export function groom(f, list, R = 0.075) {
  const g = f.geometry, H = new Map(), v = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4().copy(f.matrixWorld).invert(), key = (a, b, c) => (a + 200) * 160000 + (b + 200) * 400 + c + 200, cell = (n) => Math.floor(n / R); if (g.userData.neat) return; g.userData.neat = true;
  for (const o of list) { const P = o.geometry.attributes.position, E = o.geometry.attributes.em, own = o === f.parent; M.multiplyMatrices(I, o.matrixWorld); for (let i = 0; i < P.count; i++) { if (own && E.getX(i) < 0) continue; v.fromBufferAttribute(P, i).applyMatrix4(M); const k = key(cell(v.x), cell(v.y), cell(v.z)); (H.get(k) ?? H.set(k, []).get(k)).push(v.x, v.y, v.z); } } if (!H.size) return;
  const P = g.attributes.position, E = g.attributes.em; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = cell(x), b = cell(y), c = cell(z); let d = R * R; for (let u = -1; u < 2; u++) for (let w = -1; w < 2; w++) for (let q = -1; q < 2; q++) { const l = H.get(key(a + u, b + w, c + q)); if (l) for (let j = 0; j < l.length; j += 3) d = Math.min(d, (l[j] - x) ** 2 + (l[j + 1] - y) ** 2 + (l[j + 2] - z) ** 2); } const k = Math.sqrt(d) / R; E.setX(i, E.getX(i) * Math.max(0.08, k * k)); }
}
export function fur(mesh, mat) { const g = pelt(mesh.geometry); if (!g) return null; const f = new THREE.Mesh(g, mat); f.receiveShadow = true; f.onBeforeRender = () => { g.instanceCount = pile.value; }; mesh.add(f); return f; }
// One material for every toy. em: 0..1 glows, 2 blinks red's turn, 3 blinks blue's turn (sirens).
// body: can flash, crack, freeze, dissolve and be cut in two. plush: soft nap instead of shiny plastic.
export function toy({ gloss = 0.3, plush = false, body = false, side = THREE.FrontSide, glow = '#fff2c0', jelly = false, detail = '', head = '', fluff = 0, share } = {}) { // fluff: this is the fur itself, so many metres long
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: plush ? 1 : jelly ? 0.16 : gloss, side, envMapIntensity: plush ? 0.55 : jelly ? 1.25 : 1, alphaToCoverage: !!fluff });
  const U = (m.userData.U = share ?? { uT: clock, uGlow: { value: new THREE.Color(glow) }, uHit: { value: 0 }, uHurt: { value: 0 }, uCut: { value: new THREE.Vector4(0, 1, 0, 0) }, uSide: { value: 0 }, uDis: { value: 0 }, uFrost: { value: 0 }, uInv: { value: new THREE.Matrix4() }, uPull: { value: new THREE.Vector3(0, -1, 0) } });
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, U, { uPile: pile, uFluff: { value: fluff } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float em; uniform mat4 uInv; varying float vE; varying vec3 vP, vNo, vR; uniform float uPile, uFluff; uniform vec3 uPull; varying float vH;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${fluff ? 'vH=1.-float(gl_InstanceID)/uPile; vec3 fn=normalize(normal), pl=(vec4(uPull,0.)*modelMatrix).xyz/length(modelMatrix[0].xyz); transformed+=(fn*vH+(pl-fn*dot(pl,fn))*vH*vH*.6)*uFluff*-em;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\nvE=em; vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nwq=modelMatrix*wq; vP=${body ? 'position' : 'wq.xyz'}; vNo=${body ? 'normal' : 'inverseTransformDirection(transformedNormal,viewMatrix)'}; vR=(uInv*wq).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uT,uHit,uHurt,uSide,uDis,uFrost; uniform vec3 uGlow; uniform vec4 uCut; uniform float uPile,uFluff; varying float vE,vH; varying vec3 vP,vNo,vR; ${NOISE}\n${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${fluff ? `vec3 bn=normalize(vNo), bd=vec3(n3(vP*8.),n3(vP*8.+7.3),n3(vP*8.+15.1))-.5, sq=vP*62.+bd*vH*vH*5., ci=floor(sq), cf=sq-ci-.5; cf-=bn*dot(cf,bn); float sr=h3(ci), sl=(.5+.5*sr)*(.5+.85*n3(vP*15.)), px=length(fwidth(sq)), tp=max(0.,1.-vH/sl), cv=smoothstep(-px*.5,px*.5,.74*sqrt(tp)-length(cf)); cv=mix(cv,min(1.,tp*1.5),smoothstep(.8,2.,px)); if(cv<.1) discard; diffuseColor.a=cv; diffuseColor.rgb*=mix(.6,1.16,vH)*(.88+.24*sr);` : plush ? 'if(vE<-.02&&uPile>0.) diffuseColor.rgb*=.66;' : ''}${body ? 'float cs=1.; if(uSide!=0.){ cs=(dot(vR,uCut.xyz)-uCut.w)*uSide; if(cs<0.) discard; } float dz=n3(vR*5.)*.7+n3(vR*15.)*.3; if(uDis>0.&&dz<uDis) discard;' : ''}${detail}
        ${body ? 'float ck=smoothstep(.05*uHurt,.0,abs(n3(vR*3.2)-.5)+.014); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.12,.2),ck*step(.01,uHurt)*.8); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.9,1.)*(.75+.4*n3(vR*8.)),uFrost*.75);' : ''}
        ${plush && !fluff ? 'vec3 fq=vP*vec3(150.,54.,150.); float nap=smoothstep(2.6,.7,length(fwidth(fq))), fz=n3(fq); diffuseColor.rgb*=mix(1.,.84+.3*fz,nap)*(.97+.06*n3(vP*7.));' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${fluff ? 'normal=normalize(normal+mat3(viewMatrix)*bd*.55);' : plush ? 'normal=normalize(normal+(vec3(n3(fq+vec3(.5,0.,0.)),n3(fq+vec3(0.,.5,0.)),n3(fq+vec3(0.,0.,.5)))-fz)*.5*nap);' : ''}`)
      .replace('#include <emissivemap_fragment>', 'float gl=vE>1.5?(step(0.,sin(uT*8.+(vE>2.5?3.1416:0.)))*2.6+.15):max(vE,0.)*1.5; totalEmissiveRadiance+=diffuseColor.rgb*gl;')
      .replace('#include <opaque_fragment>', `${plush ? 'float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),2.2); outgoingLight+=rim*mix(diffuseColor.rgb,vec3(1.,.97,.93),.22)*.62+diffuseColor.rgb*.05;' : jelly ? 'float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),1.4); outgoingLight=outgoingLight*.86+diffuseColor.rgb*(.1+.5*rim)+rim*rim*.12;' : 'float rim=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.); outgoingLight+=rim*diffuseColor.rgb*.3;'}
        ${body ? `if(uSide!=0.&&!gl_FrontFacing) outgoingLight=mix(diffuseColor.rgb,vec3(1.,.97,.9),.78)*(.75+.35*n3(vR*12.)); if(uSide!=0.) outgoingLight=mix(outgoingLight,vec3(1.8,1.7,1.4),smoothstep(.03,0.,cs)); if(uDis>0.) outgoingLight=mix(outgoingLight,uGlow*2.,smoothstep(.08,.03,dz-uDis)); outgoingLight=mix(outgoingLight,vec3(1.7,1.65,1.5),uHit);` : ''}
        #include <opaque_fragment>`); };
  m.customProgramCacheKey = () => `toy${body}${plush}${jelly}${!!fluff}${detail.length}${head.length}`; return m;
}
