import { LAYOUT, LISTENER } from '../../src/content/layout.ts';
import { LOCATIONS, LOC_IDS } from '../../src/content/locations.ts';
import { clamp, fbm, mix, noise, smooth, worley } from '../sculpt/sdf.ts';

/** Relieve de Puerto Ánimas: costa y lecho seco al suroeste, salar al norte, cerros a los lados. */
const PAD: Record<string, number> = { faro: 2.1, lecho: -1.5, muelle: 0.15, pulperia: 0.25, capilla: 0.7, estacion: 0.35, observatorio: 3, socavon: 1.1, salar: -0.1 };

const EDGES = LOC_IDS.flatMap((a) => LOCATIONS[a].links.filter((b) => a < b).map((b) => [a, b] as const));
/** Camino levemente curvo entre dos lugares. */
export function pathPoint(a: string, b: string, t: number): [number, number] {
  const p = LAYOUT[a as keyof typeof LAYOUT], q = LAYOUT[b as keyof typeof LAYOUT];
  const dx = q[0] - p[0], dz = q[1] - p[1], bow = Math.sin(t * Math.PI) * 0.09 * (((a.length + b.length) % 2) * 2 - 1);
  return [p[0] + dx * t - dz * bow, p[1] + dz * t + dx * bow];
}
export const PATHS = EDGES.map(([a, b]) => ({ a, b, pts: Array.from({ length: 17 }, (_, i) => pathPoint(a, b, i / 16)) }));

function pathInfo(x: number, z: number): { d: number; h: number } {
  let best = 1e9, h = 0;
  for (const p of PATHS) for (let i = 0; i < 16; i++) {
    const [ax, az] = p.pts[i]!, [bx, bz] = p.pts[i + 1]!, dx = bx - ax, dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; h = mix(PAD[p.a]!, PAD[p.b]!, smooth(0, 1, (i + t) / 16)); }
  }
  return { d: best, h };
}
const shore = (x: number, z: number) => z - (5.6 + 1.1 * noise(x * 0.23, 3, 1) + (x > -2 ? (x + 2) * 0.75 : 0) - (x < -11.5 ? (x + 11.5) * 0.85 : 0));

export function height(x: number, z: number): number {
  let h = 0.25 + 0.5 * fbm(x * 0.16, 1, z * 0.16, 4);
  h += 3.6 * Math.exp(-(((x + 10.5) / 5.2) ** 2 + ((z + 7.4) / 3.8) ** 2)); // cerro del observatorio
  h += 5.5 * smooth(13, 24, x + 0.25 * -z) * (0.7 + 0.6 * fbm(x * 0.2, 2, z * 0.2, 4)); // sierra del socavón
  h += 2.6 * Math.exp(-(((x + 15.5) / 3.6) ** 2 + ((z - 2.4) / 3.2) ** 2)); // punta del faro
  h += 7 * smooth(-18, -32, z) * (0.5 + fbm(x * 0.09, 5, z * 0.09, 4));
  const salt = smooth(1.25, 0.8, Math.hypot((x - 5.4) / 9.5, (z + 11) / 8.2));
  h = mix(h, -0.12 + 0.03 * noise(x, 7, z), salt);
  const s = shore(x, z);
  h = mix(h, -1.75 + 0.45 * fbm(x * 0.3, 9, z * 0.3, 4) - 0.05 * Math.max(0, z - 8), smooth(0.2, 2.1, s));
  const p = pathInfo(x, z);
  h = mix(h, p.h, smooth(1.7, 0.35, p.d));
  for (const l of LOC_IDS) { const c = LAYOUT[l]; h = mix(h, PAD[l]!, smooth(3.1, 1.5, Math.hypot(x - c[0], (z - c[1]) * 1.05))); }
  return h;
}

export interface GroundVertex { color: [number, number, number]; layers: [number, number, number, number]; rough: number; glow: number }
export function ground(x: number, z: number, h: number, slope: number): GroundVertex {
  const n = fbm(x * 0.8, 3, z * 0.8, 4), salt = smooth(1.15, 0.85, Math.hypot((x - 5.4) / 9.5, (z + 11) / 8.2) + n * 0.12);
  const sea = smooth(0.5, 1.7, shore(x, z) + n * 0.6), p = pathInfo(x, z), way = smooth(0.75, 0.35, p.d + n * 0.4);
  const rock = smooth(0.45, 0.95, slope + n * 0.3);
  let c: [number, number, number] = [0.27, 0.205, 0.145];
  const to = (q: [number, number, number], t: number) => { c = c.map((v, i) => mix(v, q[i]!, t)) as typeof c; };
  to([0.17, 0.135, 0.11], rock);
  to([0.56, 0.54, 0.49], salt);
  to([0.085, 0.088, 0.078], sea);
  // bancos de sal que dejó el agua al irse
  to([0.42, 0.42, 0.38], sea * smooth(0.12, 0.4, fbm(x * 0.55, 8, z * 0.55, 3)) * 0.75);
  to([0.33, 0.265, 0.19], way * (1 - salt * 0.7) * (1 - sea * 0.4) * 0.8);
  const k = 1 + n * 0.45; c = c.map((v) => v * k) as typeof c;
  const L: [number, number, number, number] = [rock + 0.12, (1 - rock) * (1 - salt) * (1 - way), salt * (1 - way * 0.6), way];
  const sum = L.reduce((a, b) => a + b, 0);
  const wet = sea * smooth(0.1, -0.3, fbm(x * 0.55, 8, z * 0.55, 3));
  const [a, b] = worley(x * 0.5, 0.5, z * 0.5), d = Math.hypot(x - LISTENER[0], z - LISTENER[1]);
  const glow = salt * smooth(0.05, 0.0, b - a) * smooth(8, 3, d) * 0.5;
  return { color: c, layers: L.map((v) => v / sum) as typeof L, rough: mix(mix(0.92, 0.55, salt), 0.2, wet), glow: h > 1 ? 0 : glow };
}
