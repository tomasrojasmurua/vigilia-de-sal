import { tideCardById, WIDE } from '../core/engine.ts';
import type { CreatureId, GameEvent, GameState, LocId } from '../core/types.ts';
import { CARDS } from '../content/cards.ts';
import { CREATURES } from '../content/creatures.ts';
import { HEROES } from '../content/heroes.ts';
import { SETTLE } from '../content/named.ts';
import { STONES } from '../content/stones.ts';

const THE: Record<CreatureId, string> = { salobre: 'El Salobre', zancuda: 'La Zancuda', velo: 'El Velo', doblador: 'El Doblador', vidal: 'Vidal', ulloa: 'Ulloa', constanza: 'Los de La Constanza', amalia: 'La falsa Amalia' };
const PLACE: Record<LocId, string> = { faro: 'el Faro', lecho: 'el lecho del mar', muelle: 'el muelle', pulperia: 'la Pulpería', capilla: 'la Capilla', estacion: 'la Estación', observatorio: 'el Observatorio', socavon: 'el Socavón', salar: 'el Salar' };
const to = (l: LocId) => `a ${PLACE[l]}`.replace(/^a el /, 'al ');
const verb = (id: CreatureId, one: string, many: string) => (id === 'constanza' ? many : one);
const count = (n: number, one: string, many: string) => `${Math.abs(n)} ${Math.abs(n) === 1 ? one : many}`;

/**
 * Pone en palabras cada cosa que ocurre y su causa. Sigue los eventos en orden:
 * un mismo golpe se explica distinto si te distrajiste, si fallaste o si cayó la noche.
 */
export class Narrator {
  private cause: 'noche' | 'distraccion' | 'fallo' | 'alba' | 'carta' | '' = '';
  private who: CreatureId | null = null;
  private readonly kinds = new Map<number, CreatureId>();

  begin(before: GameState) { this.cause = ''; this.who = null; for (const c of before.creatures) this.kinds.set(c.uid, c.type); }

  /** Frase para este evento, o nada si no hace falta explicarlo. */
  line(e: GameEvent, s: GameState): string | null {
    const name = (uid: number) => { const k = this.kinds.get(uid) ?? 'salobre'; this.who = k; return [k, THE[k]] as const; };
    switch (e.e) {
      case 'spawn': this.kinds.set(e.uid, e.type); return CREATURES[e.type].named ? null : `${THE[e.type]} aparece en ${PLACE[e.at]}`;
      case 'night': this.cause = 'noche'; return 'Cae la noche. Las criaturas se mueven';
      case 'provoke': this.cause = 'distraccion'; return null;
      case 'dawn': this.cause = 'alba'; return `Amanece el día ${e.round}: 3 acciones, 1 carta y 1 ficha`;
      case 'tideCard': this.cause = 'carta'; return null;
      case 'creep': {
        const [k, n] = name(e.uid), end = e.path.at(-1)!, here = end === s.hero.loc;
        if (CREATURES[k].hunts) return `${n} no necesita oírte: te sigue${here ? ' y ya llegó. Atácalo o záfate' : ''}`;
        return `${n} ${verb(k, 'oyó', 'oyeron')} ruido y ${verb(k, 'va', 'van')} ${to(end)}${here ? ', donde estás tú. Atácalo o záfate' : ''}`;
      }
      case 'follow': { const [k, n] = name(e.uid); return `${n} te ${verb(k, 'tenía', 'tenían')} trabado y ${verb(k, 'viene', 'vienen')} contigo`; }
      case 'strike': {
        const [k, n] = name(e.uid), hit = verb(k, 'golpea', 'golpean');
        return this.cause === 'distraccion' ? `Hiciste otra cosa con una criatura encima: ${n} te ${hit}` : this.cause === 'fallo' ? `Fallaste, y ${n} te ${verb(k, 'devuelve', 'devuelven')} el golpe` : this.cause === 'noche' ? `${n} pasó la noche contigo y te ${hit}` : `${n} te ${hit}`;
      }
      case 'result': {
        this.cause = e.ok ? '' : 'fallo';
        const double = e.margin >= WIDE && ['search', 'attack', 'lamp', 'toll', 'settle'].includes(e.source.t);
        return e.ok ? (double ? `Aciertas y te sobran ${e.margin}: cuenta doble` : 'Aciertas') : e.source.t === 'tide' ? `Fallas: ${tideCardById(e.source.id).title} te alcanza` : 'Fallas';
      }
      case 'noise':
        if (!e.n) return 'Usas el ruido que había aquí';
        return this.cause === 'noche' && e.at !== s.hero.loc ? `Algo suena en ${PLACE[e.at]}: ${e.n} de ruido` : `${e.n} de ruido en ${PLACE[e.at]}. De noche irán hacia ahí`;
      case 'hush': return this.cause === 'noche' ? null : 'El pueblo queda en silencio';
      case 'tide': return e.n > 0 ? (this.cause === 'noche' ? 'Con criaturas encima no hay encuentro. El mar está una noche más cerca' : 'Pasó una noche: el mar está más cerca') : `El mar se retrasa ${count(e.n, 'noche', 'noches')}`;
      case 'eco': return e.n < 0 && this.who === 'vidal' && this.cause !== '' ? 'Vidal te quita 1 pista' : null;
      case 'react': return `${CARDS[e.id].name} se activa: ${CARDS[e.id].text}`;
      case 'soak': return e.dead ? `${CARDS[e.id].name} recibe el golpe por ti y se pierde` : `${CARDS[e.id].name} recibe el golpe por ti`;
      case 'stun': { const [k, n] = name(e.uid); return `${n} no ${verb(k, 've', 'ven')} nada: esta noche no ${verb(k, 'actúa', 'actúan')}`; }
      case 'seal': return `Apartas hasta el amanecer: ${e.stones.map((x) => STONES[x].name).join(', ')}`;
      case 'calm': { const [k, n] = name(e.uid); return e.n < SETTLE.need ? `${n} ${verb(k, 'se detiene', 'se detienen')} un momento. Falta 1 acierto` : null; }
      case 'stone': return ['ojo', 'campana', 'ancla', 'hondo'].includes(e.stone) ? `${STONES[e.stone].name}: ${e.stone === 'ancla' ? `+1, y ${HEROES[s.hero.id].anchor.text}` : STONES[e.stone].text}` : null;
      case 'bag': return `Desde ahora hay una piedra más en tu bolsa: ${STONES[e.stone].name}`;
      case 'reshuffle': return 'Se acabó tu mazo. Lo barajas de nuevo, y eso cuesta una noche';
      case 'hurt': { const [k, n] = name(e.uid); return e.dead ? `${n} ${verb(k, 'cae', 'caen')}` : `${n} ${verb(k, 'pierde', 'pierden')} ${e.n} de aguante`; }
      case 'weakness': return CARDS[e.id].type === 'debilidad' ? `Una debilidad de tu mazo: ${CARDS[e.id].name}` : null;
      case 'hp': return e.n < 0 && this.cause === 'alba' ? `Pierdes ${-e.n} de cuerpo` : null;
      case 'luc': return e.n < 0 && this.cause === 'alba' ? `Pierdes ${-e.n} de lucidez` : null;
      default: return null;
    }
  }
}
