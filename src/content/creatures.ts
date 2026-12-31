import type { CreatureDef, CreatureId } from '../core/types.ts';

export const CREATURES: Record<CreatureId, CreatureDef> = {
  salobre: { id: 'salobre', name: 'Salobre', hp: 2, speed: 1, hitHp: 1, hitLuc: 0, fight: 2, evade: 2, hint: 'Lento. Va hacia el ruido.' },
  zancuda: { id: 'zancuda', name: 'Zancuda', hp: 2, speed: 2, hitHp: 1, hitLuc: 1, fight: 3, evade: 3, alert: true, hint: 'Cruza dos lugares por noche. Golpea si no logras zafarte.' },
  velo: { id: 'velo', name: 'Velo', hp: 1, speed: 1, hitHp: 0, hitLuc: 1, hunts: true, fight: 2, evade: 3, hint: 'No oye: te sigue siempre.' },
  doblador: { id: 'doblador', name: 'Doblador', hp: 4, speed: 1, hitHp: 2, hitLuc: 1, tolls: 1, fight: 3, evade: 2, fierce: true, xp: 1, hint: 'Su campana atrae a los demás. Devuelve el golpe si fallas.' },
  vidal: { id: 'vidal', name: 'Ismael Vidal', title: 'El que miró demasiado', hp: 3, speed: 1, hitHp: 0, hitLuc: 2, hunts: true, fight: 3, evade: 2, xp: 1, named: true, steals: true, hint: 'Te sigue siempre. Si te golpea, te quita 1 pista.' },
  ulloa: { id: 'ulloa', name: 'Ulloa, el capataz', title: 'El que tapió la galería once', hp: 5, speed: 0, hitHp: 2, hitLuc: 0, fight: 3, evade: 2, fierce: true, xp: 1, named: true, hint: 'No se mueve. Devuelve el golpe si fallas al atacarlo.' },
  constanza: { id: 'constanza', name: 'Los de La Constanza', title: 'Once náufragos, una sola soga', hp: 5, speed: 1, hitHp: 2, hitLuc: 0, tolls: 1, fight: 2, evade: 3, cap: 2, xp: 1, named: true, hint: 'Su ancla hace ruido cada noche. Ningún golpe les quita más de 2.' },
  amalia: { id: 'amalia', name: 'La falsa Amalia', title: 'El señuelo del Oyente', hp: 3, speed: 1, hitHp: 0, hitLuc: 1, hunts: true, fight: 3, evade: 3, aura: 1, xp: 1, named: true, hint: 'Te sigue siempre. Mientras esté contigo, −1 en todas tus pruebas.' },
};
