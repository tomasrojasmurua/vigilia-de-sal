import type { LocationDef, LocId } from '../core/types.ts';

export const LOCATIONS: Record<LocId, LocationDef> = {
  faro: {
    id: 'faro', name: 'Faro Ánimas', links: ['lecho', 'muelle'], diff: 1, ecos: 1,
    special: { label: 'Barrer con el haz', sweep: true, effects: [] },
  },
  lecho: { id: 'lecho', name: 'Lecho del mar', links: ['faro', 'muelle'], diff: 1, ecos: 3 },
  muelle: {
    id: 'muelle', name: 'Muelle seco', links: ['faro', 'lecho', 'pulperia', 'capilla'], diff: 1, ecos: 2,
    special: { label: 'Tocar la sirena', effects: [{ k: 'noise', n: 4 }] },
  },
  pulperia: {
    id: 'pulperia', name: 'Pulpería', links: ['muelle', 'capilla', 'estacion'], diff: 1, ecos: 1,
    special: { label: 'Canjear', cost: 1, effects: [{ k: 'card' }] },
  },
  capilla: {
    id: 'capilla', name: 'Capilla de sal', links: ['muelle', 'pulperia', 'observatorio', 'salar'], diff: 2, ecos: 1,
    special: { label: 'Guardar silencio', effects: [{ k: 'luc', n: 2 }] },
  },
  estacion: {
    id: 'estacion', name: 'Estación', links: ['pulperia', 'salar', 'socavon'], diff: 1, ecos: 2,
    special: { label: 'Botiquín', effects: [{ k: 'hp', n: 2 }] },
  },
  observatorio: {
    id: 'observatorio', name: 'Observatorio', links: ['capilla', 'salar'], diff: 2, ecos: 2,
    special: { label: 'Medir la marea', cost: 2, effects: [{ k: 'tide', n: -1 }] },
  },
  socavon: {
    id: 'socavon', name: 'Socavón', links: ['estacion', 'salar'], diff: 2, ecos: 2,
    special: { label: 'Buscar cargas', cost: 1, effects: [{ k: 'card', id: 'dinamita' }] },
  },
  salar: { id: 'salar', name: 'El Salar', links: ['capilla', 'observatorio', 'estacion', 'socavon'], diff: 2, ecos: 1 },
};
export const LOC_IDS = Object.keys(LOCATIONS) as LocId[];
