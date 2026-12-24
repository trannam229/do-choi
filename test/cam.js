// Stands a stick person in front of the real camera code path at /?debug and reports what the game did.
import { person, follow, make, roll, mix, REST, FIGHT, HANDS, A, rnd } from './puppet.js';
const shown = (lm, side, points) => { const w = lm[side === 'L' ? 15 : 16], r = 0.13, xs = points.map((p) => p.x), ys = points.map((p) => p.y), k = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.25, x0 = (Math.max(...xs) + Math.min(...xs)) / 2 - k / 2, y0 = (Math.max(...ys) + Math.min(...ys)) / 2 - k / 2; return { side, points: points.map((p) => ({ x: (p.x - x0) / k, y: (p.y - y0) / k, z: 0 })), box: [w.x - r / A, w.y - 0.05 - r, 2 * r / A, 2 * r] }; };
export function cam(cls = 'bon', dungeon = 0, shots = null) {
  document.getElementById('dlg').close(); D.setCls(cls); D.all.full = true; D.toHub(); D.asCam(); D.startRun(dungeon); const { G } = D; let cur = REST, n = 0, body = {}, fing = { L: null, R: null }, wrist = 0; const log = {};
  const frame = () => { const lm = person(cur, body, 0.01); D.onPose([lm], A, D.T); for (const s of ['L', 'R']) if (fing[s] && n % 2) { const [o, x] = HANDS[fing[s]], p = roll(make(o, x ?? {}, rnd() * 8, 1, 0.015), s === 'L' ? wrist : 0); D.signs.feed(s, p, D.T); D.eye.hand(shown(lm, s, p), D.T); } n++; D.step(1 / 60); D.step(1 / 60); G.P.hp = D.d().hp; G.P.mana = D.d().mana; for (const f of G.foes) if (f.st !== 'dead') { f.hp = f.max = 9999; f.act = null; f.rest = 9; } for (const k in G.cd) G.cd[k] = Math.max(0, G.cd[k]); };
  const go = (to, sec, b = {}) => { const from = cur, was = body, k = Math.max(1, Math.round(sec * 30)); for (let i = 1; i <= k; i++) { cur = mix(from, to, i / k); body = b; frame(); } }, hold = (s, b) => go(cur, s, b);
  D.tracker.calibrating = false; go(REST, 2.5); for (let i = 0; i < 200 && (G.run.ph !== 'fight' || !G.foes.some((f) => f.st === 'idle')); i++) hold(0.1); hold(1.5);
  const seen = () => document.querySelector('#shout strong')?.textContent ?? '', watch = (name, f) => { const d0 = G.P.dealt; document.querySelector('#shout').innerHTML = ''; f(); hold(0.9); log[name] = { shout: seen(), hit: Math.round(G.P.dealt - d0) }; go(REST, 0.4); fing = { L: null, R: null }; hold(0.6); G.cd.vee = G.cd.rock = G.cd.thumb = G.cd.clap = G.cd.stomp = 0; };
  watch('slash', () => { go({ ...REST, r: [-0.6, 0.6, 0.5], re: [0.2, 0, 0.2] }, 0.4); hold(0.2); go({ ...REST, r: [1.2, -0.3, 0.5], re: [0.9, -0.3, 0.2] }, 0.18); });
  watch('clap', () => { go({ l: [-0.8, 0.2, 0.4], r: [0.8, 0.2, 0.4], le: [-0.8, -0.4, 0], re: [0.8, -0.4, 0] }, 0.4); hold(0.2); go({ l: [-0.1, 0.2, 0.5], r: [0.1, 0.2, 0.5], le: [-0.6, -0.4, 0], re: [0.6, -0.4, 0] }, 0.16); });
  watch('jump', () => { go(REST, 0.15, { dy: -0.45 }); hold(0.12, { dy: -0.45 }); });
  watch('beam', () => { go({ l: [-0.12, -0.45, 0.5], r: [0.12, -0.45, 0.5], le: [-0.65, -0.6, 0], re: [0.65, -0.6, 0] }, 0.4); hold(1.7); go({ l: [-0.15, 0, 1.6], r: [0.15, 0, 1.6], le: [-0.4, -0.2, 0.8], re: [0.4, -0.2, 0.8] }, 0.2); });
  for (const s of ['vee', 'rock', 'thumb']) watch(s, () => { go({ ...REST, r: [0.7, 0.2, 0.4], re: [0.75, -0.5, 0.1] }, 0.4); fing.R = s; hold(0.9); });
  const draw = (pts) => { const at = ([x, y]) => ({ ...REST, r: [0.45 + x * 0.6, 0.25 + y * 0.6, 0.6], re: [0.75, -0.5, 0.2] }); go(at(pts[0]), 0.4); fing.R = 'point'; hold(0.4); for (const p of pts.slice(1)) go(at(p), 0.45); hold(0.5); };
  watch('triangle', () => draw([[0, 1], [0.95, -0.8], [-0.95, -0.8], [0, 1]])); watch('zigzag', () => draw([[-0.8, 1], [0.8, 1], [-0.8, -1], [0.8, -1]])); watch('circle', () => draw(Array.from({ length: 13 }, (_, i) => [Math.sin(i * Math.PI / 6), Math.cos(i * Math.PI / 6)])));
  watch('fire pose', () => { go({ le: [-1.3, 0, 0], l: [-1.35, 0.8, 0], re: [1.3, 0, 0], r: [1.35, 0.8, 0] }, 0.4); hold(1.3); go(REST, 0.2); });
  watch('sling', () => { go({ ...REST, l: [-0.2, 0.3, 0.6], le: [-0.6, -0.3, 0.2], r: [0, 0.2, 0.5], re: [0.6, -0.3, 0] }, 0.4); fing.R = 'pinch'; hold(0.4); go({ ...cur, r: [1.4, 0, 0.1], re: [1.1, -0.2, 0] }, 0.8); fing.R = 'palm'; hold(0.4); });
  watch('gun', () => { go({ ...REST, r: [0.5, 0.2, 1], re: [0.6, -0.2, 0.4] }, 0.4); fing.R = 'gun'; hold(1); });
  const side = (x, y) => ({ ...REST, l: [x, y, 0.4], le: [x - 0.15, y - 0.7, 0.1] }), state = (k) => { log[k] = D.gadgets.state ?? (D.gadgets.winding ? 'winding' : null); }, look = (k) => { D.draw(); D.eye.draw(D.T, D.look, true); shots?.(k); };
  watch('claw', () => { go(side(-1.1, 0.5), 0.4); fing.L = 'palm'; hold(0.4); look('claw arming'); hold(0.7); state('claw taken'); go(side(-0.55, 0.6), 0.5); hold(0.4); look('claw aim'); fing.L = 'fist'; hold(1); state('claw shut'); go(side(-0.55, 1.05), 0.3); hold(0.4); look('claw holds'); go(side(-1.3, 0.95), 0.16); fing.L = 'palm'; hold(0.4); state('claw open'); });
  watch('wind', () => { go(side(-0.8, 0.4), 0.4); fing.L = 'pinch'; hold(1); state('key taken'); for (let i = 0; i < 70; i++) { wrist = 45 * Math.sin(i * 0.3); frame(); } look('winding'); fing.L = 'palm'; wrist = 0; hold(0.4); state('key gone'); });
  watch('photo', () => { go({ l: [-0.6, 0.4, 0.6], r: [0.6, 0.4, 0.6], le: [-0.9, -0.3, 0.2], re: [0.9, -0.3, 0.2] }, 0.5); fing.L = fing.R = 'gun'; hold(0.45); look('framing'); hold(0.6); });
  watch('rest', () => hold(1.5)); D.draw(); return log;
}
// A workout done in front of the camera. shots: { seconds after the whistle: what to do then }.
export function gym(id, { lag = 0.15, shots = {}, secs = 60 } = {}) {
  const dlg = document.getElementById('dlg'); if (dlg.open) dlg.close(); if (D.G.scr !== 'run') { D.toHub(); D.asCam(); D.startRun(0); } D.asCam(); D.tracker.calibrating = false; const body = follow(id, { lag }), left = Object.keys(shots).map(Number).sort((a, b) => a - b); for (let i = 0; i < 40; i++) { D.onPose([person(REST, {}, 0.01)], A, D.T); D.step(1 / 60); D.step(1 / 60); }
  D.workout(id); let t = -2.7, w = D.train.work; for (; t < secs && D.train.on; t += 1 / 30) { const [j, b] = body(D.T, t < 0 ? { want: 'rest', guide: 0, at: [] } : w); D.onPose([person(j, b, 0.01)], A, D.T); D.step(1 / 60); D.step(1 / 60); while (left.length && t >= left[0]) shots[left.shift()](w); if (w.over && !left.length) break; }
  return { id, n: w.n, of: w.of, miss: w.miss, stars: w.stars, secs: +w.t.toFixed(1), over: w.over };
}
// The same stick person in front of the tracking test screen. Returns how often each move lit up.
export function lab() {
  document.getElementById('dlg').close(); D.setCls('voi'); D.toHub(); D.asCam(); D.hub('map'); document.querySelector('[data-lab]').click(); const { G } = D; let cur = REST, n = 0, body = {}, sign = null, free = null, wrist = 0; const out = {};
  const frame = () => { D.onPose([person(cur, body, 0.01)], A, D.T); if (sign && n % 2) { const [o, x] = HANDS[sign], p = make(o, x ?? {}, rnd() * 8, 1, 0.015); D.signs.feed('R', p, D.T); G.lab.hand({ side: 'R', points: p }, D.T); } if (free && n % 2) { const [o, x] = HANDS[free], p = roll(make(o, x ?? {}, rnd() * 8, 1, 0.015), wrist); D.signs.feed('L', p, D.T); G.lab.hand({ side: 'L', points: p }, D.T); } n++; D.step(1 / 60); D.step(1 / 60); };
  const go = (to, sec, b = {}) => { const from = cur, k = Math.max(1, Math.round(sec * 30)); for (let i = 1; i <= k; i++) { cur = mix(from, to, i / k); body = b; frame(); } }, hold = (s, b) => go(cur, s, b);
  const watch = (name, f) => { const was = { ...G.lab.n }; f(); hold(0.4); out[name] = Object.keys(G.lab.n).filter((k) => G.lab.n[k] !== was[k]).join(' '); sign = free = null; wrist = 0; go(REST, 0.4); hold(1.2); };
  go(REST, 2); watch('rest', () => hold(2));
  watch('slash', () => { go({ ...REST, r: [-0.6, 0.6, 0.5], re: [0.2, 0, 0.2] }, 0.4); hold(0.2); go({ ...REST, r: [1.2, -0.3, 0.5], re: [0.9, -0.3, 0.2] }, 0.18); });
  watch('guard', () => { go({ ...REST, l: [-0.1, 0.4, 0.5], le: [-0.6, -0.4, 0.2] }, 0.4); hold(0.5); });
  watch('clap', () => { go({ l: [-0.8, 0.2, 0.4], r: [0.8, 0.2, 0.4], le: [-0.8, -0.4, 0], re: [0.8, -0.4, 0] }, 0.4); hold(0.2); go({ l: [-0.1, 0.2, 0.5], r: [0.1, 0.2, 0.5], le: [-0.6, -0.4, 0], re: [0.6, -0.4, 0] }, 0.16); });
  watch('jump', () => { go(REST, 0.15, { dy: -0.45 }); hold(0.12, { dy: -0.45 }); });
  for (const s of Object.keys(HANDS)) watch('sign ' + s, () => { go({ ...REST, r: [0.7, 0.2, 0.4], re: [0.75, -0.5, 0.1] }, 0.4); sign = s; hold(0.8); });
  const at = ([x, y]) => ({ ...REST, r: [0.45 + x * 0.6, 0.25 + y * 0.6, 0.6], re: [0.75, -0.5, 0.2] });
  watch('triangle', () => { const p = [[0, 1], [0.95, -0.8], [-0.95, -0.8], [0, 1]]; go(at(p[0]), 0.4); sign = 'point'; hold(0.4); for (const q of p.slice(1)) go(at(q), 0.45); hold(0.5); });
  watch('fire pose', () => { go({ le: [-1.3, 0, 0], l: [-1.35, 0.8, 0], re: [1.3, 0, 0], r: [1.35, 0.8, 0] }, 0.4); hold(1.3); go(REST, 0.2); });
  const up = { ...REST, l: [-0.9, 0.5, 0.4], le: [-1, -0.3, 0.1] }; watch('claw', () => { go(up, 0.4); for (const s of ['palm', 'fist', 'palm']) { free = s; hold(1); } }); watch('wind', () => { go(up, 0.4); free = 'pinch'; hold(1); for (let i = 0; i < 90; i++) { wrist = 45 * Math.sin(i * 0.3); frame(); } }); watch('photo', () => { go({ ...up, r: [0.9, 0.5, 0.4], re: [1, -0.3, 0.1] }, 0.4); free = sign = 'gun'; hold(0.8); });
  document.getElementById('labStyle').click(); watch('straight', () => { go({ l: [-0.3, 0.2, 0.4], r: [0.3, 0.2, 0.4], le: [-0.5, -0.4, 0.1], re: [0.5, -0.4, 0.1] }, 0.4); hold(0.3); go({ ...cur, r: [0.15, 0.3, 1.7], re: [0.3, 0, 0.9] }, 0.15); });
  go({ ...REST, r: [0.7, 0.2, 0.4], re: [0.75, -0.5, 0.1] }, 0.4); sign = 'vee'; hold(0.6); return out;
}
// What the player's own hands look like in camera mode: every stance and blow on one page.
export function hands(cls = 'voi', gear = {}, form = null) {
  fight(cls, 0, 1, ['khi', 'vit'], gear); D.asCam(); D.tracker.calibrating = false; if (form) { D.G.form = { k: form, t: 60 }; } D.dress(); let cur = REST; const S = sheet(316, 4);
  const go = (to, sec, b = {}) => { const from = cur, k = Math.max(1, Math.round(sec * 30)); for (let i = 1; i <= k; i++) { cur = mix(from, to, i / k); D.onPose([person(cur, b, 0.01)], A, D.T); D.step(1 / 60); D.step(1 / 60); tame(); } };
  go(REST, 1.2); S('arms hanging'); go(FIGHT, 0.4); go(FIGHT, 0.5); S('fight stance'); go({ ...FIGHT, r: [0.12, 0.3, 1.7], re: [0.3, 0, 0.9] }, 0.13); S('straight right'); go(FIGHT, 0.5); go({ ...FIGHT, l: [0.35, 0.4, 0.9], le: [-0.55, 0.3, 0.7] }, 0.16); S('hook left'); go(FIGHT, 0.5);
  go({ ...FIGHT, l: [-0.12, 0.5, 0.45], r: [0.12, 0.5, 0.45] }, 0.3); go(cur, 0.4); S('guard'); go({ ...REST, r: [-0.6, 0.6, 0.5], re: [0.2, 0, 0.2] }, 0.4); go({ ...REST, r: [1.2, -0.3, 0.5], re: [0.9, -0.3, 0.2] }, 0.18); S('slash'); go(FIGHT, 0.4); go({ le: [-1.3, 0, 0], l: [-1.35, 0.8, 0], re: [1.3, 0, 0], r: [1.35, 0.8, 0] }, 0.5); go(cur, 0.3); S('arms up'); go({ le: [-0.9, 0.5, 0.1], l: [-0.4, 0.95, 0.1], re: [0.9, 0.5, 0.1], r: [0.4, 0.95, 0.1] }, 0.4); go(cur, 0.5); S('ears');
  go({ le: [-0.55, -0.6, 0.3], l: [0.35, -0.35, 0.45], re: [0.55, -0.6, 0.3], r: [-0.35, -0.35, 0.45] }, 0.4); go(cur, 0.5); S('fold'); go({ ...FIGHT, l: [-0.12, -0.45, 0.5], r: [0.12, -0.45, 0.5], le: [-0.65, -0.6, 0], re: [0.65, -0.6, 0] }, 0.4); go(cur, 0.4); S('cup');
}
