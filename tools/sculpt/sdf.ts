/** Primitivas de distancia con signo y ruido para esculpir figuras. */
export type V3 = [number, number, number];
export type Sdf = (x: number, y: number, z: number) => number;

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const smin = (a: number, b: number, k: number) => {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};

export const sphere = (c: V3, r: number): Sdf => (x, y, z) => Math.hypot(x - c[0], y - c[1], z - c[2]) - r;
export const ellipsoid = (c: V3, r: V3): Sdf => (x, y, z) => {
  const px = x - c[0], py = y - c[1], pz = z - c[2];
  const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
  const k1 = Math.hypot(px / r[0] ** 2, py / r[1] ** 2, pz / r[2] ** 2);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
/** Cápsula de radio variable entre dos puntos. */
export const limb = (a: V3, b: V3, ra: number, rb: number): Sdf => {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], l2 = bx * bx + by * by + bz * bz;
  return (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const h = clamp((px * bx + py * by + pz * bz) / l2, 0, 1);
    return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - mix(ra, rb, h);
  };
};
export const chain = (pts: V3[], radii: number[], k = 0.02): Sdf => {
  const segs = pts.slice(1).map((p, i) => limb(pts[i]!, p, radii[i]!, radii[i + 1]!));
  return (x, y, z) => segs.reduce((d, s) => smin(d, s(x, y, z), k), 1e9);
};
export const box = (c: V3, h: V3, r = 0.01): Sdf => (x, y, z) => {
  const qx = Math.abs(x - c[0]) - h[0] + r, qy = Math.abs(y - c[1]) - h[1] + r, qz = Math.abs(z - c[2]) - h[2] + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
};
/** Sólido de revolución: perfil [altura, radio] alrededor del eje Y, con pliegues opcionales. */
export const lathe = (c: V3, prof: [number, number][], folds?: { n: number; amp: number; seed?: number }): Sdf => {
  const y0 = prof[0]![0], y1 = prof[prof.length - 1]![0];
  return (x, y, z) => {
    const px = x - c[0], pz = z - c[2], py = y - c[1];
    let i = 0;
    const yy = clamp(py, y0, y1);
    while (i < prof.length - 2 && yy > prof[i + 1]![0]) i++;
    const a = prof[i]!, b = prof[i + 1]!;
    const t = smooth(0, 1, (yy - a[0]) / (b[0] - a[0]));
    let r = mix(a[1], b[1], t);
    if (folds) {
      const an = Math.atan2(pz, px);
      const low = 1 - (yy - y0) / (y1 - y0);
      r += folds.amp * low * (Math.sin(an * folds.n + (folds.seed ?? 0)) + 0.5 * Math.sin(an * (folds.n * 1.7 | 0) + 2 + (folds.seed ?? 0)));
    }
    const dr = Math.hypot(px, pz) - r, dy = Math.max(y0 - py, py - y1);
    const slope = Math.abs(b[1] - a[1]) / Math.max(1e-3, b[0] - a[0]);
    const s = dr / Math.sqrt(1 + slope * slope);
    return Math.min(Math.max(s, dy), 0) + Math.hypot(Math.max(s, 0), Math.max(dy, 0));
  };
};
export const torus = (c: V3, R: number, r: number, axis: 'x' | 'y' | 'z' = 'y'): Sdf => (x, y, z) => {
  const p = [x - c[0], y - c[1], z - c[2]] as V3;
  const [u, v, w] = axis === 'y' ? [p[0], p[2], p[1]] : axis === 'x' ? [p[1], p[2], p[0]] : [p[0], p[1], p[2]];
  return Math.hypot(Math.hypot(u!, v!) - R, w!) - r;
};
/** Cristal: prisma hexagonal afilado de a hacia b. */
export const crystal = (a: V3, b: V3, r: number, turn = 0): Sdf => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const d: V3 = [(b[0] - a[0]) / len, (b[1] - a[1]) / len, (b[2] - a[2]) / len];
  const up: V3 = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let u: V3 = [up[1] * d[2] - up[2] * d[1], up[2] * d[0] - up[0] * d[2], up[0] * d[1] - up[1] * d[0]];
  const ul = Math.hypot(...u); u = [u[0] / ul, u[1] / ul, u[2] / ul];
  const v: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]];
    const h = p[0]! * d[0] + p[1]! * d[1] + p[2]! * d[2];
    const pu = p[0]! * u[0] + p[1]! * u[1] + p[2]! * u[2], pv = p[0]! * v[0] + p[1]! * v[1] + p[2]! * v[2];
    const t = clamp(h / len, 0, 1), rr = r * (t < 0.6 ? 1 - t * 0.2 : 0.88 * (1 - (t - 0.6) / 0.4));
    let m = -1e9;
    for (let i = 0; i < 6; i++) { const an = turn + (i * Math.PI) / 3; m = Math.max(m, pu * Math.cos(an) + pv * Math.sin(an)); }
    return Math.max((m - rr) * 0.85, -h, h - len);
  };
};

const hash = (x: number, y: number, z: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const noise = (x: number, y: number, z: number) => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const f = (t: number) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi), w = f(z - zi);
  const l = (dz: number) => mix(
    mix(hash(xi, yi, zi + dz), hash(xi + 1, yi, zi + dz), u),
    mix(hash(xi, yi + 1, zi + dz), hash(xi + 1, yi + 1, zi + dz), u), v);
  return mix(l(0), l(1), w) * 2 - 1;
};
export const fbm = (x: number, y: number, z: number, oct = 4) => {
  let a = 0.5, s = 0;
  for (let i = 0; i < oct; i++) { s += a * noise(x, y, z); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; z = z * 2.03 + 1.3; a *= 0.5; }
  return s;
};
/** Distancia a la celda más cercana y a la segunda: sirve para costras y grietas. */
export const worley = (x: number, y: number, z: number): [number, number] => {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  let a = 9, b = 9;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) {
    const cx = xi + i, cy = yi + j, cz = zi + k;
    const d = Math.hypot(cx + hash(cx, cy, cz) - x, cy + hash(cy, cz, cx + 9) - y, cz + hash(cz, cx, cy + 5) - z);
    if (d < a) { b = a; a = d; } else if (d < b) b = d;
  }
  return [a, b];
};
