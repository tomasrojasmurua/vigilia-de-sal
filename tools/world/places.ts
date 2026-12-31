import * as THREE from 'three';
import { LAYOUT } from '../../src/content/layout.ts';
import type { LocId } from '../../src/core/types.ts';
import { noise } from '../sculpt/sdf.ts';
import { F, Kit } from './kit.ts';
import { height, pathPoint } from './terrain.ts';

/** El centro de cada lugar queda libre: ahí se paran el investigador y las criaturas. */
export const PLACES: Record<LocId, (k: Kit) => void> = {
  faro(k) {
    k.at([-0.7, 0, -2.2], 0, () => {
      k.cyl(1.25, 1.4, 0.4, [0, 0.1, 0], F.stone, 18);
      const g = new THREE.LatheGeometry([[0.98, 0], [0.86, 1.2], [0.72, 2.6], [0.62, 4.0], [0.6, 4.5]].map(([x, y]) => new THREE.Vector2(x, y)), 22);
      k.add(g, F.white, 0.02);
      for (const y of [1.25, 3.0]) k.add(new THREE.CylinderGeometry(0.99 - (y + 0.275) * 0.096, 1.0 - (y - 0.275) * 0.096, 0.55, 22, 1, true).translate(0, y, 0), F.red, 0.01);
      k.cyl(0.95, 0.8, 0.12, [0, 4.55, 0], F.steel, 18);
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; k.box(0.03, 0.42, 0.03, [Math.cos(a) * 0.88, 4.8, Math.sin(a) * 0.88], F.steel); }
      k.add(new THREE.TorusGeometry(0.88, 0.022, 5, 24).rotateX(Math.PI / 2).translate(0, 5.0, 0), F.steel, 0);
      k.cyl(0.42, 0.42, 0.18, [0, 4.68, 0], F.steel, 10);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; k.box(0.035, 0.8, 0.035, [Math.cos(a) * 0.46, 5.12, Math.sin(a) * 0.46], F.steel, -a); }
      k.add(new THREE.CylinderGeometry(0.07, 0.62, 0.42, 12, 1).translate(0, 5.72, 0), F.red); k.cyl(0.02, 0.02, 0.6, [0, 6.1, 0], F.steel, 5);
      k.door([0, 0.1, 0.96], 0, F.teal); k.window([0.0, 2.2, 0.8], 0, 0.26, 0.4);
    });
    k.at([2.0, 0, -1.7], -0.25, () => { k.house(1.7, 1.15, 1.3, F.white, 0.55, F.rust); k.window([0, 0.68, 0.67], 0); });
    k.fence([-2.6, 0, 0.9], [-1.4, -0.1, 2.3], 4); k.barrel([0.75, 0, -1.6]); k.streetlamp([1.55, 0, 0.4], 3);
  },
  lecho(k) {
    k.at([-2.9, -0.35, -1.0], 0.55, () => {
      k.hull(5.2, 0.95, 1.7, F.rust); k.box(1.1, 0.75, 0.9, [-1.2, 1.65, 0], F.teal); k.window([-0.63, 1.7, 0], Math.PI / 2, 0.32, 0.32);
      k.beam([0.6, 1.1, 0], [0.7, 3.9, 0.1], 0.09, F.dark); k.beam([0.68, 3.1, 0], [1.9, 2.4, 0.2], 0.05, F.dark); k.beam([0.7, 3.8, 0.1], [2.4, 1.9, 0], 0.018, F.steel); k.beam([0.7, 3.8, 0.1], [-1.4, 2.05, 0], 0.018, F.steel);
    }, 0.2, 0.1);
    k.at([2.6, -0.12, -1.0], -0.7, () => k.hull(2.1, 0.42, 0.62, F.teal), 0.5, 0);
    k.at([2.9, -0.1, 1.6], 1.2, () => k.hull(1.9, 0.38, 0.55, F.ochre), 0, 0.12);
    // esqueleto de algo demasiado largo
    for (let i = 0; i < 9; i++) {
      const s = 0.62 * Math.sin((i + 1.5) / 11 * Math.PI) + 0.1;
      k.at([-1.6 + i * 0.42, -0.1, 2.9 + 0.14 * Math.sin(i)], 0.08, () => k.add(new THREE.TorusGeometry(s, 0.045, 5, 12, Math.PI * 0.86).rotateY(Math.PI / 2).rotateX(0.2), F.bone, 0.03));
    }
    k.at([1.4, -0.75, -2.2], 0.2, () => { k.add(new THREE.TorusGeometry(0.42, 0.06, 6, 14, Math.PI).rotateX(Math.PI).translate(0, 0.9, 0), F.steel); k.cyl(0.05, 0.05, 1.5, [0, 1.2, 0], F.steel, 6); k.cyl(0.05, 0.05, 0.8, [0, 1.75, 0], F.steel, 6, 0, Math.PI / 2); }, 0.3, 0.5);
  },
  muelle(k) {
    // el muelle se interna sobre el lecho seco, a la derecha del claro
    k.at([2.5, 0, 0.8], 0, () => {
      for (let i = 0; i < 22; i++) if (i !== 13 && i !== 17) k.box(1.35, 0.06, 0.22, [0.04 * noise(i, 1, 1), 0.16, i * 0.25 - 0.6], F.wood, 0.05 * noise(i, 2, 2), 0, 0.03 * noise(i, 5, 2));
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) k.cyl(0.075, 0.09, 3, [s * 0.62, -0.9, i * 1.2 - 0.2], F.dark, 7, 0.04 * noise(i, s, 3), 0.05 * noise(i, s, 6));
      for (const s of [-1, 1]) k.beam([s * 0.62, 0.05, -0.6], [s * 0.62, 0.05, 4.9], 0.1, F.dark);
      k.streetlamp([-0.55, 0.15, 2.6], 3.2); k.barrel([0.4, 0.18, 0.3]); k.crate([0.35, 0.18, 1.6], 0.36);
      k.at([1.5, -0.4, 2.4], 1.45, () => k.hull(2.6, 0.5, 0.75, F.red), 0, 0.12); k.beam([0.62, 0.5, 2.4], [1.2, 0.2, 2], 0.02, F.cloth);
    });
    // cobertizo de redes y sirena de niebla
    k.at([-1.0, 0, -2.0], 0.12, () => {
      k.house(2.6, 1.35, 1.4, F.teal, 0.7, F.rust); k.door([-0.6, 0.05, 0.72], 0); k.window([0.5, 0.78, 0.72], 0);
      k.beam([1.5, 0, 0.5], [1.5, 2.5, 0.5], 0.09, F.dark); k.at([1.5, 2.45, 0.7], 0, () => k.add(new THREE.CylinderGeometry(0.3, 0.06, 0.7, 12, 1, true), F.bronze), Math.PI / 2);
    });
    for (let i = 0; i < 3; i++) k.crate([-2.3 + i * 0.1, i === 2 ? 0.42 : 0, -0.7 + (i % 2) * 0.5], 0.42, i);
    k.barrel([1.2, 0, -1.4]);
  },
  pulperia(k) {
    k.at([0, 0, -2.5], -0.06, () => {
      k.house(3.8, 1.9, 1.9, F.ochre, 0.85);
      k.box(3.9, 0.95, 0.09, [0, 2.25, 1.12], F.ochre); k.box(4.0, 0.08, 0.16, [0, 2.74, 1.12], F.dark); k.box(2.5, 0.42, 0.05, [0, 2.3, 1.19], F.teal);
      for (let i = 0; i < 8; i++) k.box(0.14, 0.2, 0.03, [-0.9 + i * 0.26, 2.3, 1.225], F.bone);
      k.door([0, 0.08, 0.97], 0, F.teal); k.window([-1.15, 0.95, 0.96], 0, 0.75, 0.7); k.window([1.15, 0.95, 0.96], 0, 0.75, 0.7);
      k.box(4.1, 0.05, 1.05, [0, 1.62, 1.45], F.iron, 0, 0.16); for (const x of [-1.9, -0.65, 0.65, 1.9]) k.box(0.08, 1.55, 0.08, [x, 0.78, 1.9], F.wood);
      k.box(4.1, 0.1, 1.05, [0, 0.05, 1.45], F.wood); k.barrel([-1.55, 0.1, 1.35]); k.crate([1.5, 0.1, 1.3], 0.38); k.crate([1.05, 0.1, 1.45], 0.3, 0.8);
      k.lamp([0, 1.2, 2.1], 3.6);
    });
    k.at([2.7, 0, -0.9], 0.5, () => { // carreta
      k.box(1.3, 0.08, 0.75, [0, 0.46, 0], F.wood); for (const s of [-1, 1]) { k.box(1.3, 0.24, 0.05, [0, 0.6, s * 0.37], F.wood); k.at([-0.2, 0.36, s * 0.47], 0, () => { k.add(new THREE.TorusGeometry(0.34, 0.035, 5, 16), F.dark); for (let i = 0; i < 4; i++) k.box(0.03, 0.66, 0.03, [0, 0, 0], F.dark, 0, 0, i * 0.785); }); }
      k.beam([0.6, 0.45, 0.2], [1.6, 0.1, 0.1], 0.05, F.wood); for (let i = 0; i < 3; i++) k.add(new THREE.SphereGeometry(0.22, 8, 6).scale(1.2, 0.75, 0.9).translate(-0.4 + i * 0.36, 0.66, 0), F.cloth, 0.03);
    });
    k.streetlamp([-2.3, 0, 0.3]);
  },
  capilla(k) {
    k.at([0, 0, -2.5], 0.05, () => {
      k.house(2.0, 1.9, 2.4, F.white, 1.3, F.rust);
      k.box(1.15, 3.3, 1.0, [0, 1.65, 1.45], F.white); k.box(1.35, 0.12, 1.2, [0, 3.32, 1.45], F.salt);
      for (const x of [-1, 1]) for (const z of [-1, 1]) k.box(0.17, 1.0, 0.17, [x * 0.45, 3.85, 1.45 + z * 0.38], F.white);
      k.box(1.25, 0.12, 1.1, [0, 4.38, 1.45], F.salt); k.add(new THREE.ConeGeometry(0.86, 1.5, 4, 3).rotateY(Math.PI / 4).toNonIndexed().translate(0, 5.18, 1.45), F.rust);
      k.box(0.05, 0.6, 0.05, [0, 6.15, 1.45], F.steel); k.box(0.34, 0.05, 0.05, [0, 6.22, 1.45], F.steel);
      k.door([0, 0.05, 1.97], 0, F.red); k.add(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 14).rotateX(Math.PI / 2).translate(0, 2.2, 1.96), F.lit, 0); k.lamp([0, 1.6, 2.8], 3.2);
      for (const s of [-1, 1]) k.window([s * 1.01, 1.1, 0], s * Math.PI / 2, 0.3, 0.7);
      for (let i = 0; i < 16; i++) k.shard([(i % 2 ? 1 : -1) * (0.85 + 0.3 * noise(i, 1, 4)), 0, 1.6 - i * 0.18], 0.5 + 0.5 * Math.abs(noise(i, 3, 3)), 0.13, 0.4 * noise(i, 5, 1), (i % 2 ? -1 : 1) * 0.35);
    });
    for (const [x, z, r] of [[-2.2, -1.2, 0.1], [-2.6, -0.3, -0.15], [-2.0, 0.5, 0.08], [2.2, -1.0, -0.1], [2.6, 0.0, 0.16]] as const) k.at([x, 0, z], r * 2, () => { k.box(0.07, 0.85, 0.07, [0, 0.38, 0], F.salt, 0, 0, r); k.box(0.42, 0.07, 0.07, [0, 0.58, 0], F.salt, 0, 0, r); });
  },
  estacion(k) {
    k.at([-0.2, 0, -2.4], 0, () => {
      k.house(4.4, 1.55, 1.6, F.red, 0.75); k.door([-0.9, 0.12, 0.82], 0); k.window([0.35, 0.9, 0.82], 0, 0.6); k.window([1.5, 0.9, 0.82], 0, 0.6); k.window([-1.75, 0.9, 0.82], 0, 0.4, 0.55, false);
      k.box(5.0, 0.18, 1.2, [0, 0.06, 1.35], F.wood); k.box(4.9, 0.05, 1.3, [0, 1.62, 1.4], F.iron, 0, -0.12); for (const x of [-2.2, -0.75, 0.75, 2.2]) k.box(0.09, 1.55, 0.09, [x, 0.8, 1.85], F.dark);
      k.at([0.95, 2.55, 0], 0, () => { k.cyl(0.34, 0.34, 0.1, [0, 0, 0.55], F.steel, 18, Math.PI / 2); k.cyl(0.28, 0.28, 0.02, [0, 0, 0.61], F.lit, 18, Math.PI / 2); k.box(0.03, 0.22, 0.02, [0, 0.07, 0.63], F.steel); k.box(0.16, 0.03, 0.02, [0.06, 0, 0.63], F.steel); });
      k.lamp([0, 1.1, 2.0], 3.8); k.box(0.9, 0.06, 0.3, [1.5, 0.42, 1.2], F.wood); for (const x of [1.15, 1.85]) k.box(0.06, 0.3, 0.28, [x, 0.28, 1.2], F.dark);
    });
    // vía y vagón salitrero
    k.at([0, 0.02, 1.95], 0, () => {
      for (let i = 0; i < 21; i++) k.box(0.17, 0.06, 1.05, [-5 + i * 0.5, 0.0, 0], F.dark, 0.06 * noise(i, 2, 2)); for (const s of [-1, 1]) k.beam([-5.2, 0.08, s * 0.36], [5.2, 0.08, s * 0.36], 0.05, F.steel);
      k.at([3.4, 0.1, 0], 0, () => { k.box(1.9, 0.12, 0.85, [0, 0.36, 0], F.steel); k.box(1.8, 0.6, 0.06, [0, 0.72, 0.4], F.rust); k.box(1.8, 0.6, 0.06, [0, 0.72, -0.4], F.rust); k.box(0.06, 0.6, 0.8, [0.9, 0.72, 0], F.rust); k.box(0.06, 0.6, 0.8, [-0.9, 0.72, 0], F.rust); k.add(new THREE.SphereGeometry(0.8, 10, 6).scale(1, 0.42, 0.45).translate(0, 0.9, 0), F.salt, 0.08); for (const x of [-0.6, 0.6]) for (const s of [-1, 1]) k.cyl(0.2, 0.2, 0.06, [x, 0.2, s * 0.36], F.steel, 12, Math.PI / 2); });
    });
    k.streetlamp([-2.7, 0, -0.2]); k.beam([2.9, 0, -0.9], [2.9, 3.0, -0.9], 0.1, F.dark); k.beam([2.9, 2.6, -0.9], [2.4, 2.85, -0.88], 0.07, F.red);
  },
  observatorio(k) {
    k.at([-0.2, 0, -2.3], 0, () => {
      k.cyl(1.5, 1.6, 1.7, [0, 0.8, 0], F.white, 24); k.cyl(1.66, 1.66, 0.14, [0, 1.68, 0], F.stone, 24);
      const dome = new THREE.SphereGeometry(1.52, 26, 10, 0.75 + Math.PI / 2 - Math.PI / 2 + 0.0, Math.PI * 2 - 0.55, 0, Math.PI / 2).rotateY(-Math.PI / 2 - 0.45); k.add(dome.translate(0, 1.75, 0), F.iron, 0.01);
      k.add(new THREE.SphereGeometry(1.42, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 1.72, 0), F.pane, 0);
      k.at([0, 2.2, 0.2], 0.1, () => { k.cyl(0.24, 0.2, 2.4, [0, 0.9, 0.5], F.bronze, 14, 0.75); k.cyl(0.28, 0.28, 0.12, [0, 1.7, 1.24], F.steel, 14, 0.75); });
      k.door([0, 0.05, 1.57], 0, F.teal); for (const s of [-1, 1]) k.window([s * 1.0, 0.9, 1.18], s * 0.7, 0.34, 0.6); k.lamp([0, 1, 2.3], 2.8);
    });
    k.at([2.2, 0, -1.6], -0.4, () => { k.house(1.4, 1.1, 1.2, F.wood, 0.5); k.window([0, 0.65, 0.62], 0, 0.36); });
    k.fence([-2.4, 0, 1.2], [0.2, 0, 2.5], 6); k.at([-2.2, 0, -0.4], 0, () => { k.cyl(0.05, 0.08, 0.9, [0, 0.45, 0], F.stone, 8); k.add(new THREE.TorusGeometry(0.26, 0.022, 5, 18).rotateX(0.6).translate(0, 1.12, 0), F.bronze, 0); k.add(new THREE.TorusGeometry(0.26, 0.018, 5, 18).rotateY(1.2).translate(0, 1.12, 0), F.bronze, 0); });
  },
  socavon(k) {
    k.at([1.6, 0, -2.4], -0.45, () => {
      // boca de mina
      for (const s of [-1, 1]) k.beam([s * 0.85, -0.1, 0.6], [s * 0.7, 1.75, 0.6], 0.2, F.dark); k.box(2.1, 0.22, 0.26, [0, 1.82, 0.6], F.dark); k.box(1.5, 1.8, 0.05, [0, 0.85, 0.2], F.pane);
      for (let i = 0; i < 9; i++) k.add(new THREE.DodecahedronGeometry(0.75 + 0.35 * noise(i, 2, 8), 1).scale(1.2, 0.9, 1).translate(Math.cos(i * 0.52 - 0.5) * -1.75, 0.35 + Math.sin(Math.max(0, i * 0.4 - 0.05)) * 1.9, -0.3), { c: 0x54463a, layer: 3, rough: 0.95 }, 0.2);
      for (const s of [-1, 1]) k.beam([s * 0.28, 0.05, 0.3], [s * 0.28, 0.05, 2.6], 0.05, F.steel); for (let i = 0; i < 5; i++) k.box(0.85, 0.05, 0.13, [0, 0.02, 0.6 + i * 0.42], F.dark);
    });
    k.at([-1.5, 0, -2.3], 0.15, () => { // castillete con polea
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) k.beam([x * 0.75, 0, z * 0.6], [x * 0.24, 3.5, z * 0.22], 0.12, F.dark);
      for (const [y, w] of [[1.0, 0.6], [2.0, 0.46], [3.0, 0.31]] as const) for (const z of [-1, 1]) { k.beam([-w, y, z * w * 0.82], [w, y, z * w * 0.82], 0.08, F.wood); k.beam([-w, y, z * w * 0.82], [w * 0.8, y + 0.9, z * w * 0.66], 0.05, F.wood); }
      k.at([0, 3.65, 0], 0, () => { k.add(new THREE.TorusGeometry(0.46, 0.05, 6, 20), F.steel, 0); for (let i = 0; i < 3; i++) k.box(0.04, 0.9, 0.04, [0, 0, 0], F.steel, 0, 0, i * 1.047); }); k.beam([0.46, 3.6, 0], [1.9, 0.6, 0.3], 0.02, F.steel);
    });
    k.at([-0.2, 0.05, -0.95], 0.8, () => { k.box(0.8, 0.4, 0.52, [0, 0.4, 0], F.rust); k.add(new THREE.SphereGeometry(0.36, 8, 5).scale(1, 0.5, 0.65).translate(0, 0.6, 0), F.salt, 0.06); for (const x of [-0.25, 0.25]) for (const s of [-1, 1]) k.cyl(0.13, 0.13, 0.05, [x, 0.14, s * 0.26], F.steel, 10, Math.PI / 2); });
    k.streetlamp([-2.5, 0, 0.1], 3.2);
  },
  salar(k) {
    // campana muda en su marco, medio tragada por la sal
    k.at([0, 0, -2.0], 0, () => {
      for (const s of [-1, 1]) { k.beam([s * 1.25, -0.3, 0.35], [s * 0.85, 2.5, 0], 0.17, F.dark); k.beam([s * 1.25, -0.3, -0.35], [s * 0.85, 2.5, 0], 0.17, F.dark); } k.box(2.3, 0.2, 0.22, [0, 2.55, 0], F.dark, 0, 0, 0.03);
      const g = new THREE.LatheGeometry([[0.0, 1.0], [0.26, 0.98], [0.34, 0.85], [0.38, 0.5], [0.46, 0.22], [0.66, 0.0], [0.6, 0.0], [0.4, 0.24], [0.3, 0.8], [0, 0.86]].map(([x, y]) => new THREE.Vector2(x, y)), 22).translate(0, 1.32, 0);
      k.add(g, F.bronze, 0.01); k.cyl(0.05, 0.05, 0.25, [0, 2.4, 0], F.steel, 6);
      for (let i = 0; i < 10; i++) k.shard([(i % 2 ? 1 : -1) * (1.0 + 0.4 * noise(i, 1, 1)), 0, 0.6 - i * 0.12], 0.5 + 0.7 * Math.abs(noise(i, 6, 1)), 0.14, 0.4 * noise(i, 2, 7), (i % 2 ? -1 : 1) * 0.4);
    });
    for (let i = 0; i < 46; i++) {
      const a = i * 2.399, r = 3.0 + 5.8 * Math.sqrt(i / 46), x = Math.cos(a) * r * 1.35, z = Math.sin(a) * r - 5.2;
      if (z > 1.2 || Math.hypot(x, z) < 2.8) continue;
      const wx = LAYOUT.salar[0] + x, wz = LAYOUT.salar[1] + z, y = height(wx, wz) - height(...LAYOUT.salar), s = 0.5 + 1.1 * Math.abs(noise(i, 8, 8));
      k.shard([x, y, z], s, 0.16 * s + 0.06, 0.5 * noise(i, 1, 5), 0.5 * noise(i, 5, 1)); if (i % 2) k.shard([x + 0.22, y, z + 0.1], s * 0.6, 0.12 * s + 0.04, 0.8 * noise(i, 3, 5), 0.9 * noise(i, 5, 3));
    }
  },
};

/** Detalles entre lugares: postes de telégrafo, faroles, rocas y montones de caliche. */
export function dressing(k: Kit) {
  const y = (x: number, z: number) => height(x, z);
  for (const [a, b, n] of [['pulperia', 'estacion', 2], ['muelle', 'pulperia', 2], ['pulperia', 'capilla', 1], ['muelle', 'capilla', 1], ['estacion', 'socavon', 2], ['faro', 'muelle', 2]] as const)
    for (let i = 1; i <= n; i++) { const [x, z] = pathPoint(a, b, i / (n + 1)); k.streetlamp([x, y(x, z - 0.75), z - 0.75], 3); }
  const poles: [number, number][] = [[-2.6, 2.6], [3.6, 1.6], [10.6, 1.4], [16.5, 1.8]];
  poles.forEach(([x, z], i) => {
    const h = y(x, z); k.beam([x, h - 0.2, z], [x + 0.08, h + 3.2, z], 0.09, F.dark); k.box(0.9, 0.07, 0.07, [x + 0.07, h + 2.95, z], F.dark, 0.3);
    const n = poles[i + 1]; if (n) for (const s of [-0.35, 0.35]) { let prev: [number, number, number] | null = null; for (let j = 0; j <= 6; j++) { const t = j / 6, p: [number, number, number] = [x + s + (n[0] - x) * t, h + (y(...n) - h) * t + 3 - 0.5 * Math.sin(t * Math.PI), z + (n[1] - z) * t]; if (prev) k.beam(prev, p, 0.014, F.steel); prev = p; } }
  });
  for (let i = 0; i < 150; i++) {
    const x = -21 + 42 * Math.abs(noise(i * 1.31, 1, 1)) * 1.0 + 6 * noise(i, 7, 2), z = -11 + 24 * Math.abs(noise(i * 1.77, 5, 3)) + 5 * noise(i, 3, 9);
    if (Object.values(LAYOUT).some((c) => Math.hypot(x - c[0], z - c[1]) < 2.9)) continue;
    const s = 0.12 + 0.4 * Math.abs(noise(i, 9, 9)) ** 1.5;
    k.add(new THREE.DodecahedronGeometry(s, s > 0.3 ? 1 : 0).scale(1.3, 0.75, 1).rotateY(i).translate(x, y(x, z) + s * 0.15, z), { c: 0x5a4c3f, layer: 3, rough: 0.95 }, 0.12);
  }
  // zapatos en fila: cada vecino que bajó dejó los suyos a la orilla del Salar
  for (let i = 0; i < 38; i++) {
    const t = i / 37, x = -1.2 + t * 12.4 + 0.12 * noise(i, 2, 1), z = -3.35 + 0.75 * Math.sin(t * 3.1) * -1 + 0.14 * noise(i, 6, 1) - (i % 2) * 0.26;
    if (Math.hypot(x - LAYOUT.salar[0], z - LAYOUT.salar[1]) < 1.7) continue;
    k.shoes([x, y(x, z), z], Math.PI + 0.35 * noise(i, 8, 3));
  }
  for (let i = 0; i < 12; i++) { const x = -12.5 + i * 0.75, z = 6.9 + 0.4 * noise(i, 2, 5); k.shoes([x, y(x, z), z], 2.4 + 0.5 * noise(i, 3, 3)); }
  for (const [x, z, n] of [[-1.0, -3.7, 6], [6.6, -3.1, 7], [8.9, -3.5, 5], [-3.9, 0.1, 7], [2.1, 4.1, 5], [-7.4, 5.3, 5], [13.0, 0.6, 6], [-11.0, -4.6, 5], [-13.6, 4.6, 5]] as const) k.candles([x, y(x, z), z], n);
  // segunda hilera de casas a oscuras: da profundidad de pueblo
  for (const [x, z, r, w, lit] of [[-0.2, -5.2, 0.2, 1.7, 0], [3.9, 0.4, -0.12, 2, 1], [-6.2, -0.4, 0.3, 1.6, 0], [10.9, 5.4, -0.3, 1.8, 0], [11.6, -3.6, 0.35, 1.5, 0]] as const)
    k.at([x, y(x, z) - 0.05, z], r, () => { k.house(w, 1.15, 1.3, w > 1.75 ? F.teal : F.wood, 0.55, F.rust); k.window([0.3, 0.7, 0.67], 0, 0.34, 0.42, !!lit); k.door([-0.4, 0, 0.67], 0); });
}
