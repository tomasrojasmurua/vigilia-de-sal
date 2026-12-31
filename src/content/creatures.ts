import type { CreatureDef, CreatureId } from '../core/types.ts';

export const CREATURES: Record<CreatureId, CreatureDef> = {
  salobre: { id: 'salobre', name: 'Salobre', hp: 2, speed: 1, hitHp: 1, hitLuc: 0, fight: 2, evade: 2, hint: 'Lento. Va hacia el ruido.' },
  zancuda: { id: 'zancuda', name: 'Zancuda', hp: 2, speed: 2, hitHp: 1, hitLuc: 1, fight: 3, evade: 3, alert: true, hint: 'Cruza dos lugares por noche. Golpea si no logras zafarte.' },
  velo: { id: 'velo', name: 'Velo', hp: 1, speed: 1, hitHp: 0, hitLuc: 1, hunts: true, fight: 2, evade: 3, hint: 'No oye: te sigue siempre.' },
  doblador: { id: 'doblador', name: 'Doblador', hp: 4, speed: 1, hitHp: 2, hitLuc: 1, tolls: 1, fight: 3, evade: 2, fierce: true, xp: 1, hint: 'Su campana atrae a los demás. Devuelve el golpe si fallas.' },
};
