import * as THREE from 'three';
import type { LocId } from '../core/types.ts';
import type { LampSpec } from './lampmap.ts';

type V3 = [number, number, number];
export interface WorldInfo {
  nodes: Record<LocId, V3>; listener: V3;
  paths: { a: LocId; b: LocId; pts: V3[] }[];
  lamps: LampSpec[];
}
/** Lee world.bin (ver tools/world/bake-world.ts). */
export function parseWorld(buf: ArrayBuffer): { info: WorldInfo; ground: THREE.BufferGeometry; built: THREE.BufferGeometry } {
  const len = new DataView(buf).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len))) as WorldInfo & { chunks: { name: string; n: number; i: number }[] };
  let at = 4 + len;
  const geos = head.chunks.map((c) => {
    const g = new THREE.BufferGeometry();
    const q = new Int16Array(buf, at, c.n * 4), pos = new Float32Array(c.n * 3); at += c.n * 8;
    for (let i = 0; i < c.n; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = (q[i * 4 + k]! / 32767) * 48;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(new Int8Array(buf, at, c.n * 4), 4), 3, 0, true)); at += c.n * 4;
    for (const name of ['aColor', 'aMat', 'aLayers']) { g.setAttribute(name, new THREE.BufferAttribute(new Uint8Array(buf, at, c.n * 4), 4, true)); at += c.n * 4; }
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, at, c.i), 1)); at += c.i * 4;
    return g;
  });
  return { info: head, ground: geos[0]!, built: geos[1]! };
}
/** Puntos del camino entre dos lugares vecinos, en el sentido pedido. */
export function pathBetween(w: WorldInfo, a: LocId, b: LocId): THREE.Vector3[] {
  const p = w.paths.find((q) => (q.a === a && q.b === b) || (q.a === b && q.b === a))!;
  const pts = p.pts.map((v) => new THREE.Vector3(...v));
  return p.a === a ? pts : pts.reverse();
}
