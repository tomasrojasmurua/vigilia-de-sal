/** Hornea las esculturas a binarios compactos en `src/assets`. Uso: npm run bake [nombre…] */
import { mkdirSync, writeFileSync } from 'node:fs';
import { FIGURES } from './sculpt/figures.ts';
import { mesh, type Baked } from './sculpt/mesher.ts';

const OUT = new URL('../src/assets/', import.meta.url);
mkdirSync(OUT, { recursive: true });

/** Formato: u32 largo del JSON, JSON, y luego los bloques en el orden de `parts`. */
export function pack(m: Baked): Buffer {
  const N = m.pos.length / 3;
  let max = 0;
  for (const v of m.pos) max = Math.max(max, Math.abs(v));
  const pos = new Int16Array(N * 4), nor = new Int8Array(N * 4);
  for (let i = 0; i < N; i++) for (let q = 0; q < 3; q++) {
    pos[i * 4 + q] = Math.round((m.pos[i * 3 + q]! / max) * 32767);
    nor[i * 4 + q] = Math.round(m.nor[i * 3 + q]! * 127);
  }
  const big = N > 65535;
  const blocks = [pos, nor, m.color, m.mat, m.layers, m.skinIndex, m.skinWeight, big ? m.index : new Uint16Array(m.index)];
  const head = Buffer.from(JSON.stringify({ n: N, i: m.index.length, scale: max, big, bones: m.bones }));
  const pad = Buffer.alloc((4 - (head.length % 4)) % 4, 32);
  const len = Buffer.alloc(4); len.writeUInt32LE(head.length + pad.length);
  return Buffer.concat([len, head, pad, ...blocks.map((b) => Buffer.from(b.buffer, b.byteOffset, b.byteLength))]);
}

const only = process.argv.slice(2);
for (const f of FIGURES) {
  if (only.length && !only.includes(f.name)) continue;
  const t = Date.now();
  const m = await mesh(f);
  const bin = pack(m);
  writeFileSync(new URL(`${f.name}.bin`, OUT), bin);
  console.log(f.name.padEnd(10), `${m.pos.length / 3} vértices, ${m.index.length / 3} triángulos, ${(bin.length / 1024) | 0} KB, ${((Date.now() - t) / 1000).toFixed(1)} s`);
}
