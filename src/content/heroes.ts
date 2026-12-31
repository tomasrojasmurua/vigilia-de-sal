import type { HeroDef, HeroId } from '../core/types.ts';

export const HEROES: Record<HeroId, HeroDef> = {
  ines: {
    id: 'ines', name: 'Inés Quiroga', role: 'Farera', hp: 8, luc: 8,
    attrs: { vigor: 3, ingenio: 3, temple: 4 },
    power: '+1 al encender luces y al tañer.', anchor: { text: 'recuperas 1 de lucidez', effects: [{ k: 'luc', n: 1 }] },
    line: 'Cuidó el faro treinta años. Alguien se lo apagó, y quiere saber quién.',
  },
  mateo: {
    id: 'mateo', name: 'Mateo Huanca', role: 'Calichero', hp: 9, luc: 9,
    attrs: { vigor: 5, ingenio: 2, temple: 3 },
    power: 'Sus golpes certeros hacen 1 daño más.', anchor: { text: 'consigues 2 fichas', effects: [{ k: 'coins', n: 2 }] },
    line: 'Perdió a su cuadrilla en la mina. Desde que el mar se fue, los oye llamarlo.',
  },
  elvira: {
    id: 'elvira', name: 'Elvira Stroem', role: 'Acústica', hp: 8, luc: 9,
    attrs: { vigor: 2, ingenio: 5, temple: 3 },
    power: 'Su primera insistencia de cada ronda es gratis.', anchor: { text: 'robas 1 carta', effects: [{ k: 'draw', n: 1 }] },
    line: 'Vino a grabar el silencio del desierto. En la grabación, algo respira.',
  },
  bautista: {
    id: 'bautista', name: 'Bautista Leal', role: 'Campanero sordo', hp: 8, luc: 7,
    attrs: { vigor: 3, ingenio: 3, temple: 4 },
    power: 'La piedra del Ojo no le resta ni hace ruido.', anchor: { text: 'borras todo el ruido', effects: [{ k: 'hush' }] },
    line: 'La voz que se lleva a los demás no puede llevárselo: no la oye.',
  },
};
export const HERO_IDS = Object.keys(HEROES) as HeroId[];
