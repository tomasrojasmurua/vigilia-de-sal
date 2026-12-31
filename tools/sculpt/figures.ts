/** Esculturas originales de «Vigilia de Sal»: investigadores, criaturas y el Oyente. */
import type { Bone, Part, Sculpt, Skin } from './mesher.ts';
import {
  box, chain, crystal, ellipsoid, fbm, lathe, limb, mix, noise, sphere, torus, worley, type Sdf, type V3,
} from './sdf.ts';

const skin = (hex: number, layer: Skin['layer'], rough: number, more: Partial<Skin> = {}): Skin => ({
  // Color en espacio lineal.
  color: [16, 8, 0].map((s) => Math.pow(((hex >> s) & 255) / 255, 2.2)) as V3, layer, rough, ...more,
});
const mirror = (v: V3): V3 => [-v[0], v[1], v[2]];

const SALT = skin(0xe9e2d6, 2, 0.32, { vary: 0.18 });
const BRONZE = skin(0x8a6a34, 3, 0.42, { metal: 0.85, vary: 0.5 });
const IRON = skin(0x4a4744, 3, 0.5, { metal: 0.8, vary: 0.4 });
const LEATHER = skin(0x3d2618, 1, 0.55);
const FLAME = skin(0xffb45a, 0, 0.4, { glow: 1, vary: 0 });
const PALLID = skin(0xa9b0a2, 0, 0.36, { vary: 0.5 });
const BRUISE = skin(0x54404a, 0, 0.3, { vary: 0.6 });
const INNER = skin(0x9ff0d8, 0, 0.3, { glow: 1, vary: 0.2 });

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
  ...body({ coat: 0xa8873f, trousers: 0x2b2f36, shirt: 0x8e8672, skin: 0xb07d5c, hair: 0x3b3533, long: 0.2 }),
  // gorro de agua de farera y trenza cana
  { d: lathe([0, 0, 0], [[0.945, 0.066], [0.985, 0.056], [1.008, 0.02]]), bone: 2, skin: skin(0xa8873f, 1, 0.6), k: 0.008 },
  { d: (x, y, z) => ellipsoid([0, 0.945, -0.012], [0.088, 0.012, 0.1])(x, y + z * 0.3, z), bone: 2, skin: skin(0x97793a, 1, 0.6), k: 0.012 },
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

// ---------- criaturas ----------
/** Salobre: ahogado que la sal terminó de llenar. La cabeza se abrió como una geoda. */
const salobre: Sculpt = (() => {
  const bones: Bone[] = [
    { name: 'root', parent: -1, pos: [0, 0.48, 0] }, { name: 'spine', parent: 0, pos: [0, 0.58, 0] },
    { name: 'head', parent: 1, pos: [0.02, 0.86, 0.08] },
    { name: 'armL', parent: 1, pos: [0.15, 0.8, 0.03] }, { name: 'foreL', parent: 3, pos: [0.24, 0.56, 0.04] },
    { name: 'armR', parent: 1, pos: [-0.14, 0.78, 0.03] }, { name: 'foreR', parent: 5, pos: [-0.2, 0.52, 0.08] },
    { name: 'legL', parent: 0, pos: [0.07, 0.48, 0] }, { name: 'legR', parent: 0, pos: [-0.07, 0.48, 0] },
  ];
  const RAG = skin(0x3a4038, 1, 0.7, { vary: 0.6 });
  const parts: Part[] = [
    { d: ellipsoid([0, 0.75, -0.02], [0.14, 0.13, 0.1]), bone: 1, skin: PALLID, k: 0.06 },
    { d: ellipsoid([0, 0.52, 0], [0.095, 0.08, 0.075]), bone: 0, skin: PALLID, k: 0.05 },
    { d: limb([0, 0.7, -0.045], [0, 0.5, -0.03], 0.045, 0.045), bone: 1, skin: PALLID, k: 0.05 },
    // pecho abierto: costillas sobre una brasa fría
    { d: ellipsoid([0, 0.7, 0.085], [0.095, 0.105, 0.075]), bone: 1, skin: BRUISE, cut: true, k: 0.02 },
    { d: ellipsoid([0, 0.71, 0.01], [0.07, 0.09, 0.03]), bone: 1, skin: INNER, k: 0.004 },
    ...[0, 1, 2, 3, 4].flatMap((i) => [1, -1].map((e): Part => {
      const y = 0.8 - i * 0.043, w = 0.115 - i * 0.008;
      return { d: chain([[w * e, y, 0.02], [w * 0.85 * e, y - 0.02, 0.085], [0.014 * e, y - 0.045, 0.112 - i * 0.004]], [0.013, 0.012, 0.007]), bone: 1, skin: SALT, k: 0.008 };
    })),
    { d: limb([0, 0.83, 0.0], [0.02, 0.92, 0.07], 0.055, 0.05), bone: 2, skin: PALLID, k: 0.04 },
    // cráneo partido en dos valvas y mandíbula colgante
    { d: ellipsoid([0.088, 0.985, 0.09], [0.045, 0.1, 0.085]), bone: 2, skin: PALLID, k: 0.03 },
    { d: ellipsoid([-0.05, 0.965, 0.09], [0.042, 0.085, 0.08]), bone: 2, skin: PALLID, k: 0.03 },
    { d: ellipsoid([0.02, 1.0, 0.11], [0.036, 0.09, 0.085]), bone: 2, skin: PALLID, cut: true, k: 0.015 },
    { d: ellipsoid([0.02, 0.94, 0.08], [0.036, 0.045, 0.05]), bone: 2, skin: INNER, k: 0.004 },
    { d: chain([[0.075, 0.915, 0.1], [0.06, 0.85, 0.16], [0.015, 0.835, 0.185], [-0.03, 0.85, 0.16], [-0.04, 0.905, 0.1]], [0.018, 0.017, 0.018, 0.016, 0.014]), bone: 2, skin: PALLID, k: 0.02 },
    { d: (x, y, z) => lathe([0, 0, 0], [[0.27, 0.15], [0.45, 0.115], [0.62, 0.1]], { n: 6, amp: 0.024 })(x, y + 0.05 * Math.sin(x * 22) * Math.cos(z * 17), z * 1.2) * 0.75, bone: 0, skin: RAG, k: 0.012 },
    { d: limb([0.15, 0.8, 0.02], [0.24, 0.56, 0.04], 0.075, 0.06), bone: 3, skin: PALLID, k: 0.05 },
    { d: limb([0.24, 0.56, 0.04], [0.27, 0.3, 0.14], 0.066, 0.05), bone: 4, skin: PALLID, k: 0.03 },
    { d: limb([-0.14, 0.78, 0.02], [-0.2, 0.52, 0.08], 0.05, 0.034), bone: 5, skin: PALLID, k: 0.05 },
    { d: limb([-0.2, 0.52, 0.08], [-0.2, 0.36, 0.26], 0.034, 0.026), bone: 6, skin: PALLID, k: 0.03 },
    { d: chain([[0.07, 0.48, 0], [0.095, 0.25, 0.04], [0.09, 0.03, -0.01]], [0.06, 0.042, 0.034]), bone: 7, skin: PALLID, k: 0.03 },
    { d: chain([[-0.07, 0.48, 0], [-0.09, 0.25, 0.02], [-0.1, 0.03, 0.0]], [0.06, 0.042, 0.034]), bone: 8, skin: PALLID, k: 0.03 },
    { d: ellipsoid([0.092, 0.022, 0.04], [0.036, 0.026, 0.07]), bone: 7, skin: PALLID, k: 0.02 },
    { d: ellipsoid([-0.102, 0.022, 0.05], [0.036, 0.026, 0.07]), bone: 8, skin: PALLID, k: 0.02 },
  ];
  for (let i = 0; i < 4; i++) {
    const t = i * 0.022 - 0.033;
    parts.push({ d: chain([[0.27 + t * 0.6, 0.3, 0.14], [0.28 + t, 0.22, 0.17], [0.275 + t * 1.2, 0.15, 0.165]], [0.013, 0.011, 0.004]), bone: 4, skin: BRUISE, k: 0.012 });
    parts.push({ d: chain([[-0.2 + t * 0.6, 0.36, 0.26], [-0.2 + t, 0.33, 0.33], [-0.2 + t * 1.2, 0.27, 0.36]], [0.013, 0.011, 0.004]), bone: 6, skin: BRUISE, k: 0.012 });
  }
  // cristales: hombro izquierdo, espalda, cráneo y rodilla
  const spikes: [V3, V3, number, number][] = [
    [[0.13, 0.82, 0], [0.24, 1.08, -0.05], 0.04, 3], [[0.16, 0.8, 0.02], [0.33, 0.95, 0.03], 0.034, 3], [[0.1, 0.84, -0.02], [0.14, 1.12, -0.12], 0.032, 1],
    [[0.17, 0.77, -0.02], [0.32, 0.83, -0.1], 0.026, 3], [[0, 0.76, -0.07], [-0.02, 0.97, -0.22], 0.036, 1], [[-0.05, 0.7, -0.07], [-0.12, 0.8, -0.22], 0.028, 1],
    [[0.05, 0.64, -0.07], [0.08, 0.7, -0.2], 0.024, 1], [[0.02, 0.93, 0.06], [0.03, 1.11, 0.1], 0.02, 2], [[0.0, 0.93, 0.08], [-0.02, 1.06, 0.14], 0.014, 2],
    [[0.04, 0.93, 0.08], [0.07, 1.07, 0.15], 0.014, 2], [[-0.09, 0.26, 0.05], [-0.13, 0.33, 0.13], 0.022, 8], [[-0.19, 0.55, 0.06], [-0.3, 0.6, 0.03], 0.02, 5],
    [[0.25, 0.5, 0.05], [0.39, 0.6, 0.0], 0.034, 4], [[0.26, 0.42, 0.08], [0.42, 0.44, 0.06], 0.032, 4], [[0.27, 0.34, 0.12], [0.4, 0.27, 0.16], 0.03, 4], [[0.26, 0.4, 0.13], [0.31, 0.44, 0.27], 0.026, 4],
  ];
  spikes.forEach(([a, b, r, bone], i) => parts.push({ d: crystal(a, b, r, i), bone, skin: SALT, k: 0.006 }));
  const relief: Sdf = (x, y, z) => {
    const [a, b] = worley(x * 15, y * 15, z * 15);
    const crust = Math.max(0, noise(x * 5, y * 5, z * 5 + 3));
    return -crust * 0.02 * Math.min(1, (b - a) * 2.4) + fbm(x * 24, y * 24, z * 24, 2) * 0.006;
  };
  return { name: 'salobre', bones, parts, bounds: [[-0.4, -0.02, -0.3], [0.48, 1.18, 0.44]], cell: 0.0075, tris: 13000, relief };
})();

/** Zancuda: cinco patas de ave, un cuerpo como bocina de carne que gira hacia lo que suena. */
const zancuda: Sculpt = (() => {
  const bones: Bone[] = [{ name: 'root', parent: -1, pos: [0, 1.35, 0] }, { name: 'horn', parent: 0, pos: [0, 1.42, 0.04] }];
  const HIDE = skin(0x4c4550, 0, 0.42, { vary: 0.6 }), PINK = skin(0x9a6a62, 0, 0.3, { vary: 0.5 });
  const parts: Part[] = [
    { d: ellipsoid([0, 1.36, -0.04], [0.15, 0.14, 0.2]), bone: 0, skin: HIDE, k: 0.08 },
    { d: chain([[0, 1.3, -0.18], [0, 1.18, -0.3], [0.02, 1.0, -0.33]], [0.08, 0.05, 0.01], 0.04), bone: 0, skin: HIDE, k: 0.06 },
    // bocina: concha plegada, hueca, abierta al frente
    { d: (x, y, z) => {
      const zz = z - 0.08, yy = y - 1.44 - zz * 0.45, h = Math.min(1, Math.max(0, zz / 0.36)), an = Math.atan2(yy, x);
      const r = 0.05 + 0.2 * Math.pow(h, 1.5) * (1 + 0.16 * Math.sin(an * 5 + 0.5) + 0.07 * Math.sin(an * 11));
      return Math.max(Math.abs(Math.hypot(x, yy) - r) - (0.03 - 0.013 * h), Math.abs(zz - 0.17) - 0.19) * 0.6;
    }, bone: 1, skin: PINK, k: 0.04 },
    { d: sphere([0, 1.5, 0.1], 0.045), bone: 1, skin: INNER, k: 0.01 },
    ...[0, 1, 2, 3, 4, 5].map((i): Part => {
      const a = i * 1.047;
      return { d: chain([[0.03 * Math.cos(a), 1.5 + 0.03 * Math.sin(a), 0.12], [0.08 * Math.cos(a), 1.57 + 0.07 * Math.sin(a), 0.3], [0.1 * Math.cos(a + 0.4), 1.63 + 0.1 * Math.sin(a + 0.4), 0.46]], [0.011, 0.008, 0.002]), bone: 1, skin: PINK, k: 0.012 };
    }),
  ];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.95, c = Math.cos(a), s = Math.sin(a);
    const hip: V3 = [c * 0.1, 1.36, s * 0.13 - 0.03], knee: V3 = [c * 0.42, 1.62 + (i % 2) * 0.1, s * 0.42];
    const shin: V3 = [c * 0.5, 0.75, s * 0.5], foot: V3 = [c * 0.56, 0.02, s * 0.56];
    const b = bones.length;
    bones.push({ name: `hip${i}`, parent: 0, pos: hip }, { name: `knee${i}`, parent: b, pos: knee }, { name: `shin${i}`, parent: b + 1, pos: shin });
    parts.push(
      { d: limb(hip, knee, 0.058, 0.03), bone: b, skin: HIDE, k: 0.05 },
      { d: sphere(knee, 0.04), bone: b + 1, skin: BRUISE, k: 0.03 },
      { d: limb(knee, shin, 0.03, 0.019), bone: b + 1, skin: HIDE, k: 0.02 },
      { d: sphere(shin, 0.028), bone: b + 2, skin: BRUISE, k: 0.02 },
      { d: limb(shin, foot, 0.019, 0.011), bone: b + 2, skin: skin(0x2b2830, 0, 0.35), k: 0.015 },
      { d: crystal([foot[0], 0.05, foot[2]], [foot[0] + c * 0.09, 0, foot[2] + s * 0.09], 0.016), bone: b + 2, skin: SALT, k: 0.01 },
      { d: crystal(knee, [knee[0] + c * 0.03, knee[1] + 0.15, knee[2] + s * 0.03], 0.02, i), bone: b + 1, skin: SALT, k: 0.012 },
    );
  }
  const relief: Sdf = (x, y, z) => fbm(x * 20, y * 7, z * 20, 3) * 0.016 * Math.min(1, Math.max(0, y - 0.5));
  return { name: 'zancuda', bones, parts, bounds: [[-0.7, -0.03, -0.7], [0.7, 1.95, 0.7]], cell: 0.0105, tris: 13000, relief };
})();

/** Velo: un paño vivo con la forma de quien lo llevaba. No oye; recuerda. */
const velo: Sculpt = (() => {
  const bones: Bone[] = [{ name: 'root', parent: -1, pos: [0, 0.95, 0] }, { name: 'head', parent: 0, pos: [0, 1.08, 0.02] }];
  const CLOTH = skin(0xc9cfc4, 1, 0.6, { vary: 0.5, glow: 0.07 }), VOID = skin(0x0b1012, 1, 0.9);
  for (let i = 0; i < 4; i++) bones.push({ name: `hem${i}`, parent: i ? bones.length - 1 : 0, pos: [0, 0.78 - i * 0.18, -i * 0.05] });
  const shroud: Sdf = (x, y, z) => {
    const zz = z + Math.max(0, 0.8 - y) * 0.28, an = Math.atan2(zz, x), low = Math.max(0, 1.05 - y);
    const r = (y > 0.92 ? 0.085 + 0.1 * smoothTop((1.2 - y) / 0.28) : 0.185 - 0.06 * (1 - Math.min(1, (0.92 - y) * 6)) * 0 + 0.05 * low) + low * 0.055 * (Math.sin(an * 6 + y * 5) + 0.6 * Math.sin(an * 11 - y * 9));
    const hem = 0.12 + 0.12 * Math.sin(an * 5 + 1) + 0.07 * Math.sin(an * 13);
    return Math.max(Math.abs(Math.hypot(x, zz * 1.15) - r) - 0.011, y - 1.2, hem - y) * 0.55;
  };
  const parts: Part[] = [
    ...[0, 1, 2, 3].map((i): Part => {
      const y0 = 0.86 - i * 0.18, y1 = i === 3 ? -0.2 : y0 - 0.18;
      return { d: (x, y, z) => Math.max(shroud(x, y, z), y - y0, y1 - y), bone: i + 2, skin: CLOTH, k: 0.004 };
    }),
    { d: (x, y, z) => Math.max(shroud(x, y, z), 0.86 - y), bone: 0, skin: CLOTH, k: 0.004 },
    { d: ellipsoid([0, 1.13, 0.0], [0.092, 0.115, 0.1]), bone: 1, skin: CLOTH, k: 0.04 },
    { d: ellipsoid([0, 1.07, 0.17], [0.075, 0.105, 0.13]), bone: 1, skin: VOID, cut: true, k: 0.03 },
    { d: ellipsoid([0, 1.07, 0.03], [0.08, 0.11, 0.05]), bone: 1, skin: VOID, k: 0.003 },
    ...[1, -1].map((s): Part => ({ d: sphere([0.026 * s, 1.09, 0.078], 0.012), bone: 1, skin: INNER, k: 0.002 })),
    // manos que empujan la tela desde dentro
    ...[1, -1].flatMap((s) => [0, 1, 2, 3].map((i): Part => ({
      d: chain([[0.16 * s, 0.86, 0.06], [(0.17 + i * 0.014) * s, 0.84 - i * 0.02, 0.2], [(0.15 + i * 0.022) * s, 0.8 - i * 0.03, 0.29]], [0.024, 0.014, 0.005]), bone: 0, skin: CLOTH, k: 0.03,
    }))),
  ];
  const relief: Sdf = (x, y, z) => fbm(x * 12, y * 5, z * 12, 3) * 0.012;
  return { name: 'velo', bones, parts, bounds: [[-0.42, -0.1, -0.5], [0.42, 1.32, 0.42]], cell: 0.0082, tris: 13000, relief };
})();
function smoothTop(t: number) { const c = Math.min(1, Math.max(0, t)); return Math.sqrt(1 - (1 - c) * (1 - c)); }

/** Doblador: gigante encorvado; la campana que robó le creció encima y ahora es su cabeza. */
const doblador: Sculpt = (() => {
  const bones: Bone[] = [
    { name: 'root', parent: -1, pos: [0, 0.62, 0] }, { name: 'spine', parent: 0, pos: [0, 0.78, 0] },
    { name: 'bell', parent: 1, pos: [0, 1.52, 0.3] }, { name: 'clapper', parent: 2, pos: [0, 1.38, 0.34] },
    { name: 'armL', parent: 1, pos: [0.33, 1.2, 0.08] }, { name: 'foreL', parent: 4, pos: [0.47, 0.78, 0.14] },
    { name: 'armR', parent: 1, pos: [-0.33, 1.2, 0.08] }, { name: 'foreR', parent: 6, pos: [-0.46, 0.76, 0.14] },
    { name: 'legL', parent: 0, pos: [0.15, 0.6, 0] }, { name: 'legR', parent: 0, pos: [-0.15, 0.6, 0] },
  ];
  const HIDE = skin(0x6d6660, 0, 0.5, { vary: 0.6 }), VERDIN = skin(0x5f7a70, 3, 0.6, { metal: 0.35, vary: 0.9 });
  const parts: Part[] = [
    { d: ellipsoid([0, 1.12, 0.0], [0.34, 0.27, 0.25]), bone: 1, skin: HIDE, k: 0.12 },
    { d: ellipsoid([0, 1.28, -0.09], [0.24, 0.17, 0.2]), bone: 1, skin: HIDE, k: 0.1 },
    { d: ellipsoid([0, 0.75, 0.0], [0.22, 0.24, 0.17]), bone: 0, skin: HIDE, k: 0.1 },
    ...[1, -1].flatMap((e): Part[] => [
      { d: ellipsoid([0.13 * e, 1.13, 0.17], [0.13, 0.1, 0.07]), bone: 1, skin: HIDE, k: 0.03 },
      { d: ellipsoid([0.3 * e, 1.24, 0.02], [0.13, 0.12, 0.13]), bone: 1, skin: HIDE, k: 0.05 },
      ...[0, 1, 2].map((i): Part => ({ d: limb([0.05 * e, 0.99 - i * 0.075, 0.2 - i * 0.012], [0.19 * e, 1.02 - i * 0.08, 0.13], 0.028, 0.018), bone: 1, skin: HIDE, k: 0.022 })),
    ]),
    { d: (x, y, z) => lathe([0, 0, 0], [[0.3, 0.27], [0.55, 0.23], [0.72, 0.2]], { n: 8, amp: 0.028 })(x, y, z * 1.25) * 0.75, bone: 0, skin: skin(0x2f2622, 1, 0.9, { vary: 0.6 }), k: 0.015 },
    { d: limb([0, 1.3, 0.1], [0, 1.45, 0.24], 0.13, 0.1), bone: 2, skin: HIDE, k: 0.07 },
    // campana inclinada hacia adelante, hueca y agrietada
    { d: (x, y, z) => {
      const ca = Math.cos(0.42), sa = Math.sin(0.42), dy = y - 1.62, dz = z - 0.26;
      const yy = dy * ca - dz * sa, zz = dy * sa + dz * ca, q = Math.hypot(x, zz);
      const t = Math.min(1, Math.max(0, (0.13 - yy) / 0.46));
      const r = mix(0.115, 0.17, t) + 0.09 * Math.pow(t, 4);
      const wall = Math.max(Math.abs(q - r) - 0.017, yy - 0.13, -0.33 - yy), cap = Math.max(q - 0.12, Math.abs(yy - 0.12) - 0.022);
      const crack = Math.max(Math.abs(Math.atan2(x, zz) - 0.5 - 0.12 * Math.sin(yy * 30)) * 0.17 - 0.009, yy + 0.02);
      const rib = Math.min(Math.abs(yy + 0.2), Math.abs(yy + 0.02)) < 0.012 ? 0.008 : 0;
      return Math.max(Math.min(wall - rib, cap), -crack) * 0.75;
    }, bone: 2, skin: VERDIN, k: 0.02 },
    { d: torus([0, 1.79, 0.18], 0.045, 0.017, 'x'), bone: 2, skin: VERDIN, k: 0.01 },
    { d: limb([0, 1.52, 0.31], [0, 1.27, 0.43], 0.02, 0.025), bone: 3, skin: BRUISE, k: 0.02 },
    { d: ellipsoid([0, 1.23, 0.445], [0.055, 0.065, 0.055]), bone: 3, skin: INNER, k: 0.015 },
  ];
  for (const s of [1, -1]) {
    const m = (v: V3): V3 => (s > 0 ? v : mirror(v)), [arm, fore, leg] = s > 0 ? [4, 5, 8] : [6, 7, 9];
    parts.push(
      { d: limb(m([0.3, 1.2, 0.04]), m([0.47, 0.78, 0.14]), 0.14, 0.09), bone: arm!, skin: HIDE, k: 0.08 },
      { d: limb(m([0.47, 0.78, 0.14]), m([0.45, 0.34, 0.27]), 0.095, 0.075), bone: fore!, skin: HIDE, k: 0.05 },
      { d: ellipsoid(m([0.45, 0.25, 0.29]), [0.085, 0.1, 0.075]), bone: fore!, skin: HIDE, k: 0.04 },
      { d: chain([m([0.15, 0.62, 0]), m([0.19, 0.34, 0.06]), m([0.18, 0.06, -0.01])], [0.13, 0.085, 0.07]), bone: leg!, skin: HIDE, k: 0.06 },
      { d: ellipsoid(m([0.185, 0.045, 0.06]), [0.08, 0.05, 0.13]), bone: leg!, skin: HIDE, k: 0.04 },
    );
    for (let i = 0; i < 3; i++) {
      const t = (i - 1) * 0.05;
      parts.push({ d: chain([m([0.45 + t, 0.2, 0.3]), m([0.45 + t * 1.3, 0.1, 0.35]), m([0.44 + t * 1.3, 0.04, 0.32])], [0.034, 0.028, 0.012]), bone: fore!, skin: BRUISE, k: 0.025 });
    }
  }
  // cadena arrollada al brazo derecho y sal en la espalda
  for (let i = 0; i < 9; i++) {
    const t = i / 8, a = i * 1.5;
    parts.push({ d: torus([-0.46 + Math.cos(a) * 0.09, 0.8 - t * 0.42, 0.13 + t * 0.13 + Math.sin(a) * 0.09], 0.034, 0.011, i % 2 ? 'x' : 'y'), bone: 7, skin: IRON, k: 0.003 });
  }
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.36;
    parts.push({ d: crystal([Math.sin(a) * 0.2, 1.3 + Math.cos(a) * 0.06, -0.16], [Math.sin(a) * 0.42, 1.42 + Math.cos(i * 2.1) * 0.12, -0.36 - (i % 3) * 0.05], 0.045 - (i % 2) * 0.014, i), bone: 1, skin: SALT, k: 0.012 });
  }
  const relief: Sdf = (x, y, z) => {
    const [a, b] = worley(x * 9, y * 9, z * 9);
    return -0.012 * Math.min(1, (b - a) * 2) + fbm(x * 16, y * 16, z * 16, 3) * 0.014;
  };
  return { name: 'doblador', bones, parts, bounds: [[-0.68, -0.03, -0.52], [0.68, 1.9, 0.68]], cell: 0.0115, tris: 16000, relief };
})();

/** El Oyente: una cóclea del tamaño de una iglesia, con pétalos de cartílago y un tímpano que brilla. */
const oyente: Sculpt = (() => {
  const bones: Bone[] = [{ name: 'root', parent: -1, pos: [0, 0, 0] }, { name: 'core', parent: 0, pos: [0, 3.1, 0] }];
  const HIDE = skin(0x6d5a62, 0, 0.36, { vary: 0.7 }), CART = skin(0xc2a598, 0, 0.3, { vary: 0.5 }), DARK = skin(0x2c222c, 0, 0.3, { vary: 0.5 });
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

export const FIGURES: Sculpt[] = [ines, mateo, elvira, bautista, salobre, zancuda, velo, doblador, oyente];
