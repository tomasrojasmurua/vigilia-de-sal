import { describe, expect, it } from 'vitest';
import { canUndo, chance, destination, dispatch, isLegal, legalActions, newGame, nightPlan, route, RuleError, settleDiff, skillFor, skillParts, stoneMod } from '../src/core/engine.ts';
import { nextRandom } from '../src/core/rng.ts';
import { ENCOUNTERS } from '../src/content/encounters.ts';
import { HEROES, HERO_IDS } from '../src/content/heroes.ts';
import { CARDS, DECKS } from '../src/content/cards.ts';
import { DECK_SIZE, freshPage, pageOf, settle, swap, swapsFor, upgrade } from '../src/core/diary.ts';
import { SCENARIO } from '../src/content/scenario.ts';
import { epilogue, facts, intro, VOICES } from '../src/content/story.ts';
import { LOCATIONS, LOC_IDS } from '../src/content/locations.ts';
import { CREATURES } from '../src/content/creatures.ts';
import { NAMED, nemesisOf, SETTLE } from '../src/content/named.ts';
import { Narrator } from '../src/app/narrator.ts';
import type { CardId, GameEvent, GameState, HeroId, NamedId } from '../src/core/types.ts';
import { bot, play } from '../tools/bot.ts';

const fresh = (patch: Partial<GameState> = {}) => ({ ...newGame('ines', 'vigilia', 42), ...patch });

describe('contenido', () => {
  it('los caminos son de ida y vuelta y todo está conectado', () => {
    for (const l of LOC_IDS) {
      for (const n of LOCATIONS[l].links) expect(LOCATIONS[n].links).toContain(l);
      for (const m of LOC_IDS) expect(route(l, m)).toBeDefined();
    }
  });
  it('cada lugar tiene cuatro encuentros, y toda prueba dice qué pasa al fallar', () => {
    for (const l of LOC_IDS) expect(ENCOUNTERS.filter((e) => e.loc === l && !e.hero)).toHaveLength(4);
    for (const h of HERO_IDS) expect(ENCOUNTERS.filter((e) => e.hero === h)).toHaveLength(1);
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
    s.tideDeck = ['correo'];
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
    expect(two.pending).toEqual({ kind: 'encounter', id: 'acto2' });
    let cur: GameState = { ...dispatch(two, { a: 'choose', i: 0 }).state, actions: 99, creatures: [], lamps: { faro: 2, socavon: 2 }, hero: { ...two.hero, loc: 'capilla', hand: [] } };
    for (let i = 0; i < 40 && cur.act === 2; i++) cur = dispatch(cur, cur.pending?.kind === 'test' ? { a: cur.pending.stone ? 'accept' : 'cast' } : { a: 'objective' }).state;
    expect(cur.act).toBe(3);
  });
  it('insistir cuesta lucidez y nunca deja en cero', () => {
    let s = fresh();
    for (let seed = 1; !s.pending; seed++) { const f = fresh({ rng: seed }); f.hero.hand = []; s = dispatch(f, { a: 'search' }).state; }
    expect(dispatch(s, { a: 'insist' }).state.hero.luc).toBe(s.hero.luc - 1);
    expect(isLegal({ ...s, hero: { ...s.hero, luc: 1 } }, { a: 'insist' })).toBe(false);
  });
  it('la marea al máximo termina la noche', () => {
    let s = fresh({ creatures: [] });
    s.tide = s.tideMax - 1;
    s = dispatch(s, { a: 'end' }).state;
    for (let i = 0; i < 10 && !s.over; i++) s = dispatch(s, s.pending?.kind === 'encounter' ? { a: 'choose', i: 1 } : s.pending?.kind === 'test' ? { a: s.pending.stone ? 'accept' : 'cast' } : { a: 'end' }).state;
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
        expect(s.hero.hand.length).toBeLessThanOrEqual(SCENARIO.maxHand);
        expect(s.hero.coins).toBeGreaterThanOrEqual(0);
      }
      expect(s.over).not.toBeNull();
      expect(JSON.parse(JSON.stringify(s))).toEqual(s);
    }
  });
});

describe('cartas', () => {
  const withHand = (hand: GameState['hero']['hand'], more: Partial<GameState['hero']> = {}, patch: Partial<GameState> = {}) => {
    const s = fresh({ creatures: [], ...patch }); s.hero = { ...s.hero, hand, coins: 9, ...more }; return s;
  };
  it('cada mazo tiene 20 cartas propias y una debilidad', () => {
    for (const h of HERO_IDS) {
      expect(DECKS[h].cards).toHaveLength(20);
      expect(CARDS[DECKS[h].weakness].type).toBe('debilidad');
      for (const c of DECKS[h].cards) expect([undefined, h]).toContain(CARDS[c].hero);
      const s = newGame(h, 'vigilia', 3);
      expect(s.hero.hand).toHaveLength(5); expect(s.hero.deck).toHaveLength(17);
      expect(s.hero.hand.some((c) => CARDS[c].type === 'debilidad')).toBe(false);
    }
  });
  it('un apoyo cuesta fichas y acción, queda en juego y da dados; el puesto lleno cede el más antiguo', () => {
    let s = dispatch(withHand(['farol', 'barreta', 'diapason']), { a: 'play', i: 0 }).state;
    expect([s.hero.coins, s.actions, s.hero.play[0]!.id]).toEqual([7, 2, 'farol']);
    s = dispatch(dispatch(s, { a: 'play', i: 0 }).state, { a: 'play', i: 0 }).state;
    expect(s.hero.play.map((p) => p.id)).toEqual(['barreta', 'diapason']);
    expect(s.hero.discard).toEqual(['farol']);
  });
  it('un suceso rápido no gasta acción y se descarta', () => {
    const s = dispatch(withHand(['contener'], {}, { noise: { muelle: 3 } }), { a: 'play', i: 0 }).state;
    expect([s.actions, s.noise, s.hero.discard]).toEqual([3, {}, ['contener']]);
  });
  it('no se puede jugar sin fichas', () => {
    expect(isLegal(withHand(['farol'], { coins: 1 }), { a: 'play', i: 0 })).toBe(false);
  });
  it('las cartas se comprometen antes de lanzar y suman 1 por símbolo', () => {
    let s = dispatch(withHand(['trompeta', 'barreta', 'oido']), { a: 'search' }).state;
    expect(s.pending).toMatchObject({ stone: null });
    expect(isLegal(s, { a: 'commit', i: 1 })).toBe(false); expect(isLegal(s, { a: 'insist' })).toBe(false);
    s = dispatch(s, { a: 'commit', i: 0 }).state;
    const skill = HEROES[s.hero.id].attrs.ingenio;
    expect(dispatch(s, { a: 'cast' }).events.find((x) => x.e === 'stone')).toMatchObject({ skill: skill + 2 });
    expect(isLegal(s, { a: 'accept' })).toBe(false);
  });
  it('una debilidad actúa al robarla; la que se queda pesa cada amanecer hasta soltarla', () => {
    expect(dispatch(withHand([], { deck: ['deuda'] }), { a: 'draw' }).state.hero.coins).toBe(0);
    let s = dispatch(withHand([], { deck: ['apagada', 'farol'] }), { a: 'draw' }).state;
    expect(s.hero.play[0]!.id).toBe('apagada');
    s = dispatch(s, { a: 'shed', card: 'apagada' }).state;
    expect([s.hero.play.length, s.hero.discard.length, s.hero.coins]).toEqual([0, 0, 7]);
  });
  it('un apoyo que protege recibe el golpe', () => {
    const s = withHand([], { play: [{ id: 'poncho', uses: 0, hp: 3, luc: 0 }] }, { creatures: [{ uid: 1, type: 'salobre', loc: 'pulperia', hp: 2, stun: 0 }] });
    const n = dispatch(s, { a: 'end' }).state;
    expect(n.hero.play[0]!.hp).toBe(2);
  });
  it('agotar el mazo rebaraja el descarte y sube la marea', () => {
    const s = dispatch(withHand([], { deck: [], discard: ['farol'] }), { a: 'draw' }).state;
    expect([s.tide, s.hero.hand]).toEqual([1, ['farol']]);
  });
  it('la mano inicial se cambia una sola vez', () => {
    const s = dispatch(fresh(), { a: 'redraw' }).state;
    expect(s.hero.hand).toHaveLength(5); expect(isLegal(s, { a: 'redraw' })).toBe(false);
  });
});

describe('criaturas que traban', () => {
  const bound = (type: 'salobre' | 'zancuda' | 'doblador', patch: Partial<GameState> = {}) => {
    const s = fresh({ creatures: [{ uid: 1, type, loc: 'pulperia', hp: 4, stun: 0 }], ...patch }); s.hero.hand = []; s.hero.play = []; return s;
  };
  it('distraerse cuesta un golpe; atacar y zafarse no', () => {
    const s = bound('salobre');
    expect(dispatch(s, { a: 'coin' }).state.hero.hp).toBe(s.hero.hp - 1);
    for (const a of ['attack', 'evade'] as const) expect(dispatch(s, { a, uid: 1 }).events.some((e) => e.e === 'provoke')).toBe(false);
  });
  it('si te vas sin zafarte, te sigue; cegada, no', () => {
    const free = dispatch(bound('salobre'), { a: 'move', to: 'muelle' }).state;
    expect(free.creatures[0]!.loc).toBe('muelle');
    const s = bound('salobre'); s.creatures[0]!.stun = 1;
    const n = dispatch(s, { a: 'move', to: 'muelle' }).state;
    expect([n.creatures[0]!.loc, n.hero.hp]).toEqual(['pulperia', s.hero.hp]);
  });
  const end = (s: GameState, a: 'attack' | 'evade') => { let n = dispatch(s, { a, uid: 1 }); while (n.state.pending?.kind === 'test') n = dispatch(n.state, { a: 'accept' }); return n; };
  it('la feroz devuelve el golpe si fallas al atacar; zafarse la ciega', () => {
    let failed = 0, freed = 0;
    for (let rng = 1; rng < 60; rng++) {
      const hit = end(bound('doblador', { rng }), 'attack'), ev = hit.events;
      const ok = ev.some((e) => e.e === 'hurt');
      expect(ev.some((e) => e.e === 'strike')).toBe(!ok); if (!ok) failed++;
      if (end(bound('doblador', { rng }), 'evade').state.creatures[0]!.stun) freed++;
    }
    expect(failed).toBeGreaterThan(0); expect(freed).toBeGreaterThan(0);
  });
});

describe('marea y diario', () => {
  it('cada etapa ocurre una sola vez al cruzar su marca', () => {
    const s = fresh({ creatures: [] }); s.tide = Math.ceil(s.tideMax / 3) - 1; s.hero.hand = []; s.hero.deck = []; s.hero.discard = ['farol'];
    const n = dispatch(s, { a: 'draw' });
    expect(n.state.stage).toBe(1); expect(n.events.filter((e) => e.e === 'stage')).toHaveLength(1);
  });
  it('una adversidad abre una prueba y después amanece', () => {
    const s = fresh({ creatures: [{ uid: 1, type: 'salobre', loc: 'pulperia', hp: 2, stun: 1 }], tideDeck: ['coro'] }); s.hero.hand = [];
    let n = dispatch(s, { a: 'end' }).state;
    if (n.pending?.kind === 'test') { expect(n.pending.source.t).toBe('tide'); n = dispatch(n, { a: 'accept' }).state; }
    expect([n.round, n.pending]).toEqual([2, null]);
  });
  it('mejorar gasta experiencia, cambiar respeta los límites y el mazo sigue en 20', () => {
    const p = { ...freshPage('ines'), xp: 2 };
    const up = upgrade(p, 'farol');
    expect([up.xp, up.deck.includes('farol2'), up.deck.length]).toEqual([0, true, DECK_SIZE]);
    expect(upgrade(up, 'revolver')).toBe(up);
    expect(swapsFor(p, 'ines', 'lente')).toEqual([]);
    expect(swapsFor(p, 'ines', 'farol')).not.toContain('jornal');
    expect(swap(p, 'ines', 'farol', 'perro').deck).toContain('perro');
    expect(swap(p, 'ines', 'farol', 'jornal')).toBe(p);
    expect(newGame('ines', 'calma', 1, up).hero.hand.length).toBe(5);
  });
  it('caer deja cicatriz, ganar cura, y un diario roto recupera el mazo', () => {
    const s = fresh(); s.stats.xp = 3; s.over = 'cuerpo';
    const p = settle(freshPage('ines'), s);
    expect([p.xp, p.scarHp]).toEqual([3, 1]);
    expect(newGame('ines', 'calma', 1, p).hero.hp).toBe(newGame('ines', 'calma', 1).hero.hp - 1);
    expect(settle(p, { ...s, over: 'victoria' }).scarHp).toBe(0);
    expect(pageOf({ ines: { ...p, deck: ['nada'] as never } }, 'ines').deck).toHaveLength(DECK_SIZE);
  });
});

describe('bolsa', () => {
  const draw = (bag: GameState['bag'], patch: Partial<GameState> = {}) => { const s = fresh({ bag, creatures: [], ...patch }); s.hero.hand = []; return dispatch(s, { a: 'search' }); };
  it('la probabilidad que se muestra es la fracción de piedras que sirven', () => {
    const s = fresh({ bag: ['cero', 'm1', 'm2', 'hondo'] });
    expect([chance(s, 3, 2), chance(s, 9, 2), chance(s, 1, 2)]).toEqual([0.5, 0.75, 0]);
  });
  it('el Hondo falla siempre; un acierto se resuelve solo; insistir es una vez', () => {
    const s = draw(['hondo']).state;
    expect(s.pending).toMatchObject({ stone: 'hondo' });
    const n = dispatch(s, { a: 'insist' });
    expect(n.state.pending).toBeNull(); expect(n.events.some((e) => e.e === 'result' && !e.ok)).toBe(true);
    expect(draw(['mas']).state.pending).toBeNull();
  });
  it('la Campana pesa más con cada etapa y el Ojo hace ruido', () => {
    const s = fresh(); expect(stoneMod(s, 'campana')).toBe(-1); s.stage = 2; expect(stoneMod(s, 'campana')).toBe(-3);
    expect(draw(['ojo']).state.noise.pulperia ?? 0).toBe(1);
  });
  it('una etapa de la marea y una luz cambian la bolsa', () => {
    const s = fresh({ act: 2, bag: ['mas'], lamps: { capilla: 1 }, creatures: [] }); s.hero.loc = 'capilla'; s.hero.hand = [];
    expect(dispatch(s, { a: 'objective' }).state.bag).toEqual(['mas', 'mas']);
  });
});

describe('historia', () => {
  it('cada pista nueva cuenta la voz siguiente, y gastarla no la olvida', () => {
    const s = fresh({ creatures: [], bag: ['mas'] }); s.hero.hand = ['caracola']; s.hero.coins = 9;
    const n = dispatch(s, { a: 'play', i: 0 });
    expect(n.events.filter((e) => e.e === 'clue')).toEqual([{ e: 'clue', i: 0 }]);
    const spent = dispatch(n.state, { a: 'special' }).state;
    expect([spent.hero.ecos, spent.heard, facts(spent)[0]!.text]).toEqual([0, 1, VOICES[0]!.fact]);
  });
  it('el destino sugerido lleva siempre a cumplir el acto', () => {
    const s = fresh({ creatures: [] }); expect(s.ecosAt[destination(s)!]).toBeGreaterThan(0);
    s.hero.ecos = 4; expect(destination(s)).toBe('observatorio');
    s.act = 2; s.lamps = { faro: 2, capilla: 2 }; expect(destination(s)).toBe('socavon');
    s.act = 3; expect(destination(s)).toBe('salar');
  });
  it('cada investigador tiene su propia entrada', () => { expect(new Set(HERO_IDS.map((h) => intro(h)[2]!.text)).size).toBe(4); });
});

describe('noches distintas', () => {
  it('cada noche reparte 15 pistas, al menos una por lugar, y nueve secretos distintos', () => {
    const nights = [1, 2, 3, 4, 5].map((n) => newGame('ines', 'calma', n * 99));
    for (const s of nights) {
      expect(Object.values(s.ecosAt).reduce((a, b) => a + b)).toBe(SCENARIO.clues.total); expect(Math.min(...Object.values(s.ecosAt))).toBe(1);
      expect(new Set(Object.values(s.secrets)).size).toBe(LOC_IDS.length);
    }
    expect(new Set(nights.map((s) => JSON.stringify([s.ecosAt, s.secrets]))).size).toBe(5);
  });
  it('agotar un lugar revela su secreto una sola vez', () => {
    const s = fresh({ creatures: [], bag: ['mas'], secrets: { pulperia: 'diario' } }); s.hero.hand = []; s.ecosAt.pulperia = 1;
    const n = dispatch(s, { a: 'search' });
    expect(n.events.some((e) => e.e === 'secret')).toBe(true); expect([n.state.secrets.pulperia, n.state.stats.xp]).toEqual([undefined, 1]);
  });
  it('la noche hace exactamente lo que se anunció', () => {
    let moved = 0;
    for (let i = 1; i < 80; i++) {
      const s = newGame('mateo', 'naufragio', i); s.noise = { muelle: 2, estacion: i % 4 }; s.creatures.push({ uid: 90, type: 'velo', loc: 'salar', hp: 1, stun: 0 }, { uid: 91, type: 'doblador', loc: 'capilla', hp: 4, stun: 0 });
      const plan = nightPlan(s), ev = dispatch(s, { a: 'end' }).events;
      for (const p of plan) { const c = ev.find((e) => e.e === 'creep' && e.uid === p.uid); expect(c && (c as { path: string[] }).path).toEqual(p.path.length ? p.path : undefined); if (c) moved++; }
    }
    expect(moved).toBeGreaterThan(50);
  });
  it('ir antes a la campana cuesta más toques', () => {
    const s = fresh({ act: 2, creatures: [], lamps: { faro: 2 } }); s.hero.loc = 'salar';
    expect(dispatch(s, { a: 'objective' }).state).toMatchObject({ act: 3, need: 9 });
    expect(isLegal({ ...s, lamps: {} }, { a: 'objective' })).toBe(false);
  });
  it('se deshace lo que no reveló nada', () => {
    const s = fresh({ creatures: [] }); s.hero.hand = [];
    expect(canUndo(s, dispatch(s, { a: 'move', to: 'muelle' }).state)).toBe(true);
    for (const a of ['draw', 'search', 'end'] as const) expect(canUndo(s, dispatch(s, { a }).state)).toBe(false);
  });
  it('Lamarca evita un golpe del Oyente, una sola vez', () => {
    const s = fresh({ act: 3, omen: 'hundir', creatures: [], flags: ['lamarca'] }); s.hero.loc = 'salar';
    const n = dispatch(s, { a: 'end' }); expect(n.events.some((e) => e.e === 'payback')).toBe(true); expect(n.state.favor).toBe(false);
  });
});

describe('acto final', () => {
  const last = (patch: Partial<GameState> = {}) => { const s = fresh({ act: 3, omen: 'grito', creatures: [], bag: ['mas'], ...patch }); s.hero.loc = 'salar'; s.hero.hand = []; s.hero.play = []; return s; };
  it('el Oyente cumple su anuncio solo con quien está en el Salar, y anuncia otro', () => {
    const near = dispatch(last(), { a: 'end' }), s = last(); s.hero.loc = 'capilla';
    expect(near.events.filter((e) => e.e === 'luc').map((e) => (e as { n: number }).n)).toContain(-2);
    if (!near.state.pending) expect(near.state.omen).not.toBe('grito');
    expect(dispatch(s, { a: 'end' }).events.some((e) => e.e === 'luc')).toBe(false);
  });
  it('callar la campana pregunta, y la respuesta queda en el diario', () => {
    const s = dispatch(last({ tolls: SCENARIO.bell.need - 1 }), { a: 'objective' }).state;
    expect([s.over, s.pending]).toEqual([null, { kind: 'encounter', id: 'final' }]);
    const end = dispatch(s, { a: 'choose', i: 1 }).state;
    expect(end.over).toBe('victoria');
    expect(settle(freshPage('ines'), end).log).toContain('badajo');
  });
  it('todo desenlace tiene un final escrito', () => {
    for (const over of ['victoria', 'cuerpo', 'mente', 'marea', 'huida'] as const) for (const flags of [[], ['aviso', 'lamarca', 'badajo'], ['solo', 'rota']] as GameState['flags'][]) {
      const e = epilogue({ over, flags, act: 3, ends: {}, hero: { id: 'ines' } }); expect(e.title).toBeTruthy(); expect(e.lines.every(Boolean)).toBe(true);
    }
  });
  it('retirarse conserva la experiencia y no deja cicatriz, pero no con criaturas encima', () => {
    const s = dispatch(last(), { a: 'flee' }).state, p = settle(freshPage('ines'), s);
    expect([s.over, p.scarHp + p.scarLuc]).toEqual(['huida', 0]);
    expect(isLegal(last({ creatures: [{ uid: 1, type: 'salobre', loc: 'salar', hp: 2, stun: 0 }] }), { a: 'flee' })).toBe(false);
  });
});

describe('enemigos con nombre', () => {
  const NAMES = Object.keys(NAMED) as NamedId[];
  const facing = (id: NamedId, hero: HeroId = 'ines', patch: Partial<GameState> = {}) => {
    const s = newGame(hero, 'vigilia', 7), loc = id === 'vidal' ? 'observatorio' : s.hero.loc;
    return { ...s, act: 2 as const, canRedraw: false, actions: 3, bag: ['cero' as const], lamps: { faro: 2 }, hero: { ...s.hero, loc, ecos: 3 }, creatures: [{ uid: 90, type: id, loc, hp: CREATURES[id].hp, stun: 0 }], ...patch } as GameState;
  };
  const tryOnce = (s: GameState, boost = 9) => dispatch(dispatch({ ...s, hero: { ...s.hero, boost } }, { a: 'settle', uid: 90 }).state, { a: 'cast' });

  it('cada investigador tiene uno propio, y a los demás les cuesta más', () => {
    expect(new Set(HERO_IDS.map(nemesisOf)).size).toBe(4);
    for (const h of HERO_IDS) { const n = nemesisOf(h), other = HERO_IDS.find((x) => x !== h)!; expect(settleDiff(facing(n, h), n)).toBeLessThan(settleDiff(facing(n, other), n)); }
  });
  it('se resuelven sin pelear: dan su recompensa, experiencia y un final escrito', () => {
    for (const id of NAMES) {
      const r = tryOnce(facing(id)); // sobran puntos: cuenta doble
      expect(r.state.creatures.some((c) => c.uid === 90), id).toBe(false);
      expect(r.events).toContainEqual({ e: 'named', id, how: 'paz' });
      expect(r.state.ends[id]).toBe('paz'); expect(r.state.stats.xp).toBeGreaterThanOrEqual(SETTLE.xp);
    }
  });
  it('un acierto justo avanza la mitad y fallar cuesta un golpe', () => {
    const half = tryOnce(facing('vidal'), 1); expect(half.state.creatures[0]!.calm).toBe(1);
    const miss = dispatch(dispatch(facing('amalia', 'mateo', { bag: ['hondo'] }), { a: 'settle', uid: 90 }).state, { a: 'cast' }).state;
    const after = miss.pending ? dispatch(miss, { a: 'accept' }) : null; expect(after!.events.some((e) => e.e === 'strike')).toBe(true);
  });
  it('sus condiciones se respetan', () => {
    const legal = (s: GameState) => isLegal(s, { a: 'settle', uid: 90 });
    expect(legal(facing('constanza'))).toBe(true); expect(legal(facing('constanza', 'ines', { lamps: {} }))).toBe(false);
    const u = facing('ulloa'); expect(legal(u)).toBe(true); expect(legal({ ...u, hero: { ...u.hero, ecos: 0 } })).toBe(false);
    expect(dispatch(u, { a: 'settle', uid: 90 }).state.hero.ecos).toBe(2);
  });
  it('la falsa Amalia resta a todos menos a Bautista, y la cuenta que se muestra cuadra', () => {
    for (const h of HERO_IDS) {
      const s = facing('amalia', h), alone = { ...s, creatures: [] };
      expect(skillFor(alone, 'vigor', 'attack') - skillFor(s, 'vigor', 'attack')).toBe(h === 'bautista' ? 0 : 1);
      expect(skillParts(s, 'vigor', 'attack').reduce((a, p) => a + p.n, 0)).toBe(skillFor(s, 'vigor', 'attack'));
    }
  });
  it('el propio llega al amanecer siguiente de abrir el acto 2', () => {
    let s: GameState = { ...newGame('elvira', 'vigilia', 3), canRedraw: false }; s = { ...s, creatures: [], hero: { ...s.hero, loc: 'observatorio', ecos: 4 } };
    s = dispatch(s, { a: 'objective' }).state; expect(s.creatures.some((c) => c.type === 'vidal')).toBe(false);
    for (let i = 0; i < 12 && !(s.round > 1) && !s.over; i++) s = dispatch(s, s.pending ? bot(s) : { a: 'end' }).state;
    expect(s.creatures.some((c) => c.type === 'vidal')).toBe(true);
  });
});

describe('mazos con personalidad', () => {
  const holding = (hero: HeroId, id: CardId, patch: Partial<GameState> = {}) => { const s = newGame(hero, 'vigilia', 11); return { ...s, canRedraw: false, creatures: [], ...patch, hero: { ...s.hero, coins: 9, hand: [id], ...patch.hero } } as GameState; };
  const playIt = (s: GameState) => dispatch(s, { a: 'play', i: 0 });
  it('Mateo convierte el ruido en golpes, y el ruido se gasta', () => {
    const s = holding('mateo', 'derrumbe'), at = s.hero.loc, foe = { uid: 5, type: 'doblador' as const, loc: at, hp: 4, stun: 0 };
    const r = playIt({ ...s, noise: { [at]: 3 }, creatures: [foe] }).state;
    expect(r.creatures[0]!.hp).toBe(1); expect(r.noise[at] ?? 0).toBe(0);
  });
  it('Elvira aparta piedras hasta el amanecer y las recupera todas', () => {
    const s = holding('elvira', 'frecuencia'), r = playIt(s).state;
    expect(r.sealed).toHaveLength(3); expect(r.bag).toHaveLength(s.bag.length - 3);
    let n = r; for (let i = 0; i < 12 && n.round === 1 && !n.over; i++) n = dispatch(n, n.pending ? bot(n) : { a: 'end' }).state;
    expect(n.sealed).toEqual([]); expect(n.bag.length).toBeGreaterThanOrEqual(s.bag.length);
  });
  it('Bautista rinde más en silencio e Inés castiga lo cegado', () => {
    const q = holding('bautista', 'bronce'); expect(playIt(q).state.actions).toBe(q.actions + 1);
    const loud = playIt({ ...q, noise: { faro: 2 } }).state; expect([loud.actions, Object.values(loud.noise).reduce((a, b) => a + b, 0)]).toEqual([q.actions, 0]);
    const s = holding('ines', 'contraluz'), foe = (stun: number) => [{ uid: 5, type: 'doblador' as const, loc: s.hero.loc, hp: 4, stun }];
    expect(playIt({ ...s, creatures: foe(1) }).state.creatures).toHaveLength(0); expect(playIt({ ...s, creatures: foe(0) }).state.creatures[0]!.hp).toBe(3);
  });
});

describe('narrador', () => {
  it('nombra la causa de cada golpe y nunca deja texto roto', () => {
    const s0 = newGame('ines', 'vigilia', 5), n = new Narrator(), foe = { uid: 1, type: 'salobre' as const, loc: s0.hero.loc, hp: 2, stun: 0 }, s = { ...s0, creatures: [foe] };
    const after = (e: GameEvent) => { n.begin(s); n.line(e, s); return n.line({ e: 'strike', uid: 1 } as GameEvent, s); };
    expect(after({ e: 'provoke' })).toMatch(/otra cosa/); expect(after({ e: 'night' } as GameEvent)).toMatch(/noche/);
    for (const h of HERO_IDS) for (let seed = 0; seed < 12; seed++) {
      let g = newGame(h, 'vigilia', seed);
      for (let i = 0; i < 400 && !g.over; i++) { const r = dispatch(g, bot(g)); n.begin(g); for (const e of r.events) { const l = n.line(e, r.state); if (l) expect(l).not.toMatch(/undefined|NaN|null|\[object/); } g = r.state; }
    }
  });
});
