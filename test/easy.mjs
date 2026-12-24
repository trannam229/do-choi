// node test/easy.mjs [picture.jpg] : a stick person in front of the simple controls. Every move does its one thing, standing about does nothing, and a step to the side is not a dodge for ever.
import { writeFileSync } from 'node:fs'; import { chrome } from '../clip/chrome.mjs';
const b = await chrome({ w: 1440, h: 810, port: 5197, cdp: 9377 }); let bad = false;
try { await b.open('/?debug', '!!window.D');
  const out = await b.ev(`(async () => { const { person, mix, REST, FIGHT, A } = await import('/test/puppet.js'); const g = document.getElementById('dlg'); if (g.open) g.close(); D.setCls('voi'); D.toHub(); D.asCam(); D.startRun(0); const { G } = D, log = {}; let cur = REST, body = {};
    const frame = () => { D.onPose([person(cur, body, 0.015)], A, D.T); D.step(1 / 60); D.step(1 / 60); if (G.P) { G.P.hp = D.d().hp; G.P.mana = D.d().mana; G.P.fury = 0; } if (G.run.ph === 'fight') for (const f of G.foes) if (f.st !== 'dead') { f.hp = f.max = 9999; f.act = null; f.rest = 9; f.poise = 0; } };
    const go = (to, sec, to2 = body) => { const from = cur, was = { dx: body.dx ?? 0, dy: body.dy ?? 0 }, n = Math.max(1, Math.round(sec * 30)); for (let i = 1; i <= n; i++) { cur = mix(from, to, i / n); body = { dx: was.dx + ((to2.dx ?? 0) - was.dx) * i / n, dy: was.dy + ((to2.dy ?? 0) - was.dy) * i / n }; frame(); } }, hold = (s) => go(cur, s);
    D.tracker.calibrating = false; go(REST, 2.5); for (let i = 0; i < 300 && (G.run.ph !== 'fight' || !G.foes.some((f) => f.st === 'idle')); i++) hold(0.1); hold(1);
    const watch = (name, f) => { const d0 = G.P.dealt; let ink = 0, guard = 0, dodge = 0, duck = 0; const cd = JSON.stringify(G.cd), say = []; const one = D.step, look = () => { const s = document.querySelector('#shout strong')?.textContent; if (s && !document.getElementById('shout').hidden && s !== say.at(-1)) say.push(s); ink ||= !!G.ink; guard ||= D.moves.guard; dodge ||= D.moves.dodge; duck ||= D.moves.duck; }; document.getElementById('shout').innerHTML = ''; f(look); look(); log[name] = [G.P.dealt - d0 > 0 && 'hit', ink && 'ink', guard && 'guard', dodge && 'dodge', duck && 'duck', ...say].filter(Boolean).join(' '); body = {}; go(REST, 0.5); hold(2); };
    const L = (f) => (look) => { for (const s of f) { const [to, sec, bd] = s, from = cur, n = Math.max(1, Math.round(sec * 30)), was = { dx: body.dx ?? 0, dy: body.dy ?? 0 }; for (let i = 1; i <= n; i++) { cur = mix(from, { ...REST, ...to }, i / n); const e = bd ?? was; body = { dx: was.dx + ((e.dx ?? 0) - was.dx) * i / n, dy: was.dy + ((e.dy ?? 0) - was.dy) * i / n }; frame(); look(); } } };
    const IDLE = { r: [0.6, -0.9, 0.1] }, one = { r: [0.75, 0.75, 0.3], re: [0.8, -0.1, 0.1] }, two = { l: [-0.55, 1.45, 0], r: [0.55, 1.45, 0], le: [-0.7, 0.75, 0], re: [0.7, 0.75, 0] }, at = ([x, y]) => ({ r: [0.5 + x * 0.55, 0.45 + y * 0.5, 0.4], re: [0.8, -0.4, 0.1] });
    watch('stand', L([[{}, 10]])); watch('fidget', L(Array.from({ length: 12 }, (_, i) => [i % 2 ? IDLE : { l: [-0.5, -1, 0.1], r: [0.8, -1.2, 0] }, 0.6])));
    watch('swing', L([[{ r: [-0.5, 0.5, 0.4], re: [0.2, 0, 0.2] }, 0.4], [{ r: [1, -0.2, 0.4], re: [0.9, -0.3, 0.2] }, 0.25], [{ r: [1, -0.2, 0.4], re: [0.9, -0.3, 0.2] }, 0.3]]));
    watch('cover', L([[{ l: [-0.1, 0.35, 0.4], le: [-0.6, -0.4, 0.2] }, 0.3], [{ l: [-0.1, 0.35, 0.4], le: [-0.6, -0.4, 0.2] }, 0.6]]));
    watch('step', L([[{}, 0.35, { dx: 0.65 }], [{}, 0.4, { dx: 0.65 }], [{}, 0.35, {}]])); watch('squat', L([[{}, 0.35, { dy: 0.7 }], [{}, 0.5, { dy: 0.7 }], [{}, 0.35, {}]]));
    const draw = (pts) => L([[at(pts[0]), 0.4], [at(pts[0]), 0.7], ...pts.slice(1).map((p) => [at(p), 1.4 / pts.length + 0.12]), [at(pts.at(-1)), 0.8]]);
    watch('triangle', draw([[0, 1], [0.95, -0.8], [-0.95, -0.8], [0, 1]])); watch('circle', draw(Array.from({ length: 13 }, (_, i) => [Math.sin(i * Math.PI / 6), Math.cos(i * Math.PI / 6)]))); watch('zigzag', draw([[-0.8, 1], [0.8, 1], [-0.8, -1], [0.8, -1]]));
    watch('both', L([[two, 0.35], [two, 0.7]])); watch('both again', L([[two, 0.35], [two, 0.7]]));
    L([[{}, 0.6, { dx: 0.9, dy: 0.5 }], [{}, 5]])(() => {}); log.moved = [D.moves.dodge && 'dodge', D.moves.duck && 'duck'].filter(Boolean).join(' '); go(two, 0.4); D.run(0); return log; })()`);
  console.log(out); const want = { stand: '', fidget: '', swing: /^hit/, cover: /^guard/, step: /^dodge/, squat: /^duck/, triangle: /ink.*KIM TỰ THÁP/i, circle: /ink.*LƯỚI PHÉP/i, zigzag: /ink.*SÉT/i, both: /\S/, 'both again': /\S/, moved: '' };
  for (const k in want) if (want[k] === '' ? out[k] !== '' : !want[k].test(out[k])) { bad = true; console.log('WRONG', k, '->', out[k]); }
  if (out.both === out['both again']) { bad = true; console.log('WRONG: the same trick twice'); }
  if (process.argv[2]) { await b.ev('D.draw()'); writeFileSync(process.argv[2], await b.shot(85)); }
} finally { b.close(); }
console.log(bad ? 'simple controls: something is wrong' : 'simple controls work'); process.exit(bad ? 1 : 0);
