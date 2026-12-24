// Players and their progress live in SQLite: a file on this computer (data/dochoi.sqlite), Turso on Vercel. One client speaks to both. The cookie holds only the ids of the players of this browser.
//   GET    /api/players       this browser's players, last played first
//   POST   /api/players       { name }              -> a new player
//   GET    /api/players/<id>                        -> the save, or null
//   PUT    /api/players/<id>  ?at=<ms>, the save    -> an older save never replaces a newer one
//   DELETE /api/players/<id>
import { randomUUID } from 'node:crypto';
export const MAX = 6, ID = /^[0-9a-f-]{36}$/, BIG = 60000; // players per browser, bytes in one save (a full one is 10 KB; keepalive requests stop at 64 KB)
export function players({ url, authToken, secure = false }) {
  let open; const db = () => (open ??= (async () => { // the first request opens it; after a failure the next one tries again
    if (!url) throw new Error('TURSO_DATABASE_URL is not set'); const disk = url.startsWith('file:'), { createClient } = await (disk ? import('@libsql/client') : import('@libsql/client/web')), c = createClient({ url, authToken, timeout: 3000 }); if (disk) await c.execute('PRAGMA journal_mode = WAL');
    await c.execute('CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, name TEXT NOT NULL, at INTEGER NOT NULL, save TEXT) STRICT'); return c; })().catch((e) => { open = null; throw e; }));
  const run = async (sql, ...args) => (await (await db()).execute({ sql, args })).rows;
  const face = ({ id, name, at, save }) => { const s = save && JSON.parse(save), cls = s?.cur ?? null; return { id, name, at, cls, lv: s?.heroes?.[cls]?.lv ?? 1 }; };
  const body = async (req) => { let n = 0; const l = []; for await (const c of req.body ?? []) { if ((n += c.length) > BIG) throw 413; l.push(c); } try { return JSON.parse(Buffer.concat(l).toString()); } catch { throw 400; } };
  return async function api(req) { // a Request in, a Response out; null when it was not for us
    const url = new URL(req.url), m = /^\/api\/players(?:\/([^/]+))?$/.exec(url.pathname); if (!m) return null; const id = m[1]; let mine = null;
    const say = (code, data, ids = mine) => new Response(JSON.stringify(data), { status: code, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...(ids && { 'set-cookie': `dochoi=${ids.join('.')}; Max-Age=${ids.length ? 34560000 : 0}; Path=/; HttpOnly; SameSite=Strict${secure ? '; Secure' : ''}` }) } });
    try {
      if (req.method !== 'GET' && req.headers.get('origin') && URL.parse(req.headers.get('origin'))?.host !== req.headers.get('host')) throw 403; // another site or another port may not write
      const asked = [...new Set((/(?:^|;\s*)dochoi=([^;]*)/.exec(req.headers.get('cookie') ?? '')?.[1] ?? '').split('.').filter((q) => ID.test(q)))].slice(0, MAX * 2), rows = asked.length ? await run(`SELECT id, name, at, save FROM players WHERE id IN (${asked.map(() => '?').join()})`, ...asked) : (await db(), []); // a newcomer too must hear that nothing can be saved
      mine = asked.filter((q) => rows.some((o) => o.id === q)).slice(0, MAX); // the cookie is written again only when the database has answered, so a fault never forgets a player
      const one = (q) => rows.find((o) => o.id === q);
      if (id && !mine.includes(id)) throw 404; // only the players this browser knows
      if (req.method === 'GET') return say(200, id ? JSON.parse(one(id).save ?? 'null') : mine.map((q) => face(one(q))).sort((a, b) => b.at - a.at));
      if (req.method === 'POST' && !id) { const b = await body(req), name = typeof b?.name === 'string' ? b.name.replace(/\s+/g, ' ').trim().slice(0, 14) : ''; if (!name) throw 400; if (mine.length >= MAX) throw 409; const q = randomUUID(), at = Date.now(); await run('INSERT INTO players (id, name, at) VALUES (?, ?, ?)', q, name, at); return say(201, face({ id: q, name, at }), [q, ...mine]); }
      if (req.method === 'PUT' && id) { const at = Number(url.searchParams.get('at')), save = await body(req); if (!Number.isSafeInteger(at) || at < 0 || !save || typeof save !== 'object' || Array.isArray(save)) throw 400; await run('UPDATE players SET save = ?, at = ? WHERE id = ? AND at <= ?', JSON.stringify(save), at, id, at); return say(200, true); }
      if (req.method === 'DELETE' && id) { await run('DELETE FROM players WHERE id = ?', id); return say(200, true, mine.filter((q) => q !== id)); }
      throw 405;
    } catch (e) { if (typeof e !== 'number') console.error(e); return say(typeof e === 'number' ? e : 500, null); }
  };
}
