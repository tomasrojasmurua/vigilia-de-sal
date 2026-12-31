import * as THREE from 'three';
import { shared } from './materials.ts';

export interface LampSpec { p: [number, number, number]; r: number; c: number; power?: number }

/**
 * Todas las luces fijas del pueblo en una textura vista desde arriba. Iluminar con 40 faroles
 * cuesta lo mismo que con uno: una lectura por píxel.
 */
export class LampMap {
  private readonly w = 256;
  private readonly h = 192;
  private readonly acc = new Float32Array(this.w * this.h * 5);
  private readonly data = new Uint8Array(this.w * this.h * 4);
  private readonly tex = new THREE.DataTexture(this.data, this.w, this.h);
  private readonly rect = { x: -21, z: -16, w: 42, h: 31.5 };

  constructor(lamps: LampSpec[]) {
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
    shared.uLamps.value = this.tex;
    shared.uLampRect.value.set(this.rect.x, this.rect.z, this.rect.w, this.rect.h);
    for (const l of lamps) this.splat(l, 1);
    this.flush();
  }
  /** Suma una luz; con signo negativo la retira. */
  add(l: LampSpec, sign = 1) { this.splat(l, sign); this.flush(); }

  private splat(l: LampSpec, sign: number) {
    const { w, h, rect, acc } = this, c = new THREE.Color(l.c).lerp(new THREE.Color(0xffc89a), 0.3), sx = w / rect.w, sz = h / rect.h;
    const x0 = Math.max(1, Math.floor((l.p[0] - l.r - rect.x) * sx)), x1 = Math.min(w - 2, Math.ceil((l.p[0] + l.r - rect.x) * sx));
    const z0 = Math.max(1, Math.floor((l.p[2] - l.r - rect.z) * sz)), z1 = Math.min(h - 2, Math.ceil((l.p[2] + l.r - rect.z) * sz));
    for (let j = z0; j <= z1; j++) for (let i = x0; i <= x1; i++) {
      const d = Math.hypot(rect.x + (i + 0.5) / sx - l.p[0], rect.z + (j + 0.5) / sz - l.p[2]) / l.r;
      if (d >= 1) continue;
      const f = (1 - d * d) ** 2 / (1 + 7 * d * d) * (l.power ?? 1) * sign, k = (j * w + i) * 5;
      acc[k]! += c.r * f; acc[k + 1]! += c.g * f; acc[k + 2]! += c.b * f; acc[k + 3]! += (l.p[1] + 2) * f; acc[k + 4]! += f;
    }
  }
  private flush() {
    const { acc, data } = this;
    for (let i = 0, k = 0, o = 0; i < this.w * this.h; i++, k += 5, o += 4) {
      const t = acc[k + 4]!;
      for (let q = 0; q < 3; q++) data[o + q] = Math.min(255, Math.sqrt(Math.max(0, acc[k + q]!)) * 215);
      data[o + 3] = t > 1e-3 ? Math.min(255, Math.max(0, (acc[k + 3]! / t / 8) * 255)) : 64;
    }
    this.tex.needsUpdate = true;
  }
}
