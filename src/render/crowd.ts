import * as THREE from 'three';
import type { WorldInfo } from './world.ts';

/** Vecinos vueltos sal, de pie y descalzos, todos mirando al Salar. Cada noche que pasa hay más. */
const SPOTS: [number, number][] = [
  [2.2, -7.4], [6.9, -8.1], [3.3, -9.2], [8.6, -6.4], [0.8, -6.2], [5.8, -9.6], [-0.6, -8.0], [9.6, -8.8], [2.0, -10.4], [7.6, -10.6],
  [-8.6, 5.6], [-7.4, 8.4], [-12.2, 6.6], [-11.6, 10.4], [3.4, 2.2], [-4.9, 0.8], [10.6, 1.6], [5.0, -2.9], [-6.9, -3.6], [11.2, -2.2], [-3.2, 4.4], [1.0, -3.6],
];
export class Crowd {
  readonly meshes: THREE.InstancedMesh[];
  private shown = -1;
  constructor(geos: THREE.BufferGeometry[], material: THREE.Material, w: WorldInfo, ground: THREE.BufferGeometry) {
    const pos = ground.getAttribute('position'), [lx, , lz] = w.listener;
    // Altura del vértice de terreno más cercano: basta para apoyarlos.
    const h = (x: number, z: number) => { let best = 1e9, y = 0; for (let i = 0; i < pos.count; i++) { const d = (pos.getX(i) - x) ** 2 + (pos.getZ(i) - z) ** 2; if (d < best) { best = d; y = pos.getY(i); } } return y; };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
    this.meshes = geos.map((g, k) => {
      const mine = SPOTS.filter((_, i) => i % geos.length === k), m = new THREE.InstancedMesh(g, material, mine.length);
      mine.forEach(([x, z], i) => { const s = 1.08 + 0.14 * Math.sin(i * 7.3 + k); m.setMatrixAt(i, M.compose(new THREE.Vector3(x, h(x, z) - 0.03, z), Q.setFromEuler(E.set(0.03 * Math.sin(i * 3), Math.atan2(lx - x, lz - z) + 0.16 * Math.sin(i * 5 + k), 0.04 * Math.sin(i * 11))), new THREE.Vector3(s, s, s))); });
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m;
    });
  }
  /** `k` va de 0 a 1 con la marea. Devuelve si cambió algo. */
  set(k: number): boolean {
    const n = Math.round(SPOTS.length * (0.45 + 0.55 * k)); if (n === this.shown) return false; this.shown = n;
    this.meshes.forEach((m, i) => { m.count = Math.ceil((n - i) / this.meshes.length); }); return true;
  }
}
