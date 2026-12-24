// The players of this computer, in one SQLite file. The same five questions as redis() in api/_db.mjs.
import { DatabaseSync } from 'node:sqlite'; import { mkdirSync } from 'node:fs'; import path from 'node:path';
export function disk(file) {
  mkdirSync(path.dirname(file), { recursive: true }); const db = new DatabaseSync(file, { timeout: 3000 }); db.exec('PRAGMA journal_mode = WAL; CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, name TEXT NOT NULL, at INTEGER NOT NULL, save TEXT) STRICT');
  const one = db.prepare('SELECT id, name, at, save FROM players WHERE id = ?'), add = db.prepare('INSERT INTO players (id, name, at) VALUES (?, ?, ?)'), put = db.prepare('UPDATE players SET save = ?, at = ? WHERE id = ? AND at <= ?'), del = db.prepare('DELETE FROM players WHERE id = ?');
  return { get: async (ids) => ids.map((id) => one.get(id)).filter(Boolean), add: async (id, name, at) => add.run(id, name, at), put: async (id, at, save) => put.run(save, at, id, at), del: async (id) => del.run(id), close: () => db.close() };
}
