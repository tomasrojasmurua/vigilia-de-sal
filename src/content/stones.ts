import type { Difficulty, StoneId } from '../core/types.ts';

/** Piedras de la bolsa. `mod` se suma a tu valor; las que llevan signo hacen algo más (ver `stoneMod` en el motor). */
export const STONES: Record<StoneId, { mod: number; mark: string; name: string; text: string }> = {
  mas: { mod: 1, mark: '+1', name: 'Más uno', text: '' },
  cero: { mod: 0, mark: '0', name: 'Cero', text: '' },
  m1: { mod: -1, mark: '−1', name: 'Menos uno', text: '' },
  m2: { mod: -2, mark: '−2', name: 'Menos dos', text: '' },
  m3: { mod: -3, mark: '−3', name: 'Menos tres', text: '' },
  m4: { mod: -4, mark: '−4', name: 'Menos cuatro', text: '' },
  ojo: { mod: -1, mark: 'ojo', name: 'Ojo', text: '−1, y haces 1 de ruido.' },
  campana: { mod: -1, mark: 'campana', name: 'Campana', text: '−1, y otro −1 por cada marca que cruzó la marea. Si fallas, pierdes 1 de lucidez.' },
  ancla: { mod: 1, mark: 'ancla', name: 'Ancla', text: '+1, y te ayuda a tu manera.' },
  hondo: { mod: 0, mark: 'hondo', name: 'Hondo', text: 'Fallas, tengas lo que tengas.' },
};
export const STONE_IDS = Object.keys(STONES) as StoneId[];

/** Bolsa inicial. Cada luz encendida añade un +1; cada etapa de la marea echa una piedra mala. */
export const BAGS: Record<Difficulty, StoneId[]> = {
  calma: ['mas', 'mas', 'cero', 'cero', 'cero', 'm1', 'm1', 'm1', 'm2', 'm2', 'ojo', 'ojo', 'campana', 'ancla', 'hondo'],
  vigilia: ['mas', 'cero', 'cero', 'cero', 'm1', 'm1', 'm1', 'm2', 'm2', 'm3', 'ojo', 'ojo', 'campana', 'ancla', 'hondo'],
  naufragio: ['mas', 'cero', 'cero', 'm1', 'm1', 'm2', 'm2', 'm3', 'm4', 'ojo', 'ojo', 'campana', 'ancla', 'hondo'],
};
