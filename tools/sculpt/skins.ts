import type { Skin } from './mesher.ts';
import type { V3 } from './sdf.ts';

/** Superficies compartidas por las esculturas. */
export const skin = (hex: number, layer: Skin['layer'], rough: number, more: Partial<Skin> = {}): Skin => ({
  // Color en espacio lineal.
  color: [16, 8, 0].map((s) => Math.pow(((hex >> s) & 255) / 255, 2.2)) as V3, layer, rough, ...more,
});
export const mirror = (v: V3): V3 => [-v[0], v[1], v[2]];

export const SALT = skin(0xcfc8bb, 2, 0.34, { vary: 0.35 });
export const BRONZE = skin(0x8a6a34, 3, 0.42, { metal: 0.85, vary: 0.5 });
export const IRON = skin(0x3c3937, 3, 0.55, { metal: 0.75, vary: 0.5 });
export const LEATHER = skin(0x3d2618, 1, 0.55);
export const FLAME = skin(0xffb45a, 0, 0.4, { glow: 1, vary: 0 });
/** Carne de ahogado, morada, por dentro y vacía. */
export const DROWNED = skin(0x646b62, 0, 0.3, { vary: 0.8 });
export const BRUISE = skin(0x2b2128, 0, 0.26, { vary: 0.6 });
export const VOID = skin(0x050607, -1, 0.95, { vary: 0 });
export const INNER = skin(0x6fd8bd, 0, 0.3, { glow: 0.42, vary: 0.3 });
