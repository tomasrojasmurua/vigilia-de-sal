/** Animaciones con promesas, avanzadas por el bucle principal. */
export const ease = {
  io: (t: number) => t * t * (3 - 2 * t),
  out: (t: number) => 1 - (1 - t) ** 3,
  in: (t: number) => t * t * t,
  back: (t: number) => 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2,
  lin: (t: number) => t,
};
interface Tween { t: number; d: number; fn: (k: number) => void; ease: (t: number) => number; done: () => void }

export class Tweens {
  /** Multiplicador de velocidad: tocar la pantalla durante una animación la acelera. */
  rate = 1;
  private live: Tween[] = [];
  run(seconds: number, fn: (k: number) => void, e: (t: number) => number = ease.io): Promise<void> {
    return new Promise((done) => { fn(e(0)); this.live.push({ t: 0, d: Math.max(0.001, seconds), fn, ease: e, done }); });
  }
  wait(seconds: number) { return this.run(seconds, () => {}); }
  step(dt: number) {
    if (!this.live.length) return;
    const batch = this.live;
    this.live = [];
    for (const w of batch) {
      w.t += dt * this.rate;
      const k = Math.min(1, w.t / w.d);
      w.fn(w.ease(k));
      if (k < 1) this.live.push(w); else w.done();
    }
  }
}
