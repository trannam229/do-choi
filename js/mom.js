// The fight with DMD, the lady of the house: a scream of fire, burning words, the flying slipper, one two three, and making up at the end.
// She is family: nothing here cracks or cuts her. g: what the game lends (see the call in game.js).
import * as THREE from 'three';
import { slipper } from './noel.js';
import { toy } from './sculpt.js';
import { LAST } from './dmd.js';
import { FIGHT_Z } from './rooms.js';
import { $, figure, pop } from './ui.js';
const V = THREE.Vector3, { damp, lerp, clamp } = THREE.MathUtils, rnd = (a, b) => a + Math.random() * (b - a), pick = (l) => l[Math.floor(Math.random() * l.length)];
export const HOLDS = { fire: 2.2, burn: 1.7, word: 1.5 }, BREATH = { fire: 1 + LAST.fire, burn: 1 + LAST.burn }; // seconds a long blow lasts; where in it the breath runs out
export const TICKLE = ['CHỌC LÉT!', 'HÌ HÌ!', 'HA HA!', 'PHÌ CƯỜI!', 'NHỘT QUÁ!'];
const SAID = ['DỌN ĐI!', 'ĐI NGỦ!', 'ĂN CƠM!', 'TẮT TI VI!', 'RỬA TAY!', 'HỌC BÀI!', 'ĐÁNH RĂNG!', 'ĐI TẮM!'], LIT = 1.03;

export function Mom(g) {
  const { G, fx, lens, sound, scene, cam } = g, face = new V(), aim = new V(), p = new V(), v = new V(), A = new V(), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const tint = [[g.sky.color, '#ff9a5c', '#ffd9a8'], [g.sky.groundColor, '#ff6a2b', '#ffb98a'], [g.sun.color, '#ff8a3c', '#ffd08a']].map(([c, a, b]) => ({ c, base: c.clone(), hot: new THREE.Color(a), warm: new THREE.Color(b) })); let heat = 0, warm = 0, voice = null;
  const screen = (w) => { A.copy(w).project(cam); return [A.x, A.y]; }, over = (w, text, cls, life, dy = 0) => { const [x, y] = screen(w); return pop(text, clamp((x + 1) / 2 * innerWidth, 120, innerWidth - 120), clamp((1 - y) / 2 * innerHeight + dy, 110, innerHeight - 170), cls, life); };

  /* ---------- fire: a deep breath, then everything out ---------- */
  function flames(a, dt, sweep) { // tongues that reach the player; hands on the ears split them
    const n = Math.min(9, dt * (calm.matches ? 110 : 270)), part = a.id === 'fire' && g.I().ears; for (let i = 0; i < n; i++) { p.set(rnd(-0.1, 0.1), rnd(-0.08, 0.08), 0).add(face); const q = Math.random() * 6.283, r = part ? rnd(1.7, 2.8) : i % 3 ? rnd(0, 0.9) : rnd(1.1, 2.1), life = rnd(0.42, 0.62); if (sweep === undefined) aim.set(cam.position.x + Math.cos(q) * r, cam.position.y - 0.1 + Math.sin(q) * r * 0.75, cam.position.z - (part || !(i % 3) ? 0.6 : 1.35)); else aim.set(G.x + sweep * 5.4 + rnd(-0.7, 0.7), 1.62 + rnd(-0.25, 0.4), G.z - 1.2);
      fx.fire(p, v.copy(aim).sub(p), life, rnd(0.45, 0.95)); }
    if (Math.random() < 0.5) { v.copy(aim).sub(face).normalize(); fx.burst(face, '#ffb02b', 2, 9, { dir: v, spread: 0.3, size: 0.04, grav: -1, life: 0.7 }); }
  }
  function breathe(f, a, dt) {
    const J = g.I(); f.toy.jawAt.getWorldPosition(face); if (a.k < LIT) { if (!a.in && (1 - a.k) * a.w <= 1.42) { a.in = true; sound.play('gasp', 0.8); } if (a.k > 0.2) fx.gather(face, pick(['#ffd33d', '#ff8420', '#fff3c9']), 3, 2.6); return; }
    if (!a.lit) { Object.assign(a, { lit: true, tick: 0, wave: 0, side: 1, bad: 0, ok: 0 }); voice = sound.play('scream', 1); sound.play('fire', 0.7, 0.7); g.jolt(0.9); over(face, a.id === 'burn' ? 'HÀÀÀÀ!' : 'AAAAAA!', 'scream', 1500, -70); }
    if (a.k > BREATH[a.id]) { if (!a.out) { a.out = true; if (a.id === 'fire' && !a.bad && a.ok) { g.shout('CHẶN TIẾNG THÉT!', 'DMD hết hơi rồi, tới đi!', 'good', 1.8); sound.play('shine', 0.7); g.fury(16); g.job('perfect'); g.practice('guard', 1); f.stun(1.9); g.poise(f, 24); } } return; }
    const s = clamp((a.k - LIT) / (BREATH[a.id] - LIT), 0, 1), sweep = a.id === 'burn' ? lerp(-1, 1, s) : undefined; flames(a, dt, sweep); g.jolt(0.3);
    if ((a.wave += dt) > 0.2) { a.wave = 0; const [x, y] = screen(face); if (!calm.matches) lens.shock(x, y, 0.55); const k = Math.random(); a.side *= -1; g.smash(p.set(sweep === undefined ? a.side * rnd(3, 5.5) : clamp(sweep * 6, -6, 6), rnd(0.5, 1.6), lerp(f.p.z, G.z, 0.3 + 0.6 * k)), 1.5, 1, v.set(a.side * 0.5, 0.4, 0.5)); }
    if (a.id === 'burn') { if (!a.done && sweep > -0.1) { a.done = true; const go = (again) => { let r = g.defend('burn'); if (r === 'none' && !again) return g.later(g.byCam() ? 0.12 : 0.05, () => go(true)); if (!G.P || G.P.hp <= 0 || f.st === 'dead') return; if (r === 'none' && G.P.net > 0) r = 'miss'; r = g.spare(r); if (r === 'none') g.hurt(f.dmg * 1.1, 'NÓNG!'); else g.verdict(f, r, f.heart(), 0); }; go(); } return; }
    if ((a.tick += dt) < 0.3) return; a.tick = 0; let r = a.safe ? 'cover' : g.defend('fire'); if (r === 'none' && (G.P.net > 0 || g.spare(r) !== 'none')) { a.safe = true; r = 'cover'; } // one bubble holds for the whole breath
    if (r === 'cover') { a.ok++; g.fury(2); if (a.ok === 1) g.say('KHÔNG NGHE!', p.set(G.x, 1.5, G.z - 2), 'good'); } else { a.bad++; g.hurt(f.dmg * (r === 'half' ? 0.17 : 0.34), r === 'half' ? 'Đỡ không nổi!' : 'NÓNG!'); }
  }

  /* ---------- one, two, three ---------- */
  function counting(f, a, was) { for (const n of [1, 2, 3]) if (was < n * 0.31 && a.k >= n * 0.31) { f.toy.head.getWorldPosition(face); over(face.setY(face.y + 0.9), String(n), 'num', 850); sound.play('tom', 0.8, 0.9 + n * 0.12); sound.tone('square', 300 * 1.19 ** (n * 2), 300 * 1.19 ** (n * 2), 0.16, 0.08); g.jolt(0.08 + n * 0.08); } }
  function counted(f, again) {
    const r = g.defend('count'); if (r === 'none' && !again) return g.later(g.byCam() ? 0.14 : 0.06, () => { if (f.st !== 'dead' && G.P?.hp > 0) counted(f, true); });
    if (r === 'fold') { const w = f.heart(); g.shout('NGOAN!', '', 'good', 1.3); fx.hearts(w, 12, 1.1); sound.jingle([72, 76, 79, 84], 0.06, 0.18); g.fury(16); g.job('perfect'); g.practice('guard', 1); f.stun(1.7); g.poise(f, 26); return g.harm(f, g.d().atk * 1.8, { cls: 'big' }); }
    sound.play('slap', 1, 0.8); g.quake(p.set(G.x, 0, G.z - 1.6).clone(), 1.5, 2); const s = r === 'half' ? 'half' : g.spare(r); if (s === 'none' || s === 'half') g.hurt(f.dmg * (s === 'half' ? 0.7 : 1.5), s === 'half' ? 'Suýt!' : 'HƯ NÈ!');
  }

  /* ---------- words that burn, and the slipper ---------- */
  const card = {}, words = (text) => (card[text] ??= (() => { const c = document.createElement('canvas'), x = c.getContext('2d'), font = '400 108px "Paytone One", "Baloo 2", system-ui'; x.font = font; const w = Math.ceil(x.measureText(text).width) + 72; c.width = w; c.height = 190; x.font = font; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.shadowColor = '#ff6a1f'; x.shadowBlur = 26; x.strokeStyle = '#7a1210'; x.lineWidth = 24; x.strokeText(text, 36, 104); x.shadowBlur = 0; const q = x.createLinearGradient(0, 42, 0, 156); for (const [k, col] of [[0, '#fff6b8'], [0.42, '#ffd23a'], [0.75, '#ff8a1f'], [1, '#ff4a1f']]) q.addColorStop(k, col); x.fillStyle = q; x.fillText(text, 36, 104);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const W = (w / 190) * 0.8, half = (s) => { const o = new THREE.PlaneGeometry(W, 0.4).translate(0, s * 0.2, 0), uv = o.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, uv.getY(i) * 0.5 + (s > 0 ? 0.5 : 0)); return o; }; return { mat: new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, color: new THREE.Color(1.35, 1.25, 1.15) }), geo: new THREE.PlaneGeometry(W, 0.8), halves: [half(1), half(-1)] }; })());
  const drift = (m, q, spin) => { let t = 0; fx.add(0.7, (k) => { const dt = k * 0.7 - t; t = k * 0.7; q.y -= 7 * dt; m.position.addScaledVector(q, dt); m.rotateZ(spin * dt); m.scale.multiplyScalar(1 - dt * 1.4); }, () => m.removeFromParent()); };
  let shoe = null, turn = 1, last = '';
  function toss(f, kind) {
    turn = -turn; const side = turn, y = f.toy; let m; if (kind === 'word') {
      let t = pick(SAID); while (t === last) t = pick(SAID); last = t; const c = words(t); m = new THREE.Mesh(c.geo, c.mat); m.renderOrder = 6; y.jawAt.getWorldPosition(m.position); sound.play('fire', 0.5, 1.3); sound.toy('honk'); g.jolt(0.15); const a = m.position.clone(), look = (k, m) => { m.quaternion.copy(cam.quaternion); m.rotateZ(Math.sin(k * 9 + side) * 0.09); };
      const wide = side * rnd(1.2, 1.9), rise = side > 0 ? 0.75 : -0.1; G.shots.push({ m, f, a, t: 0, dur: 1.25, mine: false, kind, tint: '#ff8420', back: (k, m) => { look(k, m); m.scale.setScalar(0.5 + k); fx.fire(m.position, v.set(0, 0, 0), 0.3, 0.3); }, fly: (k) => { m.position.x += Math.sin(k * Math.PI) * wide; m.position.y += Math.sin(k * Math.PI) * rise; m.scale.setScalar(lerp(1.75, 0.36, k ** 0.8) * Math.min(1, 0.25 + k * 6)); look(k, m); if (Math.random() < 0.7) fx.fire(p.copy(m.position).add(v.set(rnd(-0.7, 0.7) * m.scale.x, rnd(-0.1, 0.3), -0.1)), v.set(0, 0.5, -0.5), 0.34, rnd(0.2, 0.45) * m.scale.x); },
        cut: () => { c.halves.forEach((h, i) => { const q = new THREE.Mesh(h, c.mat); q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); q.renderOrder = 6; scene.add(q); drift(q, new V((i ? -1 : 1) * 1.1, i ? 0.4 : 1.9, -1), i ? 2.4 : -2.4); }); } });
    } else {
      m = new THREE.Mesh((shoe ??= { geo: slipper(), mat: toy({ gloss: 0.55 }) }).geo, shoe.mat); m.castShadow = true; y.arms.r.el.getWorldPosition(m.position); m.position.z += 0.6; if (y.held) { y.held.visible = false; g.later(1.8, () => { y.held.visible = true; }); } sound.play('swing', 1, 0.6); sound.play('slip', 0.8, 0.7); const spin = (k, n, m) => m.rotation.set(0.55, k * n, 0.4 * side); let beat = 0;
      G.shots.push({ m, f, a: m.position.clone(), t: 0, dur: 1.05, mine: false, kind, tint: '#d8ab52', back: (k, m) => { spin(k, -14, m); m.scale.setScalar(lerp(1.3, 2.8, k)); }, fly: (k) => { m.position.x += Math.sin(k * Math.PI) * 2.3 * side; m.position.y += Math.sin(k * Math.PI) * 0.45; spin(k, 21, m); m.scale.setScalar(lerp(3, 1.15, k)); if (Math.floor(k * 5) !== beat) { beat = Math.floor(k * 5); sound.play('swing', 0.35 + k * 0.4, 1); } if (Math.random() < 0.6) fx.burst(m.position, '#fff1c9', 1, 0.6, { size: 0.05, grav: 0 }); },
        cut: () => { const q = new THREE.Mesh(m.geometry, m.material); q.position.copy(m.position); q.quaternion.copy(m.quaternion); q.scale.copy(m.scale); scene.add(q); drift(q, new V(side * 3, 2.4, -1.5), 9); } });
    }
    scene.add(m);
  }

  /* ---------- she walks in ---------- */
  function march(f, dt) {
    const from = G.room.wall + 1.2, k = clamp((f.p.z - from) / Math.max(1, f.hz - from), 0, 1); if (!f.came) { f.came = true; G.room.roof?.(false); fx.smoke(p.set(0, 1.6, from), '#fff8ea', 26, 4, 1.3, 1.4); sound.play('boom', 1, 0.7); g.jolt(0.8); }
    f.p.z = Math.min(f.hz, f.p.z + dt * 4.3); f.foot = (f.foot ?? 0.12) - dt; if (f.foot <= 0) { f.foot = 0.5; f.left = !f.left; sound.play('boom', 0.35 + 0.4 * k, 0.6); sound.play('thud', 0.8, 0.6); g.jolt(0.3 + 0.55 * k); fx.smoke(p.set(f.p.x + (f.left ? 0.5 : -0.5), 0.15, f.p.z + 0.5), '#fff8ea', 7, 2.2, 0.55); if (!calm.matches) lens.shock(0, -0.35, 0.25 + 0.3 * k); }
    if (f.p.z >= f.hz) { f.st = 'idle'; f.squash = 0.8; } f.toy.animate(dt, null, { walk: f.st === 'in' ? 1 : 0 }); f.toy.sync();
  }

  /* ---------- making up ---------- */
  function end(f) {
    f.toy.befriend(); if (f.toy.held) f.toy.held.visible = false; G.hug = { f, t: 0, k: 0, ups: G.P.ups }; G.run.ph = 'hug'; for (const s of G.shots) { s.t = 9; s.mine = true; s.hit = () => {}; } sound.heat = 0; sound.boss = false; sound.play('heal', 0.8); g.freeze(0.12); g.slowmo(0.3, 1); fx.hearts(f.heart(), 22, 1.8, 0.5); fx.star(f.heart(), '#ff9cc4', 2.4, 0.4);
  }
  function making(H, dt) {
    const f = H.f, y = f.toy, near = G.z - 4.7; H.t += dt; for (const u of ['uHit', 'uHurt', 'uFrost']) if (y.U[u]) y.U[u].value = damp(y.U[u].value, 0, 7, dt); let x = G.x, z = f.p.z; if (!H.told && H.t > (G.P.ups > H.ups ? 2 : 0.35)) { H.told = true; g.shout('HẾT GIẬN RỒI!', '', 'rainbow', 2.2); sound.jingle([64, 67, 72, 76, 79], 0.12, 0.2); }
    if (H.done) { x = -3.6; z = FIGHT_Z - 10; } else if (H.t > 1.5) z = Math.min(near, f.p.z + dt * 60);
    const v0 = f.p.z; f.p.x = damp(f.p.x, x, 3, dt); f.p.z += clamp(z - f.p.z, -4 * dt, 3.6 * dt); const walk = Math.abs(f.p.z - v0) > dt * 0.8, there = !H.done && H.t > 1.5 && f.p.z > near - 0.15; f.p.y = 0; y.root.scale.setScalar(f.size); y.root.rotation.set(0, damp(y.root.rotation.y, Math.atan2(G.x - f.p.x, G.z - f.p.z), 5, dt), 0);
    if (walk && (H.foot = (H.foot ?? 0) - dt) <= 0) { H.foot = 0.5; sound.play('thud', 0.4, 0.8); }
    if (there && !H.ask) { H.ask = H.t; $('teach').innerHTML = `${figure('wide')}<strong>Ôm nào!</strong>${g.byCam() ? '' : '<kbd>Phím bất kỳ</kbd>'}`; $('teach').hidden = false; }
    if (H.ask && !H.hugged && H.t > H.ask + 0.7) { const J = g.I(), open = g.byCam() ? Math.abs(J.main.x) > 0.85 && Math.abs(J.off.x) > 0.85 && J.main.y > -0.6 && J.off.y > -0.6 : (J.any ?? 0) > g.now() - 0.3; if (open || H.t > H.ask + 6) { H.hugged = H.t; $('teach').hidden = true; g.shout('ÔM!', '', 'good', 1.6); sound.jingle([60, 64, 67, 72, 76, 79, 84], 0.14, 0.2); sound.play('heart', 0.9); g.heal(g.d().hp); fx.burst(p.set(G.x, 1.6, G.z - 1.5), '#ffd9a8', 40, 3, { size: 0.09, grav: -0.5, life: 1.6 }); } }
    if (H.hugged && !H.done) { H.puff = (H.puff ?? 0) - dt; if (H.puff <= 0) { H.puff = 0.16; fx.hearts(p.set(G.x + rnd(-1.2, 1.2), 1 + rnd(-0.3, 0.6), G.z - 1.8), 2, 0.4, 0.22); } if (H.t > H.hugged + 2.7) { H.done = true; g.cleared(); } }
    H.k = damp(H.k, there || H.hugged ? (H.done ? 0 : 1) : 0.35, 3, dt); y.animate(dt, null, { walk: walk ? 1 : 0, sit: there || (H.done && !walk), hug: there && y.sit > 0.5, cheer: H.done && !walk, reach: H.hugged && !H.done ? 1.1 : 0.2 }); // she sits down on the floor and opens her arms
    y.sync();
  }

  return { breathe, counting, counted, toss, march, end,
    tick(dt) {
      const f = G.foes.find((o) => o.F.love && o.st !== 'dead'), a = f?.act, hot = !!a?.lit && !a.out, H = G.hug; heat = damp(heat, hot ? 1 : 0, hot ? 9 : 4, dt); warm = damp(warm, H && !H.done ? 1 : 0, 2.2, dt); for (const q of tint) q.c.copy(q.base).lerp(q.hot, heat * 0.75).lerp(q.warm, warm * 0.7); sound.muffle(hot && a.id === 'fire' && g.I().ears); if (voice && !hot) { sound.hush(voice); voice = null; } if (H) making(H, dt);
    },
    look(at) { const H = G.hug; if (!H) return; H.f.toy.jawAt.getWorldPosition(A); A.y += 0.15; at.lerp(A, H.k * 0.92); }, // the player looks up at her
    clear() { if (!G.hug) return; G.hug.f.toy.dispose(); G.hug = null; $('teach').hidden = true; } };
}
