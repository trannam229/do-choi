// A player who does nothing: every kind of room has to end by itself, or keep a clear sign on the screen. In the browser at /?debug:
//   const { idle } = await import('/test/idle.js'); idle()
export function idle(kinds = ['fight', 'elite', 'chest', 'spring', 'train', 'gone', 'boss', 'ghost'], secs = 60) {
  const out = [], dlg = document.getElementById('dlg'), seen = (id) => !document.getElementById(id).hidden;
  for (const kind of kinds) { if (dlg.open) dlg.close(); D.setCls('voi'); D.toHub(); D.startRun(0); const r = D.G.run, want = { gone: 'fight', ghost: 'fight' }[kind] ?? kind; r.been = [];
    if (kind === 'boss') r.n = D.Rpg.rowsOf(r.D) + 1; else for (let s = 0, hit = false; s < 80 && !hit; s++) { r.seed = s; const M = D.Rpg.maze(D.Rpg.rowsOf(r.D), s); for (let i = 0; i < M.rows * 3 && !hit; i++) if (M.cells[(i / 3) | 0][i % 3] === want) { hit = true; r.n = ((i / 3) | 0) + 1; r.col = i % 3; r.been = kind === 'gone' ? [i] : []; } }
    D.enter(); let quiet = 0, worst = 0, end = ''; for (let t = 0; t < secs && !end; t += 1 / 60) { D.step(1 / 60); if (kind === 'ghost' && r.ph === 'fight') for (const f of D.G.foes) f.st = 'dead'; // toys that vanished without anybody noticing
      quiet = r.ph === 'chest' || r.ph === 'spring' ? (seen('teach') ? 0 : quiet + 1 / 60) : 0; worst = Math.max(worst, quiet); if (dlg.open) end = dlg.dataset.kind; else if (r.ph === 'choose' && r.t > 0.5 && seen('move')) end = 'choose'; if (end) out.push(`${kind}: ${end} ${t.toFixed(0)}s`); }
    if (!end || worst > 1) throw new Error(`stuck in ${kind}: ${r.ph}, no sign for ${worst.toFixed(1)}s`); if (kind !== 'chest' && seen('teach')) throw new Error('the sign stays after ' + kind); }
  if (dlg.open) dlg.close(); D.toHub(); return out;
}
