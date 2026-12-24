// Players and their progress. On this computer they live in a SQLite file (disk.mjs), on Vercel in Upstash Redis. The cookie holds only the ids of the players of this browser.
//   GET    /api/players       this browser's players, last played first
//   POST   /api/players       { name }              -> a new player
//   GET    /api/players/<id>                        -> the save, or null
//   PUT    /api/players/<id>  ?at=<ms>, the save    -> an older save never replaces a newer one
//   DELETE /api/players/<id>
import { createHash, randomUUID } from 'node:crypto';
export const MAX = 6, ID = /^[0-9a-f-]{36}$/, BIG = 60000; // players per browser, bytes in one save (a full one is 10 KB; keepalive requests stop at 64 KB)
const DOORS = 20; // new players an hour from one address
// One text per player: "<at>\n<name>\n<save>". A name never holds a line break.
export function redis({ url, token, prefix }) {
  const key = (id) => `${prefix}:${id}`, run = async (...commands) => { if (!url) throw new Error('KV_REST_API_URL is not set'); const r = await fetch(url + '/pipeline', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify(commands), signal: AbortSignal.timeout(5000) }); if (!r.ok) throw new Error('redis ' + r.status); return (await r.json()).map((x) => { if (x.error) throw new Error(x.error); return x.result; }); };
  return {
    async get(ids) { const [l] = await run(ids.length ? ['MGET', ...ids.map(key)] : ['PING']); return ids.flatMap((id, i) => { if (!l[i] || !ids.length) return []; const [at, name, save] = l[i].split('\n'); return [{ id, name, at: +at, save: save || null }]; }); },
    add: (id, name, at) => run(['SET', key(id), `${at}\n${name}\n`]),
    put: (id, at, save) => run(['EVAL', "local v=redis.call('GET',KEYS[1]) if not v then return 0 end local a,n=v:match('^(%d+)\\n([^\\n]*)') if tonumber(a)>tonumber(ARGV[1]) then return 0 end redis.call('SET',KEYS[1],ARGV[1]..'\\n'..n..'\\n'..ARGV[2]) return 1", 1, key(id), String(at), save]),
    del: (id) => run(['DEL', key(id)]),
    async full(ip) { const k = `${prefix}:door:${createHash('sha256').update(`${ip}|${Math.floor(Date.now() / 36e5)}`).digest('hex').slice(0, 24)}`; return (await run(['INCR', k], ['EXPIRE', k, 3600]))[0] > DOORS; }, // only a hash of the address, forgotten after an hour
  };
}
export function players(store, secure = false) {
  const face = ({ id, name, at, save }) => { const s = save && JSON.parse(save), cls = s?.cur ?? null; return { id, name, at, cls, lv: s?.heroes?.[cls]?.lv ?? 1 }; };
  const body = async (req) => { let n = 0; const l = []; for await (const c of req.body ?? []) { if ((n += c.length) > BIG) throw 413; l.push(c); } try { return JSON.parse(Buffer.concat(l).toString()); } catch { throw 400; } };
  return async function api(req) { // a Request in, a Response out; null when it was not for us
    const url = new URL(req.url), m = /^\/api\/players(?:\/([^/]+))?$/.exec(url.pathname); if (!m) return null; const id = m[1]; let mine = null;
    const say = (code, data, ids = mine) => new Response(JSON.stringify(data), { status: code, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(ids && { 'set-cookie': `dochoi=${ids.join('.')}; Max-Age=${ids.length ? 34560000 : 0}; Path=/; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}` }) } });
    try {
      if (req.method !== 'GET' && req.headers.get('origin') && URL.parse(req.headers.get('origin'))?.host !== req.headers.get('host')) throw 403; // another site or another port may not write
      const asked = [...new Set((/(?:^|;\s*)dochoi=([^;]*)/.exec(req.headers.get('cookie') ?? '')?.[1] ?? '').split('.').filter((q) => ID.test(q)))].slice(0, MAX * 2), rows = await store.get(asked); // asked even for nobody: a newcomer too must hear that nothing can be saved
      mine = asked.filter((q) => rows.some((o) => o.id === q)).slice(0, MAX); // the cookie is written again only when the database has answered, so a fault never forgets a player
      const one = (q) => rows.find((o) => o.id === q);
      if (id && !mine.includes(id)) throw 404; // only the players this browser knows
      if (req.method === 'GET') return say(200, id ? JSON.parse(one(id).save ?? 'null') : mine.map((q) => face(one(q))).sort((a, b) => b.at - a.at));
      if (req.method === 'POST' && !id) { const b = await body(req), name = typeof b?.name === 'string' ? b.name.replace(/\s+/g, ' ').trim().slice(0, 14) : ''; if (!name) throw 400; if (mine.length >= MAX) throw 409; const ip = req.headers.get('x-real-ip'); if (ip && await store.full?.(ip)) throw 429; const q = randomUUID(), at = Date.now(); await store.add(q, name, at); return say(201, face({ id: q, name, at }), [q, ...mine]); }
      if (req.method === 'PUT' && id) { const at = Number(url.searchParams.get('at')), save = await body(req); if (!Number.isSafeInteger(at) || at < 0 || !save || typeof save !== 'object' || Array.isArray(save)) throw 400; await store.put(id, at, JSON.stringify(save)); return say(200, true); }
      if (req.method === 'DELETE' && id) { await store.del(id); return say(200, true, mine.filter((q) => q !== id)); }
      throw 405;
    } catch (e) { if (typeof e !== 'number') console.error(e); return say(typeof e === 'number' ? e : 500, null); }
  };
}
