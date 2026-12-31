/** Esculturas originales de «Vigilia de Sal»: investigadores, criaturas y el Oyente. */
import { CREATURE_SCULPTS } from './creatures.ts';
import { BRONZE, FLAME, INNER, IRON, LEATHER, mirror, SALT, skin } from './skins.ts';
import type { Bone, Part, Sculpt } from './mesher.ts';
import {
  box, chain, crystal, ellipsoid, fbm, lathe, limb, noise, sphere, torus, type Sdf, type V3,
} from './sdf.ts';

// ---------- investigadores ----------
const HERO_BONES: Bone[] = [
  { name: 'root', parent: -1, pos: [0, 0.5, 0] },
  { name: 'spine', parent: 0, pos: [0, 0.6, 0] },
  { name: 'head', parent: 1, pos: [0, 0.84, 0] },
  { name: 'armL', parent: 1, pos: [0.115, 0.775, 0] },
  { name: 'foreL', parent: 3, pos: [0.165, 0.62, 0.01] },
  { name: 'armR', parent: 1, pos: [-0.115, 0.775, 0] },
  { name: 'foreR', parent: 5, pos: [-0.165, 0.62, 0.01] },
  { name: 'legL', parent: 0, pos: [0.055, 0.48, 0] },
  { name: 'legR', parent: 0, pos: [-0.055, 0.48, 0] },
];

interface Look {
  coat: number; trousers: number; shirt: number; skin: number; hair: number; long: number; wide?: number; dress?: boolean;
}
function body(l: Look): Part[] {
  const F = skin(l.skin, -1, 0.55, { vary: 0.12 });
  const coat = skin(l.coat, 1, 0.85), tr = skin(l.trousers, 1, 0.9), shirt = skin(l.shirt, 1, 0.8);
  const w = l.wide ?? 1;
  const p: Part[] = [
    // torso y faldón del abrigo
    { d: (x, y, z) => lathe([0, 0, 0], [[0.5, 0.098 * w], [0.6, 0.088 * w], [0.7, 0.112 * w], [0.78, 0.095 * w], [0.815, 0.04]])(x, y, z * 1.32) * 0.85, bone: 1, skin: coat, k: 0.03 },
    { d: (x, y, z) => lathe([0, 0, 0], [[l.long, 0.17 * w], [0.4, 0.125 * w], [0.54, 0.093 * w]], { n: 7, amp: 0.014, seed: l.coat % 7 })(x, y, z * 1.2) * 0.8, bone: 0, skin: coat, k: 0.02 },
    { d: torus([0, 0.565, 0], 0.092 * w, 0.011), bone: 0, skin: LEATHER, k: 0.004 },
    { d: box([0, 0.565, 0.079 * w], [0.016, 0.013, 0.012], 0.004), bone: 0, skin: BRONZE, k: 0.002 },
    // cuello, solapas y cabeza
    { d: limb([0, 0.79, 0], [0, 0.86, 0.008], 0.034, 0.03), bone: 2, skin: F, k: 0.01 },
    { d: (x, y, z) => box([0, 0.768, 0.07], [0.016, 0.034, 0.012], 0.006)(x, y, z), bone: 1, skin: shirt, k: 0.004 },
    { d: ellipsoid([0, 0.915, 0.005], [0.05, 0.064, 0.056]), bone: 2, skin: F, k: 0.02 },
    { d: ellipsoid([0, 0.878, 0.022], [0.034, 0.034, 0.036]), bone: 2, skin: F, k: 0.02 },
    { d: limb([0, 0.922, 0.055], [0, 0.9, 0.0625], 0.005, 0.0075), bone: 2, skin: F, k: 0.014 },
    { d: limb([-0.028, 0.93, 0.05], [0.028, 0.93, 0.05], 0.006, 0.006), bone: 2, skin: F, k: 0.018 },
    { d: limb([-0.012, 0.875, 0.056], [0.012, 0.875, 0.056], 0.006, 0.006), bone: 2, skin: skin(0x7d4c40, -1, 0.5), k: 0.006 },
  ];
  for (const s of [1, -1]) {
    const m = (v: V3): V3 => (s > 0 ? v : mirror(v));
    const [arm, fore, leg] = s > 0 ? [3, 4, 7] : [5, 6, 8];
    p.push(
      { d: limb(m([0.045, 0.795, 0.02]), m([0.03, 0.7, 0.085]), 0.016, 0.012), bone: 1, skin: coat, k: 0.008 },
      { d: limb(m([0.1 * w, 0.765, 0]), m([0.165, 0.62, 0.005]), 0.042, 0.034), bone: arm!, skin: coat, k: 0.03 },
      { d: limb(m([0.165, 0.62, 0.005]), m([0.185, 0.5, 0.055]), 0.034, 0.031), bone: fore!, skin: coat, k: 0.012 },
      { d: limb(m([0.184, 0.5, 0.056]), m([0.186, 0.485, 0.062]), 0.036, 0.036), bone: fore!, skin: coat, k: 0.006 },
      { d: ellipsoid(m([0.188, 0.452, 0.072]), [0.019, 0.032, 0.024]), bone: fore!, skin: F, k: 0.008 },
      { d: limb(m([0.055, 0.48, 0]), m([0.062, 0.24, 0.01]), 0.05, 0.036), bone: leg!, skin: tr, k: 0.02 },
      { d: limb(m([0.062, 0.25, 0.01]), m([0.064, 0.05, -0.005]), 0.04, 0.036), bone: leg!, skin: LEATHER, k: 0.01 },
      { d: ellipsoid(m([0.066, 0.028, 0.03]), [0.034, 0.03, 0.066]), bone: leg!, skin: LEATHER, k: 0.02 },
      { d: sphere(m([0.021, 0.912, 0.057]), 0.0085), bone: 2, skin: skin(0x1b1410, -1, 0.2), k: 0.004 },
    );
  }
  return p;
}
const heroBounds: [V3, V3] = [[-0.34, -0.02, -0.26], [0.34, 1.16, 0.34]];
const hero = (name: string, parts: Part[], bounds = heroBounds): Sculpt => ({ name, bones: HERO_BONES, parts, bounds, cell: 0.0066, tris: 11000 });

function lantern(c: V3, bone: number): Part[] {
  const [x, y, z] = c;
  return [
    { d: torus([x, y + 0.075, z], 0.026, 0.004, 'z'), bone, skin: IRON, k: 0.002 },
    { d: lathe([x, y, z], [[0.03, 0.036], [0.05, 0.012]]), bone, skin: BRONZE, k: 0.002 },
    { d: limb([x, y - 0.03, z], [x, y + 0.022, z], 0.021, 0.019), bone, skin: FLAME, k: 0.001 },
    { d: lathe([x, y, z], [[-0.062, 0.036], [-0.04, 0.032]]), bone, skin: BRONZE, k: 0.002 },
    ...[0, 1, 2, 3].map((i): Part => {
      const a = i * Math.PI / 2 + 0.78, r = 0.03;
      return { d: limb([x + Math.cos(a) * r, y - 0.045, z + Math.sin(a) * r], [x + Math.cos(a) * r, y + 0.035, z + Math.sin(a) * r], 0.0045, 0.0045), bone, skin: IRON, k: 0.001 };
    }),
  ];
}

const ines = hero('ines', [
  ...body({ coat: 0x7a6330, trousers: 0x2b2f36, shirt: 0x8e8672, skin: 0xb07d5c, hair: 0x3b3533, long: 0.2 }),
  // gorro de agua de farera y trenza cana
  { d: lathe([0, 0, 0], [[0.945, 0.066], [0.985, 0.056], [1.008, 0.02]]), bone: 2, skin: skin(0x7a6330, 1, 0.6), k: 0.008 },
  { d: (x, y, z) => ellipsoid([0, 0.945, -0.012], [0.088, 0.012, 0.1])(x, y + z * 0.3, z), bone: 2, skin: skin(0x6a552a, 1, 0.6), k: 0.012 },
  { d: chain([[0, 0.9, -0.05], [0.03, 0.82, -0.085], [0.045, 0.72, -0.1], [0.04, 0.62, -0.098]], [0.03, 0.024, 0.02, 0.008], 0.01), bone: 1, skin: skin(0x9a9690, 1, 0.7), k: 0.008 },
  { d: torus([0, 0.8, 0], 0.05, 0.02), bone: 1, skin: skin(0x7d2f27, 1, 0.9), k: 0.01 },
  ...lantern([-0.19, 0.35, 0.085], 6),
]);

const mateo = hero('mateo', [
  ...body({ coat: 0x5a4a3a, trousers: 0x3c3a36, shirt: 0xb9a888, skin: 0x9a6542, hair: 0x14100e, long: 0.42, wide: 1.2 }),
  // chupalla de paja, poncho corto y barreta al hombro
  { d: (x, y, z) => ellipsoid([0, 0.955, 0], [0.135, 0.01, 0.13])(x, y - 0.03 * Math.cos(x * 9) + 0.02, z), bone: 2, skin: skin(0xc7a765, 1, 0.9), k: 0.01 },
  { d: lathe([0, 0, 0], [[0.95, 0.06], [1.0, 0.055], [1.012, 0.03]]), bone: 2, skin: skin(0xc7a765, 1, 0.9), k: 0.01 },
  { d: torus([0, 0.965, 0], 0.058, 0.007), bone: 2, skin: skin(0x5d1f1a, 1, 0.8), k: 0.002 },
  { d: (x, y, z) => lathe([0, 0, 0], [[0.6, 0.225], [0.74, 0.178], [0.8, 0.1], [0.825, 0.05]], { n: 5, amp: 0.018 })(x, y, z * 1.25) * 0.8, bone: 1, skin: skin(0x6d3a30, 1, 0.92, { vary: 0.5 }), k: 0.008 },
  { d: limb([-0.17, 0.42, 0.1], [-0.215, 1.08, -0.1], 0.011, 0.011), bone: 6, skin: IRON, k: 0.002 },
  { d: limb([-0.215, 1.07, -0.1], [-0.2, 1.12, -0.07], 0.015, 0.005), bone: 6, skin: IRON, k: 0.004 },
  { d: ellipsoid([0, 0.876, 0.03], [0.036, 0.022, 0.034]), bone: 2, skin: skin(0x14100e, 1, 0.8), k: 0.008 },
  ...lantern([0.19, 0.35, 0.085], 4),
]);

const elvira = hero('elvira', [
  ...body({ coat: 0x46585a, trousers: 0x4b4038, shirt: 0xa39a88, skin: 0xd2a888, hair: 0x7a3a1c, long: 0.13 }),
  // pelo corto, auriculares de bobina y trompeta acústica
  { d: ellipsoid([0, 0.935, -0.012], [0.062, 0.06, 0.06]), bone: 2, skin: skin(0x5e3a26, 1, 0.55), k: 0.006 },
  { d: ellipsoid([0, 0.945, 0.03], [0.054, 0.026, 0.034]), bone: 2, skin: skin(0x5e3a26, 1, 0.55), k: 0.01 },
  { d: torus([0, 0.935, -0.002], 0.067, 0.006, 'z'), bone: 2, skin: IRON, k: 0.002 },
  ...[1, -1].map((s): Part => ({ d: limb([0.056 * s, 0.91, 0], [0.075 * s, 0.91, 0], 0.024, 0.02), bone: 2, skin: BRONZE, k: 0.003 })),
  { d: box([0.105, 0.5, 0.085], [0.05, 0.045, 0.028], 0.008), bone: 0, skin: LEATHER, k: 0.004 },
  { d: limb([0.09, 0.79, 0.03], [-0.07, 0.56, 0.095], 0.007, 0.007), bone: 1, skin: LEATHER, k: 0.004 },
  { d: (x, y, z) => {
    // Bocina abocinada, hueca.
    const h = (y - 0.42) / 0.3, r = 0.012 + 0.07 * Math.pow(Math.min(1, Math.max(0, h)), 2.6);
    const q = Math.hypot(x + 0.2, z - 0.09);
    return Math.max(Math.abs(q - r) - 0.005, Math.abs(y - 0.57) - 0.15) * 0.7;
  }, bone: 6, skin: BRONZE, k: 0.002 },
  ...lantern([0.19, 0.35, 0.085], 4),
]);

const bautista = hero('bautista', [
  ...body({ coat: 0x35313b, trousers: 0x2c2a2a, shirt: 0x8e8474, skin: 0x6f4a35, hair: 0xcfcac0, long: 0.09, wide: 1.08 }),
  // barba blanca, capucha caída y martillo de campanas
  { d: chain([[0, 0.87, 0.04], [0, 0.82, 0.066], [0, 0.765, 0.075]], [0.036, 0.03, 0.008], 0.01), bone: 2, skin: skin(0xcfcac0, 1, 0.85), k: 0.01 },
  { d: ellipsoid([0, 0.955, -0.016], [0.055, 0.036, 0.054]), bone: 2, skin: skin(0xcfcac0, 1, 0.85), k: 0.008 },
  { d: (x, y, z) => torus([0, 0.81, -0.03], 0.075, 0.027)(x, y + z * 0.35, z), bone: 1, skin: skin(0x35313b, 1, 0.9), k: 0.02 },
  { d: limb([-0.187, 0.05, 0.13], [-0.187, 0.72, 0.03], 0.011, 0.012), bone: 6, skin: skin(0x5a3d25, 1, 0.7), k: 0.002 },
  { d: limb([-0.187, 0.73, -0.055], [-0.187, 0.71, 0.115], 0.036, 0.036), bone: 6, skin: BRONZE, k: 0.004 },
  { d: torus([-0.187, 0.71, 0.1], 0.034, 0.007, 'z'), bone: 6, skin: IRON, k: 0.002 },
  ...lantern([0.19, 0.35, 0.085], 4),
]);

/** El Oyente: una cóclea del tamaño de una iglesia, con pétalos de cartílago y un tímpano que brilla. */
const oyente: Sculpt = (() => {
  const bones: Bone[] = [{ name: 'root', parent: -1, pos: [0, 0, 0] }, { name: 'core', parent: 0, pos: [0, 3.1, 0] }];
  const HIDE = skin(0x3d3439, 0, 0.32, { vary: 0.7 }), CART = skin(0x7d6a62, 0, 0.26, { vary: 0.5 }), DARK = skin(0x17131a, 0, 0.26, { vary: 0.5 });
  const parts: Part[] = [];
  // espiral logarítmica: el oído interno
  const spiral: V3[] = [], rad: number[] = [];
  for (let i = 0; i <= 44; i++) {
    const t = i / 44, a = t * Math.PI * 4.6 - 1.1, r = 1.95 * Math.exp(-t * 2.0);
    spiral.push([Math.cos(a) * r, 3.1 + Math.sin(a) * r, 0.25 + t * 1.0]);
    rad.push(0.52 * Math.exp(-t * 1.75));
  }
  parts.push({ d: chain(spiral, rad, 0.06), bone: 1, skin: CART, k: 0.12 });
  parts.push({ d: (x, y, z) => ellipsoid([0, 3.1, -0.15], [2.0, 2.0, 0.55])(x, y, z), bone: 1, skin: HIDE, k: 0.3 });
  parts.push({ d: sphere([0.05, 3.1, 1.12], 0.3), bone: 1, skin: INNER, k: 0.03 });
  parts.push({ d: chain([[0, -0.6, -0.5], [0.15, 0.8, -0.55], [0, 2.2, -0.35]], [1.35, 0.95, 0.9], 0.2), bone: 0, skin: HIDE, k: 0.4 });
  // corona de pabellones
  for (let i = 0; i < 9; i++) {
    const a = -0.5 + (i / 8) * (Math.PI + 1.0), c = Math.cos(a), s = Math.sin(a), L = 1.55 + 0.45 * Math.sin(i * 2.4);
    const base: V3 = [c * 1.85, 3.1 + s * 1.85, -0.25];
    bones.push({ name: `petal${i}`, parent: 1, pos: base });
    parts.push({
      d: (x, y, z) => {
        const px = x - base[0], py = y - base[1], u = (px * c + py * s) / L, v = -px * s + py * c;
        const w = 0.62 * Math.sqrt(Math.max(0, Math.sin(Math.min(1, Math.max(0, u * 0.92 + 0.08)) * Math.PI)));
        const zc = -0.25 + 0.75 * u * u + v * v * 0.9 + 0.05 * Math.sin(v * 16);
        return Math.max(Math.abs(z - zc) - 0.11, Math.abs(v) - w, -u - 0.1, u - 1.02) * 0.55;
      }, bone: bones.length - 1, skin: i % 2 ? CART : HIDE, k: 0.14,
    });
    parts.push({ d: chain([base, [base[0] + c * L * 0.5, base[1] + s * L * 0.5, 0.0], [base[0] + c * L * 1.12, base[1] + s * L * 1.12, 0.75]], [0.16, 0.09, 0.02]), bone: bones.length - 1, skin: DARK, k: 0.1 });
  }
  // brazos que se apoyan en la sal
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, k = i >> 1, reach = 2.1 + k * 0.75, zf = 1.5 - k * 0.9;
    const a: V3 = [side * 0.9, 1.5 + k * 0.45, 0], b: V3 = [side * reach, 2.6 + k * 0.3, zf * 0.6], c: V3 = [side * (reach + 0.45), 0.9, zf], d: V3 = [side * (reach + 0.3), 0, zf + 0.5];
    const n = bones.length;
    bones.push({ name: `arm${i}`, parent: 0, pos: a }, { name: `fore${i}`, parent: n, pos: b });
    parts.push(
      { d: limb(a, b, 0.34, 0.17), bone: n, skin: HIDE, k: 0.25 },
      { d: chain([b, c, d], [0.18, 0.13, 0.05], 0.08), bone: n + 1, skin: DARK, k: 0.1 },
      ...[-1, 0, 1].map((f): Part => ({ d: chain([d, [d[0] + f * 0.28, 0.12, d[2] + 0.35], [d[0] + f * 0.42, -0.05, d[2] + 0.65]], [0.08, 0.06, 0.015], 0.03), bone: n + 1, skin: DARK, k: 0.06 })),
    );
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 0.45 - 0.2, r = 1.2 + 0.4 * noise(i * 3.1, 1, 1);
    parts.push({ d: crystal([Math.cos(a) * r, -0.1, Math.sin(a) * r * 0.8 - 0.4], [Math.cos(a) * (r + 0.7), 0.8 + 0.7 * Math.abs(noise(i * 1.7, 4, 2)), Math.sin(a) * (r + 0.5) * 0.8 - 0.4], 0.2, i), bone: 0, skin: SALT, k: 0.03 });
  }
  const relief: Sdf = (x, y, z) => fbm(x * 2.6, y * 2.6, z * 2.6, 4) * 0.11;
  return { name: 'oyente', bones, parts, bounds: [[-4.6, -0.3, -1.9], [4.6, 7.6, 3.1]], cell: 0.052, tris: 26000, relief };
})();

export const FIGURES: Sculpt[] = [ines, mateo, elvira, bautista, oyente, ...CREATURE_SCULPTS];
