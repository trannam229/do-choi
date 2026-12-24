// Combat moves read from a tracked body. No DOM: runs in Node for tests.
// Everything is measured from the middle of the shoulders, in shoulder widths: x right on screen, y up, z towards the camera.
import { clamp } from './pose.js';

// Calibration knobs. Real arms, rooms and webcams differ: tune here.
export const TUNE = {
  window: 0.26, gap: 0.16, rest: 2.4,                                     // seconds, seconds, shoulder widths per second
  slashSpeed: 3.6, slashLen: 0.85, thrustReach: 0.65, thrustRatio: 1.15, slamDrop: 0.8,
  punchSpeed: 3.4, straight: 0.6, hook: 0.7, upper: 0.65, punchGap: 0.12, // reach of each punch, in shoulder widths
  guardIn: 0.75, guardLow: -0.3, guardHigh: 1.2, dodge: 0.24,
  cupGap: 0.5, cupTime: 0.55, cupPush: 0.5,                               // both palms together, then pushed out
  clapFrom: 0.9, clapTo: 0.42, clapTime: 0.22, hop: 0.24, hopSpeed: 1.4, sketch: 0.44, // hands apart, together, seconds; jump height and speed; how alike a drawing must be
  sealOn: 0.6, sealOff: 0.45, sealTime: 0.7, throwSpeed: 5,
};
const RAD = Math.PI / 180, DEG = 1 / RAD;

/* ---------- hand seals ---------- */
// Arm angles in degrees, measured outward from hanging: 0 down, 90 sideways, 180 up. [upper arm, forearm], left then right of the screen.
const P = (l, r) => ({ L: { a: -l[0] * RAD, b: -l[1] * RAD }, R: { a: r[0] * RAD, b: r[1] * RAD } });
export const POSES = { cactus: P([90, 176], [90, 176]), roof: P([132, 218], [132, 218]), wide: P([90, 90], [90, 90]), sky: P([52, -48], [168, 176]), up: P([168, 176], [168, 176]), plug: P([90, 4], [90, 4]), hero: P([135, 135], [48, 48]), hips: P([52, -48], [52, -48]) };
export function match(arms, pose) { // full marks within 18 degrees, nothing past 63
  let sum = 0; for (const k of ['L', 'R']) for (const j of ['a', 'b']) sum += clamp(1 - (angDiff(arms[k][j] * DEG, pose[k][j] * DEG) - 18) / 45, 0, 1); return sum / 4;
}
export const angDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
// 0 = right, 90 = up. Names the closest of the four main directions.
export const axis = (deg) => ['R', 'U', 'L', 'D'][Math.round((((deg % 360) + 360) % 360) / 90) % 4];
// 1 when the blade follows the mark, 0 from 60 degrees off. A mark can be cut from either end.
export const aim = (deg, mark) => clamp(1 - (Math.min(angDiff(deg, mark), angDiff(deg, mark + 180)) - 8) / 52, 0, 1);

/* ---------- blows ---------- */
class Hand { constructor() { this.reset(); } reset() { this.hist = []; this.lock = false; this.last = -9; this.cut = null; this.speed = 0; this.p = null; this.e = null; this.v = { x: 0, y: 0, z: 0 }; this.at = 0; } }

export class Moves {
  constructor() { this.lefty = false; this.easy = false; this.style = 'sword'; this.A = new Hand(); this.B = new Hand(); this.reset(); } // A: sword or rear hand, B: shield or lead hand
  reset() { this.A.reset(); this.B.reset(); this.out = []; this.guard = false; this.guardAt = -9; this.dodge = 0; this.dodgeAt = -9; this.duck = false; this.duckAt = -9; this.sip = 0; this.cup = 0; this.cupAt = -9; this.cupZ = 0; this.t = -9; this.ears = this.fold = false; this.earsAt = this.foldAt = -9; this.gapHist = []; this.clapAt = -9; this.hopAt = -9; }
  get main() { return this.A.p ?? { x: 0.6, y: -0.8, z: 0 }; }
  get off() { return this.B.p ?? { x: -0.6, y: -0.8, z: 0 }; }
  // Where a hand is by now: the picture is a little old when it arrives, so a moving hand is carried on along its way. A resting hand is left alone.
  ahead(h, t) { const k = clamp((h.speed - 0.8) / 2, 0, 1) * clamp(t - h.at + 0.02, 0, 0.09), p = h.p; return { x: p.x + h.v.x * k, y: p.y + h.v.y * k, z: p.z + h.v.z * k * 0.5 }; }
  get speed() { return Math.max(this.A.speed, this.B.speed); }
  take() { const o = this.out; this.out = []; return o; }

  feed(body, t) {
    if (!body.present || !body.lm) { this.guard = this.ears = this.fold = false; this.dodge = 0; this.duck = false; this.A.hist = []; this.B.hist = []; return; }
    const p = body.lm, W = body.base?.w || 0.2, cx = (p[11].x + p[12].x) / 2, cy = (p[11].y + p[12].y) / 2, cz = (p[11].z + p[12].z) / 2;
    const rel = (i) => ({ x: (p[i].x - cx) / W, y: (cy - p[i].y) / W, z: (cz - p[i].z) / W, v: p[i].v });
    const dt = clamp(t - this.t, 1 / 120, 0.3); if (t - this.t > 0.3) { this.A.hist = []; this.B.hist = []; } this.t = t;
    const left = [15, 13], right = [16, 14], [a, b] = this.lefty ? [left, right] : [right, left];
    for (const [h, [w, e]] of [[this.A, a], [this.B, b]]) { const q = h.p; h.p = rel(w); h.e = rel(e); h.speed = q ? Math.hypot(h.p.x - q.x, h.p.y - q.y) / dt : 0; h.speedZ = q ? (h.p.z - q.z) / dt : 0; for (const k in h.v) h.v[k] = q && dt < 0.3 ? h.v[k] * 0.35 + ((h.p[k] - q[k]) / dt) * 0.65 : 0; h.at = t; }

    // body: lean or step to dodge, squat to duck
    const side = body.steer < -TUNE.dodge ? -1 : body.steer > TUNE.dodge ? 1 : 0; if (side && side !== this.dodge) this.dodgeAt = t; this.dodge = side;
    if (body.duck && !this.duck) this.duckAt = t; this.duck = body.duck;

    const A = this.A, B = this.B, inFront = (h, wide) => h.p.v > 0.2 && Math.abs(h.p.x) < wide && h.p.y > TUNE.guardLow && h.p.y < TUNE.guardHigh && h.p.y > h.e.y + 0.15 && h.speed < 9;
    // sword: shield hand in front of the chest or face. fists: both hands up by the chin
    const g = this.style === 'fist' ? inFront(A, 0.95) && inFront(B, 0.95) && A.p.y > -0.1 && B.p.y > -0.1 && !A.lock && !B.lock : inFront(B, TUNE.guardIn);
    if (g && !this.guard) this.guardAt = t; this.guard = g;
    // both hands over the ears with the elbows out, and arms folded low across the chest: what a scream and a count to three ask for
    const s = this.lefty ? -1 : 1, up = (h, k) => h.p.v > 0.2 && h.p.x * k > 0.12 && h.p.x * k < 0.85 && h.p.y > 0.35 && h.p.y < 1.25 && h.e.x * k > 0.55 && h.e.y > -0.3 && h.speed < 4, low = (h) => h.p.y > -1.15 && h.p.y < -0.05 && Math.abs(h.p.y - h.e.y) < 0.45 && h.p.z < 0.75 && h.speed < 4;
    for (const [k, on] of [['ears', up(A, s) && up(B, -s)], ['fold', low(A) && low(B) && (A.p.x - B.p.x) * s < 0.1]]) { const yes = on && !this.easy; if (yes && !this[k]) this[k + 'At'] = t; this[k] = yes; } // easy: only the big moves count, the rest is not even looked for
    this.sip = !this.easy && Math.hypot(A.p.x, A.p.y - 0.55) < 0.55 && B.p.y < -0.3 && A.speed < 3 ? this.sip + dt : 0; // sword hand to the mouth, other hand low: drink

    // a clap: hands wide apart, then together at chest height, fast. A jump: the shoulders shoot up
    const span = Math.hypot(A.p.x - B.p.x, A.p.y - B.p.y); this.gapHist.push([t, span, A.p.x, B.p.x]); while (t - this.gapHist[0][0] > TUNE.clapTime) this.gapHist.shift();
    if (!this.easy && span < TUNE.clapTo && t - this.clapAt > 0.7 && Math.min(A.p.y, B.p.y) > -0.25 && Math.max(A.p.y, B.p.y) < 1.1 && this.gapHist.some(([, g, a, b]) => g > TUNE.clapFrom && Math.abs(A.p.x - a) > 0.25 && Math.abs(B.p.x - b) > 0.25)) { this.clapAt = t; this.out.push({ type: 'clap' }); for (const h of [A, B]) { h.lock = true; h.last = t; h.cut = null; h.hist = []; } }
    if (body.base && (cy - body.base.y) / W < -TUNE.hop && body.vy < -TUNE.hopSpeed && t - this.hopAt > 0.8) { this.hopAt = t; if (!this.easy) this.out.push({ type: 'stomp' }); }

    // both palms together at the belly charges the bubble cannon; pushing them out fires it
    const mz = (A.p.z + B.p.z) / 2, my = (A.p.y + B.p.y) / 2, together = Math.hypot(A.p.x - B.p.x, A.p.y - B.p.y);
    if (!this.easy && !this.fold && together < TUNE.cupGap && my > -0.95 && my < 0.2 && Math.max(A.speed, B.speed) < 3.5 && !(this.cup >= TUNE.cupTime && mz - this.cupZ > TUNE.cupPush * 0.5)) { this.cup += dt; this.cupAt = t; this.cupZ = this.cup < 0.2 ? mz : Math.min(this.cupZ + dt * 0.1, mz); }
    else if (this.cup >= TUNE.cupTime && t - this.cupAt < 0.45) { if (mz - this.cupZ > TUNE.cupPush && together < 1.1) { this.out.push({ type: 'beam', charge: clamp((this.cup - 0.2) / 1.6, 0.3, 1) }); this.cup = 0; for (const h of [A, B]) { h.lock = true; h.last = t; h.cut = null; h.hist = []; } } }
    else this.cup = 0;
    if (this.cup > 0.3) { for (const h of [A, B]) h.hist = [{ t, p: h.p, e: h.e }]; return; }

    for (const h of [A, B]) if (h.p.v > 0.35) h.hist.push({ t, p: h.p, e: h.e }); else h.hist = [{ t, p: h.p, e: h.e }]; // a hand the camera cannot see is a guess: no blow comes from it
    if (this.style === 'fist') { this.punch(A, B, 'rear', this.lefty ? -1 : 1, t); this.punch(B, A, 'lead', this.lefty ? 1 : -1, t); } else this.blade(A, B, t);
    for (const h of [A, B]) while (h.hist.length > 2 && t - h.hist[0].t > TUNE.window) h.hist.shift();
  }
  // Has the hand come to rest or turned round since the last blow? Until then it cannot strike again.
  freed(h, t, gap) {
    if (h.lock) { const q = h.hist.at(-2)?.p, dx = q ? h.p.x - q.x : 0, dy = q ? h.p.y - q.y : 0, turned = h.cut !== null && Math.hypot(dx, dy) > 0.12 && angDiff(Math.atan2(dy, dx) * DEG, h.cut) > 100;
      if ((h.speed < TUNE.rest && h.speedZ < 2) || turned) { h.lock = false; h.hist = h.hist.slice(turned ? -2 : -1); } }
    return !h.lock && t - h.last >= gap;
  }
  // The longest clean stroke in the last quarter second that ends now
  stroke(h, o, t) {
    let best = null; for (let i = 0; i < h.hist.length; i++) { const s = h.hist[i], f = s.p, k = o.hist.find((q) => q.t === s.t)?.p ?? o.p, c = { dx: h.p.x - f.x, dy: h.p.y - f.y, dz: h.p.z - f.z, ox: o.p.x - k.x, oy: o.p.y - k.y, dt: t - s.t, from: f, elbow: s.e }; c.len = Math.hypot(c.dx, c.dy); if (c.dt > 0 && (!best || c.len + Math.max(0, c.dz) > best.len + Math.max(0, best.dz))) best = c; }
    return best;
  }
  blade(h, o, t) {
    if (!this.freed(h, t, TUNE.gap)) return; const s = this.stroke(h, o, t); if (!s) return;
    if (s.dy < -TUNE.slamDrop && s.oy < -TUNE.slamDrop && s.from.y > 0.55) return this.emit(h, { type: 'slam', speed: s.len / s.dt, q: clamp((s.from.y - 0.4) / 0.9, 0.3, 1) }, 270, t);
    if (s.dz > TUNE.thrustReach && s.dz > s.len * TUNE.thrustRatio) return this.emit(h, { type: 'thrust', speed: s.dz / s.dt, q: clamp(1.15 - s.len / s.dz, 0.3, 1) }, null, t);
    const paired = Math.hypot(s.ox, s.oy) > s.len * 0.6; // both arms travelling: taking a stance, not a cut
    if (!paired && s.len > TUNE.slashLen && s.len / s.dt > TUNE.slashSpeed) this.emit(h, { type: 'slash', deg: Math.atan2(s.dy, s.dx) * DEG, speed: s.len / s.dt, from: s.from, to: h.p }, Math.atan2(s.dy, s.dx) * DEG, t);
  }
  // Punches, each graded like a coach would: form points and the first thing to fix.
  punch(h, o, hand, side, t) {
    if (!this.freed(h, t, TUNE.punchGap)) return; const s = this.stroke(h, o, t); if (!s) return;
    if (Math.hypot(s.ox, s.oy) > Math.max(s.len, s.dz) * 0.7 && s.len > 0.6) return; // both hands moving: a seal or a guard
    const inward = -s.dx * side, w = h.p, e = h.e, chin = clamp((o.p.y + 0.15) / 0.35, 0, 1) * clamp((1.25 - Math.abs(o.p.x)) / 0.35, 0, 1);
    let kind = null, checks;
    if (s.dy > TUNE.upper && s.dy > Math.abs(s.dx) * 1.1 && s.dy > s.dz * 0.8 && w.y > e.y) { kind = 'upper'; checks = [[clamp((0.25 - s.from.y) / 0.45, 0, 1), 'Hạ tay thấp hơn trước khi móc lên'], [clamp(1 - (Math.abs(w.x - e.x) - 0.15) / 0.5, 0, 1), 'Cẳng tay dựng thẳng, khuỷu gập']]; }
    else if (inward > TUNE.hook && inward > Math.abs(s.dy) * 1.2 && inward > s.dz * 0.75) { kind = 'hook'; checks = [[clamp(1 - (Math.abs(w.y - e.y) - 0.18) / 0.5, 0, 1), 'Nâng khuỷu lên ngang nắm đấm'], [clamp(1 - (Math.abs(w.y - 0.3) - 0.35) / 0.6, 0, 1), 'Đấm vòng ở tầm cằm']]; }
    else if (s.dz > TUNE.straight && s.dz > Math.abs(s.dy) && s.dz > s.len * 0.85) { kind = 'straight'; checks = [[clamp(1 - (Math.abs(w.y - 0.25) - 0.25) / 0.5, 0, 1), 'Đấm thẳng ra ở tầm vai'], [clamp(1.3 - s.len / s.dz, 0, 1), 'Tay đi thẳng, đừng vung']]; }
    if (!kind || Math.max(s.len, s.dz) / s.dt < TUNE.punchSpeed) return;
    checks.push([chin, 'Tay kia giữ sát cằm']); const q = checks.reduce((n, [v]) => n + v, 0) / checks.length, worst = checks.reduce((m, c) => (c[0] < m[0] ? c : m));
    this.emit(h, { type: 'punch', kind, hand, side, q, tip: worst[0] < 0.7 ? worst[1] : '', speed: Math.max(s.len, s.dz) / s.dt }, kind === 'straight' ? null : Math.atan2(s.dy, s.dx) * DEG, t);
  }
  emit(h, e, cut, t) { this.out.push(e); h.lock = true; h.last = t; h.cut = cut; h.hist = h.hist.slice(-1); if (e.type === 'slam') this.B.hist = this.B.hist.slice(-1); }
}

// Hand seals: hold a pose to charge, then throw or break the pose to release. Power follows how exact the pose was.
export class Seal {
  constructor() { this.clear(); }
  get quality() { return this.n ? this.sum / this.n : 0; }
  clear() { this.id = this.cand = null; this.charge = this.sum = this.n = this.now = this.wait = 0; }
  // seals: { spellId: poseId }. Returns { id, quality } on release.
  update(body, seals, speed, dt) {
    if (!body.present) { this.clear(); return null; }
    if (!this.id) {
      let top = null, s = TUNE.sealOn; for (const id in seals) { const v = match(body.arms, POSES[seals[id]]); if (v > s) { s = v; top = id; } }
      this.wait = top && top === this.cand ? this.wait + dt : 0; this.cand = top; if (this.wait > 0.12) { this.id = top; this.charge = this.sum = this.n = 0; } return null;
    }
    const pose = POSES[seals[this.id]]; if (!pose) { this.clear(); return null; }
    const v = (this.now = match(body.arms, pose)), full = this.charge >= 1;
    if (v > TUNE.sealOff && !(full && speed > TUNE.throwSpeed)) { this.charge = Math.min(1, this.charge + dt / TUNE.sealTime); if (this.charge > 0.25) { this.sum += v; this.n++; } return null; }
    const r = full ? { id: this.id, quality: this.quality } : null; this.clear(); return r;
  }
}

/* ---------- shapes drawn freely in the air: which one was it? ---------- */
const ring = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const SHAPES = { // closed shapes may start anywhere and run either way
  tri: { closed: true, pts: [[0, 1], [0.95, -0.8], [-0.95, -0.8], [0, 1]] },
  circle: { closed: true, pts: ring(32, (k) => [Math.sin(k * 2 * Math.PI), Math.cos(k * 2 * Math.PI)]) },
  square: { closed: true, pts: [[-1, 1], [1, 1], [1, -1], [-1, -1], [-1, 1]] },
  zig: { flip: true, pts: [[-0.8, 1], [0.8, 1], [-0.8, -1], [0.8, -1]] },
  heart: { closed: true, pts: ring(40, (k) => { const a = k * 2 * Math.PI; return [Math.sin(a) ** 3, (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; }) },
  star: { closed: true, pts: ring(5, (k) => { const a = Math.PI / 2 - k * Math.PI * 4; return [Math.cos(a), Math.sin(a)]; }) },
  spiral: { flip: true, spin: true, pts: ring(48, (k) => { const a = k * Math.PI * 5, r = 0.12 + k * 0.88; return [Math.cos(a) * r, Math.sin(a) * r]; }) },
};
const N = 48;
function even(p) { // the same line as N evenly spaced points
  let len = 0; for (let i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); const step = len / (N - 1), out = [p[0]]; let acc = 0, a = p[0];
  for (let i = 1; i < p.length; ) { const b = p[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (acc + l >= step && l > 0) { const k = (step - acc) / l; a = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; out.push(a); acc = 0; if (out.length === N) break; } else { acc += l; a = b; i++; } } while (out.length < N) out.push(p.at(-1)); return out;
}
function unit(p) { // into a box from -1 to 1; a shape that is only a little long is squared up
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(1e-6, x1 - x0), t = Math.max(1e-6, y1 - y0), m = Math.max(w, t), sx = w / m > 0.45 ? w : m, sy = t / m > 0.45 ? t : m; return p.map(([x, y]) => [((x - (x0 + x1) / 2) / sx) * 2, ((y - (y0 + y1) / 2) / sy) * 2]);
}
const turn = (p, a) => { const c = Math.cos(a), k = Math.sin(a); return p.map(([x, y]) => [x * c - y * k, x * k + y * c]); };
const FORMS = Object.entries(SHAPES).flatMap(([id, q]) => { const out = []; for (const flip of q.flip ? [1, -1] : [1]) for (const back of [false, true]) for (const a of q.spin ? Array.from({ length: 12 }, (_, i) => (i * Math.PI) / 6) : [-0.26, -0.13, 0, 0.13, 0.26]) { const p = unit(even(turn(q.pts.map(([x, y]) => [x * flip, y]), a))); out.push({ id, closed: q.closed, p: back ? p.reverse() : p }); } return out; });
// points: any list of [x, y], y up. Returns { id, score } with score 0..1, or null when it is too short to be a shape.
export function sketch(points, only) { // only: the shapes the player has learned
  if (points.length < 6) return null; const soft = points.map((p, i) => { const a = points[i - 1] ?? p, b = points[i + 1] ?? p; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }), me = unit(even(soft)); let best = { id: null, d: 9 };
  for (const f of FORMS) if (!only || only.includes(f.id)) for (let s = 0; s < (f.closed ? N - 1 : 1); s++) { let d = 0; for (let i = 0; i < N && d < best.d * N; i++) { const q = f.p[f.closed ? (i + s) % (N - 1) : i]; d += Math.hypot(me[i][0] - q[0], me[i][1] - q[1]); } d /= N; if (d < best.d) best = { id: f.id, d }; }
  return { id: best.id, score: clamp(1 - best.d / 0.75, 0, 1) };
}

// A closed shape is finished the moment the line comes back to where it began: nobody has to stop and wait.
export function shut(points) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), size = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)); let len = 0; for (let i = 1; i < points.length; i++) len += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  const [a, b] = [points[0], points.at(-1)]; return size > 0 && len > size * 2.2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < size * 0.2;
}

/* ---------- runes drawn in the air for the ultimate; points run from -1 to 1, y up ---------- */
const arc = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
export const RUNES = {
  sao: { name: 'Ngôi Sao', pts: arc(5, (k) => { const a = Math.PI / 2 + k * Math.PI * 4; return [Math.cos(a) * 0.85, Math.sin(a) * 0.85]; }) },
  set: { name: 'Tia Chớp', pts: [[0.45, 0.9], [-0.5, 0.05], [0.35, 0.05], [-0.4, -0.9]] },
  xoay: { name: 'Kẹo Xoắn', pts: arc(26, (k) => { const a = Math.PI / 2 - k * Math.PI * 3.4, r = 0.9 - k * 0.68; return [Math.cos(a) * r, Math.sin(a) * r]; }) },
  song: { name: 'Đường Lượn', pts: arc(24, (k) => [-0.9 + 1.8 * k, Math.sin(k * Math.PI * 3) * 0.6]) },
};
export class Rune {
  constructor(id, tol = 0.3) {
    this.id = id; this.tol = tol; const P = RUNES[id].pts; this.path = []; // evenly spaced beads
    for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.09)); for (let j = 0; j < n; j++) this.path.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]); }
    this.path.push(P.at(-1)); this.i = 0; this.err = 0; this.n = 0;
  }
  get progress() { return this.i / this.path.length; }
  get done() { return this.i >= this.path.length; }
  get accuracy() { return this.n ? clamp(1.1 - this.err / this.n / (this.tol * 0.8), 0, 1) : 0; }
  move(x, y) { // the hand eats the beads it can reach, in order, and pays for its distance from the line
    for (let k = 0; k < 7 && !this.done; k++) {
      const d = (j) => Math.hypot(this.path[j][0] - x, this.path[j][1] - y); if (d(this.i) > this.tol) return;
      let near = 9; for (let j = Math.max(0, this.i - 3); j < Math.min(this.path.length, this.i + 5); j++) near = Math.min(near, d(j)); this.err += near; this.n++; this.i++;
    }
  }
}
