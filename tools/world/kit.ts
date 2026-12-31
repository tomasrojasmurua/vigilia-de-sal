import * as THREE from 'three';
import { fbm, noise } from '../sculpt/sdf.ts';

/** Acabados de construcción. `layer`: 0 madera, 1 calamina, 2 piedra, 3 sal. */
export interface Finish { c: number; layer: 0 | 1 | 2 | 3 | -1; rough: number; metal?: number; glow?: number }
export const F = {
  wood: { c: 0x40382f, layer: 0, rough: 0.85 }, dark: { c: 0x221d1a, layer: 0, rough: 0.85 }, teal: { c: 0x2c3a3e, layer: 0, rough: 0.8 },
  ochre: { c: 0x4d4434, layer: 0, rough: 0.85 }, iron: { c: 0x4c4744, layer: 1, rough: 0.6, metal: 0.45 }, rust: { c: 0x432f26, layer: 1, rough: 0.75, metal: 0.25 },
  white: { c: 0x6e6b64, layer: 2, rough: 0.85 }, stone: { c: 0x4b4742, layer: 2, rough: 0.9 }, salt: { c: 0xc4beb2, layer: 3, rough: 0.35, glow: 0.02 },
  steel: { c: 0x3a3c3e, layer: -1, rough: 0.45, metal: 0.8 }, bronze: { c: 0x8a6a34, layer: -1, rough: 0.4, metal: 0.85 },
  lit: { c: 0xffb765, layer: -1, rough: 0.5, glow: 0.62 }, bulb: { c: 0xffc987, layer: -1, rough: 0.5, glow: 1 }, pane: { c: 0x1c2a2c, layer: -1, rough: 0.15 },
  red: { c: 0x43251f, layer: 0, rough: 0.8 }, cloth: { c: 0x5d594f, layer: -1, rough: 0.95 }, bone: { c: 0x9f968a, layer: -1, rough: 0.6 },
} satisfies Record<string, Finish>;

type V = [number, number, number];
export interface Lamp { p: V; r: number; c: number; loc?: string }

/** Acumula piezas en una sola malla. Cada lugar se construye en su propio espacio local. */
export class Kit {
  pos: number[] = []; nor: number[] = []; col: number[] = []; mat: number[] = []; lay: number[] = []; idx: number[] = [];
  lamps: Lamp[] = [];
  private stack = [new THREE.Matrix4()];
  get m() { return this.stack[this.stack.length - 1]!; }

  at(p: V, ry: number, fn: () => void, rx = 0, rz = 0) {
    this.stack.push(this.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))));
    fn();
    this.stack.pop();
  }
  add(g: THREE.BufferGeometry, f: Finish, wear = 0.012) {
    const m = this.m, nm = new THREE.Matrix3().getNormalMatrix(m), base = this.pos.length / 3;
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), v = new THREE.Vector3(), q = new THREE.Vector3();
    const c = new THREE.Color(f.c), shade = 0.9 + 0.2 * Math.abs(noise(base * 0.77, 2, 5));
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); q.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
      const w = wear * noise(v.x * 3.1, v.y * 3.1, v.z * 3.1);
      this.pos.push(v.x + w, v.y + w * 0.6, v.z + w); this.nor.push(q.x, q.y, q.z);
      const k = (f.glow ?? 0) > 0.1 ? 1 : shade * (1 + 0.55 * fbm(v.x * 1.7, v.y * 1.7, v.z * 1.7, 3));
      this.col.push(c.r * k, c.g * k, c.b * k); this.mat.push(f.rough, f.metal ?? 0, f.glow ?? 0, 1);
      this.lay.push(...[0, 1, 2, 3].map((l) => (l === f.layer ? 1 : 0)));
    }
    const ix = g.getIndex();
    if (ix) for (let i = 0; i < ix.count; i++) this.idx.push(base + ix.getX(i));
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
  }
  box(w: number, h: number, d: number, p: V, f: Finish, ry = 0, rx = 0, rz = 0) {
    const s = (l: number) => Math.max(1, Math.min(6, Math.round(l / 0.55)));
    this.at(p, ry, () => this.add(new THREE.BoxGeometry(w, h, d, s(w), s(h), s(d)), f), rx, rz);
  }
  cyl(r1: number, r2: number, h: number, p: V, f: Finish, seg = 12, rx = 0, rz = 0, ry = 0) {
    this.at(p, ry, () => this.add(new THREE.CylinderGeometry(r1, r2, h, seg, Math.max(1, Math.min(8, Math.round(h / 0.6)))), f), rx, rz);
  }
  /** Viga entre dos puntos. */
  beam(a: V, b: V, t: number, f: Finish) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    this.stack.push(this.m.clone().multiply(new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1))));
    this.add(new THREE.BoxGeometry(t, d.length(), t, 1, Math.max(1, Math.min(5, Math.round(d.length() / 0.7))), 1), f, 0.006);
    this.stack.pop();
  }
  lamp(p: V, r: number, c = 0xff9a45, loc?: string) {
    const v = new THREE.Vector3(...p).applyMatrix4(this.m);
    this.lamps.push({ p: [v.x, v.y, v.z], r, c, ...(loc ? { loc } : {}) });
  }

  // ---------- piezas de pueblo ----------
  /** Cirios gastados que alguien dejó en el suelo. */
  candles(p: V, n = 5) {
    this.at(p, 0, () => {
      for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.07 * Math.sqrt(i), h = 0.07 + 0.13 * Math.abs(noise(i * 3, p[0], 1)); this.cyl(0.022, 0.028, h, [Math.cos(a) * r, h / 2, Math.sin(a) * r], F.cloth, 7); if (i % 3 !== 2) this.add(new THREE.SphereGeometry(0.013, 5, 4).scale(1, 2, 1).translate(Math.cos(a) * r, h + 0.03, Math.sin(a) * r), F.bulb, 0); }
      this.lamp([0, 0.25, 0.05], 1.5, 0xff8a3c);
    });
  }
  /** Un par de zapatos dejados con cuidado. */
  shoes(p: V, ry: number) {
    this.at(p, ry, () => { for (const s of [-1, 1]) { this.box(0.062, 0.05, 0.17, [s * 0.045, 0.03, 0], F.dark, s * 0.06); this.box(0.056, 0.09, 0.07, [s * 0.045, 0.07, -0.045], F.dark, s * 0.06); } });
  }
  /** Ventana clavada con tablas. */
  boards(p: V, ry: number, w = 0.42, h = 0.55) {
    this.at(p, ry, () => { for (let i = 0; i < 3; i++) this.box(w + 0.24, 0.1, 0.03, [0.02 * noise(i, 1, 1), -h / 2 + 0.1 + i * h * 0.36, 0.06 + i * 0.012], F.wood, 0, 0, 0.16 * noise(i * 2.3, p[0], 2)); });
  }
  window(p: V, ry: number, w = 0.42, h = 0.55, lit = true) {
    if (noise(p[0] * 7, p[1] * 3, this.m.elements[12]!) > 0.05) this.boards(p, ry, w, h);
    this.at(p, ry, () => {
      this.box(w, h, 0.03, [0, 0, 0], lit ? F.lit : F.pane);
      this.box(w + 0.12, 0.06, 0.08, [0, h / 2 + 0.02, 0.01], F.dark); this.box(w + 0.16, 0.06, 0.12, [0, -h / 2 - 0.02, 0.03], F.dark);
      for (const s of [-1, 1]) this.box(0.05, h, 0.07, [s * (w / 2 + 0.02), 0, 0.01], F.dark);
      this.box(0.025, h, 0.045, [0, 0, 0.01], F.dark); this.box(w, 0.025, 0.045, [0, 0.06, 0.01], F.dark);
      if (lit) this.lamp([0, 0, 0.7], 1.7);
    });
  }
  door(p: V, ry: number, f: Finish = F.dark) {
    this.at(p, ry, () => {
      this.box(0.62, 1.16, 0.06, [0, 0.58, 0], f); this.box(0.78, 0.09, 0.12, [0, 1.2, 0.02], F.wood);
      for (const s of [-1, 1]) this.box(0.08, 1.2, 0.11, [s * 0.36, 0.6, 0.01], F.wood);
      this.box(0.9, 0.08, 0.36, [0, 0.03, 0.16], F.wood); this.cyl(0.025, 0.025, 0.05, [0.2, 0.55, 0.05], F.bronze, 6, Math.PI / 2);
    });
  }
  /** Casa de madera con techo de calamina a dos aguas (cumbrera en X). */
  house(w: number, h: number, d: number, f: Finish, pitch = 0.75, roof: Finish = F.iron) {
    this.box(w, h, d, [0, h / 2, 0], f); this.box(w + 0.16, 0.2, d + 0.16, [0, 0.08, 0], F.stone);
    for (const x of [-1, 1]) for (const z of [-1, 1]) this.box(0.1, h, 0.1, [x * w / 2, h / 2, z * d / 2], F.dark);
    const half = d / 2 + 0.24, len = Math.hypot(half, pitch), a = Math.atan2(pitch, half);
    for (const s of [-1, 1]) this.box(w + 0.44, 0.045, len, [0, h + pitch / 2, s * half / 2], roof, 0, s * a);
    this.box(w + 0.46, 0.05, 0.16, [0, h + pitch + 0.01, 0], F.rust);
    // hastiales
    for (const s of [-1, 1]) {
      const g = new THREE.BufferGeometry();
      const x = s * w / 2, k = pitch * (d / 2) / half;
      g.setAttribute('position', new THREE.Float32BufferAttribute([x, h, d / 2, x, h, -d / 2, x, h + k, 0], 3));
      g.setIndex(s > 0 ? [0, 1, 2] : [1, 0, 2]); g.computeVertexNormals();
      this.add(g, f);
    }
  }
  streetlamp(p: V, r = 3) {
    this.at(p, 0, () => {
      this.cyl(0.035, 0.055, 1.9, [0, 0.95, 0], F.steel, 7); this.beam([0, 1.85, 0], [0.34, 1.95, 0], 0.035, F.steel);
      this.cyl(0.02, 0.13, 0.1, [0.34, 1.9, 0], F.steel, 8); this.add(new THREE.SphereGeometry(0.06, 8, 6).translate(0.34, 1.82, 0), F.bulb, 0);
      this.lamp([0.34, 1.5, 0.1], r);
    });
  }
  crate(p: V, s = 0.4, ry = 0.3) {
    this.at(p, ry, () => { this.box(s, s, s, [0, s / 2, 0], F.wood); for (const y of [0.06, s - 0.06]) this.box(s + 0.03, 0.06, s + 0.03, [0, y, 0], F.dark); });
  }
  barrel(p: V, tip = 0) {
    this.at(p, 0, () => {
      this.add(new THREE.LatheGeometry([[0, 0], [0.15, 0], [0.19, 0.24], [0.15, 0.48], [0, 0.48]].map(([x, y]) => new THREE.Vector2(x, y)), 11), F.wood);
      for (const y of [0.1, 0.38]) this.add(new THREE.CylinderGeometry(0.182, 0.182, 0.035, 11, 1, true).translate(0, y, 0), F.steel, 0);
    }, tip);
  }
  fence(a: V, b: V, n: number) {
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t, y = a[1] + (b[1] - a[1]) * t;
      this.box(0.06, 0.62 + 0.12 * noise(i, a[0], 3), 0.06, [x, y + 0.28, z], F.dark, i, 0.1 * noise(i, 4, 1), 0.12 * noise(i, 9, 1));
    }
    for (const h of [0.22, 0.45]) this.beam([a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.035, F.wood);
  }
  shard(p: V, len: number, r: number, rx: number, rz: number, f: Finish = F.salt) {
    this.at(p, 0, () => this.add(new THREE.ConeGeometry(r, len, 5, 2).toNonIndexed().translate(0, len / 2 - 0.1, 0), f, 0.03), rx, rz);
  }
  /** Casco de barco hecho de costillas interpoladas. */
  hull(L: number, B: number, H: number, f: Finish) {
    const P = new THREE.PlaneGeometry(1, 1, 18, 8), p = P.getAttribute('position');
    for (const s of [1, -1]) {
      const g = P.clone(), q = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, w = Math.pow(Math.sin(Math.min(1, u * 0.86 + 0.14) * Math.PI), 0.6);
        q.setXYZ(i, (u - 0.5) * L * (0.86 + 0.14 * v), v * H + 0.35 * H * (u - 0.45) ** 2 * 2, s * B * w * Math.pow(v, 0.45));
      }
      if (s > 0) { const ix = g.getIndex()!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } }
      g.computeVertexNormals(); this.add(g, f);
      const inner = g.clone().scale(0.97, 1, 0.93); const ii = inner.getIndex()!;
      for (let i = 0; i < ii.count; i += 3) { const t = ii.getX(i); ii.setX(i, ii.getX(i + 1)); ii.setX(i + 1, t); }
      inner.computeVertexNormals(); this.add(inner, F.dark);
    }
    this.box(L * 0.8, 0.05, B * 1.5, [0, H * 0.72, 0], F.wood);
  }
}
