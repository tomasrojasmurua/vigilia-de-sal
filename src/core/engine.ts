import type {
  Action, Attr, CardId, Creature, CreatureId, Difficulty, Effect, Face, GameEvent, GameState, HeroId,
  InPlay, LocId, Outcome, TestKind, TestSource, TestSpec,
} from './types.ts';
import { nextRandom } from './rng.ts';
import { HEROES } from '../content/heroes.ts';
import { CREATURES } from '../content/creatures.ts';
import { CARDS, CARD_IDS, COMMON_WEAKNESSES, DECKS } from '../content/cards.ts';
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
  coins(n: number) {
    const d = Math.max(-this.hero.coins, n);
    if (!d) return;
    this.hero.coins += d;
    this.emit({ e: 'coins', n: d });
  }
  /** Hallazgo: una carta concreta, o una útil al azar para este investigador. */
  find(id?: CardId) {
    const h = this.hero;
    const card = id ?? this.pick(CARD_IDS.filter((c) => CARDS[c].type !== 'debilidad' && (!CARDS[c].hero || CARDS[c].hero === h.id)));
    if (h.hand.length >= SCENARIO.maxHand) { this.coins(2); return; }
    h.hand.push(card);
    this.emit({ e: 'card', id: card, found: true });
  }
  draw(n: number) {
    const h = this.hero;
    for (let i = 0; i < n && !this.s.over; i++) {
      if (!h.deck.length) {
        // Agotar el mazo cuesta tiempo: se rebaraja y la marea sube.
        if (!h.discard.length) return;
        h.deck = this.shuffle(h.discard); h.discard = [];
        this.emit({ e: 'reshuffle' }); this.tide(1);
        if (this.s.over) return;
      }
      const id = h.deck.shift()!, c = CARDS[id];
      if (c.type === 'debilidad') {
        this.emit({ e: 'weakness', id });
        if (c.dawn) h.play.push({ id, uses: 0, hp: 0, luc: 0 });
        else { h.discard.push(id); this.apply(c.onDraw!); }
      } else if (h.hand.length >= SCENARIO.maxHand) { h.discard.push(id); this.emit({ e: 'discard', id }); }
      else { h.hand.push(id); this.emit({ e: 'card', id, found: false }); }
    }
  }
  discardRandom(n: number) {
    for (let i = 0; i < n && this.hero.hand.length; i++) this.toDiscard(Math.floor(this.random() * this.hero.hand.length), true);
  }
  toDiscard(i: number, tell: boolean): CardId {
    const id = this.hero.hand.splice(i, 1)[0]!;
    this.hero.discard.push(id);
    if (tell) this.emit({ e: 'discard', id });
    return id;
  }
  leavePlay(p: InPlay) { this.hero.play = this.hero.play.filter((x) => x !== p); this.hero.discard.push(p.id); }
  /** Pone un apoyo en juego; si su puesto está lleno, cede el más antiguo. */
  equip(id: CardId) {
    const c = CARDS[id], h = this.hero;
    const same = h.play.filter((p) => CARDS[p.id].slot === c.slot);
    const old = h.play.find((p) => p.id === id) ?? (same.length >= SCENARIO.slots[c.slot!] ? same[0] : undefined);
    if (old) { this.leavePlay(old); this.emit({ e: 'discard', id: old.id }); }
    h.play.push({ id, uses: c.uses ?? 0, hp: c.soak?.hp ?? 0, luc: c.soak?.luc ?? 0 });
  }
  /** Reparte un golpe: primero lo reciben los apoyos que protegen. */
  absorb(kind: 'hp' | 'luc', n: number): number {
    for (const p of [...this.hero.play]) {
      const soak = CARDS[p.id].soak;
      if (!soak || n <= 0 || p[kind] <= 0) continue;
      const take = Math.min(n, p[kind]);
      p[kind] -= take; n -= take;
      const dead = p[kind] === 0 && soak[kind] > 0;
      this.emit({ e: 'soak', id: p.id, dead });
      if (dead) this.leavePlay(p);
    }
    return n;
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
        case 'card': this.find(f.id); break;
        case 'coins': this.coins(f.n); break;
        case 'draw': this.draw(f.n); break;
        case 'discard': this.discardRandom(f.n); break;
        case 'boost': this.hero.boost += f.n; this.emit({ e: 'boost', n: f.n }); break;
        case 'sweep': this.sweep(); break;
        case 'hurtOne': { const c = this.here().sort((a, b) => b.hp - a.hp)[0]; if (c) this.hurt(c, f.n); break; }
        case 'spawn': this.spawn(f.creature, f.at ?? this.hero.loc); break;
        case 'move': this.walk(f.to); break;
        case 'hurtHere': for (const c of this.here()) this.hurt(c, f.n); break;
        case 'stunHere': for (const c of this.here()) this.stun(c, f.n); break;
        case 'hush': this.hush(); break;
      }
    }
  }
  sweep() {
    const near = [this.hero.loc, ...LOCATIONS[this.hero.loc].links];
    for (const c of this.s.creatures) if (near.includes(c.loc)) this.stun(c, 1);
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
    this.hero.boost = 0;
    const freeRerolls = this.hero.id === 'elvira' && this.hero.freeReroll ? 1 : 0;
    this.s.pending = { kind: 'test', test, dice, source, freeRerolls };
    this.emit({ e: 'roll', dice: [...dice], test, source });
    // Si ya no queda nada que mejorar, la prueba se resuelve sola.
    if (!canImprove(this.s)) this.accept();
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
    if (!canImprove(this.s)) this.accept();
  }
  /** Descarta una carta para sumar un dado por cada símbolo que coincida. */
  commit(i: number) {
    const p = this.s.pending;
    if (p?.kind !== 'test') throw new RuleError('No hay prueba en curso');
    const added = matching(this.hero.hand[i]!, p.test.attr), id = this.toDiscard(i, false);
    for (let k = 0; k < added; k++) p.dice.push(this.pick(FACES));
    this.emit({ e: 'commit', id, dice: [...p.dice], added });
    if (!canImprove(this.s)) this.accept();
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
        let extra = 0, damage = this.hero.id === 'mateo' ? 1 : 0;
        for (const p of [...this.hero.play]) {
          const d = CARDS[p.id];
          if (!d.dice?.on.includes('attack')) continue;
          extra += d.attackNoise ?? 0; damage += d.damage ?? 0;
          if (d.uses && --p.uses <= 0) { this.leavePlay(p); this.emit({ e: 'discard', id: p.id }); }
        }
        this.noise(1 + extra);
        if (c && hits) this.hurt(c, hits + damage);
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
    const guard = this.hero.play.reduce((a, p) => a + (CARDS[p.id].guardLuc ?? 0), 0);
    this.emit({ e: 'strike', uid: c.uid });
    this.hp(-this.absorb('hp', d.hitHp));
    if (!this.s.over) this.luc(-this.absorb('luc', Math.max(0, d.hitLuc - guard)));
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
    // Amanecer: los apoyos se recargan, las debilidades pesan, y llega una carta y una ficha.
    for (const p of [...this.hero.play]) {
      const c = CARDS[p.id];
      if (c.daily) p.uses = c.uses!;
      if (c.dawn) { this.emit({ e: 'weakness', id: p.id }); this.apply(c.dawn); if (s.over) return; }
    }
    this.coins(1);
    this.draw(1);
  }

  /** Mano inicial. Las debilidades esperan en el mazo. */
  openingHand() {
    const h = this.hero, good: CardId[] = [];
    h.deck = this.shuffle(h.deck);
    for (let i = 0; i < h.deck.length && good.length < SCENARIO.openingHand;) {
      if (CARDS[h.deck[i]!].type === 'debilidad') i++; else good.push(h.deck.splice(i, 1)[0]!);
    }
    h.deck = this.shuffle(h.deck); h.hand = good;
  }

  // ---------- acciones del jugador ----------
  spend() { this.s.actions--; }
  act(a: Action) {
    const s = this.s;
    if (!isLegal(s, a)) throw new RuleError(`Acción no permitida: ${JSON.stringify(a)}`);
    if (a.a !== 'redraw') s.canRedraw = false;
    switch (a.a) {
      case 'commit': this.commit(a.i); break;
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
        if (sp.sweep) this.sweep();
        this.apply(sp.effects);
        break;
      }
      case 'objective':
        this.spend();
        if (s.act === 1) { this.eco(-SCENARIO.decipher.ecos); this.advance(2); }
        else if (s.act === 2) this.roll({ attr: 'temple', diff: 1 }, { t: 'lamp' });
        else this.roll({ attr: 'temple', diff: 1 }, { t: 'toll' });
        break;
      case 'play': {
        const id = this.hero.hand.splice(a.i, 1)[0]!, c = CARDS[id];
        if (!c.fast) this.spend();
        this.hero.coins -= c.cost;
        this.emit({ e: 'played', id });
        if (c.type === 'apoyo') this.equip(id);
        else { this.apply(c.use!); this.hero.discard.push(id); }
        break;
      }
      case 'use': {
        const p = this.hero.play.find((x) => x.id === a.card)!, c = CARDS[p.id];
        p.uses--;
        this.emit({ e: 'used', id: p.id });
        if (p.uses <= 0 && !c.daily) this.leavePlay(p);
        this.apply(c.use!.map((f) => (c.aim && f.k === 'noise' ? { ...f, at: a.at! } : f)));
        break;
      }
      case 'shed': {
        const p = this.hero.play.find((x) => x.id === a.card)!;
        this.spend(); this.coins(-CARDS[p.id].cost);
        // Soltada de verdad: no vuelve al mazo.
        this.hero.play = this.hero.play.filter((x) => x !== p);
        this.emit({ e: 'shed', id: p.id });
        break;
      }
      case 'draw': this.spend(); this.draw(1); break;
      case 'coin': this.spend(); this.coins(1); break;
      case 'redraw': s.canRedraw = false; this.hero.deck.push(...this.hero.hand); this.hero.hand = []; this.openingHand(); this.emit({ e: 'redraw' }); break;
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
  const bonus = s.hero.boost + s.hero.play.reduce((a, p) => {
    const d = CARDS[p.id].dice;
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

/** Símbolos de una carta que sirven para una prueba. */
export const matching = (id: CardId, attr: Attr) => CARDS[id].icons.filter((i) => i === attr).length;
function canImprove(s: GameState): boolean {
  const p = s.pending;
  return p?.kind === 'test' && (p.dice.includes('sal') || s.hero.hand.some((c) => matching(c, p.test.attr) > 0));
}
export function canPlay(s: GameState, id: CardId): boolean {
  const c = CARDS[id];
  return c.cost <= s.hero.coins && (!!c.fast || s.actions > 0) && (!c.foe || s.creatures.some((x) => x.loc === s.hero.loc));
}

export function objectiveReady(s: GameState): boolean {
  if (s.act === 1) return s.hero.loc === SCENARIO.decipher.at && s.hero.ecos >= SCENARIO.decipher.ecos;
  if (s.act === 2) return SCENARIO.lamps.at.includes(s.hero.loc) && (s.lamps[s.hero.loc] ?? 0) < SCENARIO.lamps.need;
  return s.hero.loc === SCENARIO.bell.at;
}

export function isLegal(s: GameState, a: Action): boolean {
  if (s.over) return false;
  if (s.pending) {
    if (s.pending.kind === 'test') {
      const hand = s.hero.hand, attr = s.pending.test.attr;
      return a.a === 'accept' || (a.a === 'insist' && canInsist(s)) || (a.a === 'commit' && a.i in hand && matching(hand[a.i]!, attr) > 0);
    }
    if (a.a !== 'choose') return false;
    const ch = encounterById(s.pending.id).choices[a.i];
    return !!ch && (ch.cost ?? 0) <= s.hero.ecos;
  }
  if (a.a === 'end') return true;
  if (a.a === 'redraw') return s.canRedraw;
  if (a.a === 'play') return a.i in s.hero.hand && canPlay(s, s.hero.hand[a.i]!);
  if (a.a === 'use') { const p = s.hero.play.find((x) => x.id === a.card), c = CARDS[a.card]; return !!p && !!c.use && p.uses > 0 && (!c.aim || !!a.at); }
  if (s.actions < 1) return false;
  const here = LOCATIONS[s.hero.loc];
  switch (a.a) {
    case 'move': return here.links.includes(a.to);
    case 'search': return s.ecosAt[s.hero.loc] > 0;
    case 'attack': return s.creatures.some((c) => c.uid === a.uid && c.loc === s.hero.loc);
    case 'draw': return s.hero.deck.length + s.hero.discard.length > 0;
    case 'coin': return true;
    case 'shed': return !!CARDS[a.card].dawn && s.hero.play.some((p) => p.id === a.card) && s.hero.coins >= CARDS[a.card].cost;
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
    { a: 'draw' }, { a: 'coin' }, { a: 'redraw' },
    ...s.hero.hand.flatMap((_, i): Action[] => [{ a: 'play', i }, { a: 'commit', i }]),
    ...s.hero.play.flatMap(({ id: card }): Action[] => [{ a: 'shed', card }, ...(CARDS[card].aim ? LOC_IDS.map((at): Action => ({ a: 'use', card, at })) : [{ a: 'use', card } as Action])]),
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
    v: 2, rng: seed | 0, difficulty, round: 1, actions: SCENARIO.actionsPerRound,
    tide: 0, tideMax: cfg.tideMax, act: 1, lamps: {}, tolls: 0,
    hero: { id: heroId, hp: def.hp, luc: def.luc, loc: SCENARIO.start, play: [], hand: [], deck: [...DECKS[heroId].cards, DECKS[heroId].weakness], discard: [], coins: SCENARIO.startCoins, boost: 0, ecos: 0, freeReroll: true },
    creatures: [], nextUid: 1, noise: {},
    ecosAt: Object.fromEntries(LOC_IDS.map((l) => [l, LOCATIONS[l].ecos])) as Record<LocId, number>,
    canRedraw: true, tideDeck: [], encDecks: {}, pending: null, over: null,
    stats: { slain: 0, insisted: 0 },
  };
  const run = new Run(s);
  s.hero.deck.push(run.pick(COMMON_WEAKNESSES));
  run.openingHand();
  s.tideDeck = run.shuffle(TIDE_CARDS.map((c) => c.id));
  for (const c of cfg.start) run.spawn(c.type, c.at);
  return s;
}
