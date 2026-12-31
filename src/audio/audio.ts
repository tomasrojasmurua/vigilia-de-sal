/** Todo el sonido se sintetiza en vivo: sin archivos, sin descargas y sin derechos de terceros. */
export type Voice = 'salobre' | 'zancuda' | 'velo' | 'doblador' | 'vidal' | 'ulloa' | 'constanza' | 'amalia' | 'oyente';

/** Modo frigio sobre re, con la quinta rebajada que aparece cuando sube la tensión. */
const SCALE = [0, 1, 3, 5, 7, 8, 10], ROOT = 73.42;
const hz = (step: number) => ROOT * 2 ** ((SCALE[((step % 7) + 7) % 7]! + 12 * Math.floor(step / 7)) / 12);
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class Audio {
  private ctx: AudioContext | null = null;
  private master!: GainNode; private dry!: GainNode; private wet!: GainNode; private music!: GainNode;
  private noiseBuf!: AudioBuffer; private windGain!: GainNode; private windFilter!: BiquadFilterNode; private droneGain!: GainNode; private droneFilter!: BiquadFilterNode;
  private timer = 0; private nextBeat = 0; private beat = 0; private motif: number[] = [0, 2, 1, 4]; private nextHeart = 0; private nextOmen = 0;
  /** 0 calma, 1 el fin. */
  tension = 0.1;
  /** 0 en su sano juicio, 1 al borde. */
  panic = 0;
  muted = false;

  /** Debe llamarse desde un toque: los teléfonos no permiten audio antes. */
  async start() {
    if (this.ctx) { await this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext({ latencyHint: 'interactive' }));
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 0.8;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.release.value = 0.3;
    this.master.connect(comp).connect(c.destination);
    this.dry = c.createGain(); this.dry.connect(this.master);
    this.wet = c.createGain(); const rev = c.createConvolver(); rev.buffer = this.impulse(3.4); this.wet.connect(rev).connect(this.master);
    this.music = c.createGain(); this.music.gain.value = 0.55; this.music.connect(this.dry); const ms = c.createGain(); ms.gain.value = 0.9; this.music.connect(ms).connect(this.wet);
    this.noiseBuf = c.createBuffer(1, c.sampleRate * 4, c.sampleRate); const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.ambience();
    this.nextBeat = c.currentTime + 0.4; this.nextHeart = c.currentTime + 1; this.nextOmen = c.currentTime + 6;
    this.timer = window.setInterval(() => this.schedule(), 120);
    document.addEventListener('visibilitychange', () => { if (document.hidden) void c.suspend(); else void c.resume(); });
  }
  dispose() { clearInterval(this.timer); void this.ctx?.close(); this.ctx = null; }
  mute(on: boolean) { this.muted = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? 0 : 0.8, this.ctx.currentTime, 0.05); }

  private impulse(s: number) {
    const c = this.ctx!, b = c.createBuffer(2, c.sampleRate * s, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < d.length; i++) { const t = i / d.length; lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.45 * t); d[i] = lp * (1 - t) ** 2.6 * (i < 900 ? i / 900 : 1); } }
    return b;
  }
  // ---------- ladrillos ----------
  private env(at: number, a: number, peak: number, d: number, to: AudioNode, send = 0.4) {
    const c = this.ctx!, g = c.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + a); g.gain.exponentialRampToValueAtTime(0.0001, at + a + d);
    g.connect(to); if (send) { const s = c.createGain(); s.gain.value = send; g.connect(s).connect(this.wet); }
    return g;
  }
  private tone(o: { f: number; to?: number; type?: OscillatorType; at?: number; a?: number; d: number; v: number; send?: number; detune?: number; lp?: number; bus?: AudioNode }) {
    const c = this.ctx; if (!c) return; const t = o.at ?? c.currentTime, a = o.a ?? 0.005;
    const osc = c.createOscillator(); osc.type = o.type ?? 'sine'; osc.frequency.setValueAtTime(o.f, t); if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + a + o.d); osc.detune.value = o.detune ?? 0;
    const g = this.env(t, a, o.v, o.d, o.bus ?? this.dry, o.send); if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; osc.connect(f).connect(g); } else osc.connect(g);
    osc.start(t); osc.stop(t + a + o.d + 0.05);
  }
  private hiss(o: { f: number; to?: number; q?: number; type?: BiquadFilterType; at?: number; a?: number; d: number; v: number; send?: number }) {
    const c = this.ctx; if (!c) return; const t = o.at ?? c.currentTime, a = o.a ?? 0.003, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = o.type ?? 'bandpass'; f.Q.value = o.q ?? 1; f.frequency.setValueAtTime(o.f, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + a + o.d);
    s.connect(f).connect(this.env(t, a, o.v, o.d, this.dry, o.send)); s.start(t, Math.random() * 3); s.stop(t + a + o.d + 0.05);
  }
  /** Campana: parciales inarmónicos. */
  private bell(f: number, v: number, d: number, at = this.ctx?.currentTime ?? 0, send = 0.8) { [0.5, 1, 1.19, 1.5, 2, 2.74, 3.76].forEach((r, i) => this.tone({ f: f * r, d: d / (1 + i * 0.45), v: v * [0.5, 0.6, 0.4, 0.25, 0.3, 0.14, 0.08][i]!, at, send, detune: rnd(-5, 5) })); }

  // ---------- ambiente y música ----------
  private ambience() {
    const c = this.ctx!, s = c.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    this.windFilter = c.createBiquadFilter(); this.windFilter.type = 'bandpass'; this.windFilter.frequency.value = 320; this.windFilter.Q.value = 1.3; this.windGain = c.createGain(); this.windGain.gain.value = 0.05; s.connect(this.windFilter).connect(this.windGain).connect(this.dry); s.start();
    this.droneGain = c.createGain(); this.droneGain.gain.value = 0.09; this.droneFilter = c.createBiquadFilter(); this.droneFilter.type = 'lowpass'; this.droneFilter.frequency.value = 130; this.droneFilter.connect(this.droneGain).connect(this.dry); this.droneGain.connect(this.wet);
    for (const [r, det] of [[0.5, -4], [0.5, 5], [1, 3], [1.5, -7]] as const) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = ROOT * r; o.detune.value = det; o.connect(this.droneFilter); o.start(); }
  }
  private string(f: number, at: number, d: number, v: number) {
    const c = this.ctx!, g = c.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + d * 0.45); g.gain.linearRampToValueAtTime(0, at + d); g.connect(this.music);
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(380, at); lp.frequency.linearRampToValueAtTime(700 + 1100 * this.tension, at + d * 0.5); lp.frequency.linearRampToValueAtTime(300, at + d); lp.connect(g);
    const vib = c.createOscillator(), vg = c.createGain(); vib.frequency.value = rnd(4.4, 5.4); vg.gain.value = f * 0.006; vib.connect(vg); vib.start(at); vib.stop(at + d);
    for (const det of [-8, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; vg.connect(o.frequency); o.connect(lp); o.start(at); o.stop(at + d); }
  }
  private pluck(f: number, at: number, v: number) { this.tone({ f, at, d: 2.6, v, send: 0.9, bus: this.music }); this.tone({ f: f * 2.01, at, d: 1.2, v: v * 0.35, send: 0.8, bus: this.music }); this.tone({ f: f * 5.4, at, d: 0.12, v: v * 0.12, bus: this.music }); }
  private schedule() {
    const c = this.ctx; if (!c || c.state !== 'running') return; const now = c.currentTime, T = this.tension;
    this.windGain.gain.setTargetAtTime(0.035 + 0.04 * (0.5 + 0.5 * Math.sin(now * 0.21) * Math.sin(now * 0.077)) + 0.03 * T, now, 0.8); this.windFilter.frequency.setTargetAtTime(260 + 220 * Math.sin(now * 0.13) ** 2 + 260 * T, now, 1);
    this.droneFilter.frequency.setTargetAtTime(110 + 260 * T, now, 1.5); this.droneGain.gain.setTargetAtTime(0.07 + 0.07 * T, now, 1.5);
    const step = 1.25 - 0.45 * T;
    while (this.nextBeat < now + 0.5) {
      const b = this.beat++, at = this.nextBeat; this.nextBeat += step;
      if (b % 16 === 0) this.motif = this.motif.map((n, i) => (Math.random() < 0.5 ? [0, 1, 2, 4, 5, 3][Math.floor(Math.random() * 6)]! : n) + (i === 3 ? 0 : 0));
      if (b % 8 === 0) { const root = [0, 0, 5, 1][(b / 8) % 4 | 0]!; this.string(hz(root + 7), at, step * 9, 0.05); this.string(hz(root + 9), at + 0.3, step * 8, 0.035); if (T > 0.35) this.string(hz(root + 7) * 2 ** (6 / 12), at + step * 3, step * 6, 0.05 * T); if (T > 0.7) this.string(hz(root + 14) * 1.06, at + step * 2, step * 5, 0.028); }
      if (b % 16 < 8 ? b % 2 === 0 : b % 4 === 1) this.pluck(hz(this.motif[(b >> 1) % 4]! + 14), at, 0.075 - 0.02 * T);
      if (T > 0.55) for (let k = 0; k < 2; k++) this.tone({ f: hz(k ? 1 : 0), at: at + (k * step) / 2, d: 0.32, v: 0.16 * T, type: 'triangle', lp: 420, send: 0.25, bus: this.music });
    }
    if (this.panic > 0.45 && now > this.nextHeart) { const p = this.panic; for (const [o, v] of [[0, 1], [0.21, 0.7]] as const) this.tone({ f: 62, to: 34, at: now + o, d: 0.16, v: 0.5 * p * v, send: 0.05 }); this.nextHeart = now + 1.35 - 0.6 * p; }
    if (now > this.nextOmen) { this.nextOmen = now + rnd(9, 20) - 5 * T; const k = Math.random(); if (k < 0.35) this.bell(rnd(150, 210), 0.05, 6, now + 0.05, 1.4); else if (k < 0.65) this.tone({ f: rnd(300, 420), to: rnd(180, 260), type: 'sawtooth', a: 0.4, d: 1.2, v: 0.012, lp: 700, send: 1.2 }); else this.hiss({ f: 2400, to: 900, q: 5, a: 0.8, d: 1.4, v: 0.03, send: 1 }); }
  }

  // ---------- efectos ----------
  tap() { this.tone({ f: 620, to: 380, d: 0.05, v: 0.09, send: 0.05 }); this.hiss({ f: 3000, d: 0.02, v: 0.05 }); }
  deny() { this.tone({ f: 130, to: 95, d: 0.14, v: 0.16, type: 'triangle', send: 0.1 }); }
  step(heavy = 0) { this.hiss({ f: 900 - 500 * heavy + rnd(-120, 120), q: 0.8, d: 0.07 + 0.09 * heavy, v: 0.11 + 0.18 * heavy, send: 0.12 }); this.tone({ f: 95 - 35 * heavy, to: 45, d: 0.07 + 0.1 * heavy, v: 0.09 + 0.25 * heavy, send: 0.08 }); }
  die() { for (let i = 0; i < 2; i++) { const t = this.ctx ? this.ctx.currentTime + i * rnd(0.05, 0.12) : 0; this.tone({ f: rnd(1300, 1900), to: 700, d: 0.035, v: 0.1, at: t, type: 'triangle', send: 0.2 }); this.hiss({ f: rnd(1800, 2800), q: 2, d: 0.04, v: 0.2, at: t, send: 0.15 }); } }
  success() { const t = this.ctx?.currentTime ?? 0; [14, 16, 18].forEach((n, i) => this.pluckSafe(hz(n + 4), t + i * 0.09, 0.12)); }
  private pluckSafe(f: number, at: number, v: number) { if (this.ctx) this.pluck(f, at, v); }
  fail() { this.tone({ f: hz(7), to: hz(5), d: 0.9, v: 0.15, type: 'triangle', lp: 700, send: 0.6 }); this.tone({ f: hz(7) * 1.06, to: hz(5), d: 0.8, v: 0.1, type: 'triangle', lp: 700, send: 0.6 }); }
  noise(n: number) { for (let i = 0; i < Math.min(3, n); i++) { const t = (this.ctx?.currentTime ?? 0) + i * 0.13; this.tone({ f: 210 - i * 24, to: 70, d: 0.5, v: 0.16, at: t, send: 0.7 }); } }
  hit() { this.hiss({ f: 1700, to: 240, q: 0.7, d: 0.16, v: 0.5, send: 0.25 }); this.tone({ f: 170, to: 42, d: 0.22, v: 0.5, send: 0.15 }); }
  crack() { for (let i = 0; i < 9; i++) this.hiss({ f: rnd(1500, 5200), q: 7, d: rnd(0.03, 0.14), v: 0.26, at: (this.ctx?.currentTime ?? 0) + rnd(0, 0.5), send: 0.4 }); this.tone({ f: 120, to: 40, d: 0.5, v: 0.28, send: 0.4 }); }
  wound() { this.hit(); this.tone({ f: 240, to: 110, type: 'sawtooth', d: 0.4, v: 0.1, lp: 800, send: 0.4 }); }
  unravel() { for (const r of [1, 1.06, 1.41]) this.tone({ f: 520 * r, to: 180 * r, a: 0.05, d: 1.1, v: 0.06, send: 1 }); this.hiss({ f: 4200, to: 700, q: 4, a: 0.1, d: 0.9, v: 0.08, send: 0.9 }); }
  heal() { [12, 14, 16].forEach((n, i) => this.tone({ f: hz(n), a: 0.1, d: 1.1, v: 0.08, at: (this.ctx?.currentTime ?? 0) + i * 0.1, send: 0.8 })); }
  echo() { this.tone({ f: 1180, to: 1580, a: 0.05, d: 0.9, v: 0.07, send: 1.2 }); this.tone({ f: 1770, to: 2360, a: 0.1, d: 0.7, v: 0.035, send: 1.2 }); }
  card() { this.hiss({ f: 1200, to: 4200, q: 0.8, a: 0.06, d: 0.13, v: 0.12, send: 0.2 }); }
  tide() { this.hiss({ f: 180, to: 620, q: 0.7, a: 1.1, d: 1.6, v: 0.34, send: 0.6, type: 'lowpass' }); this.tone({ f: 55, to: 41, a: 0.5, d: 2, v: 0.3, send: 0.4 }); }
  toll(big = 1) { this.bell(98, 0.4 * big, 7); this.tone({ f: 49, d: 3, v: 0.4 * big, send: 0.4 }); }
  lamp() { this.hiss({ f: 500, to: 3200, a: 0.25, d: 0.8, v: 0.25, send: 0.6 }); const t = this.ctx?.currentTime ?? 0; [7, 11, 14, 18, 21].forEach((n, i) => this.pluckSafe(hz(n), t + 0.15 + i * 0.13, 0.13)); }
  boom() { this.tone({ f: 90, to: 24, d: 1.4, v: 0.9, send: 0.5 }); this.hiss({ f: 1400, to: 90, q: 0.5, d: 1.1, v: 0.8, send: 0.7, type: 'lowpass' }); }
  horn() { for (const r of [1, 1.5, 2.01]) this.tone({ f: 87 * r, type: 'sawtooth', a: 0.18, d: 1.7, v: 0.16 / r, lp: 620, send: 0.9 }); }
  box() { [21, 23, 25, 22, 24, 21].forEach((n, i) => this.tone({ f: hz(n), d: 0.7, v: 0.07, at: (this.ctx?.currentTime ?? 0) + i * 0.17, send: 0.6 })); }
  ending(win: boolean) { const t = this.ctx?.currentTime ?? 0; if (!this.ctx) return; (win ? [0, 4, 7, 9, 11] : [0, 1, 4, 5, 8]).forEach((n, i) => this.string(hz(n + 7), t + i * 0.35, 7, 0.08)); if (win) this.bell(196, 0.16, 7); else this.toll(1); }
  /** Voces: formantes sobre ruido y sierra, distintas para cada especie. */
  voice(v: Voice) {
    switch (v) {
      case 'salobre': this.tone({ f: 88, to: 58, type: 'sawtooth', a: 0.12, d: 0.9, v: 0.26, lp: 520, send: 0.6 }); this.hiss({ f: 620, to: 300, q: 6, a: 0.1, d: 0.8, v: 0.4, send: 0.5 }); this.crackle(6); break;
      case 'zancuda': for (let i = 0; i < 7; i++) this.tone({ f: 640 + 170 * Math.sin(i * 2), to: 240, type: 'square', d: 0.045, v: 0.05, lp: 1600, at: (this.ctx?.currentTime ?? 0) + i * 0.065, send: 0.9 }); this.tone({ f: 190, to: 520, type: 'sawtooth', a: 0.3, d: 0.5, v: 0.09, lp: 1200, send: 1, at: (this.ctx?.currentTime ?? 0) + 0.35 }); break;
      case 'velo': for (const f of [700, 1130, 2500]) this.hiss({ f, to: f * 0.8, q: 13, a: 0.35, d: 1.1, v: 0.3, send: 1.3 }); this.tone({ f: 392, to: 370, a: 0.4, d: 1.1, v: 0.05, send: 1.4 }); break;
      case 'doblador': this.bell(74, 0.34, 4.5); this.tone({ f: 58, to: 38, type: 'sawtooth', a: 0.15, d: 1.2, v: 0.32, lp: 300, send: 0.4 }); break;
      case 'vidal': this.hiss({ f: 480, to: 900, q: 9, a: 0.5, d: 1.3, v: 0.4, send: 0.9 }); this.tone({ f: 147, to: 139, type: 'triangle', a: 0.4, d: 1.5, v: 0.14, lp: 700, send: 1 }); for (let i = 0; i < 5; i++) this.tone({ f: 2100, to: 1500, type: 'triangle', d: 0.03, v: 0.05, at: (this.ctx?.currentTime ?? 0) + i * 0.16, send: 0.5 }); break;
      case 'ulloa': for (const f of [48, 72, 101]) this.tone({ f, to: f * 0.8, type: 'sawtooth', a: 0.25, d: 1.7, v: 0.26, lp: 340, send: 0.5 }); this.hiss({ f: 260, to: 90, q: 1, a: 0.2, d: 1.2, v: 0.5, send: 0.5 }); this.crackle(12); break;
      case 'constanza': for (const [f, d] of [[196, 0], [207, 0.12], [233, 0.3], [185, 0.45], [220, 0.2]] as const) this.tone({ f, to: f * 0.86, type: 'triangle', a: 0.5, d: 1.6, v: 0.09, lp: 900, at: (this.ctx?.currentTime ?? 0) + d, send: 1.3 }); this.hiss({ f: 320, to: 760, q: 2, a: 0.6, d: 1.5, v: 0.3, send: 0.8 }); break;
      case 'amalia': [23, 25, 21, 18].forEach((n, i) => this.tone({ f: hz(n), to: hz(n) * 0.97, a: 0.08, d: 0.8, v: 0.07, at: (this.ctx?.currentTime ?? 0) + i * 0.24, send: 1.5 })); this.tone({ f: 61, to: 49, type: 'sawtooth', a: 0.7, d: 1.6, v: 0.16, lp: 260, send: 0.8 }); break;
      case 'oyente': for (const [f, d] of [[36, 0], [54, 7], [76.5, -9], [108, 12]] as const) this.tone({ f, to: f * 0.72, type: 'sawtooth', a: 0.6, d: 2.6, v: 0.24, lp: 420, detune: d, send: 1 }); this.hiss({ f: 160, to: 720, q: 3, a: 0.9, d: 1.6, v: 0.4, send: 1 }); break;
    }
  }
  private crackle(n: number) { for (let i = 0; i < n; i++) this.hiss({ f: rnd(2200, 5000), q: 9, d: 0.03, v: 0.13, at: (this.ctx?.currentTime ?? 0) + rnd(0, 0.7), send: 0.4 }); }
}
