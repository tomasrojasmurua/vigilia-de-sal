/** Hornea terreno y edificios con oclusión ambiental. Uso: tsx tools/world/bake-world.ts [--rapido] */
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { LAYOUT, LISTENER } from '../../src/content/layout.ts';
import { LOC_IDS } from '../../src/content/locations.ts';
import { clamp } from '../sculpt/sdf.ts';
import { Kit } from './kit.ts';
import { dressing, PLACES } from './places.ts';
import { ground, height, PATHS } from './terrain.ts';

const quick = process.argv.includes('--rapido');
const RAYS = quick ? 6 : 28;
const t0 = Date.now();

// ---------- terreno: rejilla más densa hacia el centro ----------
const NX = 210, NZ = 150, CX = 0, CZ = -2, HX = 46, HZ = 34;
const warp = (t: number) => { const s = t * 2 - 1; return 0.42 * s + 0.58 * s * s * s; };
const G = { pos: [] as number[], nor: [] as number[], col: [] as number[], mat: [] as number[], lay: [] as number[], idx: [] as number[] };
for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) {
  const x = CX + warp(i / NX) * HX, z = CZ + warp(j / NZ) * HZ, e = 0.09, h = height(x, z);
  const n = new THREE.Vector3(height(x - e, z) - height(x + e, z), 2 * e, height(x, z - e) - height(x, z + e)).normalize();
  const g = ground(x, z, h, Math.hypot(n.x, n.z) / n.y);
  G.pos.push(x, h, z); G.nor.push(n.x, n.y, n.z); G.col.push(...g.color); G.mat.push(g.rough, 0, g.glow, 1); G.lay.push(...g.layers);
  if (i < NX && j < NZ) { const a = j * (NX + 1) + i, b = a + 1, c = a + NX + 1, d = c + 1; G.idx.push(a, c, b, b, c, d); }
}

// ---------- edificios ----------
const k = new Kit();
for (const l of LOC_IDS) { const [x, z] = LAYOUT[l]; k.at([x, height(x, z), z], 0, () => PLACES[l](k)); }
dressing(k);

// ---------- oclusión por rayos contra todo ----------
const all = new THREE.BufferGeometry();
all.setAttribute('position', new THREE.Float32BufferAttribute([...G.pos, ...k.pos], 3));
const off = G.pos.length / 3;
all.setIndex([...G.idx, ...k.idx.map((i) => i + off)]);
const bvh = new MeshBVH(all);
const dirs = Array.from({ length: RAYS }, (_, i) => { const y = 1 - (i + 0.5) / RAYS, r = Math.sqrt(1 - y * y), a = i * 2.39996; return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); });
const ray = new THREE.Ray(), N = new THREE.Vector3(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const occlude = (pos: number[], nor: number[]) => {
  const out = new Float32Array(pos.length / 3);
  for (let v = 0; v < out.length; v++) {
    N.set(nor[v * 3]!, nor[v * 3 + 1]!, nor[v * 3 + 2]!); Q.setFromUnitVectors(UP, N);
    let open = 0, w = 0;
    for (const d of dirs) {
      ray.direction.copy(d).applyQuaternion(Q); ray.origin.set(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!).addScaledVector(N, 0.03);
      const hit = bvh.raycastFirst(ray, THREE.DoubleSide, 0, 3.2);
      open += d.y * (hit ? Math.min(1, hit.distance / 3.2) ** 0.8 : 1); w += d.y;
    }
    out[v] = clamp(open / w, 0.05, 1);
  }
  return out;
};

type Soup = typeof G;
function pack(name: string, g: Soup, ao: Float32Array) {
  const n = ao.length, pos = new Int16Array(n * 4), nor = new Int8Array(n * 4), col = new Uint8Array(n * 4), mat = new Uint8Array(n * 4), lay = new Uint8Array(n * 4);
  // 32767 equivale a 48 unidades: error menor a 1 mm del mundo.
  for (let i = 0; i < n; i++) {
    for (let q = 0; q < 3; q++) { pos[i * 4 + q] = Math.round((g.pos[i * 3 + q]! / 48) * 32767); nor[i * 4 + q] = Math.round(g.nor[i * 3 + q]! * 127); col[i * 4 + q] = clamp(Math.sqrt(Math.max(0, g.col[i * 3 + q]!)) * 255, 0, 255); }
    col[i * 4 + 3] = ao[i]! * 255;
    for (let q = 0; q < 4; q++) { mat[i * 4 + q] = g.mat[i * 4 + q]! * 255; lay[i * 4 + q] = g.lay[i * 4 + q]! * 255; }
  }
  return { info: { name, n, i: g.idx.length }, blocks: [pos, nor, col, mat, lay, new Uint32Array(g.idx)] };
}
const chunks = [pack('ground', G, occlude(G.pos, G.nor)), pack('built', k, occlude(k.pos, k.nor))];
const round = (v: number) => Math.round(v * 1000) / 1000;
const head = {
  chunks: chunks.map((c) => c.info),
  nodes: Object.fromEntries(LOC_IDS.map((l) => [l, [LAYOUT[l][0], round(height(...LAYOUT[l])), LAYOUT[l][1]]])),
  listener: [LISTENER[0], round(height(...LISTENER)), LISTENER[1]],
  paths: PATHS.map((p) => ({ a: p.a, b: p.b, pts: p.pts.map(([x, z]) => [round(x), round(height(x, z)), round(z)]) })),
  lamps: k.lamps.map((l) => ({ ...l, p: l.p.map(round) })),
};
const json = Buffer.from(JSON.stringify(head)), pad = Buffer.alloc((4 - (json.length % 4)) % 4, 32), len = Buffer.alloc(4);
len.writeUInt32LE(json.length + pad.length);
const out = Buffer.concat([len, json, pad, ...chunks.flatMap((c) => c.blocks.map((b) => Buffer.from(b.buffer, b.byteOffset, b.byteLength)))]);
writeFileSync(new URL('../../src/assets/world.bin', import.meta.url), out);
console.log(`mundo: ${G.idx.length / 3} + ${k.idx.length / 3} triángulos, ${k.lamps.length} luces, ${(out.length / 1024) | 0} KB, ${((Date.now() - t0) / 1000).toFixed(1)} s`);
