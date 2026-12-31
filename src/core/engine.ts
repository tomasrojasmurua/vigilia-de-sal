import type {
  Action, Attr, Creature, CreatureId, Difficulty, Effect, Face, GameEvent, GameState, HeroId,
  ItemId, LocId, Outcome, TestKind, TestSource, TestSpec,
} from './types.ts';
import { nextRandom } from './rng.ts';
import { HEROES } from '../content/heroes.ts';
import { CREATURES } from '../content/creatures.ts';
import { ITEMS, ITEM_IDS } from '../content/items.ts';
import { LOCATIONS, LOC_IDS } from '../content/locations.ts';
import { ENCOUNTERS } from '../content/encounters.ts';
import { SCENARIO, TIDE_CARDS } from '../content/scenario.ts';

/**
 * Motor de reglas. `dispatch` es puro: recibe un estado y una acción y devuelve
 * un estado nuevo junto con los eventos que la escena debe reproducir.
 */
const FACES: Face[] = ['luz', 'luz', 'luz', 'sal', 'sal', 'ojo'];
const ENC = new Map(ENCOUNTERS.map((e) => [e.id, e]));
const TIDE = new Map(TIDE_CARDS.map((c) => [c.id, c]));
export const encounterById = (id: string) => ENC.get(id)!;
export const tideCardById = (id: string) => TIDE.get(id)!;

export class RuleError extends Error {}

class Run {
  events: GameEvent[] = [];
  constructor(readonly s: GameState) {}

  // ---------- utilidades ----------
  emit(e: GameEvent) { this.events.push(e); }
  random(): number {
    const [v, next] = nextRandom(this.s.rng);
    this.s.rng = next;
    return v;
  }
  pick<T>(list: readonly T[]): T { return list[Math.floor(this.random() * list.length)]!; }
  shuffle<T>(list: readonly T[]): T[] {
    const a = [...list];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }
  get hero() { return this.s.hero; }
  here() { return this.s.creatures.filter((c) => c.loc === this.hero.loc); }

  end(outcome: Outcome) {
    if (this.s.over) return;
    this.s.over = outcome;
    this.s.pending = null;
    this.emit({ e: 'over', outcome });
  }

  // ---------- recursos ----------
  hp(n: number) {
    const max = HEROES[this.hero.id].hp;
    const next = Math.max(0, Math.min(max, this.hero.hp + n));
    const d = next - this.hero.hp;
    if (!d) return;
    this.hero.hp = next;
    this.emit({ e: 'hp', n: d });
    if (!next) this.end('cuerpo');
  }
  luc(n: number) {
    const max = HEROES[this.hero.id].luc;
    const next = Math.max(0, Math.min(max, this.hero.luc + n));
    const d = next - this.hero.luc;
    if (!d) return;
    this.hero.luc = next;
    this.emit({ e: 'luc', n: d });
    if (!next) this.end('mente');
  }
  eco(n: number) {
    this.hero.ecos += n;
    if (n) this.emit({ e: 'eco', n });
  }
  noise(n: number, at: LocId = this.hero.loc) {
    this.s.noise[at] = (this.s.noise[at] ?? 0) + n;
    this.emit({ e: 'noise', at, n });
  }
  hush() {
    if (!Object.keys(this.s.noise).length) return;
    this.s.noise = {};
    this.emit({ e: 'hush' });
  }
  tide(n: number) {
    const next = Math.max(0, Math.min(this.s.tideMax, this.s.tide + n));
    const d = next - this.s.tide;
    if (!d) return;
    this.s.tide = next;
    this.emit({ e: 'tide', n: d, tide: next });
    if (next >= this.s.tideMax) this.end('marea');
  }
  gain(id?: ItemId) {
    const deck = this.s.itemDeck;
    const item = id ?? deck[0];
    // Sin mazo o con la bolsa llena, el hallazgo se convierte en un eco.
    if (!item || this.hero.items.length >= SCENARIO.maxItems || (this.hero.items.includes(item) && !ITEMS[item].use)) {
      this.eco(1);
      return;
    }
    const k = deck.indexOf(item);
    if (k >= 0) deck.splice(k, 1);
    this.hero.items.push(item);
    this.emit({ e: 'item', id: item });
  }
  spawn(type: CreatureId, at: LocId) {
    if (this.s.creatures.length >= SCENARIO.difficulty[this.s.difficulty].maxFoes) return;
    const uid = this.s.nextUid++;
    this.s.creatures.push({ uid, type, loc: at, hp: CREATURES[type].hp, stun: 0 });
    this.emit({ e: 'spawn', uid, type, at });
  }
  hurt(c: Creature, n: number) {
    c.hp -= n;
    const dead = c.hp <= 0;
    this.emit({ e: 'hurt', uid: c.uid, n, dead });
    if (dead) {
      this.s.creatures = this.s.creatures.filter((x) => x !== c);
      this.s.stats.slain++;
    }
  }
  apply(effects: readonly Effect[]) {
    for (const f of effects) {
      if (this.s.over) return;
      switch (f.k) {
        case 'hp': this.hp(f.n); break;
        case 'luc': this.luc(f.n); break;
        case 'eco': this.eco(f.n); break;
        case 'tide': this.tide(f.n); break;
        case 'actions': this.s.actions += f.n; this.emit({ e: 'actions', n: f.n }); break;
        case 'noise': this.noise(f.n, f.at); break;
        case 'ecosAt': this.s.ecosAt[f.at] += f.n; this.emit({ e: 'ecosAt', at: f.at, n: f.n }); break;
        case 'item': this.gain(f.id); break;
        case 'spawn': this.spawn(f.creature, f.at ?? this.hero.loc); break;
        case 'move': this.walk(f.to); break;
        case 'hurtHere': for (const c of this.here()) this.hurt(c, f.n); break;
        case 'stunHere': for (const c of this.here()) this.stun(c, f.n); break;
        case 'hush': this.hush(); break;
      }
    }
  }
  stun(c: Creature, n: number) {
    c.stun = Math.max(c.stun, n);
    this.emit({ e: 'stun', uid: c.uid });
  }
  walk(to: LocId) {
    const from = this.hero.loc;
    this.hero.loc = to;
    this.emit({ e: 'walk', from, to });
  }

  // ---------- pruebas ----------
  roll(test: TestSpec, source: TestSource) {
    const dice = Array.from({ length: poolFor(this.s, test.attr, source.t) }, () => this.pick(FACES));
    const freeRerolls = this.hero.id === 'elvira' && this.hero.freeReroll ? 1 : 0;
    this.s.pending = { kind: 'test', test, dice, source, freeRerolls };
    this.emit({ e: 'roll', dice: [...dice], test, source });
    // Si ya no queda nada que repetir, la prueba se resuelve sola.
    if (!dice.includes('sal')) this.accept();
  }
  insist() {
    const p = this.s.pending;
    if (p?.kind !== 'test') throw new RuleError('No hay prueba en curso');
    if (!canInsist(this.s)) throw new RuleError('No puedes insistir');
    if (p.freeRerolls > 0) {
      p.freeRerolls--;
      this.hero.freeReroll = false;
    } else {
      this.luc(-1);
    }
    this.s.stats.insisted++;
    const changed: number[] = [];
    p.dice = p.dice.map((f, i) => {
      if (f !== 'sal') return f;
      changed.push(i);
      return this.pick(FACES);
    });
    this.emit({ e: 'reroll', dice: [...p.dice], changed });
    if (!p.dice.includes('sal')) this.accept();
  }
  accept() {
    const p = this.s.pending;
    if (p?.kind !== 'test') throw new RuleError('No hay prueba en curso');
    const { source, test, dice } = p;
    this.s.pending = null;
    const hits = dice.filter((f) => f === 'luz').length;
    const eyes = dice.filter((f) => f === 'ojo').length;
    const ok = hits >= test.diff;
    this.emit({ e: 'result', ok, hits, source });
    if (eyes && this.hero.id !== 'bautista') this.noise(eyes);
    this.resolve(source, ok, hits);
    this.checkAct();
  }
  resolve(source: TestSource, ok: boolean, hits: number) {
    const s = this.s;
    switch (source.t) {
      case 'search': {
        const n = Math.min(hits, 2, s.ecosAt[this.hero.loc]);
        if (n) { s.ecosAt[this.hero.loc] -= n; this.eco(n); }
        break;
      }
      case 'attack': {
        const c = s.creatures.find((x) => x.uid === source.uid);
        const extra = this.hero.items.reduce((a, i) => a + (ITEMS[i].attackNoise ?? 0), 0);
        this.noise(1 + extra);
        if (c && hits) this.hurt(c, hits + (this.hero.id === 'mateo' ? 1 : 0));
        break;
      }
      case 'slip':
        if (!ok) for (const c of this.here()) if (!s.over && !c.stun) this.strike(c);
        if (!s.over) this.walk(source.to);
        break;
      case 'lamp': {
        if (!hits) break;
        const at = this.hero.loc;
        const progress = Math.min(SCENARIO.lamps.need, (s.lamps[at] ?? 0) + hits);
        s.lamps[at] = progress;
        this.emit({ e: 'lamp', at, progress, lit: progress >= SCENARIO.lamps.need });
        break;
      }
      case 'toll':
        this.noise(1);
        if (!hits) break;
        s.tolls = Math.min(SCENARIO.bell.need, s.tolls + hits);
        this.emit({ e: 'toll', total: s.tolls, n: hits });
        if (s.tolls >= SCENARIO.bell.need) this.end('victoria');
        break;
      case 'choice': {
        const ch = encounterById(source.enc).choices[source.i]!;
        this.emit({ e: 'story', text: (ok ? ch.winText : ch.failText) ?? '' });
        this.apply(ok ? ch.win : ch.fail ?? []);
        this.finishNight();
        break;
      }
    }
  }

  // ---------- actos ----------
  checkAct() {
    const s = this.s;
    if (s.over || s.act !== 2) return;
    if (SCENARIO.lamps.at.every((l) => (s.lamps[l] ?? 0) >= SCENARIO.lamps.need)) this.advance(3);
  }
  advance(act: 2 | 3) {
    this.s.act = act;
    this.emit({ e: 'act', act });
    // Cada acto deja tras de sí algo que ya estaba ahí.
    if (act === 2) this.spawn('zancuda', 'lecho');
    else this.spawn('doblador', 'socavon');
  }

  // ---------- noche ----------
  strike(c: Creature) {
    const d = CREATURES[c.type];
    const guard = this.hero.items.reduce((a, i) => a + (ITEMS[i].guardLuc ?? 0), 0);
    this.emit({ e: 'strike', uid: c.uid });
    this.hp(-d.hitHp);
    if (!this.s.over) this.luc(-Math.max(0, d.hitLuc - guard));
  }
  night() {
    const s = this.s;
    this.emit({ e: 'night' });
    for (const c of s.creatures) {
      const n = CREATURES[c.type].tolls;
      if (n && !c.stun) this.noise(n, c.loc);
    }
    for (const c of [...s.creatures]) {
      if (s.over) return;
      if (c.stun) { c.stun--; continue; }
      if (c.loc === this.hero.loc) { this.strike(c); continue; }
      const goal = this.goalFor(c);
      if (!goal || goal === c.loc) continue;
      const path = route(c.loc, goal).slice(0, CREATURES[c.type].speed);
      // Se detienen al dar contigo: siempre tienes una ronda para reaccionar.
      const stop = path.indexOf(this.hero.loc);
      const steps = stop >= 0 ? path.slice(0, stop + 1) : path;
      if (!steps.length) continue;
      c.loc = steps[steps.length - 1]!;
      this.emit({ e: 'creep', uid: c.uid, path: steps });
    }
    if (s.over) return;
    this.hush();
    if (s.act === 3) this.pulse();
    if (s.over) return;
    if (this.here().length) this.finishNight();
    else this.encounter();
  }
  goalFor(c: Creature): LocId | null {
    if (CREATURES[c.type].hunts) return this.hero.loc;
    let best: LocId | null = null;
    let score = 0;
    for (const l of LOC_IDS) {
      const n = this.s.noise[l] ?? 0;
      if (!n) continue;
      const v = n - route(c.loc, l).length * 0.01;
      if (v > score) { score = v; best = l; }
    }
    return best;
  }
  pulse() {
    this.emit({ e: 'pulse' });
    this.luc(this.hero.loc === SCENARIO.bell.at ? -1 : 0);
    if (!this.s.over && this.s.round % 2 === 0) this.spawn('salobre', SCENARIO.bell.at);
  }
  encounter() {
    const loc = this.hero.loc;
    let deck = this.s.encDecks[loc] ?? [];
    if (!deck.length) deck = this.shuffle(ENCOUNTERS.filter((e) => e.loc === loc).map((e) => e.id));
    const id = deck[0]!;
    this.s.encDecks[loc] = deck.slice(1);
    this.s.pending = { kind: 'encounter', id };
    this.emit({ e: 'encounter', id });
  }
  finishNight() {
    const s = this.s;
    if (s.over) return;
    this.tide(1);
    if (s.over) return;
    const fits = (id: string) => {
      const c = tideCardById(id);
      return s.act >= (c.from ?? 1) && s.act <= (c.to ?? 3);
    };
    let i = s.tideDeck.findIndex(fits);
    if (i < 0) {
      s.tideDeck = this.shuffle(TIDE_CARDS.map((c) => c.id));
      i = s.tideDeck.findIndex(fits);
    }
    const id = s.tideDeck.splice(i, 1)[0]!;
    this.emit({ e: 'tideCard', id });
    this.apply(tideCardById(id).effects);
    if (s.over) return;
    s.round++;
    // Las acciones ganadas durante la noche se suman a las de la ronda nueva.
    s.actions += SCENARIO.actionsPerRound;
    this.hero.freeReroll = true;
    this.emit({ e: 'dawn', round: s.round });
  }

  // ---------- acciones del jugador ----------
  spend() { this.s.actions--; }
  act(a: Action) {
    const s = this.s;
    if (!isLegal(s, a)) throw new RuleError(`Acción no permitida: ${JSON.stringify(a)}`);
    switch (a.a) {
      case 'insist': this.insist(); break;
      case 'accept': this.accept(); break;
      case 'choose': {
        const id = (s.pending as { id: string }).id;
        const ch = encounterById(id).choices[a.i]!;
        s.pending = null;
        if (ch.cost) this.eco(-ch.cost);
        if (ch.test) this.roll(ch.test, { t: 'choice', enc: id, i: a.i });
        else {
          this.emit({ e: 'story', text: ch.winText });
          this.apply(ch.win);
          this.finishNight();
        }
        break;
      }
      case 'move':
        this.spend();
        if (this.here().some((c) => !c.stun)) this.roll({ attr: 'ingenio', diff: 1 }, { t: 'slip', to: a.to });
        else this.walk(a.to);
        break;
      case 'search':
        this.spend();
        this.roll({ attr: 'ingenio', diff: LOCATIONS[this.hero.loc].diff }, { t: 'search' });
        break;
      case 'attack':
        this.spend();
        this.roll({ attr: 'vigor', diff: 1 }, { t: 'attack', uid: a.uid });
        break;
      case 'special': {
        const sp = LOCATIONS[this.hero.loc].special!;
        this.spend();
        if (sp.cost) this.eco(-sp.cost);
        if (sp.sweep) {
          const near = [this.hero.loc, ...LOCATIONS[this.hero.loc].links];
          for (const c of s.creatures) if (near.includes(c.loc)) this.stun(c, 1);
        }
        this.apply(sp.effects);
        break;
      }
      case 'objective':
        this.spend();
        if (s.act === 1) { this.eco(-SCENARIO.decipher.ecos); this.advance(2); }
        else if (s.act === 2) this.roll({ attr: 'temple', diff: 1 }, { t: 'lamp' });
        else this.roll({ attr: 'temple', diff: 1 }, { t: 'toll' });
        break;
      case 'use': {
        const item = ITEMS[a.item];
        this.hero.items.splice(this.hero.items.indexOf(a.item), 1);
        this.emit({ e: 'itemUsed', id: a.item });
        this.apply(item.use!.map((f) => (item.aim && f.k === 'noise' ? { ...f, at: a.at! } : f)));
        break;
      }
      case 'end':
        s.actions = 0;
        this.night();
        break;
    }
    this.checkAct();
  }
}

// ---------- consultas ----------
/** Camino más corto, sin incluir el origen. Precalculado: el mapa no cambia. */
const ROUTES = (() => {
  const all = new Map<string, LocId[]>();
  for (const from of LOC_IDS) {
    const queue: LocId[][] = [[from]];
    const seen = new Set<LocId>([from]);
    while (queue.length) {
      const path = queue.shift()!;
      const last = path[path.length - 1]!;
      all.set(`${from}>${last}`, path.slice(1));
      for (const n of LOCATIONS[last].links) if (!seen.has(n)) { seen.add(n); queue.push([...path, n]); }
    }
  }
  return all;
})();
export const route = (from: LocId, to: LocId): LocId[] => ROUTES.get(`${from}>${to}`)!;

export function poolFor(s: GameState, attr: Attr, on: TestKind): number {
  const bonus = s.hero.items.reduce((a, i) => {
    const d = ITEMS[i].dice;
    return a + (d?.on.includes(on) ? d.n : 0);
  }, 0);
  const power = s.hero.id === 'ines' && (on === 'lamp' || on === 'toll') ? 1 : 0;
  return HEROES[s.hero.id].attrs[attr] + bonus + power;
}

export function canInsist(s: GameState): boolean {
  const p = s.pending;
  if (p?.kind !== 'test' || !p.dice.includes('sal')) return false;
  return p.freeRerolls > 0 || s.hero.luc > 1;
}

export function objectiveReady(s: GameState): boolean {
  if (s.act === 1) return s.hero.loc === SCENARIO.decipher.at && s.hero.ecos >= SCENARIO.decipher.ecos;
  if (s.act === 2) return SCENARIO.lamps.at.includes(s.hero.loc) && (s.lamps[s.hero.loc] ?? 0) < SCENARIO.lamps.need;
  return s.hero.loc === SCENARIO.bell.at;
}

export function isLegal(s: GameState, a: Action): boolean {
  if (s.over) return false;
  if (s.pending) {
    if (s.pending.kind === 'test') return a.a === 'accept' || (a.a === 'insist' && canInsist(s));
    if (a.a !== 'choose') return false;
    const ch = encounterById(s.pending.id).choices[a.i];
    return !!ch && (ch.cost ?? 0) <= s.hero.ecos;
  }
  if (a.a === 'end') return true;
  if (a.a === 'use') return s.hero.items.includes(a.item) && !!ITEMS[a.item].use && (!ITEMS[a.item].aim || !!a.at);
  if (s.actions < 1) return false;
  const here = LOCATIONS[s.hero.loc];
  switch (a.a) {
    case 'move': return here.links.includes(a.to);
    case 'search': return s.ecosAt[s.hero.loc] > 0;
    case 'attack': return s.creatures.some((c) => c.uid === a.uid && c.loc === s.hero.loc);
    case 'special': return !!here.special && (here.special.cost ?? 0) <= s.hero.ecos;
    case 'objective': return objectiveReady(s);
    default: return false;
  }
}

/** Todas las acciones posibles ahora mismo. La usan la interfaz y el simulador. */
export function legalActions(s: GameState): Action[] {
  const all: Action[] = [
    { a: 'accept' }, { a: 'insist' }, { a: 'choose', i: 0 }, { a: 'choose', i: 1 },
    { a: 'objective' }, { a: 'search' }, { a: 'special' }, { a: 'end' },
    ...LOCATIONS[s.hero.loc].links.map((to): Action => ({ a: 'move', to })),
    ...s.creatures.map((c): Action => ({ a: 'attack', uid: c.uid })),
    ...s.hero.items.flatMap((item): Action[] =>
      ITEMS[item].aim ? LOC_IDS.map((at) => ({ a: 'use', item, at })) : [{ a: 'use', item }]),
  ];
  return all.filter((a) => isLegal(s, a));
}

// ---------- entrada pública ----------
export interface Step { state: GameState; events: GameEvent[] }

export function dispatch(state: GameState, action: Action): Step {
  const run = new Run(structuredClone(state));
  run.act(action);
  return { state: run.s, events: run.events };
}

export function newGame(heroId: HeroId, difficulty: Difficulty, seed: number): GameState {
  const def = HEROES[heroId];
  const cfg = SCENARIO.difficulty[difficulty];
  const s: GameState = {
    v: 1, rng: seed | 0, difficulty, round: 1, actions: SCENARIO.actionsPerRound,
    tide: 0, tideMax: cfg.tideMax, act: 1, lamps: {}, tolls: 0,
    hero: { id: heroId, hp: def.hp, luc: def.luc, loc: SCENARIO.start, items: [def.item], ecos: 0, freeReroll: true },
    creatures: [], nextUid: 1, noise: {},
    ecosAt: Object.fromEntries(LOC_IDS.map((l) => [l, LOCATIONS[l].ecos])) as Record<LocId, number>,
    itemDeck: [], tideDeck: [], encDecks: {}, pending: null, over: null,
    stats: { slain: 0, insisted: 0 },
  };
  const run = new Run(s);
  s.itemDeck = run.shuffle(ITEM_IDS.filter((i) => i !== def.item));
  s.tideDeck = run.shuffle(TIDE_CARDS.map((c) => c.id));
  for (const c of cfg.start) run.spawn(c.type, c.at);
  return s;
}
