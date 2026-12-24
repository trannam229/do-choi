// node test/gesture.test.mjs : a stick fighter goes through the real tracker, with noise, at webcam speed.
import assert from 'node:assert/strict';
import { PoseTracker } from '../js/pose.js';
import { classify, Signs, twist, Reach } from '../js/signs.js';
import { Moves, Seal, Rune, RUNES, POSES, aim, axis, match, TUNE, SHAPES, sketch } from '../js/gesture.js';
import { A, FPS, rnd, REST, FIGHT, person, make, roll, mix, HANDS as K } from './puppet.js';
function fighter(style = 'sword') {
  const T = new PoseTracker(), M = new Moves(); M.style = style; let t = 1, cur = REST; const got = [];
  const step = (j, body) => { t += 1 / FPS; T.update([person(j, body)], A, t); M.feed(T.body, t); got.push(...M.take()); };
  const go = (to, sec, body) => { const from = cur, n = Math.max(1, Math.round(sec * FPS)); for (let i = 1; i <= n; i++) step(mix(from, to, i / n), body); cur = mix(cur, to, 1); };
  go(REST, 2); T.calibrating = false; return { T, M, go, hold: (s, b) => go(cur, s, b), clear: () => got.splice(0), step, get t() { return t; } };
}
const only = (list, type, why) => { assert.equal(list.length, 1, `${why}: one move, got ${JSON.stringify(list.map((e) => e.kind ?? e.type))}`); assert.equal(list[0].kind ?? list[0].type, type, why); return list[0]; };

{ // eight cuts, each read once and in the right direction
  for (let deg = 0; deg < 360; deg += 45) { const f = fighter(), c = Math.cos(deg * Math.PI / 180), s = Math.sin(deg * Math.PI / 180), P = (k) => ({ r: [0.35 + c * k, -0.1 + s * k, 0.5], re: [0.6 + c * k * 0.5, -0.4 + s * k * 0.4, 0.2] });
    f.go(P(-0.95), 0.7); f.hold(0.3); f.clear(); f.go(P(0.95), 0.2); f.hold(0.35); const e = only(f.clear(), 'slash', 'cut at ' + deg); assert(aim(e.deg, deg) > 0.7 && axis(e.deg) === axis(deg) || deg % 90, `direction ${deg} read as ${e.deg | 0}`); }
}
{ const f = fighter(); f.go({ r: [0.5, -0.2, 0.1], re: [0.7, -0.6, 0] }, 0.6); f.hold(0.3); f.clear(); f.go({ r: [0.35, 0, 1.4], re: [0.45, -0.1, 0.7] }, 0.2); f.hold(0.3); only(f.clear(), 'thrust', 'stab'); }
{ const f = fighter(); f.go({ l: [-0.2, 1.3, 0], r: [0.2, 1.3, 0], le: [-0.5, 0.7, 0], re: [0.5, 0.7, 0] }, 0.5); f.hold(0.3); assert.equal(f.clear().length, 0, 'raising both hands is not a cut'); f.go({ l: [-0.2, -0.7, 0.4], r: [0.2, -0.7, 0.4], le: [-0.5, -0.4, 0], re: [0.5, -0.4, 0] }, 0.2); f.hold(0.3); only(f.clear(), 'slam', 'two-hand slam'); }
{ const f = fighter(); f.go({ l: [-0.1, 0.3, 0.4], le: [-0.6, -0.4, 0.1] }, 0.2); f.hold(0.2); assert(f.M.guard && f.t - f.M.guardAt < 0.45, 'shield up'); assert.equal(f.clear().length, 0, 'raising the shield is not a cut'); f.go(REST, 0.3); f.hold(0.2); assert(!f.M.guard, 'shield down');
  f.hold(0.5, { dx: 0.7 }); assert.equal(f.M.dodge, 1, 'lean right'); f.hold(0.5, { dx: -0.7 }); assert.equal(f.M.dodge, -1); f.hold(0.6, { dy: 0.75 }); assert(f.M.duck, 'squat'); assert.equal(f.clear().length, 0, 'dodging is not attacking');
  f.hold(0.5); f.go({ r: [0.1, 0.5, 0.2], re: [0.7, -0.1, 0.1] }, 0.6); f.hold(0.8); assert(f.M.sip > 0.5, 'drinks'); assert.equal(f.clear().length, 0, 'drinking is not attacking'); }

const PUNCH = { // from guard, blow, and the hand that throws it
  straight: { l: [[-0.35, 0.3, 0.35], [-0.2, 0.25, 1.5], [-0.35, 0.1, 0.8]], r: [[0.35, 0.3, 0.3], [0.2, 0.25, 1.5], [0.35, 0.1, 0.8]] },
  hook: { l: [[-0.95, 0.2, 0.4], [0.25, 0.3, 0.7], [-0.4, 0.2, 0.4]], r: [[0.95, 0.2, 0.4], [-0.25, 0.3, 0.7], [0.4, 0.2, 0.4]] },
  upper: { l: [[-0.4, -0.7, 0.3], [-0.2, 0.55, 0.6], [-0.35, -0.2, 0.3]], r: [[0.4, -0.7, 0.3], [0.2, 0.55, 0.6], [0.35, -0.2, 0.3]] },
};
for (const kind in PUNCH) for (const s of ['l', 'r']) { const f = fighter('fist'), [a, b, e] = PUNCH[kind][s]; f.go(FIGHT, 0.6); f.go({ [s]: a }, 0.4); f.hold(0.3); f.clear(); f.go({ [s]: b, [s + 'e']: e }, 0.16); f.hold(0.12); f.go(FIGHT, 0.3); f.hold(0.3);
  const m = only(f.clear(), kind, `${s} ${kind}`); assert.equal(m.hand, s === 'l' ? 'lead' : 'rear'); assert(m.q > 0.75, `clean ${kind} scores ${m.q}: ${m.tip}`); assert(f.M.guard, 'back to guard'); }
{ const f = fighter('fist'); f.go({ ...FIGHT, l: [-0.7, -1.2, 0], le: [-0.6, -0.7, 0] }, 0.6); f.hold(0.3); f.clear(); f.go({ r: [0.2, 0.25, 1.5], re: [0.35, 0.1, 0.8] }, 0.16); f.hold(0.2); const m = only(f.clear(), 'straight', 'open guard'); assert(/cằm/.test(m.tip) && m.q < 0.75, 'the coach notices the dropped hand'); }
{ // 1-2-3 at speed
  const f = fighter('fist'); f.go(FIGHT, 0.6); f.hold(0.3); f.clear(); const L = PUNCH.straight.l, R = PUNCH.straight.r, H = PUNCH.hook.l; f.go({ ...FIGHT, l: L[1], le: L[2] }, 0.14); f.go(FIGHT, 0.14); f.go({ ...FIGHT, r: R[1], re: R[2] }, 0.14); f.go({ ...FIGHT, l: H[0] }, 0.2); f.go({ ...FIGHT, l: H[1], le: H[2] }, 0.16); f.hold(0.2);
  assert.deepEqual(f.clear().map((e) => e.kind + ' ' + e.hand), ['straight lead', 'straight rear', 'hook lead'], 'one, two, three'); }

{ // seals: every pose is told apart, exact beats sloppy
  const seals = { fire: 'cactus', hug: 'roof', ice: 'wide', bolt: 'sky', milk: 'plug', cheer: 'hero', tame: 'hips' }, bend = (p, d) => ({ L: { a: p.L.a + d, b: p.L.b + d }, R: { a: p.R.a + d, b: p.R.b + d } });
  const cast = (pose, d = 0) => { const s = new Seal(), b = { present: true, arms: bend(POSES[pose], d) }; for (let i = 0; i < 40; i++) assert.equal(s.update(b, seals, 0, 1 / 30), null); return s.update(b, seals, 9, 1 / 30); };
  for (const a in POSES) for (const b in POSES) if (a !== b) assert(match(POSES[a], POSES[b]) < TUNE.sealOn, `${a} and ${b} are too alike`);
  const arms = (j) => { const T = new PoseTracker(); for (let i = 0; i < 20; i++) T.update([person(j)], A, 1 + i / FPS); return T.body.arms; }; for (const id in seals) for (const [n, j] of [['rest', REST], ['boxing guard', FIGHT], ['sword guard', { ...REST, l: [-0.1, 0.3, 0.4], le: [-0.6, -0.4, 0.1] }]]) assert(match(arms(j), POSES[seals[id]]) < TUNE.sealOn, `${n} looks like ${id}`);
  for (const id in seals) assert.equal(cast(seals[id])?.id, id); assert(cast('cactus').quality > 0.99 && cast('cactus', 0.5).quality < 0.85); }
for (const id in RUNES) { const r = new Rune(id), bad = new Rune(id); for (const [x, y] of r.path) r.move(x, y); assert(r.done && r.accuracy > 0.9, `${id} traced ${r.accuracy}`); for (const [x, y] of bad.path) for (let k = 0; k < 2; k++) bad.move(x + 0.2, y + 0.05); assert(bad.accuracy < r.accuracy - 0.2, `${id} sloppy ${bad.accuracy}`); }
for (const style of ['sword', 'fist']) { // palms together at the belly, then pushed out
  const f = fighter(style), cup = { l: [-0.12, -0.45, 0.5], r: [0.12, -0.45, 0.5], le: [-0.65, -0.6, 0], re: [0.65, -0.6, 0] }, out = { l: [-0.15, 0, 1.6], r: [0.15, 0, 1.6], le: [-0.4, -0.2, 0.8], re: [0.4, -0.2, 0.8] };
  f.go(cup, 0.4); f.hold(1.6); assert(f.M.cup > 1.2, 'charging ' + f.M.cup); assert.equal(f.clear().length, 0, 'charging hits nobody'); f.go(out, 0.2); f.hold(0.3); const e = f.clear(); assert(e.length === 1 && e[0].type === 'beam' && e[0].charge > 0.8, style + ' cannon ' + JSON.stringify(e));
  f.go(REST, 0.5); f.hold(1); assert(f.clear().every((x) => x.type !== 'beam') && f.M.cup === 0, 'rest is not a cannon'); }
{ // drawings: every shape, wobbly, tilted, stretched, from any corner, either way, not quite closed
  for (const id in SHAPES) for (let n = 0; n < 24; n++) { const S = SHAPES[id]; let p = []; for (let i = 1; i < S.pts.length; i++) for (let k = 0; k < 40 / S.pts.length; k++) { const q = k / (40 / S.pts.length); p.push(S.pts[i - 1].map((v, j) => v + (S.pts[i][j] - v) * q)); } if (S.closed) { const s = n * 5 % p.length; p = [...p.slice(s), ...p.slice(0, s)].slice(0, n % 3 ? undefined : -2); } if (n % 2) p.reverse(); const a = rnd() * 0.22, sx = 200 * (1 + rnd() * 0.2); p = p.map(([x, y]) => [(x * Math.cos(a) - y * Math.sin(a)) * sx + rnd() * 14 + 500, (x * Math.sin(a) + y * Math.cos(a)) * 200 + rnd() * 14 - 300]); const r = sketch(p); assert(r.id === id && r.score > TUNE.sketch, `${id} #${n} read as ${r.id} ${r.score}`); }
  const line = Array.from({ length: 20 }, (_, i) => [i * 10, i * 2]), mess = Array.from({ length: 30 }, () => [rnd(), rnd()]); for (const p of [line, mess]) assert(sketch(p).score < TUNE.sketch, 'scribble is not a spell'); }
for (const style of ['sword', 'fist']) { const f = fighter(style), wide = { l: [-0.8, 0.2, 0.4], r: [0.8, 0.2, 0.4], le: [-0.8, -0.4, 0], re: [0.8, -0.4, 0] }, shut = { l: [-0.12, 0.2, 0.5], r: [0.12, 0.2, 0.5], le: [-0.6, -0.4, 0], re: [0.6, -0.4, 0] };
  f.go(wide, 0.5); f.hold(0.3); f.clear(); f.go(shut, 0.16); f.hold(0.3); only(f.clear(), 'clap', style + ' clap'); f.go(REST, 0.5); f.hold(0.4); f.clear(); f.go({}, 0.16, { dy: -0.4 }); f.hold(0.1, { dy: -0.4 }); f.hold(0.4); only(f.clear(), 'stomp', style + ' jump'); f.go(style === 'fist' ? FIGHT : shut, 0.8); assert.equal(f.clear().length, 0, 'slow hands do not clap'); }
for (const lefty of [false, true]) for (const style of ['sword', 'fist']) { // hands over the ears, arms folded, and nothing else read as either
  const f = fighter(style), ears = { l: [-0.42, 0.72, 0.05], r: [0.42, 0.72, 0.05], le: [-0.95, 0.2, 0], re: [0.95, 0.2, 0] }, fold = { l: [0.3, -0.55, 0.3], r: [-0.28, -0.48, 0.35], le: [-0.55, -0.68, 0.1], re: [0.55, -0.68, 0.1] }, cup = { l: [-0.14, -0.45, 0.4], r: [0.14, -0.45, 0.4], le: [-0.55, -0.7, 0], re: [0.55, -0.7, 0] }; f.M.lefty = lefty;
  f.go(ears, 0.4); f.hold(0.4); assert(f.M.ears && !f.M.fold && f.t - f.M.earsAt > 0.3, 'covers the ears'); f.go(fold, 0.5); f.hold(0.4); assert(f.M.fold && !f.M.ears, 'folds the arms'); assert.equal(f.clear().length, 0, 'neither is an attack'); for (const p of [REST, FIGHT, cup]) { f.go(p, 0.5); f.hold(0.4); assert(!f.M.ears && !f.M.fold, 'back to normal'); } }
{ // finger signs: a made-up hand, turned, shaken and seen from near or far
  for (const k in K) for (const rot of [-20, 0, 20]) for (const size of [0.1, 1]) assert.equal(classify(make(...K[k].concat(K[k][1] ? [] : [{}]), rot, size, size * 0.012)), k, `${k} turned ${rot}`);
  const S = new Signs(); S.feed('R', make(...K.vee, {}), 1); assert.equal(S.get('R', 1), null, 'one frame is not enough'); S.feed('R', make(...K.vee, {}), 1.08); S.feed('R', null, 1.16); S.feed('R', make(...K.vee, {}), 1.24); assert.equal(S.has('vee', 1.3), 'R'); assert(S.held('R', 1.5) > 0.4); assert.equal(S.get('R', 2.2), null, 'forgets a lost hand'); S.feed('R', make(...K.fist, {}), 3); assert.equal(S.get('R', 3), null, 'an old sign does not come back'); }
{ // the free hand as a lever: a turning wrist winds, a shaking one does not
  const D = Math.PI / 180, jitter = (p, n) => p.map((q) => ({ x: q.x + rnd() * n, y: q.y + rnd() * n, z: q.z + rnd() * n })), near = (a, b, why) => assert(Math.abs(a - b) < 0.12, `${why}: ${a}`);
  const pinch = (rot = 0) => make(...K.pinch, rot); near(Math.abs(twist(pinch(-20), pinch(20))), 40 * D, 'flat in the picture'); near(Math.abs(twist(roll(pinch(), -30), roll(pinch(), 30))), 60 * D, 'about the forearm'); near(Math.abs(twist(roll(pinch(), 60), roll(pinch(), 110))), 50 * D, 'past the edge of the hand');
  const S = new Signs(); for (let i = 0; i < 60; i++) S.feed('L', jitter(pinch(), 0.012), 1 + i / 12); assert(S.h.L.turn < 0.5, `a still hand winds nothing: ${S.h.L.turn}`);
  for (const [name, at] of [['slow turn', (i) => roll(pinch(), i * 3)], ['back and forth', (i) => roll(pinch(), 45 * Math.sin(i * 0.8))], ['like a key in a lock', (i) => pinch(40 * Math.sin(i * 0.8))]]) { const s = new Signs(); for (let i = 0; i < 24; i++) s.feed('L', jitter(at(i), 0.01), 1 + i / 12); assert(s.h.L.turn > 0.9, `${name}: ${s.h.L.turn}`); }
  const R = new Reach(), q = { sign: 'palm', up: true, free: true, turn: 0, low: false, seen: true }, run = (o, secs, ok = () => true) => { const l = []; for (let i = 0; i < secs * 30; i++) { const e = R.tick(1 / 30, { ...q, ...o }, ok); if (e) l.push(e); } return l.join(); };
  assert.equal(run({}, 0.4), '', 'a palm shown for a moment is only a palm'); assert.equal(run({ sign: null }, 0.4), ''); assert.equal(run({}, 1, () => false), '', 'not while it is recharging'); assert.equal(run({ up: false }, 1), ''); assert.equal(run({ free: false }, 1), '', 'blocking is not reaching');
  assert.equal(run({}, 1), 'on'); assert.equal(R.tool, 'claw'); assert.equal(run({ sign: 'fist' }, 0.5), 'shut'); assert.equal(run({ sign: null, seen: false }, 0.5), '', 'a hand lost for a moment keeps hold'); assert.equal(run({}, 0.5), 'open'); assert.equal(run({ sign: null, seen: false }, 1.2), 'off'); assert.equal(R.tool, null);
  assert.equal(run({ sign: 'pinch' }, 1), 'on'); assert.equal(R.tool, 'wind'); R.tick(1 / 30, { ...q, sign: 'pinch', turn: 0.4 }, () => true); assert.equal(R.turn, 0.4); assert.equal(run({ sign: 'fist' }, 0.3), '', 'fingers may close while winding'); assert.equal(run({}, 0.2), 'off'); assert.equal(run({ sign: 'pinch' }, 1), 'on'); assert.equal(run({ sign: 'pinch', low: true }, 0.2), 'off', 'hand down lets go'); }
console.log('gesture tests passed');
