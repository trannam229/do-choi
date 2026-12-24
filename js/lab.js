// The tracking test: shows what the camera sees and lights up every move the game recognises. No scoring, no enemies.
import { SIGNS, Reach } from './signs.js';
import { DRAWS, SPELLS, BEAR, TAME } from './rpg.js';
import { shape, $ } from './ui.js';
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [24, 26]], FINGERS = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [5, 9, 10, 11, 12], [9, 13, 14, 15, 16], [13, 17, 18, 19, 20, 0]];
export const SEALS = Object.fromEntries(Object.entries({ ...SPELLS, ...BEAR, tame: TAME }).map(([k, q]) => [k, q.pose]));
const pic = (s) => `<span class="em">${s}</span>`;
const GROUPS = {
  'Cả thân': { guard: ['Đỡ', pic('🛡️')], left: ['Né trái', pic('⬅️')], right: ['Né phải', pic('➡️')], duck: ['Cúi', pic('⬇️')], stomp: ['Nhảy', pic('🦘')], clap: ['Vỗ tay', pic('👏')], ears: ['Bịt tai', pic('🙉')], fold: ['Khoanh tay', pic('🙆')], beam: ['Chưởng', pic('👐')] },
  Kiếm: { slash: ['Chém', pic('⚔️')], thrust: ['Đâm', pic('🗡️')], slam: ['Bổ hai tay', pic('🔨')] },
  'Đấm bốc': { straight: ['Đấm thẳng', pic('👊')], hook: ['Đấm vòng', pic('🥊')], upper: ['Móc lên', pic('🆙')] },
  'Ngón tay': Object.fromEntries(Object.entries(SIGNS).map(([k, [n, e]]) => ['s-' + k, [n, pic(e)]])),
  'Điều khiển bằng tay': { claw: ['Cần cẩu', pic('🖐️✊')], wind: ['Vặn dây cót', pic('👌')], photo: ['Khung ảnh', pic('📸')] },
  'Vẽ trong không khí': Object.fromEntries(Object.entries(DRAWS).map(([k, q]) => ['d-' + k, [q.shape, shape(k)]])),
  'Tư thế phép': Object.fromEntries(Object.entries({ ...SPELLS, ...BEAR, tame: TAME }).map(([k, q]) => ['p-' + k, [q.name, pic('✨')]])),
};
export class Lab {
  constructor(stream) {
    this.n = {}; this.on = {}; this.reach = new Reach(); this.hands = {}; this.frames = 0; this.t = 0; $('labV').srcObject = stream; $('labV').play().catch(() => {}); $('labSay').textContent = 'Làm thử một động tác bên phải.';
    $('labList').innerHTML = Object.entries(GROUPS).map(([g, l]) => `<h2>${g}</h2><ul>${Object.entries(l).map(([k, [n, p]]) => `<li id="lab-${k}">${p}<span>${n}</span><b></b></li>`).join('')}</ul>`).join('');
  }
  name(k) { for (const l of Object.values(GROUPS)) if (l[k]) return l[k][0]; return k; }
  seen(k, note = '') { const e = $('lab-' + k); if (!e) return; this.n[k] = (this.n[k] ?? 0) + 1; e.classList.add('ok', 'now'); e.lastChild.textContent = this.n[k]; clearTimeout(e.t); e.t = setTimeout(() => e.classList.remove('now'), 700); $('labSay').textContent = this.name(k) + (note && ': ' + note); }
  // a state such as guarding counts once each time it begins
  state(k, on) { if (on && !this.on[k]) this.seen(k); this.on[k] = on; }
  event(e) { this.seen(e.type === 'punch' ? e.kind : e.type, e.type === 'punch' ? e.tip || `${Math.round(e.q * 100)} điểm` : e.type === 'slash' ? `${Math.round((e.deg + 360) % 360)}°` : ''); }
  tick(dt, { body, moves, signs, camera, T }) {
    this.state('guard', moves.guard); this.state('left', moves.dodge < 0); this.state('right', moves.dodge > 0); this.state('duck', moves.duck); this.state('ears', moves.ears); this.state('fold', moves.fold);
    for (const k in SIGNS) this.state('s-' + k, !!signs.has(k, T)); { const side = moves.lefty ? 'R' : 'L', q = signs.h[side], B = moves.B, ev = this.reach.tick(dt, { sign: signs.get(side, T), up: !!B.p && B.p.y > 0.05, free: B.speed < 3.4, turn: Math.max(0, q.turn - (this.was ?? 0)), low: !B.p || B.p.y < -0.9, seen: T - q.seen < 0.5 }, () => true); this.was = q.turn; if (ev === 'open') this.seen('claw'); if (this.reach.tool === 'wind') { this.wound = (this.wound ?? 0) + this.reach.turn; if (this.wound > 3) { this.wound = 0; this.seen('wind', 'đủ một vòng rưỡi'); } } else this.wound = 0; this.state('photo', signs.get('L', T) === 'gun' && signs.get('R', T) === 'gun'); }
    this.t += dt; if (this.t > 0.5) { const hz = Math.round(this.frames / this.t); this.t = this.frames = 0; $('labInfo').textContent = body.present ? `${hz} hình/giây · ${Math.round(camera.cost || 0)} ms · ngón tay: ${camera.fingers ? 'có' : camera.fingers === false ? 'không chạy được' : 'đang tải'}` : 'Chưa thấy người: lùi lại cho lộ từ đầu tới hông'; }
    this.draw(body, T);
  }
  draw(body, T) {
    const c = $('labC'), v = $('labV'), a = (v.videoWidth || 4) / (v.videoHeight || 3), H = 480, W = Math.round(H * a), x = c.getContext('2d'); if (c.width !== W) { c.width = W; c.height = H; } x.clearRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    const line = (pts, color, w) => { x.strokeStyle = color; x.lineWidth = w; x.beginPath(); pts.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py))); x.stroke(); }, both = (pts, color, w) => { line(pts, '#2b2350', w + 6); line(pts, color, w); };
    const p = body.present && body.lm; if (p) { const at = (i) => [p[i].x * H, p[i].y * H]; for (const [i, j] of BONES) if (p[i] && p[j] && Math.min(p[i].v, p[j].v) > 0.3) both([at(i), at(j)], i % 2 ? '#58c4f5' : '#ffd33d', 7); for (const i of [15, 16]) { const [hx, hy] = at(i); x.fillStyle = '#ff5a43'; x.beginPath(); x.arc(hx, hy, 12, 0, 7); x.fill(); } }
    for (const [s, x0] of [['L', W - 260], ['R', W - 130]]) { const q = this.hands[s]; if (!q || T - q.t > 0.5) continue; x.fillStyle = 'rgb(255 255 255 / .85)'; x.beginPath(); x.roundRect(x0, H - 130, 120, 120, 16); x.fill(); const xs = q.p.map((o) => o.x), ys = q.p.map((o) => o.y), r = Math.max(...xs), u = Math.min(...ys), k = 96 / Math.max(r - Math.min(...xs), Math.max(...ys) - u, 1e-3); for (const f of FINGERS) line(f.map((i) => [x0 + 12 + (r - q.p[i].x) * k, H - 118 + (q.p[i].y - u) * k]), '#2b2350', 5); }
  }
  hand(q, t) { if (q.points) this.hands[q.side] = { p: q.points, t }; }
  close() { $('labV').srcObject = null; }
}
// The small camera picture with the player's hands drawn over it. White: seen. Blue: a sign it knows. Yellow: taking hold, with a ring that closes. Green: the hand is steering something.
export class Eye {
  constructor() { this.h = {}; this.fresh = false; }
  hand(q, t) { if (!q.points || !q.box) return; this.h[q.side] = { p: q.points, b: q.box, t }; this.fresh = true; }
  draw(T, look, big) {
    const e = $('eye'); if (e.classList.contains('big') !== big) e.classList.toggle('big', big); if (!this.fresh && T - (this.at ?? -9) < 0.1) return; this.fresh = false; this.at = T;
    const c = $('hands'), v = $('mini'), H = 240, W = Math.round(H * (v.videoWidth || 4) / (v.videoHeight || 3)), x = c.getContext('2d'); if (c.width !== W) { c.width = W; c.height = H; } x.clearRect(0, 0, W, H); x.lineCap = x.lineJoin = 'round';
    for (const side in this.h) { const { p, b, t } = this.h[side]; if (T - t > 0.35) continue; const [color, k] = look(side), at = (i) => [(b[0] + p[i].x * b[2]) * W, (b[1] + p[i].y * b[3]) * H], path = () => { x.beginPath(); for (const f of [...FINGERS, [5, 9, 13, 17]]) f.forEach((i, n) => (n ? x.lineTo(...at(i)) : x.moveTo(...at(i)))); x.stroke(); };
      x.strokeStyle = '#2b2350'; x.lineWidth = 7; path(); x.strokeStyle = color; x.lineWidth = 3.4; path(); x.fillStyle = '#fff'; for (const i of [4, 8, 12, 16, 20]) { x.beginPath(); x.arc(...at(i), 2.6, 0, 7); x.fill(); }
      if (k > 0) { const [cx, cy] = at(9), r = b[3] * H * 0.52; x.lineWidth = 8; x.strokeStyle = '#2b2350'; x.beginPath(); x.arc(cx, cy, r, 0, 6.2832); x.stroke(); x.lineWidth = 5; x.strokeStyle = color; x.beginPath(); x.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + 6.2832 * k); x.stroke(); } }
  }
}
