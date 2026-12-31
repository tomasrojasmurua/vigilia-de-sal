import type { Attr, Effect, GameState, HeroId, LocId, NamedId } from '../core/types.ts';
import { SCENARIO } from './scenario.ts';

/**
 * Enemigos con nombre. Cada uno fue alguien (o finge serlo) y se puede resolver de dos maneras:
 * a golpes, o dándole lo que le falta. `kin` es quien tiene una cuenta pendiente con él.
 */
export interface Named {
  at: LocId; arrive: string; kin: HeroId;
  settle: { label: string; attr: Attr; diff: number; cost?: number; how: string; ready: (s: GameState) => boolean; missing: string };
  peace: { text: string; effects: Effect[]; fact: string; end: string };
  slain: { text: string; effects: Effect[]; fact: string };
}
/** Aciertos para resolverlo sin pelear, ventaja de quien lo conoce y experiencia por lograrlo. */
export const SETTLE = { need: 2, kin: 2, xp: 2 };

export const NAMED: Record<NamedId, Named> = {
  vidal: {
    at: 'salar', kin: 'elvira',
    arrive: 'Vuelve del Salar con el telescopio clavado en la cara. Contestó a su propia voz. Ahora te sigue, porque llevas las pistas que él juntó.',
    settle: { label: 'Leerle sus notas', attr: 'ingenio', diff: 4, how: 'Llévalo al Observatorio y léele sus notas.', ready: (s) => s.hero.loc === 'observatorio', missing: 'en el Observatorio' },
    peace: { text: 'Le lees su última página en voz alta: «Si oyes tu propia voz, no le respondas». Se queda quieto. Se saca el telescopio con cuidado, como quien se quita los lentes, y te lo entrega.', effects: [{ k: 'tide', n: -2 }, { k: 'draw', n: 1 }], fact: 'Vidal descansa en su Observatorio.', end: 'Entierran a Ismael Vidal junto a su Observatorio, con el telescopio apuntando por fin hacia arriba.' },
    slain: { text: 'Cae sin hacer ruido. En el abrigo lleva una carta para ti, sin terminar: «Cuando llegue, no me busque».', effects: [{ k: 'luc', n: -1 }], fact: 'Mataste lo que quedaba de Vidal.' },
  },
  ulloa: {
    at: 'socavon', kin: 'mateo',
    arrive: 'En la boca de la mina hay un hombre con una viga al hombro. Por la espalda le salen los brazos de los mineros que dejó encerrados. No deja pasar a nadie.',
    settle: { label: 'Hacerle oír a los suyos', attr: 'temple', diff: 4, cost: 1, how: 'Gasta 1 pista en cada intento para que oiga a su cuadrilla.', ready: (s) => s.hero.ecos > 0, missing: 'te falta 1 pista' },
    peace: { text: 'Le acercas el cristal al oído. Son los mineros, y no lo insultan. Le dicen que ya puede soltar. Baja la viga muy despacio, y la mina no se cae.', effects: [{ k: 'bag', stone: 'ancla' }, { k: 'hp', n: 2 }], fact: 'Ulloa soltó la viga. Los mineros lo perdonaron.', end: 'En la boca de la mina queda una viga apoyada contra el muro. Alguien talla en ella los nombres de la cuadrilla, y el de Ulloa al final.' },
    slain: { text: 'La viga cae con él. Durante un momento, desde adentro, alguien golpea la piedra. Después ya no.', effects: [{ k: 'luc', n: -1 }, { k: 'noise', n: 2 }], fact: 'Ulloa cayó con su viga.' },
  },
  constanza: {
    at: 'lecho', kin: 'ines',
    arrive: 'Suben por el lecho del mar atados a la misma soga, como los encontraron en 1911. Son los once del vapor La Constanza. Buscaban el Faro, y esa noche estaba apagado.',
    settle: { label: 'Mostrarles la luz', attr: 'temple', diff: 4, how: 'Enciende el Faro y muéstrales la luz.', ready: (s) => (s.lamps.faro ?? 0) >= SCENARIO.lamps.need, missing: 'con el Faro encendido' },
    peace: { text: 'Señalas el Faro. Las once cabezas giran a la vez. Uno suelta la soga, después otro. Se acuestan en la arena, mirando la luz, y dejan de moverse.', effects: [{ k: 'bag', stone: 'mas' }, { k: 'luc', n: 2 }], fact: 'Los once de La Constanza vieron por fin el Faro.', end: 'Con la marea llega a la playa una soga vieja, desatada. Nadie en el puerto se atreve a recogerla.' },
    slain: { text: 'La soga se corta y se deshacen en agua, uno por uno. El último todavía pregunta dónde está el Faro.', effects: [{ k: 'luc', n: -1 }], fact: 'Los de La Constanza volvieron a hundirse.' },
  },
  amalia: {
    at: 'estacion', kin: 'bautista',
    arrive: 'Un vestido blanco, un lazo rojo y ningún pie. De la nuca le sale un tallo que se hunde en la tierra. Abre la boca y habla con la voz de Amalia Lamarca.',
    settle: { label: 'No contestarle', attr: 'temple', diff: 4, how: 'Quédate a su lado y no le contestes.', ready: () => true, missing: '' },
    peace: { text: 'Te habla con todas las voces que conoce. No le das ninguna respuesta. El tallo se cansa y se hunde de nuevo en la tierra. El vestido queda vacío en el suelo.', effects: [{ k: 'hush' }, { k: 'luc', n: 2 }], fact: 'La falsa Amalia se cansó de llamarte.', end: 'Alguien lava un vestido blanco y lo entierra junto a la verdadera Amalia, con su lazo rojo.' },
    slain: { text: 'Cortas el tallo. No sangra: aspira. El lazo rojo queda en tu mano y, muy abajo, algo se ríe con la voz de ella.', effects: [{ k: 'luc', n: -1 }], fact: 'Cortaste el tallo de la falsa Amalia.' },
  },
};
/** Con quién tiene cuentas pendientes cada investigador. */
export const nemesisOf = (h: HeroId) => (Object.keys(NAMED) as NamedId[]).find((n) => NAMED[n].kin === h)!;
