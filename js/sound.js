// Recorded one-shots from sfx/, small toy noises made on the spot, and a cheerful band that joins in as the fight heats up.
const FILES = 'bell boom bounce_1 bounce_2 buy cast cheer chest clang_1 clang_2 clang_3 coin_1 coin_2 cut_1 cut_2 cut_3 door draw drink fire gasp gong growl heal heart heavy_1 heavy_2 ice kick punch_1 punch_2 punch_3 punch_4 ratchet rim roar rock_1 rock_2 scream shine shutter slap slip_1 slip_2 splash spring step_1 step_2 step_3 swing_1 swing_2 swing_3 tap thin_1 thin_2 thud thunder tom_1 tom_2 whistle wood'.split(' ');
export const sound = {
  ctx: null, buf: {}, muted: false, heat: 0, boss: false, on: false, hold: false, // hold: somebody else counts the beat and calls eighth()
  async start() {
    if (this.ctx) return this.ctx.resume(); const c = (this.ctx = new AudioContext()); this.out = c.createDynamicsCompressor(); this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.9; this.wall = c.createBiquadFilter(); this.wall.type = 'lowpass'; this.wall.frequency.value = 20000; this.out.connect(this.wall).connect(this.master).connect(c.destination); this.fx = c.createGain(); this.fx.connect(this.out); this.band = c.createGain(); this.band.gain.value = 0.34; this.band.connect(this.out);
    const n = c.sampleRate, b = (this.noise = c.createBuffer(1, n, n)), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.next = c.currentTime + 0.1; this.beat = 0; this.on = true;
    for (const f of FILES) fetch(`sfx/${f}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status))).then((a) => c.decodeAudioData(a)).then((a) => { const k = f.replace(/_\d$/, ''); (this.buf[k] ??= []).push(a); }).catch((e) => console.warn('sfx', f, e));
  },
  mute(v) { this.muted = v; if (this.ctx) this.master.gain.setTargetAtTime(v ? 0 : 0.9, this.ctx.currentTime, 0.03); },
  play(k, vol = 0.7, rate = 1, delay = 0) { const l = this.buf[k]; if (!this.on || !l) return; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = l[Math.floor(Math.random() * l.length)]; s.playbackRate.value = rate * (0.95 + Math.random() * 0.1); g.gain.value = vol; s.connect(g).connect(this.fx); s.start(c.currentTime + delay); return g; },
  hush(g) { g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06); }, // cut a long sound short
  muffle(on) { if (!this.on || on === this.shut) return; this.shut = on; this.wall.frequency.setTargetAtTime(on ? 430 : 20000, this.ctx.currentTime, on ? 0.03 : 0.08); }, // two hands over the ears
  tone(type, f0, f1, dur, vol = 0.2, at = 0, out = this.fx, attack = 0.005) { if (!this.on) return; const c = this.ctx, t = typeof at === 'number' && at > 1 ? at : c.currentTime + at, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02); },
  deafen(t) { if (!this.on) return; const c = this.ctx, n = c.currentTime; for (const g of [this.band.gain]) { g.cancelScheduledValues(n); g.setTargetAtTime(0.03, n, 0.03); g.setTargetAtTime(0.34, n + t * 0.6, t * 0.25); } this.tone('sine', 3150, 3100, t, 0.07); this.play('boom', 0.5, 1.8); },
  toy(k) { // each kind of toy has its own voice
    if (k === 'squeak') { this.tone('triangle', 780, 1500, 0.09, 0.28); this.tone('triangle', 1400, 700, 0.13, 0.22, 0.09); } else if (k === 'honk') { for (const f of [330, 415]) this.tone('square', f, f * 0.98, 0.22, 0.09); } else if (k === 'siren') { for (let i = 0; i < 4; i++) this.tone('square', i % 2 ? 560 : 760, i % 2 ? 560 : 760, 0.16, 0.07, i * 0.16); }
    else if (k === 'rev') { this.tone('sawtooth', 70, 230, 0.7, 0.14); this.tone('square', 74, 238, 0.7, 0.06); } else if (k === 'boing') { this.tone('sine', 180, 620, 0.12, 0.3); this.tone('sine', 620, 260, 0.2, 0.2, 0.12); } else if (k === 'click') { this.play('rim', 0.5, 1.5); this.play('wood', 0.5, 1.6, 0.04); } else if (k === 'bleep') { for (let i = 0; i < 3; i++) this.tone('square', 500 + Math.random() * 900, 500, 0.07, 0.06, i * 0.08); }
  },
  jingle(notes, gap = 0.09, vol = 0.2) { notes.forEach((n, i) => { const f = 440 * 2 ** ((n - 69) / 12); this.tone('triangle', f, f, 0.45, vol, i * gap); this.tone('sine', f * 3, f * 3, 0.12, vol * 0.3, i * gap); }); },
  // plucks, bass, shaker, xylophone; heat 0 = strolling, 1 = fighting, 2 = boss
  music() {
    if (!this.on || this.ctx.state !== 'running') return; const c = this.ctx; if (this.hold || this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05; if (this.hold) return; const step = 60 / (this.boss ? 148 : this.heat ? 132 : 108) / 2; while (this.next < c.currentTime + 0.18) { this.eighth(this.beat++, this.next); this.next += step; }
  },
  eighth(b, t = this.ctx?.currentTime + 0.01) { // everything the band plays on one quaver
    if (!this.on) return; const hz = (m) => 440 * 2 ** ((m - 69) / 12);
    const CH = this.boss ? [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 56, 59]] : [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], TUNE = [7, 4, 9, 7, 12, 9, 7, 4, 5, 4, 2, 4, 7, 4, 2, 0, 9, 12, 9, 7, 5, 9, 7, 5, 4, 7, 5, 4, 2, 4, 7, 11];
    const i = b % 8, ch = CH[Math.floor(b / 8) % 4], B = this.band;
      if ([0, 3, 6].includes(i)) ch.forEach((m, k) => this.tone('triangle', hz(m), hz(m), 0.28, 0.1, t + k * 0.012, B)); else if (i % 2) this.tone('triangle', hz(ch[(b >> 1) % 3] + 12), hz(ch[(b >> 1) % 3] + 12), 0.18, 0.06, t, B);
      if (i === 0 || i === 4) this.tone('sine', hz(ch[i ? 2 : 0] - 24), hz(ch[i ? 2 : 0] - 24), 0.3, 0.34, t, B); if (this.heat) { this.hiss(t, i % 2 ? 0.03 : 0.06, 0.05, 7000); if (i === 0 || i === 4 || (this.boss && i === 3)) this.tone('sine', 150, 45, 0.16, 0.5, t, B); if (i === 2 || i === 6) this.hiss(t, 0.15, 0.13, 1800); }
      if (this.heat ? b % 64 >= 16 : b % 64 >= 48) { const n = TUNE[(b >> (this.heat ? 0 : 1)) % 32]; if ((b * 7) % 5 !== 0) { const f = hz((this.boss ? 69 : 72) + (this.boss && n === 4 ? 3 : n)); this.tone('sine', f, f, 0.3, 0.11, t, B); this.tone('sine', f * 4, f * 4, 0.06, 0.04, t, B); } }
  },
  hiss(t, vol, dur, hp) { const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = this.noise; f.type = 'highpass'; f.frequency.value = hp; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(this.band); s.start(t, Math.random() * 0.8, dur + 0.02); },
};
