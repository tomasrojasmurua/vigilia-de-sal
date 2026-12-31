/** Jugador heurístico: mide el equilibrio y recorre partidas completas en las pruebas. */
import { dispatch, legalActions, objectiveReady, route } from '../src/core/engine.ts';
import { HEROES } from '../src/content/heroes.ts';
import { SCENARIO } from '../src/content/scenario.ts';
import { LOC_IDS } from '../src/content/locations.ts';
import type { Action, GameState, LocId } from '../src/core/types.ts';

export function bot(s: GameState): Action {
  const legal = legalActions(s);
  const can = (a: Action['a']) => legal.find((x) => x.a === a);
  const p = s.pending;
  if (p?.kind === 'test') {
    const hits = p.dice.filter((d) => d === 'luz').length;
    const wants = p.source.t === 'choice' || p.source.t === 'slip' || p.source.t === 'search' ? p.test.diff : 2;
    return hits < wants && (p.freeRerolls || s.hero.luc > 4) && can('insist') ? { a: 'insist' } : { a: 'accept' };
  }
  if (p) return can('choose')!;
  const h = s.hero, def = HEROES[h.id];
  for (const i of h.items) {
    if (i === 'tonico' && h.luc <= def.luc - 3) return { a: 'use', item: i };
    if (i === 'vendas' && h.hp <= def.hp - 3) return { a: 'use', item: i };
    if (i === 'reloj' || (i === 'carta' && s.tide >= 2)) return { a: 'use', item: i };
    if (i === 'dinamita' && s.creatures.filter((c) => c.loc === h.loc && c.hp > 1).length) return { a: 'use', item: i };
  }
  if (s.actions < 1) return { a: 'end' };
  const foes = s.creatures.filter((c) => c.loc === h.loc);
  if (foes.length && !(objectiveReady(s) && s.act === 3 && s.tolls >= 5)) return legal.find((x) => x.a === 'attack')!;
  if (objectiveReady(s)) return { a: 'objective' };
  if (h.luc <= 3 && h.loc === 'capilla') return { a: 'special' };
  if (h.hp <= 3 && h.loc === 'estacion') return { a: 'special' };
  const go = (to: LocId): Action => ({ a: 'move', to: route(h.loc, to)[0]! });
  const nearest = (ls: LocId[]) => ls.sort((a, b) => route(h.loc, a).length - route(h.loc, b).length)[0]!;
  if (h.luc <= 3) return go('capilla');
  if (h.hp <= 3) return go('estacion');
  if (s.act === 1 && h.ecos < SCENARIO.decipher.ecos) {
    if (s.ecosAt[h.loc]) return { a: 'search' };
    const left = LOC_IDS.filter((l) => s.ecosAt[l]);
    return left.length ? go(nearest(left)) : { a: 'end' };
  }
  const goal = s.act === 1 ? SCENARIO.decipher.at
    : s.act === 2 ? nearest(SCENARIO.lamps.at.filter((l) => (s.lamps[l] ?? 0) < SCENARIO.lamps.need)) : SCENARIO.bell.at;
  return goal === h.loc ? { a: 'end' } : go(goal);
}

export function play(s: GameState, limit = 2000): GameState {
  for (let i = 0; i < limit && !s.over; i++) s = dispatch(s, bot(s)).state;
  return s;
}

