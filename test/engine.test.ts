import { describe, expect, it } from 'vitest';
import { dispatch, isLegal, legalActions, newGame, route, RuleError } from '../src/core/engine.ts';
import { nextRandom } from '../src/core/rng.ts';
import { ENCOUNTERS } from '../src/content/encounters.ts';
import { HERO_IDS } from '../src/content/heroes.ts';
import { LOCATIONS, LOC_IDS } from '../src/content/locations.ts';
import type { GameState } from '../src/core/types.ts';
import { play } from '../tools/bot.ts';

const fresh = (patch: Partial<GameState> = {}) => ({ ...newGame('ines', 'vigilia', 42), ...patch });

describe('contenido', () => {
  it('los caminos son de ida y vuelta y todo está conectado', () => {
    for (const l of LOC_IDS) {
      for (const n of LOCATIONS[l].links) expect(LOCATIONS[n].links).toContain(l);
      for (const m of LOC_IDS) expect(route(l, m)).toBeDefined();
    }
  });
  it('cada lugar tiene tres encuentros, y toda prueba dice qué pasa al fallar', () => {
    for (const l of LOC_IDS) expect(ENCOUNTERS.filter((e) => e.loc === l)).toHaveLength(3);
    for (const e of ENCOUNTERS) for (const c of e.choices) if (c.test) expect(c.failText, e.id).toBeTruthy();
    expect(new Set(ENCOUNTERS.map((e) => e.id)).size).toBe(ENCOUNTERS.length);
  });
});

describe('motor', () => {
  it('no modifica el estado recibido', () => {
    const s = fresh();
    const copy = structuredClone(s);
    dispatch(s, { a: 'move', to: 'muelle' });
    expect(s).toEqual(copy);
  });
  it('la misma semilla da la misma partida', () => {
    expect(play(newGame('mateo', 'vigilia', 9))).toEqual(play(newGame('mateo', 'vigilia', 9)));
  });
  it('rechaza acciones ilegales', () => {
    expect(() => dispatch(fresh(), { a: 'move', to: 'salar' })).toThrow(RuleError);
    expect(isLegal(fresh({ actions: 0 }), { a: 'search' })).toBe(false);
  });
  it('las criaturas van al lugar más ruidoso y se quedan quietas en silencio', () => {
    const s = fresh({ creatures: [{ uid: 1, type: 'salobre', loc: 'salar', hp: 2, stun: 0 }], noise: { estacion: 2 } });
    expect(dispatch(s, { a: 'end' }).state.creatures[0]!.loc).toBe('estacion');
    expect(dispatch({ ...s, noise: {} }, { a: 'end' }).state.creatures[0]!.loc).toBe('salar');
  });
  it('una criatura que llega no golpea hasta la noche siguiente', () => {
    const s = fresh({ creatures: [{ uid: 1, type: 'velo', loc: 'muelle', hp: 1, stun: 0 }] });
    const a = dispatch(s, { a: 'end' });
    expect(a.events.some((e) => e.e === 'strike')).toBe(false);
    expect(a.state.creatures[0]!.loc).toBe('pulperia');
    expect(dispatch(a.state, { a: 'end' }).events.some((e) => e.e === 'strike')).toBe(true);
  });
  it('descifrar abre el acto 2 y las tres luces abren el 3', () => {
    const s = fresh();
    s.hero = { ...s.hero, loc: 'observatorio', ecos: 4 };
    const two = dispatch(s, { a: 'objective' }).state;
    expect([two.act, two.hero.ecos]).toEqual([2, 0]);
    let cur: GameState = { ...two, actions: 99, creatures: [], lamps: { faro: 2, socavon: 2 }, hero: { ...two.hero, loc: 'capilla' } };
    for (let i = 0; i < 40 && cur.act === 2; i++) cur = dispatch(cur, cur.pending ? { a: 'accept' } : { a: 'objective' }).state;
    expect(cur.act).toBe(3);
  });
  it('insistir cuesta lucidez y nunca deja en cero', () => {
    let s = fresh();
    for (let seed = 1; !s.pending; seed++) s = dispatch({ ...fresh(), rng: seed }, { a: 'search' }).state;
    expect(dispatch(s, { a: 'insist' }).state.hero.luc).toBe(s.hero.luc - 1);
    expect(isLegal({ ...s, hero: { ...s.hero, luc: 1 } }, { a: 'insist' })).toBe(false);
  });
  it('la marea al máximo termina la noche', () => {
    let s = fresh({ creatures: [] });
    s.tide = s.tideMax - 1;
    s = dispatch(s, { a: 'end' }).state;
    for (let i = 0; i < 10 && !s.over; i++) s = dispatch(s, s.pending?.kind === 'encounter' ? { a: 'choose', i: 1 } : s.pending ? { a: 'accept' } : { a: 'end' }).state;
    expect(s.over).not.toBeNull();
  });
  it('partidas al azar: siempre hay salida, nada se rompe y el estado es serializable', () => {
    for (let g = 0; g < 200; g++) {
      let s = newGame(HERO_IDS[g % 4]!, 'vigilia', g), r = g;
      for (let i = 0; i < 1500 && !s.over; i++) {
        const legal = legalActions(s);
        expect(legal.length).toBeGreaterThan(0);
        let v: number;
        [v, r] = nextRandom(r);
        s = dispatch(s, legal[Math.floor(v * legal.length)]!).state;
        expect(s.hero.ecos).toBeGreaterThanOrEqual(0);
        expect(s.hero.items.length).toBeLessThanOrEqual(5);
      }
      expect(s.over).not.toBeNull();
      expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    }
  });
});
