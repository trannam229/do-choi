// Finger signs, read from the 21 points of one hand. No DOM: runs in Node for tests.
import { clamp } from './pose.js';
export const SIGNS = { // name and picture of every sign the game listens for
  vee: ['Chữ V', '✌️'], rock: ['Sừng trâu', '🤘'], thumb: ['Ngón cái', '👍'], palm: ['Xòe tay', '🖐️'], pinch: ['Chụm ngón', '👌'], gun: ['Súng tay', '👉'], fist: ['Nắm tay', '✊'], point: ['Chỉ tay', '☝️'],
};
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, ((a.z ?? 0) - (b.z ?? 0)) * 0.6);
const bend = (a, b, c) => { const u = [a.x - b.x, a.y - b.y, ((a.z ?? 0) - (b.z ?? 0)) * 0.6], v = [c.x - b.x, c.y - b.y, ((c.z ?? 0) - (b.z ?? 0)) * 0.6]; return Math.acos(clamp((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(...u) * Math.hypot(...v) || 1), -1, 1)); };
export function classify(p) { // points must share one scale on x and y
  if (!p || p.length < 21) return null; const size = dist(p[0], p[9]) || 1e-3;
  const out = [5, 9, 13, 17].map((m) => bend(p[m], p[m + 1], p[m + 3]) > 2.35 && dist(p[m + 3], p[0]) > dist(p[m + 1], p[0]) * 1.08), [i, m, r, k] = out, n = out.filter(Boolean).length;
  const thumb = dist(p[4], p[5]) > size * 0.52 && bend(p[2], p[3], p[4]) > 2.4 && dist(p[4], p[17]) > dist(p[2], p[17]) * 1.02;
  if (dist(p[4], p[8]) < size * 0.36 && (m || r) && k) return 'pinch';
  if (n === 4) return 'palm'; if (i && m && !r && !k) return 'vee'; if (i && k && !m && !r) return 'rock'; if (i && n === 1) return thumb ? 'gun' : 'point';
  if (n === 0) return thumb && p[4].y < p[5].y - size * 0.25 && p[4].y < p[0].y - size * 0.5 ? 'thumb' : 'fist'; return null;
}
// How far a hand has turned between two pictures, in radians. A key in a lock turns flat in the picture, a wrist turns about the forearm: the larger one counts.
const less = (a, b) => [a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export function twist(a, b) {
  const across = (p) => less(p[17], p[5]), wide = (p) => Math.hypot(p[17].x - p[5].x, p[17].y - p[5].y) / (dist(p[0], p[9]) || 1e-3), A = across(a), B = across(b);
  const r = Math.min(wide(a), wide(b)) > 0.3 ? Math.atan2(A[0] * B[1] - A[1] * B[0], A[0] * B[0] + A[1] * B[1]) : 0;
  const arm = less(a[9], a[0]).map((v, i) => v + less(b[9], b[0])[i]), l = Math.hypot(...arm) || 1, u = arm.map((v) => v / l), off = (v) => v.map((q, i) => q - u[i] * dot(v, u)), m = off(A), n = off(B), w = Math.atan2(dot(cross(m, n), u), dot(m, n));
  return Math.abs(w) > Math.abs(r) ? w : r;
}
// Both hands over time. A sign counts once it has been seen for a moment; one blurred frame does not break it.
export class Signs {
  constructor() { this.live = false; this.reset(); }
  reset() { this.h = { L: this.blank(), R: this.blank() }; }
  blank() { return { sign: null, cand: null, n: 0, since: -9, seen: -9, miss: 0, from: null, turn: 0 }; } // turn: how far it has been turned so far, back and forth
  feed(side, points, t) {
    if (t - this.h[side].seen > 0.6) this.h[side] = this.blank(); // back after a while: the old sign is gone
    const h = this.h[side], s = points ? classify(points) : null; h.seen = t;
    if (points) { const r = h.from ? Math.abs(twist(h.from, points)) : 0; if (!h.from || r > 0.14) { h.turn += Math.min(r, 1.3); h.from = points; } } // less than eight degrees is only shaking
    if (s && s === h.sign) { h.miss = 0; h.cand = null; return; }
    if (s && s === h.cand) { if (++h.n >= 2) { h.sign = s; h.since = t; h.cand = null; h.miss = 0; } } else { h.cand = s; h.n = s ? 1 : 0; }
    if (h.sign && s !== h.sign && ++h.miss >= 3) { h.sign = null; h.miss = 0; }
  }
  get(side, t) { const h = this.h[side]; return t - h.seen < 0.6 ? h.sign : null; }
  has(sign, t) { return this.get('R', t) === sign ? 'R' : this.get('L', t) === sign ? 'L' : null; }
  held(side, t) { return this.get(side, t) ? t - this.h[side].since : 0; }
}
// The free hand as a lever. An open palm held up takes the claw: closing the hand closes it, opening lets go. A pinch held up puts the key in: turning the wrist winds it.
export const REACH = { arm: 0.65, lost: 0.9 };
export class Reach {
  constructor() { this.reset(); }
  reset() { this.tool = this.want = null; this.arm = this.turn = this.gone = 0; this.shut = false; }
  // q: sign, up (hand at chest height or above), free (not blocking, not swinging), turn (radians since the last call), low, seen. Returns what just happened: on, shut, open, off.
  tick(dt, q, ready) {
    this.turn = 0;
    if (!this.tool) {
      const k = q.up && q.free ? { palm: 'claw', pinch: 'wind' }[q.sign] ?? null : null, want = k && ready(k) ? k : null;
      if (want && want === this.want) this.arm = Math.min(1, this.arm + dt / REACH.arm); else { this.arm = want ? 0 : Math.max(0, this.arm - dt * 3); if (want || !this.arm) this.want = want; }
      if (this.arm < 1) return null; this.tool = this.want; this.arm = this.gone = 0; this.shut = false; return 'on';
    }
    this.gone = q.seen ? 0 : this.gone + dt; if (this.gone > REACH.lost || q.low) { this.reset(); return 'off'; }
    if (this.tool === 'wind') { this.turn = q.turn; if (q.sign !== 'palm') return null; this.reset(); return 'off'; }
    if (q.sign === (this.shut ? 'palm' : 'fist')) { this.shut = !this.shut; return this.shut ? 'shut' : 'open'; }
    return null;
  }
}
