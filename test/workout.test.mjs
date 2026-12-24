// node test/workout.test.mjs: every workout, done by a stick person in front of the real body reader, and by one who only stands there
import assert from 'node:assert/strict';
import { PoseTracker } from '../js/pose.js';
import { Moves } from '../js/gesture.js';
import { WORK, NONE, work, sense, BREATH, IDLE } from '../js/workout.js';
import { CARDS } from '../js/deep.js';
import { person, follow, REST, A, FPS } from './puppet.js';

export function play(id, { lag = 0.12, idle = false, seed = 1, wrong = false } = {}) { // lag: how long the person takes to follow the coach
  const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), tr = new PoseTracker(), mv = new Moves(), w = work(id, R), body = follow(id, { lag, idle, wrong }); tr.body.fixed = true; let t = 0, acc = 0;
  const see = (j, o) => { tr.update([person(j, o, 0.012)], A, t); mv.feed(tr.body, t); }; for (; t < 1.2; t += 1 / FPS) see(REST, {}); tr.calibrating = false; tr.body.takeJump(); const t0 = t;
  while (!w.over && t - t0 < 70) { // the camera at its own pace, the game at 60 a second
    see(...body(t, w)); const [l, r] = [mv.off, mv.main]; for (acc += 60 / FPS; acc >= 1; acc--) w.tick(1 / 60, sense(tr.body, l, r)); t += 1 / FPS;
  }
  return { id, n: w.n, of: w.of, miss: w.miss, stars: w.stars, secs: +(t - t0).toFixed(1), over: w.over };
}
for (const id in WORK) {
  const done = [0.08, 0.2, 0.3].map((lag, s) => play(id, { lag, seed: s * 77 + 5 })), lazy = play(id, { idle: true }); console.log(id.padEnd(8), done.map((q) => `${q.n}/${q.of} miss ${q.miss} ★${q.stars} ${q.secs}s`).join(' | '), '  still:', `${lazy.n} miss ${lazy.miss} ★${lazy.stars} ${lazy.secs}s`);
  assert(CARDS[WORK[id].badge]?.gym, id + ' has its badge'); for (const q of done) assert(q.over && q.stars >= 2 && q.secs < 45, `${id} can be done: ${JSON.stringify(q)}`); assert(done.some((q) => q.stars === 3), id + ' can be done well'); assert(lazy.over && lazy.stars === 0 && lazy.secs < 30, `${id}: standing still earns nothing: ${JSON.stringify(lazy)}`);
}
{ const q = play('wall', { wrong: true }); assert(q.stars < 2, 'one shape does not fit every hole'); } { const q = play('beat', { wrong: true }); assert(q.stars < 2, 'one shape is not a dance'); }
{ const w = work('squat'); for (let i = 0; i < 600; i++) w.tick(1 / 60, { ...NONE, crouch: 0.4 + 0.15 * Math.sin(i) }); assert.equal(w.n, 0, 'bobbing half way counts nothing'); }
{ let k = 0; const w = work('breath'); while (!w.over) { w.tick(1 / 60, { ...NONE, arms: w.guide }); k++; } assert(w.stars === 3 && Math.abs(k / 60 - BREATH * 4) < 0.1); } assert(IDLE > 8);
console.log('workout tests passed');
