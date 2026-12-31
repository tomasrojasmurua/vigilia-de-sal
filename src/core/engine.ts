import type {
  Action, Attr, CardId, Creature, CreatureId, Difficulty, Effect, Flag, GameEvent, GameState, HeroId,
  InPlay, LocId, NamedId, OmenId, Trigger, When, Outcome, StoneId, TestKind, TestSource, TestSpec,
} from './types.ts';
import { nextRandom } from './rng.ts';
import { HEROES } from '../content/heroes.ts';
import { CREATURES } from '../content/creatures.ts';
import { CARDS, isBurden, poolOf, COMMON_WEAKNESSES, DECKS } from '../content/cards.ts';
import { BAGS, STONES } from '../content/stones.ts';
import { LOCATIONS, LOC_IDS } from '../content/locations.ts';
import { ENCOUNTERS } from '../content/encounters.ts';
import { PAYBACK, SCENARIO, STORIES, TIDE_CARDS } from '../content/scenario.ts';
import { VOICES } from '../content/story.ts';
import { NAMED, nemesisOf, SETTLE } from '../content/named.ts';
import { SECRETS } from '../content/secrets.ts';

/**
 * Motor de reglas. `dispatch` es puro: recibe un estado y una acción y devuelve
 * un estado nuevo junto con los eventos que la escena debe reproducir.
 */
/** Superar una prueba por este margen es un acierto holgado: rinde el doble. */
export const WIDE = 2;
const ENC = new Map([...ENCOUNTERS, ...Object.values(STORIES)].map((e) => [e.id, e]));
const OMENS = Object.keys(SCENARIO.omens) as OmenId[];
const TIDE = new Map(TIDE_CARDS.map((c) => [c.id, c]));
export const encounterById = (id: string) => ENC.get(id)!;
const SECRET = new Map(SECRETS.map((x) => [x.id, x]));
export const secretById = (id: string) => SECRET.get(id)!;
export const litLamps = (s: GameState) => SCENARIO.lamps.at.filter((l) => (s.lamps[l] ?? 0) >= SCENARIO.lamps.need).length;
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
  /** Criaturas que te tienen trabado. */
  engaged() { return engagedWith(this.s); }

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
    // Cada pista nueva es una voz: la historia avanza en el mismo orden, se busque donde se busque.
    for (let i = 0; i < n && this.s.heard < VOICES.length; i++) this.emit({ e: 'clue', i: this.s.heard++ });
  }
  noise(n: number, at: LocId = this.hero.loc) {
    this.s.noise[at] = (this.s.noise[at] ?? 0) + n;
    this.emit({ e: 'noise', at, n });
  }
  /** `mine`: lo calló el investigador, no el paso de la noche. */
  hush(mine = false) {
    const loud = !silent(this.s);
    if (!Object.keys(this.s.noise).length) return;
    this.s.noise = {};
    this.emit({ e: 'hush' });
    if (mine && loud) this.fire('calla');
  }
  /** Despierta los apoyos que esperan este momento. */
  fire(on: Trigger) {
    for (const p of [...this.hero.play]) {
      const r = CARDS[p.id].react;
      if (this.s.over || r?.on !== on || p.uses < 1) continue;
      p.uses--; this.emit({ e: 'react', id: p.id }); this.apply(r.do);
    }
  }
  /** Aparta las peores piedras. Siempre quedan al menos cuatro en la bolsa. */
  seal(n: number) {
    const worth = (x: StoneId) => (x === 'hondo' ? -99 : stoneMod(this.s, x)), out = [...this.s.bag].sort((a, b) => worth(a) - worth(b)).slice(0, Math.min(n, Math.max(0, this.s.bag.length - 4)));
    for (const x of out) { this.s.bag.splice(this.s.bag.indexOf(x), 1); this.s.sealed.push(x); }
    if (out.length) this.emit({ e: 'seal', stones: out });
  }
  tide(n: number) {
    const next = Math.max(0, Math.min(this.s.tideMax, this.s.tide + n));
    const d = next - this.s.tide;
    if (!d) return;
    this.s.tide = next;
    this.emit({ e: 'tide', n: d, tide: next });
    if (next >= this.s.tideMax) { this.end('marea'); return; }
    // La marea avanza por etapas; bajar no las deshace.
    const st = SCENARIO.tides[this.s.stage];
    if (st && next >= Math.ceil(this.s.tideMax * st.at)) {
      this.emit({ e: 'stage', i: this.s.stage++ });
      this.apply(st.effects);
    }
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
    const card = id ?? this.pick(poolOf(h.id));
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
        else { h.discard.push(id); this.apply(c.onDraw ?? []); }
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
  burden(id: CardId) {
    if (this.hero.play.some((p) => p.id === id)) return;
    this.hero.play.push({ id, uses: 0, hp: 0, luc: 0 });
    this.emit({ e: 'weakness', id });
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
    n = Math.min(n, CREATURES[c.type].cap ?? n);
    c.hp -= n;
    const dead = c.hp <= 0;
    this.emit({ e: 'hurt', uid: c.uid, n, dead });
    if (dead) {
      this.s.creatures = this.s.creatures.filter((x) => x !== c);
      this.s.stats.slain++; this.s.stats.xp += CREATURES[c.type].xp ?? 0;
      this.fire('mata');
      if (CREATURES[c.type].named) this.close(c.type as NamedId, 'caido');
    }
  }
  /** Termina la historia de un enemigo con nombre. */
  close(id: NamedId, how: 'paz' | 'caido') {
    this.s.ends[id] = how; this.emit({ e: 'named', id, how });
    this.apply(how === 'paz' ? NAMED[id].peace.effects : NAMED[id].slain.effects);
  }
  arrive() {
    const id = this.s.due.shift(); if (!id) return;
    // Un personaje de la historia no compite por espacio con las demás criaturas.
    const uid = this.s.nextUid++;
    this.s.creatures.push({ uid, type: id, loc: NAMED[id].at, hp: CREATURES[id].hp, stun: 0 });
    this.emit({ e: 'arrive', id }); this.emit({ e: 'spawn', uid, type: id, at: NAMED[id].at });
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
        case 'bag': this.s.bag.push(f.stone); this.emit({ e: 'bag', stone: f.stone }); break;
        case 'burden': this.burden(f.id); break;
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
        case 'hush': this.hush(true); break;
        case 'seal': this.seal(f.n); break;
        case 'named': { const id = this.s.names.shift(); if (id) this.s.due.push(id); break; }
        case 'if': this.apply(holds(this.s, f.when) ? f.then : f.else ?? []); break;
        case 'drain': {
          const at = this.hero.loc, n = Math.min(f.max, this.s.noise[at] ?? 0); if (!n) break;
          delete this.s.noise[at]; this.emit({ e: 'noise', at, n: 0 });
          if (f.to === 'draw') this.draw(n); else for (const c of this.here()) this.hurt(c, n);
          break;
        }
      }
    }
  }
  sweep() {
    const near = [this.hero.loc, ...LOCATIONS[this.hero.loc].links];
    for (const c of this.s.creatures) if (near.includes(c.loc)) this.stun(c, 1);
  }
  stun(c: Creature, n: number) {
    c.stun = Math.max(c.stun, n);
    this.emit({ e: 'stun', uid: c.uid }); this.fire('ciega');
  }
  walk(to: LocId) {
    const from = this.hero.loc;
    // Lo que te tiene trabado viene contigo.
    const after = this.engaged();
    this.hero.loc = to;
    this.emit({ e: 'walk', from, to });
    for (const c of after) { c.loc = to; this.emit({ e: 'follow', uid: c.uid, to }); }
  }

  // ---------- pruebas ----------
  /** Abre una prueba. Si no hay nada que comprometer, la piedra sale de inmediato. */
  roll(test: TestSpec, source: TestSource) {
    if (this.s.over) return;
    const freeRerolls = this.hero.id === 'elvira' && this.hero.freeReroll ? 1 : 0;
    this.s.pending = { kind: 'test', test, source, freeRerolls, stone: null, insisted: false, skill: 0, added: 0, committed: [] };
    if (!this.hero.hand.some((c) => matching(c, test.attr))) this.cast();
  }
  /** Compromete una carta: suma 1 por cada símbolo que coincida. */
  commit(i: number) {
    const p = this.test(), added = matching(this.hero.hand[i]!, p.test.attr), id = this.toDiscard(i, false);
    p.added += added; p.committed.push(id);
    this.emit({ e: 'commit', id, added });
  }
  cast(again = false) {
    const p = this.test();
    if (!again) { p.skill = skillFor(this.s, p.test.attr, p.source.t) + p.added; this.hero.boost = 0; }
    p.stone = this.pick(this.s.bag);
    const ok = passes(this.s, p.skill, p.test.diff, p.stone);
    this.emit({ e: 'stone', stone: p.stone, mod: stoneMod(this.s, p.stone), skill: p.skill, diff: p.test.diff, ok, again, attr: p.test.attr });
    // Lo que haga la piedra solo ocurre si te quedas con ella. Sin nada que decidir, se resuelve sola.
    if (ok || !canInsist(this.s)) this.accept();
  }
  test() {
    const p = this.s.pending;
    if (p?.kind !== 'test') throw new RuleError('No hay prueba en curso');
    return p;
  }
  /** Devuelve la piedra y saca otra: una vez por prueba, a cambio de lucidez. */
  insist() {
    const p = this.test();
    if (p.freeRerolls > 0) { p.freeRerolls--; this.hero.freeReroll = false; }
    else { p.insisted = true; this.luc(-1); }
    this.s.stats.insisted++;
    this.fire('insiste'); if (this.s.over) return;
    this.cast(true);
  }
  accept() {
    const { source, test, committed, skill, stone } = this.test(), s = this.s;
    const ok = passes(s, skill, test.diff, stone!), margin = skill + stoneMod(s, stone!) - test.diff;
    s.pending = null;
    this.emit({ e: 'result', ok, margin, source });
    if (stone === 'ojo' && this.hero.id !== 'bautista') this.noise(1);
    if (stone === 'campana') this.fire('campana');
    if (stone === 'campana' && !ok) this.luc(-1);
    if (stone === 'ancla') this.apply(HEROES[this.hero.id].anchor.effects);
    if (ok) for (const c of committed) this.apply(CARDS[c].win ?? []);
    if (!s.over) this.resolve(source, ok, margin >= WIDE ? 2 : 1);
    this.checkAct();
  }
  /** `n` es lo que rinde un acierto: 1, o 2 si fue holgado. */
  resolve(source: TestSource, ok: boolean, n: number) {
    const s = this.s;
    switch (source.t) {
      case 'search': {
        const found = ok ? Math.min(n, s.ecosAt[this.hero.loc]) : 0;
        if (found) { s.ecosAt[this.hero.loc] -= found; this.eco(found); if (!s.ecosAt[this.hero.loc]) this.secret(); }
        break;
      }
      case 'attack': {
        const c = s.creatures.find((x) => x.uid === source.uid);
        const damage = attackDamage(s); let extra = 0;
        for (const p of [...this.hero.play]) {
          const d = CARDS[p.id];
          if (!d.bonus?.on.includes('attack') || !active(s, p.id)) continue;
          extra += d.attackNoise ?? 0;
          if (d.uses && --p.uses <= 0) { this.leavePlay(p); this.emit({ e: 'discard', id: p.id }); }
        }
        this.noise(1 + extra);
        if (c && ok) this.hurt(c, damage + n);
        else if (c && CREATURES[c.type].fierce && !c.stun) this.strike(c);
        break;
      }
      case 'slip': {
        const c = s.creatures.find((x) => x.uid === source.uid);
        if (c && ok) this.stun(c, 1);
        else if (c && CREATURES[c.type].alert) this.strike(c);
        break;
      }
      case 'settle': {
        const c = s.creatures.find((x) => x.uid === source.uid); if (!c) break;
        if (!ok) { if (!c.stun) this.strike(c); break; }
        c.calm = Math.min(SETTLE.need, (c.calm ?? 0) + n); this.emit({ e: 'calm', uid: c.uid, n: c.calm });
        if (c.calm < SETTLE.need) break;
        s.creatures = s.creatures.filter((x) => x !== c); s.stats.xp += SETTLE.xp;
        this.emit({ e: 'rest', uid: c.uid }); this.close(c.type as NamedId, 'paz');
        break;
      }
      case 'tide':
        if (!ok) this.apply(tideCardById(source.id).effects);
        this.dawn();
        break;
      case 'lamp': {
        if (!ok) break;
        const at = this.hero.loc;
        const progress = Math.min(SCENARIO.lamps.need, (s.lamps[at] ?? 0) + n);
        s.lamps[at] = progress;
        this.emit({ e: 'lamp', at, progress, lit: progress >= SCENARIO.lamps.need });
        // Cada luz encendida pone algo bueno en la bolsa.
        if (progress >= SCENARIO.lamps.need) this.apply([{ k: 'bag', stone: 'mas' }]);
        break;
      }
      case 'toll':
        this.noise(1);
        if (!ok) break;
        s.tolls = Math.min(s.need, s.tolls + n);
        this.emit({ e: 'toll', total: s.tolls, n });
        if (s.tolls >= s.need) { this.story('final'); break; }
        if (s.tolls >= SCENARIO.unbind.at && s.tolls - n < SCENARIO.unbind.at) { this.emit({ e: 'unbind' }); this.apply(SCENARIO.unbind.effects); for (const f of ['aviso', 'secreto', 'solo'] as const) this.payback(f); }
        break;
      case 'choice': {
        const ch = encounterById(source.enc).choices[source.i]!;
        this.emit({ e: 'story', text: (ok ? ch.winText : ch.failText) ?? '', fx: (ok ? ch.win : ch.fail) ?? [] });
        this.apply(ok ? ch.win : ch.fail ?? []);
        this.finishNight();
        break;
      }
    }
  }

  /** Al agotar un lugar aparece lo que escondía. */
  secret() {
    const at = this.hero.loc, id = this.s.secrets[at]; if (!id) return;
    delete this.s.secrets[at]; const x = secretById(id);
    this.emit({ e: 'secret', id, at }); this.s.stats.xp += x.xp ?? 0; this.apply(x.effects);
  }
  /** Una decisión anterior vuelve. */
  payback(flag: Flag) {
    if (this.s.over || !this.s.flags.includes(flag)) return;
    this.emit({ e: 'payback', flag }); this.apply(PAYBACK[flag]!.effects);
  }
  foe(uid: number) { return this.s.creatures.find((c) => c.uid === uid)!; }

  // ---------- actos ----------
  checkAct() {
    const s = this.s;
    if (s.over || s.pending || s.act !== 2) return;
    if (SCENARIO.lamps.at.every((l) => (s.lamps[l] ?? 0) >= SCENARIO.lamps.need)) this.advance(3);
  }
  advance(act: 2 | 3) {
    if (act === 3) this.s.need = SCENARIO.bell.need + SCENARIO.bell.perDark * (SCENARIO.lamps.at.length - litLamps(this.s));
    this.s.act = act; this.s.stats.xp += SCENARIO.xp.act;
    this.emit({ e: 'act', act });
    if (act === 2) this.apply([{ k: 'named' }]);
    else this.foretell();
    this.story(act === 2 ? 'acto2' : 'acto3');
  }
  /** La historia pregunta y espera la decisión. */
  story(id: keyof typeof STORIES) { this.s.pending = { kind: 'encounter', id }; this.emit({ e: 'encounter', id }); }
  /** El Oyente anuncia su próxima noche. Nunca repite. */
  foretell() {
    this.s.omen = this.pick(OMENS.filter((o) => o !== this.s.omen));
    this.emit({ e: 'omen', omen: this.s.omen });
  }

  // ---------- noche ----------
  strike(c: Creature) {
    const d = CREATURES[c.type];
    const guard = this.hero.play.reduce((a, p) => a + (CARDS[p.id].guardLuc ?? 0), 0);
    this.emit({ e: 'strike', uid: c.uid });
    this.hp(-this.absorb('hp', d.hitHp));
    if (!this.s.over) this.luc(-this.absorb('luc', Math.max(0, d.hitLuc - guard)));
    if (!this.s.over && d.steals && this.hero.ecos) this.eco(-1);
  }
  night() {
    const s = this.s;
    this.emit({ e: 'night' });
    // El mismo cálculo que ve el jugador durante el día.
    const plan = new Map(nightPlan(s).map((p) => [p.uid, p]));
    for (const c of s.creatures) {
      const n = CREATURES[c.type].tolls;
      if (n && !c.stun) this.noise(n, c.loc);
    }
    for (const c of [...s.creatures]) {
      if (s.over) return;
      if (c.stun) { c.stun--; continue; }
      const p = plan.get(c.uid)!, steps = p.path;
      if (p.will === 'golpea') { this.strike(c); continue; }
      if (!steps.length) continue;
      c.loc = steps[steps.length - 1]!;
      this.emit({ e: 'creep', uid: c.uid, path: steps });
    }
    if (s.over) return;
    this.hush();
    if (s.act === 3) this.pulse();
    if (s.over) return;
    // Junto a la campana no hay lugar para nada más.
    if (this.here().length || (s.act === 3 && this.hero.loc === SCENARIO.bell.at)) this.finishNight();
    else this.encounter();
  }
  /** El Oyente cumple lo que anunció. */
  pulse() {
    const omen = this.s.omen!, o = SCENARIO.omens[omen];
    this.emit({ e: 'pulse', omen });
    this.apply(o.always ?? []);
    if (this.hero.loc !== SCENARIO.bell.at || !o.here) return;
    if (this.s.favor && this.s.flags.includes('lamarca')) { this.s.favor = false; this.payback('lamarca'); } else this.apply(o.here);
  }
  encounter() {
    const loc = this.hero.loc;
    let deck = this.s.encDecks[loc] ?? [];
    if (!deck.length) deck = this.shuffle(ENCOUNTERS.filter((e) => e.loc === loc && !e.hero).map((e) => e.id));
    // El encuentro propio del investigador es siempre el primero en su lugar.
    const own = ENCOUNTERS.find((e) => e.loc === loc && e.hero === this.hero.id);
    if (own && !this.s.encDecks[loc]) deck.unshift(own.id);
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
    const card = tideCardById(id);
    if (card.test) { this.roll(card.test, { t: 'tide', id }); return; }
    this.apply(card.effects);
    this.dawn();
  }
  dawn() {
    const s = this.s;
    if (s.over) return;
    s.round++;
    // Las acciones ganadas durante la noche se suman a las de la ronda nueva.
    s.actions += SCENARIO.actionsPerRound;
    this.hero.freeReroll = true;
    this.emit({ e: 'dawn', round: s.round });
    s.bag.push(...s.sealed); s.sealed = [];
    this.arrive();
    // Amanecer: los apoyos se recargan, las debilidades pesan, y llega una carta y una ficha.
    for (const p of [...this.hero.play]) {
      const c = CARDS[p.id];
      if (c.daily) p.uses = c.uses!;
      if (c.dawn) { this.emit({ e: 'weakness', id: p.id }); this.apply(c.dawn); if (s.over) return; }
    }
    this.coins(1);
    this.draw(1);
    if (s.act === 3 && !s.over) this.foretell();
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
  /** Gasta una acción. Con criaturas encima, distraerse cuesta un golpe de cada una. */
  spend(provokes = true) {
    this.s.actions--;
    const foes = provokes ? this.engaged() : [];
    if (foes.length) this.emit({ e: 'provoke' });
    for (const c of foes) if (!this.s.over) this.strike(c);
  }
  act(a: Action) {
    const s = this.s;
    if (!isLegal(s, a)) throw new RuleError(`Acción no permitida: ${JSON.stringify(a)}`);
    if (a.a !== 'redraw') s.canRedraw = false;
    switch (a.a) {
      case 'commit': this.commit(a.i); break;
      case 'cast': this.cast(); break;
      case 'insist': this.insist(); break;
      case 'accept': this.accept(); break;
      case 'choose': {
        const id = (s.pending as { id: string }).id;
        const ch = encounterById(id).choices[a.i]!;
        s.pending = null;
        if (ch.flag) s.flags.push(ch.flag);
        if (id in STORIES) {
          this.emit({ e: 'story', text: ch.winText, fx: ch.win });
          this.apply(ch.win);
          if (id === 'final') { s.stats.xp += SCENARIO.xp.win; this.end('victoria'); }
          break;
        }
        if (ch.cost) this.eco(-ch.cost);
        if (ch.test) this.roll(ch.test, { t: 'choice', enc: id, i: a.i });
        else {
          this.emit({ e: 'story', text: ch.winText, fx: ch.win });
          this.apply(ch.win);
          this.finishNight();
        }
        break;
      }
      case 'move':
        this.spend();
        if (!s.over) this.walk(a.to);
        break;
      case 'evade':
        this.spend(false);
        this.roll({ attr: 'ingenio', diff: CREATURES[this.foe(a.uid).type].evade }, { t: 'slip', uid: a.uid });
        break;
      case 'search':
        this.spend();
        this.roll({ attr: 'ingenio', diff: LOCATIONS[this.hero.loc].diff }, { t: 'search' });
        break;
      case 'attack':
        this.spend(false);
        this.roll({ attr: 'vigor', diff: CREATURES[this.foe(a.uid).type].fight }, { t: 'attack', uid: a.uid });
        break;
      case 'settle': {
        const c = this.foe(a.uid), n = NAMED[c.type as NamedId].settle;
        this.spend(false);
        if (n.cost) this.eco(-n.cost);
        this.roll({ attr: n.attr, diff: settleDiff(s, c.type as NamedId) }, { t: 'settle', uid: a.uid });
        break;
      }
      case 'special': {
        const sp = LOCATIONS[this.hero.loc].special!;
        this.spend(); if (s.over) break;
        if (sp.cost) this.eco(-sp.cost);
        if (sp.sweep) this.sweep();
        this.apply(sp.effects);
        break;
      }
      case 'objective':
        this.spend(); if (s.over) break;
        if (s.act === 1) { this.eco(-SCENARIO.decipher.ecos); this.advance(2); }
        else if (s.act === 2 && s.hero.loc === SCENARIO.bell.at) this.advance(3);
        else if (s.act === 2) this.roll({ attr: 'temple', diff: SCENARIO.lamps.diff }, { t: 'lamp' });
        else this.roll({ attr: 'temple', diff: SCENARIO.bell.diff }, { t: 'toll' });
        break;
      case 'play': {
        const id = this.hero.hand.splice(a.i, 1)[0]!, c = CARDS[id];
        this.hero.coins -= c.cost;
        this.emit({ e: 'played', id });
        // Una carta contra una criatura no te distrae de ella.
        if (!c.fast) this.spend(!c.foe);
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
        this.spend(); if (s.over) break;
        this.coins(-CARDS[p.id].cost);
        // Soltada de verdad: no vuelve al mazo.
        this.hero.play = this.hero.play.filter((x) => x !== p);
        this.emit({ e: 'shed', id: p.id });
        break;
      }
      case 'flee': this.end('huida'); break;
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

/** Nada suena en el pueblo. */
export const silent = (s: GameState) => LOC_IDS.every((l) => !s.noise[l]);
export function holds(s: GameState, w: When): boolean {
  switch (w) {
    case 'ciega': return s.creatures.some((c) => c.loc === s.hero.loc && c.stun > 0);
    case 'silencio': return silent(s);
    case 'ruido': return (s.noise[s.hero.loc] ?? 0) >= 2;
    case 'mano': return s.hero.hand.length >= 5;
  }
}
/** Un apoyo con condición solo suma mientras se cumple. */
export const active = (s: GameState, id: CardId) => { const w = CARDS[id].bonus?.when; return !w || holds(s, w); };
/** Qué tan difícil es resolver a un enemigo con nombre sin pelear. */
export const settleDiff = (s: GameState, id: NamedId) => NAMED[id].settle.diff - (NAMED[id].kin === s.hero.id ? SETTLE.kin : 0);
/** Daño que se suma al de un acierto. */
export const attackDamage = (s: GameState) => (s.hero.id === 'mateo' ? 1 : 0) + s.hero.play.reduce((a, p) => a + (CARDS[p.id].bonus?.on.includes('attack') && active(s, p.id) ? CARDS[p.id].damage ?? 0 : 0), 0);
export interface Plan { uid: number; will: 'golpea' | 'ciega' | 'va' | 'quieta'; path: LocId[] }
/** Lo que hará cada criatura si la noche cayera ahora. */
export function nightPlan(s: GameState): Plan[] {
  const noise = { ...s.noise };
  for (const c of s.creatures) { const n = CREATURES[c.type].tolls; if (n && !c.stun) noise[c.loc] = (noise[c.loc] ?? 0) + n; }
  return s.creatures.map((c): Plan => {
    if (c.stun) return { uid: c.uid, will: 'ciega', path: [] };
    if (c.loc === s.hero.loc) return { uid: c.uid, will: 'golpea', path: [] };
    if (!CREATURES[c.type].speed) return { uid: c.uid, will: 'quieta', path: [] };
    let goal: LocId | null = CREATURES[c.type].hunts ? s.hero.loc : null, score = 0;
    if (!goal) for (const l of LOC_IDS) { const n = noise[l] ?? 0, v = n - route(c.loc, l).length * 0.01; if (n && v > score) { score = v; goal = l; } }
    if (!goal || goal === c.loc) return { uid: c.uid, will: 'quieta', path: [] };
    const path = route(c.loc, goal).slice(0, CREATURES[c.type].speed), stop = path.indexOf(s.hero.loc);
    // Se detienen al dar contigo: siempre tienes una ronda para reaccionar.
    return { uid: c.uid, will: 'va', path: stop >= 0 ? path.slice(0, stop + 1) : path };
  });
}
/** Se puede volver atrás mientras no haya salido nada al azar ni se haya revelado nada. */
export const canUndo = (before: GameState, after: GameState) => !after.over && !after.pending && !before.pending && before.rng === after.rng && before.round === after.round && before.act === after.act
  && before.hero.deck.length === after.hero.deck.length && before.heard === after.heard && before.stage === after.stage;

/** Tu valor en una prueba, antes de comprometer cartas y sacar la piedra. */
export const skillFor = (s: GameState, attr: Attr, on: TestKind) => Math.max(0, skillParts(s, attr, on).reduce((a, p) => a + p.n, 0));
/** De dónde sale tu valor, pieza por pieza. */
export function skillParts(s: GameState, attr: Attr, on: TestKind): { label: string; n: number }[] {
  const parts: { label: string; n: number }[] = [{ label: attr, n: HEROES[s.hero.id].attrs[attr] }];
  if (s.hero.id === 'ines' && (on === 'lamp' || on === 'toll')) parts.push({ label: 'farera', n: 1 });
  for (const p of s.hero.play) { const d = CARDS[p.id].bonus; if (d?.on.includes(on) && active(s, p.id)) parts.push({ label: CARDS[p.id].name, n: d.n }); }
  if (s.hero.boost) parts.push({ label: 'impulso', n: s.hero.boost });
  // La falsa Amalia te habla mientras intentas pensar. Bautista no la oye.
  for (const c of s.creatures) { const a = CREATURES[c.type].aura; if (a && c.loc === s.hero.loc && !c.stun && NAMED[c.type as NamedId].kin !== s.hero.id) parts.push({ label: CREATURES[c.type].name, n: -a }); }
  return parts;
}
/** Lo que suma o resta una piedra ahora mismo. */
export function stoneMod(s: GameState, id: StoneId): number {
  if (id === 'campana') return STONES.campana.mod - s.stage;
  if (id === 'ojo' && s.hero.id === 'bautista') return 0;
  return STONES[id].mod;
}
const passes = (s: GameState, skill: number, diff: number, id: StoneId) => id !== 'hondo' && skill + stoneMod(s, id) >= diff;
/** Probabilidad exacta de superar una prueba con la bolsa actual. */
export const chance = (s: GameState, skill: number, diff: number) => s.bag.filter((x) => passes(s, skill, diff, x)).length / s.bag.length;
/** Criaturas despiertas en tu mismo lugar: te traban hasta que las hieres, las ciegas o te zafas. */
export const engagedWith = (s: GameState) => s.creatures.filter((c) => c.loc === s.hero.loc && !c.stun);

export function canInsist(s: GameState): boolean {
  const p = s.pending;
  if (p?.kind !== 'test' || !p.stone || passes(s, p.skill, p.test.diff, p.stone)) return false;
  return p.freeRerolls > 0 || (!p.insisted && s.hero.luc > 1);
}

/** Símbolos de una carta que sirven para una prueba. */
export const matching = (id: CardId, attr: Attr) => CARDS[id].icons.filter((i) => i === attr).length;
export function canPlay(s: GameState, id: CardId): boolean {
  const c = CARDS[id];
  return c.type !== 'pericia' && c.cost <= s.hero.coins && (!!c.fast || s.actions > 0) && (!c.foe || s.creatures.some((x) => x.loc === s.hero.loc));
}

/** Adónde conviene ir ahora para avanzar en la historia. */
export function destination(s: GameState): LocId | null {
  const near = (ls: readonly LocId[]) => [...ls].sort((a, b) => route(s.hero.loc, a).length - route(s.hero.loc, b).length || s.ecosAt[b] - s.ecosAt[a])[0] ?? null;
  if (s.act === 1) return s.hero.ecos >= SCENARIO.decipher.ecos ? SCENARIO.decipher.at : near(LOC_IDS.filter((l) => s.ecosAt[l] > 0));
  return s.act === 2 ? near(SCENARIO.lamps.at.filter((l) => (s.lamps[l] ?? 0) < SCENARIO.lamps.need)) : SCENARIO.bell.at;
}
export function objectiveReady(s: GameState): boolean {
  if (s.act === 1) return s.hero.loc === SCENARIO.decipher.at && s.hero.ecos >= SCENARIO.decipher.ecos;
  if (s.act === 2) return SCENARIO.lamps.at.includes(s.hero.loc) ? (s.lamps[s.hero.loc] ?? 0) < SCENARIO.lamps.need : s.hero.loc === SCENARIO.bell.at && litLamps(s) >= SCENARIO.bell.minLamps;
  return s.hero.loc === SCENARIO.bell.at;
}

export function isLegal(s: GameState, a: Action): boolean {
  if (s.over) return false;
  if (s.pending) {
    if (s.pending.kind === 'test') {
      const hand = s.hero.hand, attr = s.pending.test.attr;
      if (!s.pending.stone) return a.a === 'cast' || (a.a === 'commit' && a.i in hand && matching(hand[a.i]!, attr) > 0);
      return a.a === 'accept' || (a.a === 'insist' && canInsist(s));
    }
    if (a.a !== 'choose') return false;
    const ch = encounterById(s.pending.id).choices[a.i];
    return !!ch && (ch.cost ?? 0) <= s.hero.ecos;
  }
  if (a.a === 'end') return true;
  if (a.a === 'flee') return !engagedWith(s).length;
  if (a.a === 'redraw') return s.canRedraw;
  if (a.a === 'play') return a.i in s.hero.hand && canPlay(s, s.hero.hand[a.i]!);
  if (a.a === 'use') { const p = s.hero.play.find((x) => x.id === a.card), c = CARDS[a.card]; return !!p && !!c.use && p.uses > 0 && (!c.aim || !!a.at); }
  if (s.actions < 1) return false;
  const here = LOCATIONS[s.hero.loc];
  switch (a.a) {
    case 'move': return here.links.includes(a.to);
    case 'search': return s.ecosAt[s.hero.loc] > 0;
    case 'attack': return s.creatures.some((c) => c.uid === a.uid && c.loc === s.hero.loc);
    case 'evade': return engagedWith(s).some((c) => c.uid === a.uid);
    case 'settle': { const c = s.creatures.find((x) => x.uid === a.uid && x.loc === s.hero.loc); return !!c && !!CREATURES[c.type].named && NAMED[c.type as NamedId].settle.ready(s); }
    case 'draw': return s.hero.deck.length + s.hero.discard.length > 0;
    case 'coin': return true;
    case 'shed': return isBurden(a.card) && s.hero.play.some((p) => p.id === a.card) && s.hero.coins >= CARDS[a.card].cost;
    case 'special': return !!here.special && (here.special.cost ?? 0) <= s.hero.ecos;
    case 'objective': return objectiveReady(s);
    default: return false;
  }
}

/** Todas las acciones de juego posibles ahora mismo; retirarse queda fuera. La usa el simulador. */
export function legalActions(s: GameState): Action[] {
  const all: Action[] = [
    { a: 'accept' }, { a: 'cast' }, { a: 'insist' }, { a: 'choose', i: 0 }, { a: 'choose', i: 1 },
    { a: 'objective' }, { a: 'search' }, { a: 'special' }, { a: 'end' },
    ...LOCATIONS[s.hero.loc].links.map((to): Action => ({ a: 'move', to })),
    ...s.creatures.map((c): Action => ({ a: 'attack', uid: c.uid })),
    ...s.creatures.map((c): Action => ({ a: 'evade', uid: c.uid })), ...s.creatures.map((c): Action => ({ a: 'settle', uid: c.uid })),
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

/** Lo que el investigador trae de noches anteriores. */
export interface Baggage { deck?: readonly CardId[]; scarHp?: number; scarLuc?: number }

export function newGame(heroId: HeroId, difficulty: Difficulty, seed: number, bag: Baggage = {}): GameState {
  const def = HEROES[heroId];
  const cfg = SCENARIO.difficulty[difficulty];
  const s: GameState = {
    v: 8, names: [], due: [], ends: {}, sealed: [], secrets: {}, need: SCENARIO.bell.need, favor: true, heard: 0, flags: [], omen: null, bag: [...BAGS[difficulty]], rng: seed | 0, difficulty, round: 1, actions: SCENARIO.actionsPerRound,
    tide: 0, tideMax: cfg.tideMax, stage: 0, act: 1, lamps: {}, tolls: 0,
    hero: { id: heroId, hp: def.hp - (bag.scarHp ?? 0), luc: def.luc - (bag.scarLuc ?? 0), loc: SCENARIO.start, play: [], hand: [], deck: [...(bag.deck ?? DECKS[heroId].cards), DECKS[heroId].weakness], discard: [], coins: SCENARIO.startCoins, boost: 0, ecos: 0, freeReroll: true },
    creatures: [], nextUid: 1, noise: {},
    ecosAt: Object.fromEntries(LOC_IDS.map((l) => [l, 1])) as Record<LocId, number>,
    canRedraw: true, tideDeck: [], encDecks: {}, pending: null, over: null,
    stats: { slain: 0, insisted: 0, xp: 0 },
  };
  const run = new Run(s);
  s.hero.deck.push(run.pick(COMMON_WEAKNESSES));
  run.openingHand();
  // Cada noche reparte de nuevo las pistas y lo que esconde cada lugar.
  for (let left = SCENARIO.clues.total - LOC_IDS.length; left > 0;) { const l = run.pick(LOC_IDS); if (s.ecosAt[l] < SCENARIO.clues.max) { s.ecosAt[l]++; left--; } }
  const hidden = run.shuffle(SECRETS.map((x) => x.id)); LOC_IDS.forEach((l, i) => { s.secrets[l] = hidden[i]!; });
  s.tideDeck = run.shuffle(TIDE_CARDS.map((c) => c.id));
  // Primero llega quien tiene cuentas pendientes contigo; después, otro cualquiera.
  const mine = nemesisOf(heroId); s.names = [mine, run.pick((Object.keys(NAMED) as NamedId[]).filter((n) => n !== mine))];
  for (const c of cfg.start) run.spawn(c.type, c.at);
  return s;
}
