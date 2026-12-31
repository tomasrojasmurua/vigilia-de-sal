import type { HeroDef, HeroId } from '../core/types.ts';

export const HEROES: Record<HeroId, HeroDef> = {
  ines: {
    id: 'ines', name: 'Inés Quiroga', role: 'Farera', hp: 7, luc: 8,
    attrs: { vigor: 3, ingenio: 3, temple: 3 }, item: 'farol',
    power: '+1 dado al encender luces y al tañer.',
    line: 'Treinta años cuidando una luz. Esta noche no la apaga nadie.',
  },
  mateo: {
    id: 'mateo', name: 'Mateo Huanca', role: 'Calichero', hp: 9, luc: 6,
    attrs: { vigor: 4, ingenio: 2, temple: 2 }, item: 'dinamita',
    power: 'Sus golpes certeros hacen 1 daño más.',
    line: 'Conoce el salar por dentro. Sabe cuándo la tierra miente.',
  },
  elvira: {
    id: 'elvira', name: 'Elvira Stroem', role: 'Acústica', hp: 7, luc: 9,
    attrs: { vigor: 2, ingenio: 4, temple: 3 }, item: 'caja',
    power: 'Su primera insistencia de cada ronda es gratis.',
    line: 'Vino a medir un silencio. El silencio también la midió.',
  },
  bautista: {
    id: 'bautista', name: 'Bautista Leal', role: 'Campanero sordo', hp: 8, luc: 7,
    attrs: { vigor: 3, ingenio: 3, temple: 3 }, item: 'barreta',
    power: 'Los ojos en sus dados no hacen ruido.',
    line: 'Lo que llama desde abajo no puede llamarlo.',
  },
};
export const HERO_IDS = Object.keys(HEROES) as HeroId[];
