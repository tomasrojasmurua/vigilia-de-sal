import type { LocId } from '../core/types.ts';

/** Centro de cada lugar en el plano (x, z). La altura la decide el terreno al hornear. */
export const LAYOUT: Record<LocId, [number, number]> = {
  faro: [-14.5, 3.2], lecho: [-9.5, 9.2], muelle: [-6.2, 3.6], pulperia: [0.6, 5.4], capilla: [-2.6, -1.8],
  estacion: [7.6, 4.0], observatorio: [-9.6, -5.6], socavon: [14, -0.8], salar: [4.6, -5.6],
};
export const LISTENER: [number, number] = [4.6, -13.5];
