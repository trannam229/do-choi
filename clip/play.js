// What the person in front of the camera does in every shot, thirty frames a second. The same joints and fingers are drawn as the player in the film and fed to the game as if a camera had seen them.
import { person, make, roll, HANDS, REST, FIGHT, A, rnd } from '/test/puppet.js';
export const FPS = 30, OUT = { r: [0.75, 0.25, 0.45], re: [0.85, -0.45, 0.1] }, OUTL = { l: [-0.75, 0.25, 0.45], le: [-0.85, -0.45, 0.1] };
const P = (l, r, le, re) => ({ l, r, le, re });
export const POSE = {
  rest: REST, fight: FIGHT, show: { ...REST, ...OUT }, showL: { ...REST, ...OUTL },
  cock: { ...FIGHT, r: [0.95, 0.75, 0.2], re: [1.0, 0.05, 0] }, slash: { ...FIGHT, r: [-0.75, -0.35, 0.6], re: [0.1, -0.35, 0.35] }, cock2: { ...FIGHT, r: [-0.6, 0.6, 0.5], re: [0.2, 0, 0.2] }, slash2: { ...FIGHT, r: [1.2, -0.3, 0.5], re: [0.9, -0.3, 0.2] },
  guard: P([-0.32, 0.42, 0.4], [0.32, 0.42, 0.4], [-0.6, -0.4, 0.15], [0.6, -0.4, 0.15]), jab: P([-0.08, 0.3, 1.5], [0.32, 0.42, 0.4], [-0.4, 0, 0.8], [0.6, -0.4, 0.15]), cross: P([-0.32, 0.42, 0.4], [0.08, 0.3, 1.5], [-0.6, -0.4, 0.15], [0.4, 0, 0.8]),
  hips: P([-0.62, -1.02, 0], [0.62, -1.02, 0], [-1.12, -0.52, 0], [1.12, -0.52, 0]), heart: P([-0.12, 1.5, 0.1], [0.12, 1.5, 0.1], [-0.85, 0.85, 0], [0.85, 0.85, 0]), ears: P([-0.42, 0.82, 0.05], [0.42, 0.82, 0.05], [-1.0, 0.1, 0], [1.0, 0.1, 0]),
  cheer: P([-0.8, 1.5, 0.1], [0.8, 1.5, 0.1], [-0.85, 0.75, 0], [0.85, 0.75, 0]), wave: P([-0.65, -1.3, 0], [0.95, 0.95, 0.1], [-0.6, -0.7, 0], [1.05, 0.1, 0]), point: { ...REST, r: [0.45, 0.95, 0.6], re: [0.85, 0.1, 0.2] },
};
export const at = (x, y) => ({ ...REST, r: [0.45 + x * 0.6, 0.25 + y * 0.6, 0.6], re: [0.75, -0.5, 0.2] });
const mix = (a, b, k) => Object.fromEntries(['l', 'r', 'le', 're'].map((n) => [n, a[n].map((v, i) => v + (b[n][i] - v) * k)]));
const EASE = { io: (k) => k * k * (3 - 2 * k), out: (k) => 1 - (1 - k) ** 3, in: (k) => k * k, lin: (k) => k };
// one performance: go somewhere, hold it, change fingers or face on the way
export class Act {
  constructor() { this.f = []; this.j = POSE.rest; this.s = { L: 'fist', R: 'fist', dx: 0, dy: 0, tilt: 0, wrist: 0, face: 'joy' }; }
  set(o) { this.s = { ...this.s, ...o }; return this; }
  go(to, sec, o = {}, ease = 'io') { const a = this.j, was = this.s, n = Math.max(1, Math.round(sec * FPS)); this.s = { ...was, ...o }; for (let i = 1; i <= n; i++) { const k = EASE[ease](i / n), q = { ...this.s }; for (const c of ['dx', 'dy', 'tilt', 'wrist']) q[c] = was[c] + (this.s[c] - was[c]) * k; this.f.push({ j: mix(a, to, k), ...q }); } this.j = to; return this; }
  hold(sec, o) { return this.go(this.j, sec, o, 'lin'); }
  path(pts, sec) { for (const p of pts) this.go(p, sec, {}, 'lin'); return this; }
}
const act = () => new Act(), sign = (s, a = act()) => a.hold(0.07).go(POSE.show, 0.5, { R: s, face: 'smirk' }).hold(0.5).go(POSE.rest, 0.3, { R: 'fist', face: 'joy' }), blow = (a, n = 1) => { for (let i = 0; i < n; i++) a.go(POSE.cock, 0.24, { R: 'fist', face: 'grit' }).go(POSE.slash, 0.13, { face: 'shout' }, 'in').hold(0.1).go(POSE.cock2, 0.17).go(POSE.slash2, 0.13, {}, 'in').hold(0.1); return a; };
const draw = (pts, sec, a = act()) => a.go(at(...pts[0]), 0.5, { R: 'point', face: 'smirk' }).hold(0.3).path(pts.slice(1).map((p) => at(...p)), sec).hold(0.5, { face: 'shout' });
// cls, dungeon, level, foes, ready: seconds the game runs before the first frame, act, extra: what the game needs so that the trick may be used, tail: seconds after the performance
export const SHOTS = {
  chem: { cls: 'voi', i: 0, lv: 6, foes: ['khi', 'vit', 'ech'], act: () => blow(act(), 5), weak: 5 },
  dam: { cls: 'long', i: 3, lv: 12, foes: ['robo', 'khoi', 'robo'], act: () => { const a = act().go(POSE.guard, 0.4, { face: 'grit' }).hold(0.2); for (let i = 0; i < 4; i++) a.go(POSE.jab, 0.1, { face: 'shout' }, 'in').hold(0.05).go(POSE.guard, 0.15).go(POSE.cross, 0.1, {}, 'in').hold(0.05).go(POSE.guard, 0.15); return a; }, kill: 1.6, gear: { weapon: 'gloxo' } },
  lua: { cls: 'bon', i: 13, lv: 14, foes: ['daubong', 'voibong', 'kemhong'], act: () => draw([[0, 1], [0.95, -0.8], [-0.95, -0.8], [0, 1]], 0.36), tail: 1.9 },
  cui: { cls: 'voi', i: 12, lv: 10, foes: ['xebu', 'xechua'], act: () => act().hold(0.8, { face: 'wow' }).go(POSE.rest, 0.16, { dy: 0.95 }, 'out').hold(0.75).go(POSE.rest, 0.3, { dy: 0, face: 'joy' }).hold(0.6), foe: 'sweep' },
  long1: { cls: 'long', i: 6, lv: 20, foes: ['kem', 'bogo', 'bogo', 'kem'], act: () => sign('vee'), tail: 2.6, hp: 60, quiet: 1, gear: { weapon: 'bua' } },
  long2: { cls: 'long', i: 2, lv: 20, foes: ['khung', 'sung'], act: () => sign('rock'), tail: 2.4, foe: 'swing', foeAt: [12, 38], hp: 20, quiet: 1, gear: { weapon: 'bua' } },
  long3: { cls: 'long', i: 6, lv: 20, foes: ['bogo', 'donut', 'kem'], act: () => sign('thumb'), tail: 2, hurt: 0.4, gear: { weapon: 'bua' } },
  bon1: { cls: 'bon', i: 13, lv: 20, foes: ['voibong', 'kemhong', 'baunhung', 'daubong'], act: () => sign('rock'), quiet: 1, tail: 2.4, kill: 1.2, gear: { weapon: 'chi' } },
  bon2: { cls: 'bon', i: 14, lv: 20, foes: ['so5', 'so3', 'so8'], act: () => act().go(POSE.hips, 0.35, { face: 'stern' }).hold(1.4).go(POSE.rest, 0.4, { face: 'joy' }), tail: 1.8, quiet: 1, low: true, gear: { weapon: 'gnam' } },
  voi1: { cls: 'voi', i: 3, lv: 20, foes: ['robo', 'khoi', 'thap'], act: () => blow(sign('rock'), 2), tail: 0.6, quiet: 1, kill: 8, gear: { weapon: 'laze' } },
  voi2: { cls: 'voi', i: 4, lv: 20, foes: ['xuc', 'co', 'quay'], act: () => blow(sign('vee'), 3), tail: 0.4, quiet: 1, kill: 2.4, gear: { weapon: 'laze' } },
  tin1: { cls: 'tinzin', i: 7, lv: 20, foes: ['ufo', 'alien', 'tenlua', 'ufo'], act: () => sign('rock'), tail: 3, hp: 20, quiet: 1, gear: { weapon: 'gnam' } },
  tin2: { cls: 'tinzin', i: 12, lv: 20, foes: ['xexuc', 'xebu', 'maybay', 'xebanh'], act: () => sign('thumb'), tail: 2.5, kill: 1, quiet: 1, gear: { weapon: 'gnam' } },
  bis1: { cls: 'bisoc', i: 1, lv: 20, foes: ['moto', 'xe', 'bay', 'cuuhoa'], act: () => blow(sign('vee'), 3), quiet: 1, tail: 0.4, kill: 1.4 },
  bis2: { cls: 'bisoc', i: 5, lv: 20, foes: ['cua', 'camap', 'sua', 'camapxanh'], act: () => blow(sign('rock', sign('vee')), 2), quiet: 1, tail: 0.8, kill: 2.2 },
  gau: { cls: 'voi', i: 10, lv: 8, foes: ['bo', 'cuu'], act: () => act().go(POSE.heart, 0.4, { L: 'palm', R: 'palm' }).hold(1.5).go(POSE.rest, 0.35, { face: 'laugh' }), tail: 1.8, hurt: 0.3, blind: 1 },
  dmd: { cls: 'bon', i: 15, lv: 12, boss: true, act: () => act().go(POSE.fight, 0.3, { face: 'joy' }).hold(0.4, { face: 'wow' }).go(POSE.ears, 0.25, { face: 'grit', L: 'palm', R: 'palm' }, 'out').hold(3), foe: 'fire' },
};
export const perform = (id) => { const S = SHOTS[id], a = S.act(); if (S.tail) a.hold(S.tail); return a.f; };

/* ---------- inside the game ---------- */
const shown = (lm, side, pts) => { const w = lm[side === 'L' ? 15 : 16], r = 0.13, xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), k = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 1.25, x0 = (Math.max(...xs) + Math.min(...xs)) / 2 - k / 2, y0 = (Math.max(...ys) + Math.min(...ys)) / 2 - k / 2; return { side, points: pts.map((p) => ({ x: (p.x - x0) / k, y: (p.y - y0) / k, z: 0 })), box: [w.x - r / A, w.y - 0.05 - r, 2 * r / A, 2 * r] }; };
let now = 0, log = [], list = [], S = null; const born = new WeakMap();
const css = `#keys,#map,#eye,#right,#foe,#help,#me,#way,[aria-label="Tạm dừng"],#pause,#mark,#turn,#move,body.quiet #shout,.pop.sticker { display:none !important; }`;
const anims = () => { for (const p of document.querySelectorAll('.pop')) if (p.textContent.startsWith('Sticker')) p.classList.add('sticker'); for (const a of document.getAnimations()) { if (a.playState === 'finished') continue; if (!born.has(a)) { born.set(a, now - 1); a.pause(); } const t = ((now - born.get(a)) * 1000) / FPS, e = a.effect.getComputedTiming().endTime; if (t >= e) a.finish(); else a.currentTime = t; } }; // CSS motion follows the film, not the clock on the wall
const feed = (q) => { const lm = person(q.j, { dx: q.dx, dy: q.dy }, 0.004); D.onPose([lm], A, D.T); if (now % 2 && !S.blind) for (const s of ['L', 'R']) { const [o, x] = HANDS[q[s]], p = roll(make(o, x ?? {}, rnd() * 3, 1, 0.008), s === 'L' ? q.wrist : 0); D.signs.feed(s, p, D.T); D.eye.hand(shown(lm, s, p), D.T); } };
const care = () => { const { G } = D; if (!S.free) { G.P.hp = Math.max(G.P.hp, D.d().hp * (S.hurt ?? 1)); } G.P.mana = D.d().mana; for (const f of G.foes) if (f.st !== 'dead') { if (!S.weak && !S.kill && !S.hp) f.hp = f.max; if (S.low) f.hp = f.max * 0.3; if (!f.act) f.rest = 9; } };
export function start(id) {
  S = SHOTS[id]; list = perform(id); now = 0; log = []; const { G, sound, Rpg } = D, h = () => D.h(); if (!document.getElementById('film')) { const s = document.createElement('style'); s.id = 'film'; s.textContent = css; document.head.append(s); for (const k of ['play', 'tone', 'jingle', 'hush']) { const was = sound[k].bind(sound); sound[k] = (...a) => { if (k === 'hush') return; if (k !== 'jingle') log.push([now, k, ...a.filter((v) => typeof v !== 'object')]); return k === 'jingle' ? was(...a) : k === 'play' ? { gain: { setTargetAtTime() {} } } : null; }; } sound.music = () => {}; }
  document.getElementById('dlg').close(); D.setCls(S.cls); while (h().lv < S.lv) { Rpg.gain(h(), 200); while (h().pts) Rpg.spend(h(), ['str', 'vit', 'agi', 'wis'][h().pts % 4]); } h().xp = 0; h().sp = 0; Object.assign(h().gear, S.gear); D.setCls(S.cls); D.toHub(); D.startRun(S.i); if (S.boss) { G.run.n = Rpg.rowsOf(G.run.D) + 1; G.run.col = 1; D.enter(); } D.asCam(); D.dress(); D.tracker.calibrating = false; const still = { ...list[0], j: REST, L: 'fist', R: 'fist', dx: 0, dy: 0 };
  const idle = (sec) => { for (let i = 0; i < sec * FPS; i++) { feed(still); D.step(1 / 60); D.step(1 / 60); now++; if (G.foes.length && G.P) care(); } }; idle(S.boss ? 5.5 : 2.6); if (S.foes) { G.foes.forEach((f) => f.toy.dispose()); D.spawn(S.foes.map((q) => [q]), S.lv); G.run.ph = 'fight'; const n = S.weak ?? S.kill; if (S.hp) for (const f of G.foes) f.hp = f.max = S.hp; if (n) for (const f of G.foes) f.hp = f.max = (D.d().atk + D.d().spell) * n; } idle(S.ready ?? 1.8); document.getElementById('dlg').close(); if (S.hurt) G.P.hp = D.d().hp * S.hurt; for (const k in G.cd) G.cd[k] = 0; document.querySelectorAll('.pop').forEach((e) => e.remove()); document.getElementById('shout').hidden = true;
  document.body.classList.toggle('quiet', !!S.quiet); now = 0; log = []; if (S.foe && !S.foeAt) blowBy(); anims(); return list.length;
}
const blowBy = (i = 0) => { const f = D.G.foes[i], W = { swing: 1.05, sweep: 1.2, fire: 1.75 }; f.act = { id: S.foe, k: 0, w: W[S.foe], done: false }; };
export function step(n = 1) { for (let i = 0; i < n && now < list.length; i++) { if (S.foeAt?.includes(now)) blowBy(S.foeAt.indexOf(now)); feed(list[now]); D.step(1 / 60); D.step(1 / 60); care(); now++; anims(); } D.draw(); return now; }
export const sounds = () => log;
