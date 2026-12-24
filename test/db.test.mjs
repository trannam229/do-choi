// node test/db.test.mjs
import assert from 'node:assert/strict'; import http from 'node:http'; import { mkdtempSync, rmSync } from 'node:fs'; import { tmpdir } from 'node:os'; import path from 'node:path'; import { MAX } from '../api/_db.mjs';
// The very functions Vercel runs, on a file instead of Turso.
const dir = mkdtempSync(path.join(tmpdir(), 'dochoi-')); process.env.TURSO_DATABASE_URL = 'file:' + path.join(dir, 'test.sqlite');
const all = await import('../api/players/index.mjs'), one = await import('../api/players/[id].mjs');
const srv = http.createServer(async (q, s) => { const r = await (/players\/./.test(q.url) ? one : all)[q.method](new Request(`http://${q.headers.host}${q.url}`, { method: q.method, headers: q.headers, ...(q.method !== 'GET' && { body: q, duplex: 'half' }) })); s.writeHead(r.status, Object.fromEntries(r.headers)); s.end(await r.text()); }); await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const base = `http://127.0.0.1:${srv.address().port}/api/players`;
const browser = () => { let cookie = ''; return async (path = '', method = 'GET', body, headers = {}) => { const r = await fetch(base + path, { method, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body), headers: { cookie, ...headers } }); const c = r.headers.get('set-cookie'); if (c) { cookie = c.split(';')[0]; assert(/HttpOnly/.test(c) && /SameSite=Strict/.test(c)); } return { code: r.status, data: await r.json(), cookie }; }; };
const A = browser(), B = browser(); assert.deepEqual((await A()).data, []);
const an = (await A('', 'POST', { name: '  Bé   An ' })).data, bi = (await A('', 'POST', { name: 'Bi' })).data; assert(an.name === 'Bé An' && an.lv === 1);
const save = (lv) => ({ cur: 'voi', heroes: { voi: { lv } } }), now = Date.now() + 1000;
assert.equal((await A(`/${an.id}?at=${now}`, 'PUT', save(7))).code, 200); let l = (await A()).data; assert(l[0].id === an.id && l[0].lv === 7 && l[0].cls === 'voi' && l[1].id === bi.id, 'last played first');
await A(`/${an.id}?at=${now - 500}`, 'PUT', save(2)); assert.deepEqual((await A('/' + an.id)).data, save(7), 'a late old save loses'); assert.equal((await A('/' + bi.id)).data, null, 'every player has a save of their own');
assert(!(await A()).cookie.includes('voi') && (await A()).cookie.length < 100, 'the cookie holds ids only');
for (const [p, m, b] of [['/' + an.id, 'GET'], [`/${an.id}?at=${now + 9}`, 'PUT', save(1)], ['/' + an.id, 'DELETE']]) assert.equal((await B(p, m, b)).code, 404, 'another browser cannot reach it');
assert.equal((await A(`/${an.id}?at=${now + 9}`, 'PUT', save(1), { origin: 'http://localhost:3000' })).code, 403);
for (const [p, b, c] of [[`/${an.id}?at=x`, save(1), 400], [`/${an.id}?at=${now + 9}`, '{', 400], [`/${an.id}?at=${now + 9}`, '[]', 400], [`/${an.id}?at=${now + 9}`, 'x'.repeat(7e4), 413]]) assert.equal((await A(p, 'PUT', b)).code, c); assert.equal((await A('', 'POST', { name: '  ' })).code, 400);
for (let i = 2; i < MAX; i++) assert.equal((await A('', 'POST', { name: "x'; DROP TABLE players;--" })).code, 201); assert.equal((await A('', 'POST', { name: 'dư' })).code, 409);
await A('/' + bi.id, 'DELETE'); l = (await A()).data; assert(l.length === MAX - 1 && !l.some((p) => p.id === bi.id)); assert.deepEqual((await A('/' + an.id)).data, save(7)); srv.close(); rmSync(dir, { recursive: true });
const { players } = await import('../api/_db.mjs'), quiet = console.error; console.error = () => {}; const lost = await players({})(new Request('http://x/api/players', { headers: { cookie: 'dochoi=' + an.id } })); const fresh = await players({})(new Request('http://x/api/players')); console.error = quiet; assert.equal(fresh.status, 500, 'a newcomer hears it too'); assert(lost.status === 500 && !lost.headers.has('set-cookie'), 'without a database nobody is forgotten');
console.log('db tests passed');
