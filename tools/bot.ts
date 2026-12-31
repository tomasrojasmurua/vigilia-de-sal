/** Jugador heurístico: mide el equilibrio y recorre partidas completas en las pruebas. */
import { canPlay, chance, dispatch, engagedWith, legalActions, objectiveReady, poolFor, route } from '../src/core/engine.ts';
import { CARDS } from '../src/content/cards.ts';
import { CREATURES } from '../src/content/creatures.ts';
import { HEROES } from '../src/content/heroes.ts';
import { SCENARIO } from '../src/content/scenario.ts';
import { LOC_IDS } from '../src/content/locations.ts';
import type { Action, GameState, LocId } from '../src/core/types.ts';

export function bot(s: GameState): Action {
  const legal = legalActions(s);
  const can = (a: Action['a']) => legal.find((x) => x.a === a);
  const p = s.pending;
  if (p?.kind === 'test') {
    const deep = p.source.t === 'lamp' || p.source.t === 'toll', wants = deep ? 2 : p.test.diff;
    if (!p.cast) return can('commit') && chance(poolFor(s, p.test.attr, p.source.t) + p.added, wants) < 0.8 ? can('commit')! : { a: 'cast' };
    const hits = p.dice.filter((d) => d === 'luz').length;
    return hits < wants && (p.freeRerolls || s.hero.luc > 4) && can('insist') ? { a: 'insist' } : { a: 'accept' };
  }
  if (p) return can('choose')!;
  const h = s.hero, def = HEROES[h.id];
  const foesHere = engagedWith(s);
  const weak = legal.find((x) => x.a === 'shed'); if (weak && !foesHere.length) return weak;
  for (const p of h.play) if (['telegrafista', 'pulpera'].includes(p.id) && p.uses > 0) return { a: 'use', card: p.id };
  // Juega lo que sirve ahora: curarse, golpear o equiparse cuando no hay peligro.
  for (let i = 0; i < h.hand.length; i++) {
    const id = h.hand[i]!, c = CARDS[id], play: Action = { a: 'play', i };
    if (!canPlay(s, id)) continue;
    if (id === 'tonico' && h.luc <= def.luc - 3) return play;
    if (id === 'vendas' && h.hp <= def.hp - 3) return play;
    if (id === 'nooigo' && h.luc <= def.luc - 2) return play;
    if (id === 'jornal' || (id === 'reloj' && s.actions > 0) || (id === 'carta' && s.tide >= 4)) return play;
    if (id === 'caracola' && s.act === 1 && h.ecos < SCENARIO.decipher.ecos) return play;
    if (c.foe && s.creatures.some((x) => x.loc === h.loc) && id !== 'arena') return play;
    if (c.type === 'apoyo' && !foesHere.length && !h.play.some((p) => p.id === id || CARDS[p.id].slot === c.slot && c.slot !== 'mano') && h.play.filter((p) => CARDS[p.id].slot === 'mano').length < 2) return play;
  }
  if (s.actions < 1) return { a: 'end' };
  const bound = engagedWith(s);
  if (bound.length && !(objectiveReady(s) && s.act === 3 && s.tolls >= 5)) {
    // Golpea si es probable; si no, se zafa y sigue su camino.
    const c = bound.sort((a, b) => a.hp - b.hp)[0]!, d = CREATURES[c.type];
    const hit = chance(poolFor(s, 'vigor', 'attack'), d.fight), slip = chance(poolFor(s, 'ingenio', 'slip'), d.evade);
    return { a: hit >= 0.5 && (c.hp <= 2 || hit >= slip) ? 'attack' : 'evade', uid: c.uid };
  }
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

