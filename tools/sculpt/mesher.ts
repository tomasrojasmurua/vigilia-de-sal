import { MeshoptSimplifier } from 'meshoptimizer';
import { clamp, fbm, smin, type Sdf, type V3 } from './sdf.ts';

/** Superficie de un material. `layer`: 0 piel, 1 tela, 2 sal, 3 metal, -1 liso. */
export interface Skin { color: V3; layer: -1 | 0 | 1 | 2 | 3; rough: number; metal?: number; glow?: number; vary?: number }
export interface Part { d: Sdf; bone: number; skin: Skin; k?: number; cut?: boolean }
export interface Bone { name: string; parent: number; pos: V3 }
export interface Sculpt { name: string; bones: Bone[]; parts: Part[]; bounds: [V3, V3]; cell: number; tris: number; relief?: Sdf }

export interface Baked {
  name: string; bones: Bone[];
  pos: Float32Array; nor: Float32Array; color: Uint8Array; mat: Uint8Array; layers: Uint8Array;
  skinIndex: Uint8Array; skinWeight: Uint8Array; index: Uint32Array;
}

export async function mesh(s: Sculpt): Promise<Baked> {
  await MeshoptSimplifier.ready;
  const solids = s.parts.filter((p) => !p.cut);
  const relief = s.relief;
  // Las piezas se aplican en orden: un corte solo afecta a lo que ya estaba.
  let active = s.parts;
  const field: Sdf = (x, y, z) => {
    let d = 1e9;
    for (const p of active) d = p.cut ? -smin(-d, p.d(x, y, z), p.k ?? 0.02) : smin(d, p.d(x, y, z), p.k ?? 0.03);
    return relief && Math.abs(d) < 0.12 ? d + relief(x, y, z) : d;
  };
  /** Deja activas solo las piezas que pueden influir a menos de `r` del punto. */
  const focus = (x: number, y: number, z: number, r: number) => {
    const ds = s.parts.map((p) => p.d(x, y, z));
    const near = Math.min(...ds.filter((_, i) => !s.parts[i]!.cut));
    active = s.parts.filter((p, i) => ds[i]! < (p.cut ? 0 : Math.max(near, 0)) + 2.2 * r + (p.k ?? 0.03));
  };

  // --- Muestreo en dos pasos: bloques gruesos descartan el vacío.
  const [lo, hi] = s.bounds, c = s.cell, B = 6;
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i]! - lo[i]!) / c / B) * B + 1);
  const [nx, ny, nz] = n as V3;
  const at = (i: number, j: number, k: number) => i + nx * (j + ny * k);
  const grid = new Float32Array(nx * ny * nz).fill(1);
  const reach = c * B * 0.87 + 0.05;
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
    const mid: V3 = [lo[0] + (i + B / 2) * c, lo[1] + (j + B / 2) * c, lo[2] + (k + B / 2) * c];
    focus(...mid, reach * 1.6);
    const m = field(...mid);
    const far = Math.abs(m) > reach * 1.6;
    for (let kk = k; kk <= k + B; kk++) for (let jj = j; jj <= j + B; jj++) for (let ii = i; ii <= i + B; ii++) {
      const id = at(ii, jj, kk);
      if (far) { if (grid[id] === 1) grid[id] = m; }
      else grid[id] = field(lo[0] + ii * c, lo[1] + jj * c, lo[2] + kk * c);
    }
  }

  // --- Surface nets.
  const verts: number[] = [], idx: number[] = [];
  const cellV = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0;
    const v: number[] = [];
    for (let q = 0; q < 8; q++) { const g = grid[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]!; v.push(g); if (g < 0) mask |= 1 << q; }
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, cnt = 0;
    for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) {
      const b = a | bit;
      if (b === a || (v[a]! < 0) === (v[b]! < 0)) continue;
      const t = v[a]! / (v[a]! - v[b]!);
      x += (a & 1) + (bit === 1 ? t : 0); y += ((a >> 1) & 1) + (bit === 2 ? t : 0); z += (a >> 2) + (bit === 4 ? t : 0); cnt++;
    }
    cellV[at(i, j, k)] = verts.length / 3;
    verts.push(lo[0] + (i + x / cnt) * c, lo[1] + (j + y / cnt) * c, lo[2] + (k + z / cnt) * c);
  }
  const quad = (a: number, b: number, d: number, e: number, flip: boolean) => {
    if (a < 0 || b < 0 || d < 0 || e < 0) return;
    if (flip) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
  };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const g = grid[at(i, j, k)]! < 0;
    if (g !== grid[at(i + 1, j, k)]! < 0) quad(cellV[at(i, j - 1, k - 1)]!, cellV[at(i, j, k - 1)]!, cellV[at(i, j - 1, k)]!, cellV[at(i, j, k)]!, !g);
    if (g !== grid[at(i, j + 1, k)]! < 0) quad(cellV[at(i - 1, j, k - 1)]!, cellV[at(i - 1, j, k)]!, cellV[at(i, j, k - 1)]!, cellV[at(i, j, k)]!, !g);
    if (g !== grid[at(i, j, k + 1)]! < 0) quad(cellV[at(i - 1, j - 1, k)]!, cellV[at(i, j - 1, k)]!, cellV[at(i - 1, j, k)]!, cellV[at(i, j, k)]!, !g);
  }

  // --- Simplificación y compactado.
  const raw = new Float32Array(verts);
  // El color de la pieza dominante pesa en el error: los bordes entre materiales se conservan.
  const tint = new Float32Array(raw.length);
  for (let v = 0; v < raw.length; v += 3) {
    let best = 1e9, sk = solids[0]!.skin;
    for (const p of solids) { const d = p.d(raw[v]!, raw[v + 1]!, raw[v + 2]!); if (d < best) { best = d; sk = p.skin; } }
    for (let q = 0; q < 3; q++) tint[v + q] = Math.sqrt(sk.color[q]!) + (sk.layer - 1.5) * 0.1;
  }
  const [simple] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(idx), raw, 3, tint, 3, [0.35, 0.35, 0.35], null, s.tris * 3, 0.05, []);
  const remap = new Map<number, number>();
  const index = new Uint32Array(simple.length);
  const pos: number[] = [];
  simple.forEach((v, i) => {
    let r = remap.get(v);
    if (r === undefined) { r = pos.length / 3; remap.set(v, r); pos.push(raw[v * 3]!, raw[v * 3 + 1]!, raw[v * 3 + 2]!); }
    index[i] = r;
  });

  // --- Atributos horneados desde el campo: normal, oclusión, material y huesos.
  const N = pos.length / 3;
  const out: Baked = {
    name: s.name, bones: s.bones, pos: new Float32Array(pos), nor: new Float32Array(N * 3),
    color: new Uint8Array(N * 4), mat: new Uint8Array(N * 4), layers: new Uint8Array(N * 4),
    skinIndex: new Uint8Array(N * 4), skinWeight: new Uint8Array(N * 4), index,
  };
  const e = c * 0.6;
  for (let v = 0; v < N; v++) {
    const x = pos[v * 3]!, y = pos[v * 3 + 1]!, z = pos[v * 3 + 2]!;
    focus(x, y, z, 0.42);
    let gx = field(x + e, y, z) - field(x - e, y, z), gy = field(x, y + e, z) - field(x, y - e, z), gz = field(x, y, z + e) - field(x, y, z - e);
    const gl = Math.hypot(gx, gy, gz) || 1;
    gx /= gl; gy /= gl; gz /= gl;
    out.nor.set([gx, gy, gz], v * 3);
    let occ = 0, w = 1, sum = 0;
    for (let i = 1; i <= 6; i++) {
      const h = 0.018 * i * i * 0.6 + 0.01;
      occ += w * clamp((h - field(x + gx * h, y + gy * h, z + gz * h)) / h, 0, 1); sum += w; w *= 0.8;
    }
    const ao = clamp(1 - (occ / sum) * 1.35, 0.06, 1) * (0.72 + 0.28 * clamp(gy * 0.5 + 0.7, 0, 1));
    // Mezcla de materiales por cercanía a cada pieza.
    const ds = solids.map((p) => p.d(x, y, z));
    const dmin = Math.min(...ds);
    const col = [0, 0, 0], lay = [0, 0, 0, 0];
    let rough = 0, metal = 0, glow = 0, tw = 0;
    const bones = new Map<number, number>();
    solids.forEach((p, i) => {
      const off = ds[i]! - dmin;
      const m = Math.exp(-off / (c * 0.25));
      if (m > 0.002) {
        const va = 1 + (p.skin.vary ?? 0.25) * fbm(x * 9 + i, y * 9, z * 9, 3) * 2;
        for (let q = 0; q < 3; q++) col[q]! += p.skin.color[q]! * va * m;
        if (p.skin.layer >= 0) lay[p.skin.layer]! += m; rough += p.skin.rough * m; metal += (p.skin.metal ?? 0) * m; glow += (p.skin.glow ?? 0) * m; tw += m;
      }
      const bw = Math.exp(-off / 0.028);
      if (bw > 0.01) bones.set(p.bone, Math.max(bones.get(p.bone) ?? 0, bw));
    });
    for (let q = 0; q < 3; q++) out.color[v * 4 + q] = clamp(Math.sqrt(Math.max(0, col[q]! / tw)) * 255, 0, 255);
    out.color[v * 4 + 3] = ao * 255;
    out.mat.set([rough / tw * 255, metal / tw * 255, clamp(glow / tw, 0, 1) * 255, 255].map((q) => clamp(q, 0, 255)), v * 4);
    for (let q = 0; q < 4; q++) out.layers[v * 4 + q] = lay[q]! / tw * 255;
    const top = [...bones].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const bs = top.reduce((a, b) => a + b[1], 0);
    let left = 255;
    top.forEach(([b, wt], i) => {
      const q = i === top.length - 1 ? left : Math.min(left, Math.round((wt / bs) * 255));
      left -= q; out.skinIndex[v * 4 + i] = b; out.skinWeight[v * 4 + i] = q;
    });
  }
  return out;
}
