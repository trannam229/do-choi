// A stick person and a made-up hand, shared by the Node tests and the in-browser camera check.
export const A = 4 / 3, W = 0.2, FPS = 24;
let seed = 7; export const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2;
// joints in shoulder widths from the middle of the shoulders (x right on screen, y up, z to the camera)
export const REST = { l: [-0.65, -1.3, 0], r: [0.65, -1.3, 0], le: [-0.6, -0.7, 0], re: [0.6, -0.7, 0] };
export const FIGHT = { l: [-0.35, 0.3, 0.35], r: [0.35, 0.3, 0.3], le: [-0.55, -0.45, 0.1], re: [0.55, -0.45, 0.1] };
export function person(j, { dx = 0, dy = 0 } = {}, noise = 0.012) {
  const lm = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, z: 0, visibility: 1 })), at = (i, [x, y, z = 0]) => (lm[i] = { x: 1 - (0.5 * A + (x + dx + rnd() * noise) * W) / A, y: 0.42 - (y - dy + rnd() * noise) * W, z: (-z + rnd() * noise * 5) * W / A, visibility: 1 });
  at(0, [0, 0.8, 0.1]); at(11, [-0.5, 0]); at(12, [0.5, 0]); at(13, j.le); at(14, j.re); at(15, j.l); at(16, j.r); return lm;
}
const D = Math.PI / 180, base = [[2, 0.45], [5, 0.16], [9, 0], [13, -0.15], [17, -0.32]];
export const make = (open, { thumb = false, pinch = false, up = false } = {}, rot = 0, size = 1, noise = 0) => { const p = Array(21); p[0] = [0, 0]; const seg = (m, x, y, a, l, fold) => { p[m] = [x, y]; let d = a; for (let i = 1; i < 4; i++) { d += fold ? (i === 1 ? 100 : 70) * D : 0; const q = p[m + i - 1]; p[m + i] = [q[0] + Math.sin(d) * l, q[1] - Math.cos(d) * l]; } };
    base.slice(1).forEach(([m, x], i) => seg(m, x, -0.9 + Math.abs(x) * 0.3, x * 0.5, 0.27, !open[i])); p[1] = [0.25, -0.2]; p[2] = [0.42, -0.42]; if (up) { p[3] = [0.45, -0.95]; p[4] = [0.45, -1.35]; } else if (thumb) { p[3] = [0.68, -0.62]; p[4] = [0.92, -0.8]; } else { p[3] = [0.32, -0.62]; p[4] = [0.08, -0.72]; } if (pinch) { p[6] = [0.42, -1.05]; p[7] = [0.5, -0.95]; p[8] = [0.5, -0.8]; p[3] = [0.5, -0.6]; p[4] = [0.52, -0.76]; }
    const c = Math.cos(rot * D), s = Math.sin(rot * D); return p.map(([x, y]) => ({ x: (c * x - s * y) * size + rnd() * noise, y: (s * x + c * y) * size + rnd() * noise, z: 0 })); };
export const roll = (p, deg) => p.map(({ x, y }) => ({ x: x * Math.cos(deg * D), y, z: x * Math.sin(deg * D) })); // the wrist turned about the forearm
export const HANDS = { palm: [[1, 1, 1, 1]], vee: [[1, 1, 0, 0]], rock: [[1, 0, 0, 1]], point: [[1, 0, 0, 0]], gun: [[1, 0, 0, 0], { thumb: true }], fist: [[0, 0, 0, 0]], thumb: [[0, 0, 0, 0], { up: true }], pinch: [[1, 1, 1, 1], { pinch: true }] };
export const mix = (a, b, k) => Object.fromEntries(Object.keys(a).map((n) => [n, a[n].map((v, i) => v + ((b[n] ?? a[n])[i] - v) * k)]));

/* ---------- somebody who does what the coach of a workout shows ---------- */
const arm = (s, x, y, ex, ey) => ({ [s]: [x, y, 0.1], [s + 'e']: [ex, ey, 0.05] }), both = (x, y, ex, ey) => ({ ...arm('l', -x, y, -ex, ey), ...arm('r', x, y, ex, ey) });
const UP = both(0.45, 1.5, 0.6, 0.75), WIDE = both(1.75, 0.05, 1.15, 0.02), RUNL = { ...arm('l', -0.45, 0.2, -0.6, -0.6), ...arm('r', 0.6, -0.95, 0.75, -0.65) }, RUNR = { ...arm('l', -0.6, -0.95, -0.75, -0.65), ...arm('r', 0.45, 0.2, 0.6, -0.6) };
// what the stick person does for each shape the coach shows: joints, sideways, down
const DO = { rest: [REST], up: [UP], wide: [WIDE], duck: [REST, 0, 0.85], left: [REST, -0.62], right: [REST, 0.62], hop: [REST, 0, -0.5] };
// lag: how long this person takes to follow. Call it once per camera frame; it gives the joints and how far the body has moved.
export function follow(id, { lag = 0.12, idle = false, wrong = false } = {}) {
  let j = REST, dx = 0, dy = 0, hop = -9; const wants = []; return (t, w) => {
    wants.push([t, w.want]); const want = idle ? 'rest' : wants.findLast(([q]) => q <= t - lag)?.[1] ?? 'rest'; let [pose, x = 0, y = 0] = DO[want] ?? DO.rest; if (id === 'run' && !idle && want !== 'rest') { pose = want === 'left' ? RUNR : RUNL; x = 0; } if (id === 'balance' && !idle) { pose = WIDE; x *= 0.6; }
    if (id === 'breath' && !idle) { const g = w.guide; pose = mix(both(0.6, -1.15, 0.65, -0.6), both(0.6, 1.2, 0.8, 0.6), g); x = y = 0; } if (id === 'reach' && !idle) { pose = { ...REST }; for (const s of w.at) Object.assign(pose, s.x < 0 ? arm('l', s.x, s.y, (s.x - 0.5) / 2, s.y / 2) : arm('r', s.x, s.y, (s.x + 0.5) / 2, s.y / 2)); }
    if (want === 'hop' && t - hop > 0.9) hop = t; if (id === 'rope') y = t - hop < 0.42 ? -0.75 * Math.sin(((t - hop) / 0.42) * Math.PI) : 0; if (wrong) { pose = WIDE; x = y = 0; }
    const k = 1 - Math.exp(-17 / FPS); j = mix(j, pose, k); dx += (x - dx) * k; dy = id === 'rope' ? y : dy + (y - dy) * k; return [j, { dx, dy }]; };
}
