/** Criaturas: gente y animales que el Oyente deshizo. Flacas, mojadas, a medio volver sal. */
import type { Bone, Part, Sculpt, Skin } from './mesher.ts';
import { BRONZE, BRUISE, DROWNED, FLAME, INNER, IRON, LEATHER, SALT, skin, VOID } from './skins.ts';
import { box, chain, crystal, ellipsoid, fbm, lathe, limb, mix, noise, sphere, torus, worley, type Sdf, type V3 } from './sdf.ts';

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const lerp = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

/** Tela rota: una cáscara fina con pliegues, borde desgarrado y agujeros. */
const rag = (prof: [number, number][], o: { n?: number; amp?: number; hem?: number; holes?: number; seed?: number; squash?: number; lean?: number; open?: number }): Sdf => {
  const top = prof[prof.length - 1]![0], low = prof[0]![0], q = o.seed ?? 0;
  const shell = lathe([0, 0, 0], prof, { n: o.n ?? 7, amp: o.amp ?? 0.02, seed: q });
  return (x, y, z) => {
    const zz = z + (o.lean ?? 0) * (top - y), an = Math.atan2(zz, x);
    const hem = low + (o.hem ?? 0.1) * (0.6 + 0.5 * Math.sin(an * 4 + q) + 0.4 * Math.sin(an * 11 + q * 2));
    const hole = (o.holes ?? 0.5) - noise(x * 11 + q, y * 7, zz * 11), slit = o.open ? o.open * (top - y) + 0.02 - Math.hypot(x, Math.min(0, zz) * 9) : -1;
    return Math.max(Math.abs(shell(x, y, zz * (o.squash ?? 1.2))) - 0.009, hem - y, -hole * 0.05, slit * 0.5) * 0.7;
  };
};

/** Calavera forrada de piel, con la mandíbula suelta: `gape` abre la boca. */
function head(c: V3, s: number, bone: number, flesh: Skin, o: { gape?: number; tilt?: number; eyes?: 'sal' | 'luz' | 'vacio' } = {}): Part[] {
  const g = o.gape ?? 0.5, t = o.tilt ?? 0, P = (x: number, y: number, z: number): V3 => {
    // Inclinación hacia adelante (t > 0) o hacia atrás.
    const cy = y * Math.cos(t) - z * Math.sin(t), cz = y * Math.sin(t) + z * Math.cos(t); return [c[0] + x * s, c[1] + cy * s, c[2] + cz * s];
  };
  const jaw = -0.062 - 0.05 * g;
  return [
    { d: ellipsoid(P(0, 0.018, -0.012), [0.056 * s, 0.062 * s, 0.066 * s]), bone, skin: flesh, k: 0.016 * s },
    { d: ellipsoid(P(0, -0.018, 0.022), [0.041 * s, 0.05 * s, 0.042 * s]), bone, skin: flesh, k: 0.02 * s },
    ...[1, -1].map((e): Part => ({ d: limb(P(0.032 * e, -0.012, 0.043), P(0.046 * e, -0.004, 0.004), 0.009 * s, 0.007 * s), bone, skin: flesh, k: 0.012 * s })),
    { d: limb(P(-0.03, 0.022, 0.047), P(0.03, 0.022, 0.047), 0.0095 * s, 0.0095 * s), bone, skin: flesh, k: 0.012 * s },
    // mandíbula descolgada
    { d: chain([P(0.04, -0.028, 0.0), P(0.031, jaw + 0.012, 0.028), P(0, jaw, 0.045), P(-0.031, jaw + 0.012, 0.028), P(-0.04, -0.028, 0.0)], [0.009, 0.011, 0.013, 0.011, 0.009].map((r) => r * s), 0.01), bone, skin: flesh, k: 0.012 * s },
    { d: ellipsoid(P(0, (jaw - 0.026) / 2, 0.052), [0.021 * s, (0.012 + 0.026 * g) * s, 0.032 * s]), bone, skin: VOID, cut: true, k: 0.008 * s },
    ...[1, -1].map((e): Part => ({ d: ellipsoid(P(0.021 * e, 0.004, 0.056), [0.0145 * s, 0.013 * s, 0.02 * s]), bone, skin: VOID, cut: true, k: 0.006 * s })),
    { d: ellipsoid(P(0, -0.018, 0.02), [0.03 * s, 0.045 * s, 0.026 * s]), bone, skin: VOID, k: 0.002 },
    ...[0, 1, 2, 3, 4].map((i): Part => ({ d: limb(P((i - 2) * 0.008, -0.031, 0.056 - Math.abs(i - 2) * 0.003), P((i - 2) * 0.008, -0.042, 0.056 - Math.abs(i - 2) * 0.003), 0.0036 * s, 0.0024 * s), bone, skin: SALT, k: 0.002 })),
    ...(o.eyes === 'sal' ? [1, -1].flatMap((e): Part[] => [0, 1].map((i): Part => ({ d: crystal(P(0.02 * e, 0.004, 0.036), P((0.024 + i * 0.022) * e, 0.012 + i * 0.03, 0.098 - i * 0.012), (0.011 - i * 0.003) * s, i), bone, skin: SALT, k: 0.003 })))
      : o.eyes === 'luz' ? [1, -1].map((e): Part => ({ d: sphere(P(0.021 * e, 0.004, 0.043), 0.0055 * s), bone, skin: INNER, k: 0.001 })) : []),
  ];
}
/** Pelo mojado que cae sobre la cara y la espalda. */
const hair = (c: V3, s: number, bone: number, n: number, len: number, front: number, sk = skin(0x0d0d0e, 1, 0.3)): Part[] => [
  { d: ellipsoid([c[0], c[1] + 0.03 * s, c[2] - 0.018 * s], [0.061 * s, 0.056 * s, 0.066 * s]), bone, skin: sk, k: 0.006 },
  ...Array.from({ length: n }, (_, i): Part => {
    const a = (i / n) * Math.PI * 2 + 0.3, x = Math.cos(a), z = Math.sin(a), L = len * (0.7 + 0.45 * Math.abs(noise(i * 2.3, 4, 1))) * (z > 0.5 ? front : 1); if (L < 0.02) return { d: sphere(c, 0.001), bone, skin: sk };
    return { d: chain([[c[0] + x * 0.045 * s, c[1] + 0.05 * s, c[2] + z * 0.045 * s], [c[0] + x * 0.066 * s, c[1] - 0.02 * s, c[2] + z * 0.068 * s], [c[0] + x * 0.075 * s + 0.02 * noise(i, 1, 1), c[1] - L, c[2] + z * 0.075 * s + 0.02 * noise(i, 5, 1)]], [0.013 * s, 0.013 * s, 0.003]), bone, skin: sk, k: 0.008 };
  }),
];

interface Pose { hip: V3; chest: V3; neck: V3; armL: [V3, V3, V3]; armR: [V3, V3, V3]; legL: [V3, V3, V3]; legR: [V3, V3, V3]; w?: number; finger?: number; flesh?: Skin; tip?: Skin; legs?: Skin }
/** Cuerpo consumido: costillas, vértebras, articulaciones hinchadas y dedos demasiado largos. */
function gaunt(p: Pose, at: { spine: number; root: number; armL: number; foreL: number; armR: number; foreR: number; legL: number; legR: number }): Part[] {
  const F = p.flesh ?? DROWNED, T = p.tip ?? BRUISE, W = p.legs ?? F, w = p.w ?? 1, f = p.finger ?? 1, out: Part[] = [], waist = lerp(p.hip, p.chest, 0.42);
  out.push(
    { d: ellipsoid(p.chest, [0.098 * w, 0.115 * w, 0.074 * w]), bone: at.spine, skin: F, k: 0.04 * w },
    { d: limb(p.chest, waist, 0.07 * w, 0.046 * w), bone: at.spine, skin: F, k: 0.035 * w },
    { d: ellipsoid(p.hip, [0.074 * w, 0.056 * w, 0.054 * w]), bone: at.root, skin: W, k: 0.035 * w },
    { d: limb(waist, p.hip, 0.045 * w, 0.05 * w), bone: at.root, skin: F, k: 0.03 * w },
    { d: ellipsoid(add(lerp(p.hip, p.chest, 0.5), [0, 0, 0.074 * w]), [0.056 * w, 0.075 * w, 0.034 * w]), bone: at.spine, skin: BRUISE, cut: true, k: 0.025 * w },
    { d: chain([add(p.chest, [0, 0.05 * w, -0.02]), p.neck], [0.036 * w, 0.025 * w]), bone: at.spine, skin: F, k: 0.028 * w },
  );
  for (let i = 0; i < 6; i++) { const c = lerp(p.chest, p.hip, -0.25 + i * 0.2); out.push({ d: sphere(add(c, [0, 0, -(i < 3 ? 0.074 : 0.055) * w]), 0.015 * w), bone: i < 3 ? at.spine : at.root, skin: F, k: 0.012 * w }); }
  for (const e of [1, -1]) {
    for (let i = 0; i < 5; i++) {
      const y = p.chest[1] + (0.052 - i * 0.036) * w, r = (0.096 - Math.abs(i - 1) * 0.006) * w, z = p.chest[2] - (0.012 * i) * w * 0.2;
      out.push({ d: chain([[p.chest[0] + r * e, y, z], [p.chest[0] + r * 0.72 * e, y - 0.02 * w, z + 0.06 * w], [p.chest[0] + 0.016 * e, y - 0.006 * w, z + 0.08 * w]], [0.0095 * w, 0.0095 * w, 0.006 * w]), bone: at.spine, skin: F, k: 0.007 * w });
    }
    const [arm, fore, leg] = e > 0 ? [at.armL, at.foreL, at.legL] : [at.armR, at.foreR, at.legR], [a, b, c] = e > 0 ? p.armL : p.armR, [h, n, t] = e > 0 ? p.legL : p.legR;
    out.push(
      { d: limb(add(p.chest, [0.01 * e, 0.075 * w, 0.03 * w]), a, 0.012 * w, 0.015 * w), bone: at.spine, skin: F, k: 0.014 * w },
      { d: sphere(a, 0.037 * w), bone: arm, skin: F, k: 0.03 * w }, { d: chain([a, lerp(a, b, 0.45), b], [0.032 * w, 0.027 * w, 0.02 * w]), bone: arm, skin: F, k: 0.016 * w },
      { d: sphere(b, 0.026 * w), bone: fore, skin: F, k: 0.012 * w }, { d: chain([b, lerp(b, c, 0.35), c], [0.02 * w, 0.025 * w, 0.014 * w]), bone: fore, skin: F, k: 0.012 * w },
      { d: ellipsoid(c, [0.018 * w, 0.024 * w, 0.02 * w]), bone: fore, skin: T, k: 0.016 * w },
      { d: chain([h, lerp(h, n, 0.4), n], [0.044 * w, 0.038 * w, 0.025 * w]), bone: leg, skin: W, k: 0.028 * w }, { d: sphere(n, 0.031 * w), bone: leg, skin: W, k: 0.014 * w },
      { d: chain([n, lerp(n, t, 0.35), t], [0.024 * w, 0.031 * w, 0.017 * w]), bone: leg, skin: F, k: 0.014 * w },
      { d: chain([add(t, [0, -0.008, -0.012 * w]), add(t, [0.004 * e, -0.022 * w, 0.05 * w]), add(t, [0.012 * e, -0.028 * w, 0.092 * w])], [0.022 * w, 0.017 * w, 0.01 * w]), bone: leg, skin: F, k: 0.014 * w },
    );
    // dedos: siguen la dirección del antebrazo y se curvan hacia dentro
    const dl = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), dir: V3 = [(c[0] - b[0]) / dl, (c[1] - b[1]) / dl, (c[2] - b[2]) / dl];
    for (let i = 0; i < 4; i++) {
      const s = (i - 1.5) * 0.011 * w, root = add(add(c, dir, 0.016 * w), [s * 0.5, 0, s]), mid = add(add(root, dir, 0.045 * w * f), [s * 0.7 + 0.006 * e, 0, s * 0.5 + 0.012]), end = add(add(mid, dir, 0.05 * w * f), [-0.012 * e, 0, 0.004]);
      out.push({ d: chain([root, mid, end], [0.0088 * w, 0.0074 * w, 0.0024 * w]), bone: fore, skin: T, k: 0.006 * w });
    }
  }
  return out;
}
const HUMAN = { root: 0, spine: 1, armL: 3, foreL: 4, armR: 5, foreR: 6, legL: 7, legR: 8 };
const bonesOf = (p: Pose, headAt: V3): Bone[] => [
  { name: 'root', parent: -1, pos: p.hip }, { name: 'spine', parent: 0, pos: lerp(p.hip, p.chest, 0.4) }, { name: 'head', parent: 1, pos: headAt },
  { name: 'armL', parent: 1, pos: p.armL[0] }, { name: 'foreL', parent: 3, pos: p.armL[1] }, { name: 'armR', parent: 1, pos: p.armR[0] }, { name: 'foreR', parent: 5, pos: p.armR[1] },
  { name: 'legL', parent: 0, pos: p.legL[0] }, { name: 'legR', parent: 0, pos: p.legR[0] },
];
/** Racimo de cristales que brota de un punto hacia fuera. */
const bloom = (c: V3, out: V3, n: number, len: number, r: number, bone: number, seed = 0): Part[] => Array.from({ length: n }, (_, i): Part => {
  const a = i * 2.4 + seed, l = len * (0.45 + 0.6 * Math.abs(noise(i * 1.7, seed, 3))), s = i ? 0.55 : 0.1;
  return { d: crystal(add(c, [Math.cos(a) * r * 1.3, Math.sin(a) * r * 0.8, Math.sin(a + 1) * r]), add(c, [out[0] * l + Math.cos(a) * l * s, out[1] * l + Math.sin(a) * l * s * 0.7, out[2] * l + Math.sin(a + 1) * l * s]), r * (1 - (i % 3) * 0.22), i), bone, skin: SALT, k: 0.004 };
});
/** Costra de sal y piel agrietada. */
const crust = (scale: number, depth: number): Sdf => (x, y, z) => {
  const [a, b] = worley(x * scale, y * scale, z * scale), on = Math.max(0, noise(x * 5, y * 4, z * 5 + 3) + 0.1);
  return -on * depth * Math.min(1, (b - a) * 2.6) + fbm(x * 26, y * 20, z * 26, 3) * 0.006;
};

/** Salobre: un vecino que contestó. Se quitó los zapatos para bajar y todavía tiene la boca abierta. */
const salobre: Sculpt = (() => {
  const p: Pose = {
    hip: [0, 0.56, -0.01], chest: [0.01, 0.82, 0.03], neck: [0.02, 0.965, 0.1], finger: 1.5,
    armL: [[0.135, 0.9, 0.03], [0.2, 0.66, 0.0], [0.2, 0.43, 0.1]], armR: [[-0.115, 0.88, 0.05], [-0.18, 0.67, 0.1], [-0.13, 0.55, 0.3]],
    legL: [[0.06, 0.54, 0], [0.085, 0.29, 0.05], [0.08, 0.04, -0.02]], legR: [[-0.06, 0.54, 0], [-0.075, 0.29, 0.02], [-0.1, 0.04, -0.05]],
  };
  const SHIRT = skin(0x2d302c, 1, 0.5, { vary: 0.8 }), TROUSER = skin(0x15171a, 1, 0.55, { vary: 0.6 }), at: V3 = [0.03, 1.03, 0.14];
  const parts: Part[] = [
    ...gaunt(p, HUMAN),
    ...head(at, 1.08, 2, DROWNED, { gape: 1, tilt: 0.12, eyes: 'sal' }),
    ...hair(at, 1.02, 2, 7, 0.1, 0),
    { d: rag([[0.6, 0.12], [0.75, 0.125], [0.9, 0.12], [0.945, 0.06]], { n: 6, amp: 0.02, hem: 0.12, holes: 0.12, seed: 2, open: 0.24, squash: 1.15 }), bone: 1, skin: SHIRT, k: 0.004 },
    { d: rag([[0.3, 0.125], [0.45, 0.108], [0.6, 0.085]], { n: 5, amp: 0.026, hem: 0.16, holes: 0.25, seed: 5 }), bone: 0, skin: TROUSER, k: 0.006 },
    ...bloom([0.12, 0.9, -0.04], [0.45, 0.85, -0.35], 7, 0.2, 0.027, 1, 1), ...bloom([-0.02, 0.8, -0.075], [-0.2, 0.55, -0.8], 5, 0.16, 0.022, 1, 4),
    ...bloom([0.2, 0.66, 0.0], [0.8, 0.2, -0.3], 4, 0.12, 0.018, 4, 2), ...bloom([-0.078, 0.29, 0.04], [-0.2, 0.3, 0.8], 3, 0.09, 0.016, 8, 3),
    { d: ellipsoid([0.012, 0.8, 0.06], [0.03, 0.05, 0.02]), bone: 1, skin: INNER, k: 0.002 },
  ];
  return { name: 'salobre', bones: bonesOf(p, p.neck), parts, bounds: [[-0.36, -0.03, -0.32], [0.42, 1.26, 0.5]], cell: 0.0068, tris: 13500, relief: crust(17, 0.012) };
})();

/** Zancuda: un animal del fondo sobre cinco patas que terminan en dedos. */
const zancuda: Sculpt = (() => {
  const bones: Bone[] = [{ name: 'root', parent: -1, pos: [0, 1.35, 0] }, { name: 'horn', parent: 0, pos: [0, 1.42, 0.04] }];
  const HIDE = skin(0x2a282d, 0, 0.26, { vary: 0.7 }), RAW = skin(0x6b4a45, 0, 0.24, { vary: 0.7 }), KELP = skin(0x1a1f17, 1, 0.3, { vary: 0.6 });
  const parts: Part[] = [
    { d: ellipsoid([0, 1.34, -0.05], [0.13, 0.12, 0.2]), bone: 0, skin: HIDE, k: 0.07 },
    ...[0, 1, 2, 3, 4, 5].map((i): Part => ({ d: torus([0, 1.35 + i * 0.004, 0.08 - i * 0.055], 0.118 - Math.abs(i - 2) * 0.008, 0.012, 'z'), bone: 0, skin: HIDE, k: 0.018 })),
    { d: chain([[0, 1.3, -0.2], [0, 1.16, -0.32], [0.03, 0.92, -0.35], [0.0, 0.72, -0.3]], [0.07, 0.045, 0.022, 0.006], 0.04), bone: 0, skin: HIDE, k: 0.05 },
    // bocina de carne, plegada como una oreja
    { d: (x, y, z) => {
      const zz = z - 0.08, yy = y - 1.44 - zz * 0.45, h = Math.min(1, Math.max(0, zz / 0.4)), an = Math.atan2(yy, x);
      const r = 0.045 + 0.2 * Math.pow(h, 1.7) * (1 + 0.2 * Math.sin(an * 5 + 0.5) + 0.09 * Math.sin(an * 11)), edge = 0.36 + 0.05 * Math.sin(an * 7) + 0.03 * Math.sin(an * 17);
      return Math.max(Math.abs(Math.hypot(x, yy) - r) - (0.026 - 0.012 * h), zz - edge, -zz - 0.02) * 0.55;
    }, bone: 1, skin: RAW, k: 0.04 },
    { d: sphere([0, 1.5, 0.12], 0.036), bone: 1, skin: INNER, k: 0.008 },
    // dientes en espiral dentro de la bocina
    ...Array.from({ length: 14 }, (_, i): Part => { const a = i * 0.9, z = 0.2 + i * 0.013, r = 0.05 + 0.2 * Math.pow((z - 0.08) / 0.4, 1.7) - 0.006, cy = 1.44 + (z - 0.08) * 0.45; return { d: limb([Math.cos(a) * r, cy + Math.sin(a) * r, z], [Math.cos(a) * r * 0.66, cy + Math.sin(a) * r * 0.66, z + 0.022], 0.01, 0.0025), bone: 1, skin: SALT, k: 0.006 }; }),
    // algas y redes que arrastra desde el fondo
    ...Array.from({ length: 9 }, (_, i): Part => { const a = i * 0.7 + 0.2, x = Math.cos(a) * 0.1, z = Math.sin(a) * 0.15 - 0.05, L = 0.3 + 0.35 * Math.abs(noise(i * 3.1, 2, 2)); return { d: chain([[x, 1.27, z], [x * 1.4, 1.27 - L * 0.5, z * 1.2 + 0.03 * noise(i, 1, 1)], [x * 1.25, 1.27 - L, z * 1.1]], [0.014, 0.01, 0.004]), bone: 0, skin: KELP, k: 0.014 }; }),
  ];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.95, c = Math.cos(a), s = Math.sin(a);
    const hip: V3 = [c * 0.1, 1.36, s * 0.13 - 0.03], knee: V3 = [c * 0.42, 1.64 + (i % 2) * 0.12, s * 0.42], shin: V3 = [c * 0.5, 0.75, s * 0.5], foot: V3 = [c * 0.55, 0.07, s * 0.55], b = bones.length;
    bones.push({ name: `hip${i}`, parent: 0, pos: hip }, { name: `knee${i}`, parent: b, pos: knee }, { name: `shin${i}`, parent: b + 1, pos: shin });
    parts.push(
      { d: chain([hip, lerp(hip, knee, 0.5), knee], [0.05, 0.03, 0.022]), bone: b, skin: HIDE, k: 0.04 }, { d: sphere(knee, 0.034), bone: b + 1, skin: BRUISE, k: 0.02 },
      { d: chain([knee, lerp(knee, shin, 0.3), shin], [0.023, 0.028, 0.014]), bone: b + 1, skin: HIDE, k: 0.018 }, { d: sphere(shin, 0.024), bone: b + 2, skin: BRUISE, k: 0.014 },
      { d: chain([shin, lerp(shin, foot, 0.4), foot], [0.014, 0.018, 0.01]), bone: b + 2, skin: HIDE, k: 0.012 },
      ...[-1, 0, 1].map((f): Part => { const q = a + f * 0.6; return { d: chain([foot, [foot[0] + Math.cos(q) * 0.055, 0.045, foot[2] + Math.sin(q) * 0.055], [foot[0] + Math.cos(q) * 0.12, 0.004, foot[2] + Math.sin(q) * 0.12]], [0.01, 0.009, 0.003]), bone: b + 2, skin: BRUISE, k: 0.008 }; }),
      { d: crystal(knee, [knee[0] + c * 0.04, knee[1] + 0.16, knee[2] + s * 0.04], 0.018, i), bone: b + 1, skin: SALT, k: 0.01 },
    );
  }
  const relief: Sdf = (x, y, z) => fbm(x * 22, y * 8, z * 22, 3) * 0.016 * Math.min(1, Math.max(0, y - 0.5));
  return { name: 'zancuda', bones, parts, bounds: [[-0.74, -0.03, -0.74], [0.74, 1.98, 0.74]], cell: 0.0098, tris: 14500, relief };
})();

/** Velo: una mortaja con alguien que grita debajo. La tela recuerda la cara; adentro no hay nadie. */
const velo: Sculpt = (() => {
  const bones: Bone[] = [{ name: 'root', parent: -1, pos: [0, 0.98, 0] }, { name: 'head', parent: 0, pos: [0, 1.14, 0.02] }];
  const CLOTH = skin(0x6a757a, 1, 0.5, { vary: 1.0 });
  for (let i = 0; i < 4; i++) bones.push({ name: `hem${i}`, parent: i ? bones.length - 1 : 0, pos: [0, 0.8 - i * 0.18, -i * 0.05] });
  const shroud: Sdf = (x, y, z) => {
    const zz = z + Math.max(0, 0.86 - y) * 0.34, an = Math.atan2(zz, x), low = Math.max(0, 1.1 - y);
    const sh = y > 0.98 ? 0.055 + 0.1 * Math.sqrt(Math.max(0, 1 - ((y - 0.98) / 0.2) ** 2)) : 0.13 - 0.04 * Math.sin(Math.min(1, (0.98 - y) * 2.6) * Math.PI * 0.5) + 0.09 * low * low;
    const r = sh + low * 0.05 * (Math.sin(an * 7 + y * 4) + 0.7 * Math.sin(an * 13 - y * 7)), hem = 0.12 + 0.17 * Math.sin(an * 5 + 1) + 0.1 * Math.sin(an * 13), hole = 0.34 - noise(x * 9, y * 5, zz * 9) - Math.max(0, y - 0.85) * 3;
    return Math.max(Math.abs(Math.hypot(x, zz * 1.2) - r) - 0.0095, y - 1.16, hem - y, hole > 0 ? -hole * 0.04 : -hole * 0.04) * 0.55;
  };
  const c: V3 = [0, 1.2, 0.035];
  const parts: Part[] = [
    ...[0, 1, 2, 3].map((i): Part => { const y0 = 0.88 - i * 0.18, y1 = i === 3 ? -0.3 : y0 - 0.18; return { d: (x, y, z) => Math.max(shroud(x, y, z), y - y0, y1 - y), bone: i + 2, skin: CLOTH, k: 0.004 }; }),
    { d: (x, y, z) => Math.max(shroud(x, y, z), 0.88 - y), bone: 0, skin: CLOTH, k: 0.004 },
    // la cara empuja la tela desde dentro
    ...head(c, 1.2, 1, CLOTH, { gape: 1.35, tilt: -0.1, eyes: 'luz' }),
    { d: chain([[0, 1.28, -0.03], [0.02, 1.2, -0.13], [0.0, 1.02, -0.17]], [0.07, 0.05, 0.03], 0.05), bone: 1, skin: CLOTH, k: 0.05 },
    // brazos de hueso, demasiado largos, tendidos hacia ti
    ...[1, -1].flatMap((s): Part[] => {
      const a: V3 = [0.105 * s, 1.03, 0.02], b: V3 = [0.2 * s, 0.87, 0.14], h: V3 = [0.17 * s, 0.86 + 0.05 * s, 0.36];
      return [{ d: chain([a, b, h], [0.03, 0.017, 0.011]), bone: 0, skin: DROWNED, k: 0.02 }, { d: (x, y, z) => Math.max(Math.abs(limb(a, b, 0.034, 0.03)(x, y, z)) - 0.006, y - 1.1, 0.84 + 0.05 * Math.sin(x * 60) - y), bone: 0, skin: CLOTH, k: 0.012 },
        ...[0, 1, 2, 3].map((i): Part => { const q = (i - 1.5) * 0.02; return { d: chain([h, [h[0] + q, h[1] + 0.02 - Math.abs(q) * 0.3, h[2] + 0.075], [h[0] + q * 1.7 - 0.01 * s, h[1] - 0.045, h[2] + 0.14]], [0.009, 0.007, 0.0022]), bone: 0, skin: DROWNED, k: 0.006 }; })];
    }),
  ];
  return { name: 'velo', bones, parts, bounds: [[-0.46, -0.16, -0.62], [0.46, 1.38, 0.56]], cell: 0.0076, tris: 13500, relief: (x, y, z) => fbm(x * 13, y * 5, z * 13, 3) * 0.011 };
})();

/** Campana agrietada, hueca, con la boca hacia abajo y adelante. */
const bell = (c: V3, lean: number, s: number): Sdf => {
  const ca = Math.cos(lean), sa = Math.sin(lean);
  return (x, y, z) => {
    const px = (x - c[0]) / s, dy = (y - c[1]) / s, dz = (z - c[2]) / s, yy = dy * ca - dz * sa, zz = dy * sa + dz * ca, q = Math.hypot(px, zz), t = Math.min(1, Math.max(0, (0.13 - yy) / 0.46));
    const r = mix(0.115, 0.165, t) + 0.1 * Math.pow(t, 4), rib = Math.min(Math.abs(yy + 0.22), Math.abs(yy + 0.02), Math.abs(yy - 0.07)) < 0.01 ? 0.008 : 0;
    const wall = Math.max(Math.abs(q - r) - 0.015, yy - 0.13, -0.33 - yy), cap = Math.max(q - 0.12, Math.abs(yy - 0.12) - 0.022), an = Math.atan2(px, zz);
    const crack = Math.max(Math.abs(an - 0.5 - 0.14 * Math.sin(yy * 30)) * 0.17 - 0.011, yy + 0.02), bite = 0.075 - Math.hypot(px + 0.17, yy + 0.33, zz - 0.17);
    return Math.max(Math.min(wall - rib, cap), -crack, bite) * 0.75 * s;
  };
};
/** Doblador: el campanero encadenado a su campana. Le creció encima hasta taparle la cara. */
const doblador: Sculpt = (() => {
  const p: Pose = {
    hip: [0, 0.72, -0.06], chest: [0, 1.16, 0.02], neck: [0, 1.4, 0.18], w: 1.75, finger: 1.15, flesh: skin(0x4a4642, 0, 0.32, { vary: 0.8 }),
    armL: [[0.25, 1.31, 0.02], [0.4, 0.86, -0.02], [0.38, 0.45, 0.2]], armR: [[-0.25, 1.31, 0.02], [-0.4, 0.88, 0.02], [-0.36, 0.5, 0.26]],
    legL: [[0.1, 0.68, -0.05], [0.16, 0.38, 0.05], [0.15, 0.055, -0.05]], legR: [[-0.1, 0.68, -0.05], [-0.15, 0.38, 0.08], [-0.17, 0.055, 0.0]],
  };
  const HUMAN2 = { ...HUMAN, armL: 4, foreL: 5, armR: 6, foreR: 7, legL: 8, legR: 9 };
  const bones: Bone[] = [
    { name: 'root', parent: -1, pos: p.hip }, { name: 'spine', parent: 0, pos: [0, 0.88, -0.03] }, { name: 'bell', parent: 1, pos: [0, 1.44, 0.22] }, { name: 'clapper', parent: 2, pos: [0, 1.46, 0.3] },
    { name: 'armL', parent: 1, pos: p.armL[0] }, { name: 'foreL', parent: 4, pos: p.armL[1] }, { name: 'armR', parent: 1, pos: p.armR[0] }, { name: 'foreR', parent: 6, pos: p.armR[1] }, { name: 'legL', parent: 0, pos: p.legL[0] }, { name: 'legR', parent: 0, pos: p.legR[0] },
  ];
  const VERDIN = skin(0x3a4a43, 3, 0.55, { metal: 0.45, vary: 1.1 }), CASSOCK = skin(0x121113, 1, 0.7, { vary: 0.7 });
  const parts: Part[] = [
    ...gaunt(p, HUMAN2),
    { d: ellipsoid([0, 1.33, -0.09], [0.2, 0.13, 0.15]), bone: 1, skin: p.flesh!, k: 0.09 },
    { d: bell([0, 1.63, 0.27], 0.5, 1.12), bone: 2, skin: VERDIN, k: 0.012 }, { d: torus([0, 1.81, 0.17], 0.045, 0.015, 'x'), bone: 2, skin: IRON, k: 0.008 },
    // la cara cuelga dentro de la campana y hace de badajo
    ...head([0, 1.31, 0.42], 1.15, 3, p.flesh!, { gape: 1.2, tilt: 0.35 }), { d: chain([[0, 1.5, 0.28], [0, 1.4, 0.36]], [0.03, 0.026]), bone: 3, skin: p.flesh!, k: 0.02 },
    { d: rag([[0.24, 0.27], [0.5, 0.215], [0.8, 0.165], [1.02, 0.185]], { n: 8, amp: 0.045, hem: 0.2, holes: 0.42, seed: 3, open: 0.2, squash: 1.15 }), bone: 0, skin: CASSOCK, k: 0.008 },
    { d: rag([[1.02, 0.22], [1.2, 0.235], [1.38, 0.17]], { n: 6, amp: 0.03, hem: 0.16, holes: 0.2, seed: 8, open: 0.5, squash: 1.1 }), bone: 1, skin: CASSOCK, k: 0.008 },
    ...bloom([0.04, 1.4, -0.2], [0.1, 0.75, -0.7], 8, 0.32, 0.04, 1, 1), ...bloom([-0.16, 1.36, -0.12], [-0.45, 0.8, -0.45], 5, 0.24, 0.032, 1, 6),
  ];
  // cadena de la muñeca a la campana, y grillete
  for (let i = 0; i < 12; i++) { const t = i / 11, c = lerp([-0.37, 0.56, 0.22], [-0.17, 1.42, 0.34], t); parts.push({ d: torus([c[0] - 0.09 * Math.sin(t * Math.PI), c[1] - 0.06 * Math.sin(t * Math.PI), c[2] + 0.07 * Math.sin(t * Math.PI)], 0.028, 0.0085, i % 2 ? 'x' : 'z'), bone: t < 0.5 ? 7 : 2, skin: IRON, k: 0.002 }); }
  parts.push({ d: torus([-0.365, 0.54, 0.235], 0.045, 0.014), bone: 7, skin: IRON, k: 0.003 }, { d: torus([0.385, 0.5, 0.17], 0.045, 0.014), bone: 5, skin: IRON, k: 0.003 });
  return { name: 'doblador', bones, parts, bounds: [[-0.62, -0.03, -0.62], [0.62, 1.95, 0.72]], cell: 0.0098, tris: 17000, relief: crust(11, 0.016) };
})();

// ---------- con nombre ----------
/** Ismael Vidal: miró tanto por el telescopio que ya no se lo puede quitar. Ahora solo apunta al suelo. */
const vidal: Sculpt = (() => {
  const p: Pose = {
    hip: [0, 0.68, -0.03], chest: [0, 1.0, 0.0], neck: [0.0, 1.2, 0.08], w: 1.08, finger: 2, flesh: skin(0x74756b, 0, 0.32, { vary: 0.7 }), legs: skin(0x1b1a1a, 1, 0.6, { vary: 0.6 }),
    armL: [[0.15, 1.1, 0.01], [0.25, 0.83, -0.02], [0.21, 0.58, 0.14]], armR: [[-0.15, 1.1, 0.01], [-0.23, 0.86, 0.12], [-0.09, 0.98, 0.32]],
    legL: [[0.06, 0.66, -0.02], [0.08, 0.35, 0.02], [0.08, 0.04, -0.04]], legR: [[-0.06, 0.66, -0.02], [-0.07, 0.35, 0.05], [-0.09, 0.04, 0.0]],
  };
  const COAT = skin(0x1d2126, 1, 0.65, { vary: 0.7 }), PAPER = skin(0x9b917a, 1, 0.8, { vary: 0.5 }), at: V3 = [0, 1.3, 0.13], eye: V3 = [-0.022, 1.31, 0.18];
  const dir: V3 = [-0.1, -0.52, 0.85], tube = (k: number): V3 => add(eye, dir, k);
  const parts: Part[] = [
    ...gaunt(p, HUMAN), ...head(at, 1.12, 2, p.flesh!, { gape: 0.55, tilt: 0.3 }), ...hair(add(at, [0, -0.005, -0.01]), 1.05, 2, 9, 0.13, 0, skin(0x5a574f, 1, 0.5)),
    // el telescopio le entra por el ojo
    { d: chain([tube(-0.03), tube(0.14)], [0.026, 0.026]), bone: 2, skin: BRONZE, k: 0.006 }, { d: chain([tube(0.14), tube(0.32)], [0.034, 0.034]), bone: 2, skin: BRONZE, k: 0.003 }, { d: chain([tube(0.32), tube(0.44)], [0.043, 0.049]), bone: 2, skin: BRONZE, k: 0.003 },
    ...[0.14, 0.32, 0.44].map((k, i): Part => ({ d: sphere(tube(k), 0.041 + i * 0.008), bone: 2, skin: BRONZE, k: 0.002 })), { d: sphere(tube(0.475), 0.036), bone: 2, skin: skin(0xffc070, -1, 0.1, { glow: 0.6, vary: 0 }), k: 0.001 },
    ...bloom([-0.03, 1.33, 0.17], [-0.3, 0.6, 0.4], 6, 0.09, 0.013, 2, 2),
    { d: rag([[0.16, 0.22], [0.45, 0.165], [0.75, 0.108], [1.0, 0.138], [1.13, 0.1], [1.17, 0.045]], { n: 7, amp: 0.04, hem: 0.14, holes: 0.5, seed: 1, open: 0.13, squash: 1.2 }), bone: 0, skin: COAT, k: 0.005 },
    ...[1, -1].map((s): Part => ({ d: (x, y, z) => { const a = s > 0 ? p.armL : p.armR; return Math.max(Math.abs(chain([a[0], a[1], lerp(a[1], a[2], 0.55)], [0.06, 0.05, 0.05])(x, y, z)) - 0.008, 0.02 - Math.hypot(x - a[2][0], y - a[2][1], z - a[2][2])); }, bone: s > 0 ? 3 : 5, skin: COAT, k: 0.012 })),
    { d: torus([0, 1.16, 0.03], 0.062, 0.022), bone: 1, skin: COAT, k: 0.02 },
    // hojas de cálculo clavadas en la espalda con cristales
    ...[0, 1, 2, 3, 4, 5].map((i): Part => { const x = (i % 3 - 1) * 0.095, y = 1.05 - (i / 3 | 0) * 0.2 - 0.03 * noise(i, 1, 1), tw = 0.5 * noise(i, 3, 3); return { d: (a, b, c) => { const u = (a - x) * Math.cos(tw) + (b - y) * Math.sin(tw), v = (b - y) * Math.cos(tw) - (a - x) * Math.sin(tw); return Math.max(Math.abs(c + 0.135 + 0.05 * Math.sin(v * 14 + i) + 0.25 * v) - 0.006, Math.abs(u) - 0.05, Math.abs(v) - 0.085) * 0.7; }, bone: 1, skin: PAPER, k: 0.002 }; }),
    ...bloom([0.06, 1.0, -0.1], [0.3, 0.4, -0.8], 5, 0.2, 0.022, 1, 7),
  ];
  return { name: 'vidal', bones: bonesOf(p, p.neck), parts, bounds: [[-0.4, -0.03, -0.42], [0.42, 1.52, 0.68]], cell: 0.0078, tris: 16000, relief: crust(16, 0.009) };
})();

/** Ulloa, el capataz: carga la viga de la galería once. Los que dejó adentro le salen por la espalda. */
const ulloa: Sculpt = (() => {
  const p: Pose = {
    hip: [0, 0.66, -0.05], chest: [0, 1.04, 0.02], neck: [0, 1.22, 0.16], w: 1.85, finger: 0.7, flesh: skin(0x57504a, 0, 0.38, { vary: 0.8 }),
    armL: [[0.26, 1.18, 0.0], [0.5, 1.02, 0.02], [0.52, 1.32, 0.1]], armR: [[-0.26, 1.18, 0.0], [-0.5, 1.0, 0.02], [-0.54, 1.3, 0.1]],
    legL: [[0.11, 0.62, -0.04], [0.18, 0.36, 0.09], [0.18, 0.055, -0.03]], legR: [[-0.11, 0.62, -0.04], [-0.17, 0.36, 0.12], [-0.2, 0.055, 0.04]],
  };
  const TIMBER = skin(0x2a1d14, 1, 0.8, { vary: 0.9 }), WAIST = skin(0x231f1c, 1, 0.75, { vary: 0.8 }), CREW = skin(0xa59d90, 2, 0.42, { vary: 0.5 }), at: V3 = [0, 1.25, 0.27];
  const parts: Part[] = [
    ...gaunt(p, HUMAN), ...head(at, 1.25, 2, p.flesh!, { gape: 0.35, tilt: 0.55, eyes: 'sal' }),
    // casco de minero con la única lámpara que sigue encendida
    { d: (x, y, z) => ellipsoid([0, 1.315, 0.25], [0.088, 0.06, 0.1])(x, y + (z - 0.25) * 0.45, z), bone: 2, skin: LEATHER, k: 0.004 }, { d: limb([0, 1.31, 0.33], [0, 1.3, 0.37], 0.024, 0.03), bone: 2, skin: BRONZE, k: 0.003 }, { d: sphere([0, 1.297, 0.384], 0.02), bone: 2, skin: FLAME, k: 0.001 },
    { d: (x, y, z) => { const s = 0.022 * noise(x * 4, y * 22, z * 22); return box([0, 1.36, 0.02], [0.86, 0.075, 0.082], 0.014)(x, y + x * 0.05, z) - s * 0.5; }, bone: 1, skin: TIMBER, k: 0.006 },
    ...[-0.62, -0.05, 0.6].map((x): Part => ({ d: (a, b, c) => Math.max(Math.abs(Math.max(Math.abs(b - 1.36 + a * 0.05) - 0.088, Math.abs(c - 0.02) - 0.095)) - 0.008, Math.abs(a - x) - 0.02), bone: 1, skin: IRON, k: 0.002 })),
    { d: rag([[0.22, 0.27], [0.45, 0.22], [0.78, 0.155]], { n: 7, amp: 0.04, hem: 0.16, holes: 0.4, seed: 4, squash: 1.15 }), bone: 0, skin: WAIST, k: 0.008 }, { d: torus([0, 0.76, -0.04], 0.15, 0.024), bone: 0, skin: LEATHER, k: 0.008 },
    // la cuadrilla: brazos de sal que empujan desde su espalda
    ...[[-0.18, 1.12, 0.1, -0.35, 1.62], [0.03, 1.16, 0.25, 0.02, 1.78], [0.2, 1.08, 0.12, 0.38, 1.58], [-0.08, 0.98, 0.35, -0.24, 1.36], [0.12, 0.92, 0.3, 0.3, 1.2]].flatMap(([x, y, back, hx, hy], i): Part[] => {
      const a: V3 = [x!, y!, -0.12], b: V3 = [(x! + hx!) / 2 + 0.05, (y! + hy!) / 2 - 0.08, -0.2 - back! * 0.6], h: V3 = [hx!, hy!, -0.12 - back! * 0.35];
      return [{ d: chain([a, b, h], [0.044, 0.03, 0.02], 0.02), bone: 1, skin: CREW, k: 0.03 }, ...[0, 1, 2, 3].map((f): Part => { const q = (f - 1.5) * 0.017; return { d: chain([h, [h[0] + q, h[1] + 0.045, h[2] + 0.012], [h[0] + q * 1.9, h[1] + 0.085, h[2] + 0.04 + 0.01 * (i % 2)]], [0.013, 0.009, 0.004]), bone: 1, skin: CREW, k: 0.008 }; })];
    }),
    ...bloom([0.3, 1.24, -0.05], [0.4, 0.8, -0.3], 5, 0.2, 0.034, 1, 3), ...bloom([-0.15, 0.36, 0.14], [-0.2, 0.2, 0.9], 4, 0.12, 0.024, 8, 5),
  ];
  // faroles apagados y cadenas que cuelgan de la viga
  for (const [x, n] of [[-0.74, 7], [0.73, 5]] as const) {
    for (let i = 0; i < n; i++) parts.push({ d: torus([x, 1.25 - x * 0.05 - i * 0.043, 0.02], 0.022, 0.0065, i % 2 ? 'x' : 'z'), bone: 1, skin: IRON, k: 0.002 });
    const y = 1.2 - x * 0.05 - n * 0.043; parts.push({ d: lathe([x, y, 0.02], [[-0.11, 0.042], [-0.09, 0.04], [-0.015, 0.036], [0.02, 0.012]]), bone: 1, skin: IRON, k: 0.002 }, { d: limb([x, y - 0.07, 0.02], [x, y - 0.03, 0.02], 0.041, 0.039), bone: 1, skin: skin(0x1a2422, -1, 0.1), k: 0.001 });
  }
  return { name: 'ulloa', bones: bonesOf(p, p.neck), parts, bounds: [[-0.92, -0.03, -0.5], [0.92, 1.95, 0.6]], cell: 0.0105, tris: 19000, relief: crust(11, 0.014) };
})();

/** Los de La Constanza: once náufragos atados a una misma soga, que todavía arrastran el ancla. */
const constanza: Sculpt = (() => {
  const bones: Bone[] = [{ name: 'root', parent: -1, pos: [0, 0.3, 0] }], parts: Part[] = [], WOOL = skin(0x191d22, 1, 0.55, { vary: 0.8 }), OIL = skin(0x4a4129, 1, 0.45, { vary: 0.8 }), ROPE = skin(0x5a4c36, 1, 0.85, { vary: 0.6 }), PALE = skin(0x6f766f, 0, 0.26, { vary: 0.8 });
  // la masa: espaldas y piernas anudadas
  for (let i = 0; i < 11; i++) { const a = i * 2.4, r = 0.13 + 0.3 * Math.sqrt(i / 11), x = Math.cos(a) * r * 1.15, z = Math.sin(a) * r * 0.8; parts.push({ d: chain([[x * 0.5, 0.36, z * 0.5], [x, 0.26 + 0.1 * noise(i, 2, 2), z], [x * 1.5, 0.045, z * 1.55]], [0.13, 0.085, 0.034]), bone: 0, skin: i % 3 ? WOOL : OIL, k: 0.035 }, { d: chain([[x * 1.5, 0.045, z * 1.55], [x * 1.72, 0.022, z * 1.8]], [0.026, 0.013]), bone: 0, skin: PALE, k: 0.012 }); }
  const T: { b: V3; c: V3; n: V3; h: number; gape: number; reach: V3; reach2: V3; tilt: number }[] = [
    { b: [0.02, 0.4, 0.02], c: [0.03, 0.86, 0.04], n: [0.05, 1.04, 0.1], h: 1.15, gape: 1.4, tilt: -0.45, reach: [0.3, 1.45, 0.12], reach2: [-0.24, 1.3, 0.2] },
    { b: [0.24, 0.36, 0.1], c: [0.42, 0.66, 0.18], n: [0.5, 0.8, 0.26], h: 1.05, gape: 1, tilt: 0.1, reach: [0.72, 0.62, 0.5], reach2: [0.3, 0.5, 0.56] },
    { b: [-0.24, 0.36, 0.08], c: [-0.4, 0.7, 0.12], n: [-0.5, 0.84, 0.19], h: 1.05, gape: 0.7, tilt: 0.35, reach: [-0.3, 0.5, 0.52], reach2: [-0.78, 0.86, 0.32] },
    { b: [0.02, 0.34, 0.22], c: [-0.03, 0.5, 0.42], n: [-0.04, 0.56, 0.56], h: 1.05, gape: 1.2, tilt: -0.3, reach: [0.17, 0.2, 0.74], reach2: [-0.2, 0.16, 0.72] },
    { b: [0.08, 0.38, -0.16], c: [0.2, 0.74, -0.27], n: [0.3, 0.88, -0.28], h: 1, gape: 0.8, tilt: 0.3, reach: [0.56, 0.98, -0.3], reach2: [0.02, 1.06, -0.42] },
  ];
  T.forEach((t, i) => {
    const b = bones.length; bones.push({ name: `t${i}`, parent: 0, pos: t.b }); const cloth = i % 2 ? OIL : WOOL;
    parts.push({ d: chain([t.b, lerp(t.b, t.c, 0.5), t.c], [0.095, 0.075, 0.088]), bone: b, skin: cloth, k: 0.045 }, { d: chain([t.c, t.n], [0.05, 0.028]), bone: b, skin: PALE, k: 0.022 }, ...head(add(t.n, [t.n[0] > 0.1 ? 0.02 : t.n[0] < -0.1 ? -0.02 : 0, 0.055, 0.03]), t.h, b, PALE, { gape: t.gape, tilt: t.tilt, ...(i ? {} : { eyes: 'luz' as const }) }));
    for (const [h, e] of [[t.reach, 1], [t.reach2, -1]] as const) {
      const sh = add(t.c, [0.085 * e, 0.045, 0.01]), el = add(lerp(sh, h, 0.5), [0.06 * e, -0.05, 0]), l = Math.hypot(h[0] - el[0], h[1] - el[1], h[2] - el[2]), d: V3 = [(h[0] - el[0]) / l, (h[1] - el[1]) / l, (h[2] - el[2]) / l];
      parts.push({ d: chain([sh, el], [0.04, 0.033]), bone: b, skin: cloth, k: 0.03 }, { d: chain([el, h], [0.021, 0.014]), bone: b, skin: PALE, k: 0.012 });
      for (let f = 0; f < 4; f++) { const q = (f - 1.5) * 0.015; parts.push({ d: chain([h, add(add(h, d, 0.05), [q, 0, q]), add(add(h, d, 0.095), [q * 1.6, -0.02, q * 1.6 + 0.012])], [0.012, 0.0085, 0.003]), bone: b, skin: PALE, k: 0.006 }); }
    }
  });
  // la soga y un salvavidas
  for (const [y, r, tl] of [[0.44, 0.3, 0.1], [0.37, 0.39, -0.14], [0.52, 0.22, 0.24]] as const) parts.push({ d: (x, yy, z) => Math.abs(torus([0, y, 0.02], r, 0.02)(x, yy + x * tl, z * 1.25)) - 0.004 + 0.004 * Math.sin(Math.atan2(z, x) * 40), bone: 0, skin: ROPE, k: 0.004 });
  parts.push({ d: (x, y, z) => torus([0.05, 0.9, 0.08], 0.15, 0.036)(x, y - (z - 0.08) * 0.5, z), bone: 1, skin: skin(0x9a9384, 1, 0.6, { vary: 0.7 }), k: 0.003 }, { d: (x, y, z) => Math.max(torus([0.05, 0.9, 0.08], 0.15, 0.0385)(x, y - (z - 0.08) * 0.5, z), Math.abs(Math.sin(Math.atan2(z - 0.08, x - 0.05) * 2)) - 0.42), bone: 1, skin: skin(0x5f1f19, 1, 0.6, { vary: 0.6 }), k: 0.001 });
  // el ancla, detrás
  const an = bones.length; bones.push({ name: 'anchor', parent: 0, pos: [-0.2, 0.3, -0.3] });
  parts.push({ d: chain([[-0.2, 0.42, -0.28], [-0.34, 0.3, -0.5], [-0.44, 0.1, -0.66]], [0.018, 0.018, 0.018]), bone: an, skin: ROPE, k: 0.006 }, { d: limb([-0.42, 0.12, -0.62], [-0.72, 0.06, -0.92], 0.024, 0.03), bone: an, skin: IRON, k: 0.01 }, { d: chain([[-0.88, 0.2, -0.66], [-0.82, 0.05, -0.86], [-0.72, 0.03, -0.93], [-0.62, 0.05, -1.0], [-0.46, 0.2, -1.04]], [0.012, 0.027, 0.032, 0.027, 0.012], 0.02), bone: an, skin: IRON, k: 0.012 }, { d: limb([-0.42, 0.24, -0.76], [-0.6, 0.02, -0.58], 0.018, 0.018), bone: an, skin: IRON, k: 0.008 });
  parts.push(...bloom([-0.1, 0.5, -0.2], [-0.3, 0.7, -0.6], 7, 0.24, 0.032, 0, 2), ...bloom([0.35, 0.3, 0.2], [0.8, 0.5, 0.3], 4, 0.14, 0.022, 0, 6));
  return { name: 'constanza', bones, parts, bounds: [[-0.98, -0.03, -1.1], [0.9, 1.66, 0.9]], cell: 0.0118, tris: 21000, relief: (x, y, z) => fbm(x * 18, y * 18, z * 18, 3) * 0.013 };
})();

/** La falsa Amalia: un señuelo. El vestido no tiene pies, y de la nuca le sale el tallo que la mueve. */
const amalia: Sculpt = (() => {
  const p = { c: [0, 1.06, 0.0] as V3, n: [0, 1.22, 0.03] as V3 }, LACE = skin(0x8d8b80, 2, 0.5, { vary: 0.9 }), WAX = skin(0x8f9086, 0, 0.24, { vary: 0.4 }), STALK = skin(0x241c24, 0, 0.22, { vary: 0.7 }), at: V3 = [0.012, 1.3, 0.055];
  const bones: Bone[] = [
    { name: 'root', parent: -1, pos: [0, 0.3, 0] }, { name: 'spine', parent: 0, pos: [0, 0.82, 0] }, { name: 'head', parent: 1, pos: p.n },
    { name: 'armL', parent: 1, pos: [0.115, 1.13, 0] }, { name: 'foreL', parent: 3, pos: [0.2, 0.86, 0.03] }, { name: 'armR', parent: 1, pos: [-0.115, 1.13, 0] }, { name: 'foreR', parent: 5, pos: [-0.17, 0.9, 0.12] }, { name: 'stalk', parent: 1, pos: [0, 1.2, -0.12] },
  ];
  const parts: Part[] = [
    { d: chain([[0, 1.1, 0], [0, 0.92, 0], [0, 0.8, 0]], [0.078, 0.058, 0.064]), bone: 1, skin: LACE, k: 0.03 }, { d: chain([[0, 1.14, 0.0], p.n, at], [0.036, 0.024, 0.024]), bone: 2, skin: WAX, k: 0.014 },
    { d: rag([[0.0, 0.4], [0.18, 0.27], [0.5, 0.165], [0.8, 0.072], [0.85, 0.066]], { n: 9, amp: 0.05, hem: 0.03, holes: 0.62, seed: 2, squash: 1.05 }), bone: 0, skin: LACE, k: 0.012 },
    { d: lathe([0, 0, 0], [[1.1, 0.088], [1.17, 0.05], [1.225, 0.036]]), bone: 1, skin: LACE, k: 0.01 },
    ...head(at, 1.02, 2, WAX, { gape: 1.7, tilt: 0.05 }), ...hair(at, 1.06, 2, 20, 0.36, 0.0), ...hair(at, 1.06, 2, 9, 0.5, 0.55).slice(1),
    ...[1, -1].flatMap((s): Part[] => {
      const a: V3 = [0.115 * s, 1.13, 0], b: V3 = s > 0 ? [0.2, 0.86, 0.03] : [-0.17, 0.9, 0.12], h: V3 = s > 0 ? [0.21, 0.58, 0.12] : [-0.1, 0.96, 0.4], [u, f] = s > 0 ? [3, 4] : [5, 6], up = s < 0;
      return [{ d: chain([a, lerp(a, b, 0.4), b], [0.034, 0.044, 0.026]), bone: u!, skin: LACE, k: 0.02 }, { d: chain([b, h], [0.02, 0.0115]), bone: f!, skin: WAX, k: 0.01 },
        ...[0, 1, 2, 3].map((i): Part => { const q = (i - 1.5) * 0.013; return { d: chain(up ? [h, [h[0] + q, h[1] + 0.012, h[2] + 0.07], [h[0] + q * 1.6, h[1] - 0.02, h[2] + 0.15]] : [h, [h[0] + q * 0.4, h[1] - 0.075, h[2] + q + 0.012], [h[0] + q * 0.4, h[1] - 0.16, h[2] + q * 1.6]], [0.0095, 0.0072, 0.002]), bone: f!, skin: WAX, k: 0.005 }; })];
    }),
    // el tallo que la sostiene
    { d: chain([[0, 1.28, -0.02], [0.02, 1.42, -0.16], [0.05, 1.36, -0.38], [0.03, 0.95, -0.52], [-0.04, 0.45, -0.5], [-0.02, -0.04, -0.56]], [0.028, 0.036, 0.046, 0.058, 0.075, 0.11], 0.04), bone: 7, skin: STALK, k: 0.03 },
    ...Array.from({ length: 9 }, (_, i): Part => { const t = i / 8, c: V3 = [0.03 * Math.sin(t * 5), mix(1.38, 0.2, t), -0.36 - 0.14 * Math.sin(t * 2)]; return { d: torus(c, 0.036 + 0.036 * t, 0.012), bone: 7, skin: STALK, k: 0.02 }; }),
    ...[0, 1, 2].map((i): Part => ({ d: sphere([0.05 - i * 0.03, 1.2 - i * 0.24, -0.4 - i * 0.03], 0.015), bone: 7, skin: INNER, k: 0.006 })),
    // un lazo rojo, lo único que recordó bien
    { d: chain([[-0.05, 1.385, 0.0], [0, 1.372, -0.005], [0.05, 1.392, 0.0]], [0.021, 0.009, 0.021], 0.006), bone: 2, skin: skin(0x7a1d17, 1, 0.6, { vary: 0.4 }), k: 0.003 },
    ...Array.from({ length: 12 }, (_, i): Part => { const a = i * 0.524; return { d: crystal([Math.cos(a) * 0.35, -0.02, Math.sin(a) * 0.32], [Math.cos(a) * (0.44 + 0.06 * noise(i, 1, 1)), 0.1 + 0.11 * Math.abs(noise(i, 4, 4)), Math.sin(a) * 0.42], 0.03, i), bone: 0, skin: SALT, k: 0.01 }; }),
  ];
  return { name: 'amalia', bones, parts, bounds: [[-0.54, -0.04, -0.74], [0.54, 1.52, 0.64]], cell: 0.0084, tris: 16500, relief: (x, y, z) => fbm(x * 20, y * 9, z * 20, 3) * 0.008 };
})();

// ---------- decorado ----------
/** Los que bajaron: de pie, descalzos, mirando al Salar. Una sola pieza, sin esqueleto. */
const statue = (name: string, dress: boolean): Sculpt => {
  const S = skin(0xb9b2a5, 2, 0.45, { vary: 0.5 }), at: V3 = [0, 0.97, 0.03];
  const p: Pose = { hip: [0, 0.52, 0], chest: [0, 0.76, 0], neck: [0, 0.89, 0.01], w: 1.05, flesh: S, tip: S, armL: [[0.12, 0.83, 0], [0.155, 0.62, 0.0], [0.15, 0.42, 0.04]], armR: [[-0.12, 0.83, 0], [-0.155, 0.62, 0.0], [-0.15, 0.42, 0.04]], legL: [[0.055, 0.5, 0], [0.06, 0.27, 0.01], [0.06, 0.04, -0.01]], legR: [[-0.055, 0.5, 0], [-0.06, 0.27, 0.01], [-0.06, 0.04, -0.01]] };
  const Z = { root: 0, spine: 0, armL: 0, foreL: 0, armR: 0, foreR: 0, legL: 0, legR: 0 };
  const parts: Part[] = [
    ...gaunt(p, Z), ...head(at, 1.05, 0, S, { gape: 0.9, tilt: -0.3 }).map((q) => (q.skin === SALT ? { ...q, skin: S } : q)),
    { d: rag(dress ? [[0.03, 0.2], [0.3, 0.16], [0.56, 0.1], [0.8, 0.115], [0.86, 0.06]] : [[0.26, 0.15], [0.5, 0.115], [0.78, 0.13], [0.86, 0.06]], { n: 6, amp: 0.025, hem: 0.06, holes: 0.8, seed: dress ? 3 : 1, squash: 1.2 }), bone: 0, skin: S, k: 0.01 },
    ...(dress ? hair(at, 1.02, 0, 8, 0.2, 0, S) : [{ d: ellipsoid([0, 1.0, 0.0], [0.062, 0.05, 0.07] as V3), bone: 0, skin: S, k: 0.01 } as Part]),
    ...bloom([0.02, 0.04, 0.02], [0.1, 0.8, 0.1], 9, 0.2, 0.034, 0, dress ? 3 : 8), ...bloom([dress ? -0.1 : 0.1, 0.84, -0.04], [dress ? -0.4 : 0.4, 0.8, -0.3], 5, 0.16, 0.022, 0, 2),
  ];
  return { name, bones: [{ name: 'root', parent: -1, pos: [0, 0, 0] }], parts, bounds: [[-0.32, -0.05, -0.3], [0.32, 1.22, 0.32]], cell: 0.0105, tris: 3600, relief: crust(15, 0.016) };
};

export const CREATURE_SCULPTS: Sculpt[] = [salobre, zancuda, velo, doblador, vidal, ulloa, constanza, amalia, statue('estatua1', false), statue('estatua2', true)];
