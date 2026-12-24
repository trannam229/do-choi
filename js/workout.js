// Rooms without a fight: ten little workouts. Only the counting lives here, with no DOM and no scene, so it runs in Node for tests.
// q is what the body says now, the same from a camera or from keys: arms 0 hanging .. 1 overhead, wide (arms out), lean -1 .. 1, crouch 0 .. 1,
// hop (the frame a jump starts), swing (how far the left hand is above the right one), l and r (the hands). Lengths in shoulder widths from the neck.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// of: how many. par: seconds for three stars, for two, and when the bell rings. eighth: the length of a quaver when the exercise keeps the beat itself.
export const WORK = {
  squat: { name: 'Bơm Bóng', say: 'Đứng lên, ngồi xuống', key: 'Giữ S rồi thả', badge: 'dui', of: 10, par: [24, 34, 50] },
  beat: { name: 'Nhảy Theo Nhịp', say: 'Làm giống hình, đúng nhịp', key: 'W A S D, Space', badge: 'nhip', of: 14, eighth: 0.29 },
  wall: { name: 'Chui Tường Xốp', say: 'Tạo dáng cho lọt lỗ', key: 'W A S D, Space', badge: 'deo', of: 6 },
  rope: { name: 'Nhảy Dây', say: 'Dây tới chân thì nhảy', key: 'W', badge: 'chan', of: 12, eighth: 0.36 },
  run: { name: 'Chạy Đua', say: 'Chạy tại chỗ, vung hai tay', key: 'A, D liên tục', badge: 'ben', of: 40, par: [20, 28, 45] },
  jack: { name: 'Dạy Vịt Bay', say: 'Giơ hai tay lên, hạ xuống', key: 'Giữ W rồi thả', badge: 'vai', of: 12, par: [20, 30, 45] },
  balance: { name: 'Tháp Lắc Lư', say: 'Nghiêng người giữ tháp', key: 'A, D', badge: 'vung', of: 18 },
  hula: { name: 'Lắc Vòng', say: 'Lắc người trái, phải', key: 'A, D', badge: 'eo', of: 20, par: [20, 30, 45] },
  breath: { name: 'Thở Cùng Cá Nóc', say: 'Nâng tay hít vào, hạ tay thở ra', key: 'Giữ W, thả W', badge: 'tinh', of: 4 },
  reach: { name: 'Hái Sao', say: 'Với tay chạm sao', key: 'Rê chuột', badge: 'tay', of: 14 },
};
export const SHOW = { up: (q) => q.arms > 0.78, duck: (q) => q.crouch > 0.4, left: (q) => q.lean < -0.3, right: (q) => q.lean > 0.3, wide: (q) => q.wide }; // is the body in this shape now?
export const NONE = { arms: 0, wide: false, lean: 0, crouch: 0, hop: false, swing: 0, l: { x: -0.65, y: -1.3 }, r: { x: 0.65, y: -1.3 } };
export const BREATH = 7, GRAB = 0.45, TRAVEL = 3.4, IDLE = 12; // seconds for one breath, how near a hand has to be, how long a wall is on its way, how long to wait for someone who only watches

// The camera's body reader, in the words of the exercises. l and r: the hands as gesture.js gives them, left and right on the screen.
export const sense = (body, l, r) => (!body.present ? { ...NONE, hop: body.takeJump() && false } : { arms: clamp((Math.min(l.y, r.y) + 1) / 2.2, 0, 1), wide: body.pose === 'wide', lean: body.steer, crouch: body.crouch, hop: body.takeJump(), swing: l.y - r.y, l, r });

const share = (v, a, b, c) => (v >= a ? 3 : v >= b ? 2 : v >= c ? 1 : 0);
const line = (R, n) => { let last = ''; return Array.from({ length: n }, () => { const l = Object.keys(SHOW).filter((p) => p !== last); return (last = l[Math.floor(R() * l.length)]); }); }; // never the same shape twice in a row
const thereAndBack = (w, v, far, near) => { if (!w.out && v > far) { w.out = true; w.ev.push('far'); } else if (w.out && v < near) { w.out = false; w.rep(); } }; // both ends have to be reached, so shaking in the middle counts nothing
const sides = (w, v, lim) => { const s = v < -lim ? -1 : v > lim ? 1 : 0; if (s && s !== w.side) { const first = !w.side; w.side = s; if (!first) w.rep(); } };

// Each exercise gets the state and gives back what happens every tick. w.want: the shape to take now, for the coach to show.
const PLAY = {
  squat: (w) => (dt, q) => { thereAndBack(w, q.crouch, 0.62, 0.22); w.want = w.out ? 'rest' : 'duck'; },
  jack: (w) => (dt, q) => { thereAndBack(w, q.arms, 0.8, 0.3); w.want = w.out ? 'rest' : 'up'; },
  hula: (w) => (dt, q) => { sides(w, q.lean, 0.28); w.spin = clamp((w.spin ?? 0) - dt * 0.35, 0, 1); w.want = w.side > 0 ? 'left' : 'right'; },
  run: (w) => (dt, q) => { sides(w, q.swing, 0.25); w.want = w.side > 0 ? 'left' : 'right'; },
  rope: (w) => { const P = w.D.eighth * 4; w.next = w.D.eighth * 8; w.hopT = -9; return (dt, q) => { // turn: 0 and 1 are the bottom of the swing
    if (q.hop) { w.hopT = w.t; w.ev.push('hop'); } const early = w.next - w.hopT; if (w.t > w.next + 0.15) { if (early > -0.15 && early < 0.52) w.rep(); else { w.miss++; w.ev.push('miss'); w.next += P; } w.next += P; }
    w.turn = clamp(1 - (w.next - w.t) / P, 0, 1); w.want = w.next - w.t < 0.4 ? 'hop' : 'rest'; }; },
  beat: (w, R) => { const e = w.D.eighth, at = [8, 16, 24, 32, 40, 44, 48, 56, 60, 64, 72, 76, 80, 88]; w.cards = line(R, w.of).map((pose, i) => ({ pose, at: at[i] * e, near: 9, got: '' })); return (dt, q) => { // four slow ones, then in threes
    w.want = 'rest'; for (const c of w.cards) { const o = w.t - c.at; if (c.got || o < -0.8) continue; if (w.want === 'rest') w.want = c.pose; if (o > -0.38 && SHOW[c.pose](q)) c.near = Math.min(c.near, Math.abs(o)); if (o >= 0 && c.near < 9) { c.got = c.near < 0.13 ? 'perfect' : 'good'; w.sum += c.got === 'perfect' ? 1 : 0.7; w.n++; w.ev.push(c.got); } else if (o > 0.38) { c.got = 'miss'; w.miss++; w.ev.push('miss'); } }
    w.k = clamp(w.t / (w.cards.at(-1).at + 0.4), 0, 1); w.stars = share(w.sum / w.of, 0.82, 0.58, 0.3); if (w.t > w.cards.at(-1).at + 0.6) w.over = true; }; },
  wall: (w, R) => { let t = 3.8; w.walls = line(R, w.of).map((pose, i) => { const q = { pose, at: t, ok: false, got: '' }; t += 3 - i * 0.12; return q; }); return (dt, q) => {
    w.want = 'rest'; for (const c of w.walls) { const o = w.t - c.at; if (c.got || o < -1.7) continue; if (w.want === 'rest') w.want = c.pose; if (o > -0.22 && SHOW[c.pose](q)) c.ok = true; if (o >= 0 && c.ok) { c.got = 'ok'; w.rep(); } else if (o > 0.16) { c.got = 'miss'; w.miss++; w.ev.push('miss'); } }
    w.k = clamp(w.t / w.walls.at(-1).at, 0, 1); w.stars = share(w.n, w.of, 4, 2); if (w.t > w.walls.at(-1).at + 0.7) w.over = true; }; },
  balance: (w, R) => { const a = R() * 6, b = R() * 6; w.tilt = 0; w.down = 0; return (dt, q) => { // a tower that keeps wanting to fall: 1 is gone
    if (w.down > 0) { w.down -= dt; w.tilt = 0; w.want = 'wide'; } else { w.tilt += (0.6 * w.tilt + 0.3 * Math.min(1, w.t / 3) * (0.6 * Math.sin(w.t * 0.9 + a) + 0.5 * Math.sin(w.t * 1.7 + b)) + 1.05 * q.lean) * dt; if (Math.abs(w.tilt) < 0.35) w.sum += dt; if (Math.abs(w.tilt) >= 1) { w.miss++; w.down = 1.7; w.ev.push('fall'); } w.want = w.tilt > 0.1 ? 'left' : w.tilt < -0.1 ? 'right' : 'wide'; }
    if (Math.floor(w.t) > w.n && w.n < w.of) { w.n = Math.floor(w.t); w.ev.push('sec'); } w.k = clamp(w.t / w.of, 0, 1); w.stars = Math.min(Math.max(0, 3 - w.miss), share(w.sum / Math.max(1, w.t), 0.75, 0.5, 0.3)); if (w.t >= w.of) w.over = true; }; },
  breath: (w) => { w.guide = 0; return (dt, q) => { const c = w.t / BREATH, half = Math.floor(c * 2); w.guide = 0.5 - 0.5 * Math.cos(c * 2 * Math.PI); w.near = clamp(1 - (Math.abs(q.arms - w.guide) - 0.1) / 0.25, 0, 1); w.sum += w.near * dt; if (half !== w.half) { w.half = half; w.ev.push(half % 2 ? 'out' : 'in'); if (half && !(half % 2)) { w.n++; w.ev.push('rep'); } } w.want = half % 2 ? 'rest' : 'up';
    w.k = clamp(c / w.of, 0, 1); w.stars = share(w.sum / Math.max(1, w.t), 0.72, 0.55, 0.4); if (c >= w.of) w.over = true; }; },
  reach: (w, R) => { let last = 0; w.at = []; const put = () => { const s = (last = last > 0 ? -1 : 1), a = 0.1 + R() * 1.45; w.at.push({ x: s * (0.5 + 1.15 * Math.sin(a)), y: 0.12 + 1.15 * Math.cos(a), t: 0 }); }; let made = 0; w.lead = 0; return (dt, q) => { // two at a time, one for each side
    w.lead -= dt; while (w.at.length < 2 && made < w.of && w.lead <= 0) { made++; put(); w.lead = 0.35; w.ev.push('new'); } for (const s of [...w.at]) { s.t += dt; if (s.t > 0.25 && [q.l, q.r].some((h) => Math.hypot(h.x - s.x, h.y - s.y) < GRAB)) { w.at.splice(w.at.indexOf(s), 1); w.got = s; w.rep(); } }
    w.left = clamp(1 - w.t / 27, 0, 1); w.stars = share(w.n, w.of, 9, 4); if (w.t >= 27 || w.n >= w.of) w.over = true; }; },
};

export function work(id, R = Math.random) {
  const D = WORK[id], w = { id, D, t: 0, n: 0, of: D.of, miss: 0, sum: 0, k: 0, stars: 0, want: 'rest', idle: 0, over: false, ev: [] };
  w.rep = () => { w.n++; w.idle = 0; w.spin = Math.min(1, (w.spin ?? 0) + 0.3); w.ev.push('rep'); if (!['beat', 'wall'].includes(id)) w.k = Math.min(1, w.n / w.of); }; const play = PLAY[id](w, R);
  w.tick = (dt, q) => { // gives back what just happened
    w.ev = []; if (w.over) return w.ev; w.t += dt; w.idle += dt; play(dt, q); if (D.par) { w.stars = w.t <= D.par[0] ? 3 : w.t <= D.par[1] ? 2 : 1; if (w.n >= w.of) w.over = true; } if (id === 'rope') { w.stars = w.miss < 2 ? 3 : w.miss < 5 ? 2 : 1; if (w.n >= w.of) w.over = true; }
    if ((D.par && w.t > D.par[2]) || (id === 'rope' && w.t > 45) || (w.idle > IDLE && (D.par || ['rope', 'reach'].includes(id)))) { w.over = true; if (id !== 'reach') w.stars = w.n * 2 >= w.of ? 1 : 0; } return w.ev; };
  return w;
}
