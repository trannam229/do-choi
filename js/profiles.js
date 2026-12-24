// The players of this browser. Progress lives in the server's database (db.mjs); the cookie only says who is on this browser.
export const MAX = 6;
const ask = async (path = '', method = 'GET', data, keepalive = false) => { const r = await fetch('api/players' + path, { method, keepalive, headers: data === undefined ? {} : { 'content-type': 'application/json' }, body: data === undefined ? undefined : typeof data === 'string' ? data : JSON.stringify(data) }); if (!r.ok) throw new Error('save server ' + r.status); return r.json(); };
export const list = () => ask(), read = (id) => ask('/' + id), born = (name) => ask('', 'POST', { name }), remove = (id) => ask('/' + id, 'DELETE');
// Saves go out at most once a second, always the newest one; after a failure it tries again by itself.
let next = null, timer = 0, busy = false, last = 0; export const box = { failed: false, onchange: null };
const tell = (v) => { if (box.failed !== v) { box.failed = v; box.onchange?.(); } };
export function write(id, all) { next = { id, text: JSON.stringify(all), at: (last = Math.max(last + 1, Date.now())) }; if (!timer && !busy) timer = setTimeout(flush, 1000); }
export async function flush(leaving = false) { // leaving: the page is going away, do not wait for anything
  clearTimeout(timer); timer = 0; if (!next || (busy && leaving !== true)) return; const q = next; next = null; busy = true;
  try { await ask(`/${q.id}?at=${q.at}`, 'PUT', q.text, leaving === true); tell(false); } catch { next ??= q; tell(true); }
  busy = false; if (next && !timer) timer = setTimeout(flush, box.failed ? 4000 : 1000);
}
export const drop = () => { next = null; };
