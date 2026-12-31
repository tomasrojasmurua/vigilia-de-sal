import { active, attackDamage, canInsist, canPlay, chance, destination, encounterById, engagedWith, isLegal, litLamps, matching, nightPlan, objectiveReady, route, settleDiff, skillFor, skillParts, stoneMod, tideCardById, WIDE } from '../core/engine.ts';
import type { Action, Attr, CardId, Effect, GameEvent, GameState, LocId, NamedId, StoneId } from '../core/types.ts';
import { CARDS, isBurden } from '../content/cards.ts';
import { CREATURES } from '../content/creatures.ts';
import { HEROES } from '../content/heroes.ts';
import { LOCATIONS, LOC_IDS } from '../content/locations.ts';
import { NAMED, SETTLE } from '../content/named.ts';
import { STONES, STONE_IDS } from '../content/stones.ts';
import { SCENARIO } from '../content/scenario.ts';
import { facts, type Page } from '../content/story.ts';
import type { Stage } from '../render/stage.ts';
import { cardFace, cardMini, flip, foeCard, nightCard, playToken } from './card.ts';
import { button, el } from './dom.ts';
import { icon, type IconId } from './icons.ts';

export interface HudHandlers { act: (a: Action) => void; menu: () => void; aim: (card: CardId | null) => void; deny: () => void; undo: () => void }

/** Resumen en iconos de lo que da la acción de un lugar. */
const gains = (fx: readonly Effect[]) => fx.map((f) => f.k === 'hp' || f.k === 'luc' ? `<em>+${f.n}${icon(f.k)}</em>` : f.k === 'noise' ? `<em>${f.n}${icon('noise')}</em>` : f.k === 'card' ? `<em>+1${icon('mano')}</em>` : '').join('');
/** Lo mismo en palabras, para decir qué dejó un encuentro o una carta. */
export const tell = (fx: readonly Effect[]): string[] => fx.flatMap((f): string[] => {
  const n = (one: string, many: string) => { const v = (f as { n: number }).n; return [`${v < 0 ? '−' : '+'}${Math.abs(v)} ${Math.abs(v) === 1 ? one : many}`]; };
  switch (f.k) {
    case 'hp': return n('de cuerpo', 'de cuerpo'); case 'luc': return n('de lucidez', 'de lucidez'); case 'eco': return n('pista', 'pistas');
    case 'coins': return n('ficha', 'fichas'); case 'actions': return n('acción', 'acciones'); case 'draw': return n('carta', 'cartas');
    // La marea se cuenta en noches: subir es perderlas.
    case 'tide': return [`${f.n < 0 ? '+' : '−'}${Math.abs(f.n)} ${Math.abs(f.n) === 1 ? 'noche' : 'noches'}`];
    case 'noise': return [`${f.n} de ruido${f.at ? ` en ${LOCATIONS[f.at].name}` : ''}`]; case 'hush': return ['Se borra todo el ruido'];
    case 'ecosAt': return [`${f.n === 1 ? '1 pista' : `${f.n} pistas`} en ${LOCATIONS[f.at].name}`];
    case 'card': return ['+1 carta']; case 'bag': return [`Entra en tu bolsa: ${STONES[f.stone].name}`]; case 'spawn': return [`Aparece: ${CREATURES[f.creature].name}`];
    default: return [];
  }
});
/** Las etapas de una ronda, en el orden en que ocurren. */
export type Phase = 'dia' | 'criaturas' | 'encuentro' | 'marea' | 'alba';
const ROUND: { id: Phase; name: string; text: string }[] = [
  { id: 'dia', name: 'Día', text: 'Tienes 3 acciones: moverte, investigar, jugar cartas, atacar.' },
  { id: 'criaturas', name: 'Criaturas', text: 'Las que están contigo te golpean. Las demás van hacia el lugar con más ruido.' },
  { id: 'encuentro', name: 'Encuentro', text: 'Algo te pasa donde terminaste el día, y decides qué hacer. Con una criatura encima, no hay encuentro.' },
  { id: 'marea', name: 'Marea', text: 'El mar se acerca una noche más, y se da vuelta una carta de la noche.' },
  { id: 'alba', name: 'Amanecer', text: 'Robas 1 carta, recibes 1 ficha y recuperas tus acciones.' },
];
const ATTR: Record<Attr, string> = { vigor: 'vigor', ingenio: 'ingenio', temple: 'temple' };
const phaseOf = (s: GameState): Phase => { const p = s.pending; if (!p) return 'dia'; if (p.kind === 'encounter') return encounterById(p.id).loc ? 'encuentro' : 'dia'; return p.source.t === 'tide' ? 'marea' : p.source.t === 'choice' ? 'encuentro' : 'dia'; };
const SHORT: Partial<Record<LocId, string>> = { faro: 'el Faro', capilla: 'la Capilla', socavon: 'el Socavón' };
const join = (l: string[]) => l.length > 1 ? `${l.slice(0, -1).join(', ')} y ${l.at(-1)}` : l[0] ?? '';
const percent = (p: number) => `${Math.round(p * 100)}%`;
const danger = (t: keyof typeof CREATURES) => CREATURES[t].hitHp + CREATURES[t].hitLuc;

/** Interfaz de partida. Dibuja a partir del estado y solo ofrece lo que se puede hacer ahora. */
export class Hud {
  readonly root = el('div', 'hud');
  private readonly face = el('img', 'face');
  private readonly hp = el('div', 'pips hp'); private readonly luc = el('div', 'pips luc');
  private readonly goal = button('goal', '', () => this.notebook(), 'Abrir el cuaderno'); private readonly left = el('div', 'nights'); private readonly tale = el('div', 'scene');
  /** Milisegundos en que un texto recién abierto ignora toques, para no saltarlo sin querer. */
  guard = 320;
  private readonly tide = el('div', 'tide'); private readonly ecos = el('div', 'ecos'); private readonly omen = el('div', 'omen');
  private readonly coins = el('div', 'ecos coins'); private readonly fan = el('div', 'fan'); private readonly play = el('div', 'inplay'); private readonly tray = el('div', 'tray'); private readonly acts = el('div', 'acts'); private readonly panel = el('div', 'panel');
  private readonly tip = el('div', 'tip'); private readonly hint = el('div', 'hint'); private readonly veil = el('div', 'veil');
  private readonly tags = new Map<LocId, HTMLElement>(); private readonly chips = new Map<number, HTMLElement>();
  private readonly tagLayer = el('div', 'tags');
  private readonly placed: { x: number; y: number }[] = [];
  private open: CardId | null = null; private picked = -1; private s: GameState | null = null; private aiming: CardId | null = null; private release: (() => void) | null = null;

  private readonly undo = button('round undo', icon('deshacer'), () => this.on.undo(), 'Deshacer');
  canUndo(yes: boolean) { this.undo.classList.toggle('show', yes); }
  constructor(private readonly on: HudHandlers) {
    this.face.alt = '';
    const top = el('div', 'top', [
      el('div', 'who', [this.face, el('div', 'bars', [this.hp, this.luc])]),
      el('div', 'mid', [this.goal, this.tide, this.left, this.omen]),
      el('div', 'right', [this.undo, this.coins, this.ecos, button('round', icon('menu'), on.menu, 'Menú')]),
    ]);
    for (const l of LOC_IDS) { const t = button('tag', LOCATIONS[l].name, () => { if (!this.aimAt(l)) this.on.act({ a: 'move', to: l }); }); this.tags.set(l, t); this.tagLayer.append(t); }
    this.root.append(this.tagLayer, this.veil, top, this.play, this.fan, this.acts, this.tip, this.hint, this.panel, this.tray, this.tale);
    this.tray.addEventListener('click', (e) => { if (e.target === this.tray) this.closeTray(); });
    this.panel.addEventListener('click', () => this.release?.());
  }
  setFace(url: string, name: string) { this.face.src = url; this.face.alt = name; }

  // ---------- marcadores ----------
  private pips(box: HTMLElement, id: IconId, n: number, max: number) {
    const key = `${n}/${max}`; if (box.dataset.k === key) return;
    const was = Number(box.dataset.k?.split('/')[0] ?? n); box.dataset.k = key;
    box.innerHTML = Array.from({ length: max }, (_, i) => icon(id, i < n ? 'on' : i < was ? 'lost' : '')).join('');
    box.setAttribute('aria-label', `${id === 'hp' ? 'Cuerpo' : 'Lucidez'} ${n} de ${max}`); box.classList.toggle('low', n <= 2);
  }
  /** Actualiza solo los marcadores; se puede llamar a mitad de una secuencia. */
  meters(v: { hp: number; luc: number; ecos: number; coins: number; tide: number }, s: GameState) {
    const d = HEROES[s.hero.id];
    this.pips(this.hp, 'hp', v.hp, d.hp); this.pips(this.luc, 'luc', v.luc, d.luc);
    if (this.ecos.dataset.k !== String(v.ecos)) { this.ecos.dataset.k = String(v.ecos); this.ecos.innerHTML = `${icon('eco')}<b>${v.ecos}</b>`; this.ecos.setAttribute('aria-label', `${v.ecos} pistas`); this.bump(this.ecos); }
    if (this.coins.dataset.k !== String(v.coins)) { this.coins.dataset.k = String(v.coins); this.coins.innerHTML = `${icon('ficha')}<b>${v.coins}</b>`; this.coins.setAttribute('aria-label', `${v.coins} fichas`); this.bump(this.coins); }
    const tk = `${v.tide}/${s.tideMax}`;
    if (this.tide.dataset.k !== tk) {
      this.tide.dataset.k = tk; this.tide.innerHTML = Array.from({ length: s.tideMax }, (_, i) => `<i class="${i < v.tide ? 'on' : ''} ${SCENARIO.tides.some((t) => Math.ceil(s.tideMax * t.at) === i + 1) ? 'mark' : ''}"></i>`).join('');
      this.nights = s.tideMax - v.tide; if (this.step === 'dia') this.drawPhase(s);
      this.tide.setAttribute('aria-label', `Marea ${v.tide} de ${s.tideMax}`); this.tide.classList.toggle('low', s.tideMax - v.tide <= 4); this.bump(this.tide);
    }
  }
  // ---------- en qué momento de la ronda estamos ----------
  private step: Phase = 'dia'; private nights = 0;
  phase(p: Phase, s: GameState) { this.step = p; this.drawPhase(s); }
  private drawPhase(s: GameState) {
    const n = this.nights, day = this.step === 'dia'; this.left.classList.toggle('steps', !day); this.left.classList.toggle('low', day && n <= 4);
    this.left.innerHTML = day ? `<b>Día ${s.round}</b> ${n === 1 ? 'El mar vuelve esta noche' : `El mar vuelve en ${n} noches`}` : ROUND.slice(1).map((r) => `<span class="${r.id === this.step ? 'on' : ''}">${r.name}</span>`).join('');
  }
  /** Lo que acaba de ocurrir y por qué. Queda anotado en el cuaderno. */
  private readonly log: { round: number; text: string }[] = [];
  tell(text: string, round: number) { this.say(text); if (this.log.at(-1)?.text !== text) this.log.push({ round, text }); if (this.log.length > 60) this.log.shift(); }
  /** Las etapas de una ronda, explicadas antes de la primera noche. */
  round(): Promise<void> {
    return new Promise((done) => {
      this.showPanel('note brief cycle', [el('small', '', ['Terminaste el día']), el('h3', '', ['Qué pasa cada noche']), el('ol', 'steps', ROUND.slice(1).map((r) => el('li', '', [], `<b>${r.name}.</b> ${r.text}`))), button('choice gold', 'Entendido', () => this.release?.())]);
      this.onTap(done);
    });
  }
  private bump(e: HTMLElement) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }

  // ---------- turno ----------
  render(s: GameState, busy: boolean) {
    this.s = s; this.root.classList.toggle('busy', busy);
    this.meters({ hp: s.hero.hp, luc: s.hero.luc, ecos: s.hero.ecos, coins: s.hero.coins, tide: s.tide }, s);
    this.progress(s); this.renderTags(s);
    this.omen.textContent = s.omen && !s.over ? SCENARIO.omens[s.omen].text : ''; this.omen.classList.toggle('show', !!s.omen && !s.pending);
    if (!busy) this.phase(phaseOf(s), s);
    this.renderCards(s, busy); this.renderActions(s, busy); this.renderChips(s);
    if (!busy) this.renderPending(s);
  }
  /** Refresca solo el objetivo, a mitad de una secuencia. */
  progress(s: GameState) { this.goal.innerHTML = `${icon('cuaderno')}<span>${this.goalText(s)}</span>`; }
  private goalText(s: GameState) {
    const at = s.hero.loc, ready = objectiveReady(s), to = destination(s);
    if (s.act === 1) {
      if (ready) return 'Tienes las 4 pistas: toca Unir pistas';
      if (s.hero.ecos >= SCENARIO.decipher.ecos) return 'Lleva tus pistas al Observatorio';
      return `Pistas ${s.hero.ecos} de ${SCENARIO.decipher.ecos}: ${to === at ? 'investiga aquí' : to ? `busca en ${LOCATIONS[to].name}` : 'búscalas en los encuentros'}`;
    }
    if (s.act === 2) return ready && at !== SCENARIO.bell.at ? `Enciende esta luz: ${s.lamps[at] ?? 0} de ${SCENARIO.lamps.need}` : `Enciende ${join(SCENARIO.lamps.at.filter((l) => (s.lamps[l] ?? 0) < SCENARIO.lamps.need).map((l) => SHORT[l]!))}`;
    return `${ready ? 'Tañe la campana' : 'Ve al Salar y tañe la campana'}: ${s.tolls} de ${s.need}`;
  }
  /** Cada destino dice cuántas pistas quedan ahí, y el que acerca al objetivo va marcado. */
  private renderTags(s: GameState) {
    const secret = (l: LocId) => !!s.secrets[l];
    const to = destination(s), step = to && to !== s.hero.loc ? route(s.hero.loc, to)[0] : null, hunting = s.act === 1 && s.hero.ecos < SCENARIO.decipher.ecos;
    for (const [l, t] of this.tags) {
      const n = hunting ? s.ecosAt[l] : 0, key = `${n}|${step === l}|${secret(l)}`; if (t.dataset.k === key) continue; t.dataset.k = key;
      t.classList.toggle('next', step === l); t.innerHTML = `${LOCATIONS[l].name}${n ? `<span class="gems">${icon('eco')}${n}</span>` : ''}${secret(l) && !n ? `<span class="gems hid">${icon('ojo')}</span>` : ''}`;
      t.setAttribute('aria-label', `${LOCATIONS[l].name}${n ? `, ${n} ${n === 1 ? 'pista' : 'pistas'}` : ''}${step === l ? ', hacia tu objetivo' : ''}`);
    }
  }
  private renderActions(s: GameState, busy: boolean) {
    this.acts.replaceChildren();
    if (busy || s.pending || s.over || this.aiming) return;
    const add = (id: IconId, label: string, a: Action, cls = '', sub = '') => this.acts.append(button(`act ${cls}`, `${icon(id)}<span>${label}${sub}</span>`, () => this.on.act(a)));
    const odds = (attr: Attr, k: Parameters<typeof skillFor>[2], diff: number) => `<em>${percent(chance(s, skillFor(s, attr, k), diff))}</em>`;
    const foes = s.creatures.filter((c) => c.loc === s.hero.loc).sort((a, b) => a.hp - b.hp);
    // Con criaturas encima, lo que no sea atacar o zafarse provoca un golpe: la garra lo avisa.
    const bound = engagedWith(s).sort((a, b) => danger(b.type) - danger(a.type)), risk = bound.length ? 'risk' : '';
    this.root.classList.toggle('bound', !!bound.length);
    const dark = SCENARIO.lamps.at.length - litLamps(s);
    if (s.actions > 0) {
      if (foes[0]) add('vigor', 'Atacar', { a: 'attack', uid: foes[0].uid }, 'hot', odds('vigor', 'attack', CREATURES[foes[0].type].fight));
      if (bound[0]) add('zafarse', 'Zafarse', { a: 'evade', uid: bound[0].uid }, '', odds('ingenio', 'slip', CREATURES[bound[0].type].evade));
      const soul = foes.find((c) => CREATURES[c.type].named);
      if (soul) {
        const id = soul.type as NamedId, n = NAMED[id].settle, ok = n.ready(s);
        add('temple', n.label, { a: 'settle', uid: soul.uid }, 'peace', ok ? `<em>${percent(chance(s, skillFor(s, n.attr, 'settle'), settleDiff(s, id)))}${soul.calm ? ` · ${soul.calm} de ${SETTLE.need}` : ''}</em>` : `<em>${n.missing}</em>`);
        (this.acts.lastElementChild as HTMLButtonElement).disabled = !ok;
      }
      if (objectiveReady(s)) add('goal', s.act === 2 && s.hero.loc === SCENARIO.bell.at ? 'Ir a la campana' : SCENARIO.acts[s.act].button, { a: 'objective' }, `${s.act === 2 && s.hero.loc === SCENARIO.bell.at ? '' : 'gold'} ${risk}`, s.act === 1 ? '' : s.act === 2 && s.hero.loc === SCENARIO.bell.at ? `<em>+${dark * SCENARIO.bell.perDark} toques</em>` : s.act === 2 ? odds('temple', 'lamp', SCENARIO.lamps.diff) : odds('temple', 'toll', SCENARIO.bell.diff));
      else if (s.act === 1 && s.hero.loc === SCENARIO.decipher.at) { add('goal', SCENARIO.acts[1].button, { a: 'objective' }, '', `<em>${s.hero.ecos} de ${SCENARIO.decipher.ecos}</em>`); (this.acts.lastElementChild as HTMLButtonElement).disabled = true; }
      if (isLegal(s, { a: 'search' })) add('search', 'Investigar', { a: 'search' }, `${s.act === 1 && s.hero.ecos < SCENARIO.decipher.ecos ? 'gold' : ''} ${risk}`, odds('ingenio', 'search', LOCATIONS[s.hero.loc].diff));
      const sp = LOCATIONS[s.hero.loc].special;
      if (sp && isLegal(s, { a: 'special' })) add('special', sp.label, { a: 'special' }, risk, `${sp.cost ? `<em>−${sp.cost}${icon('eco')}</em>` : ''}${gains(sp.effects)}`);
    }
    const end = button(`act end ${s.actions ? '' : 'gold'}`, `${icon('end')}<span>Terminar día</span><div class="left">${Array.from({ length: Math.max(3, s.actions) }, (_, i) => `<i class="${i < s.actions ? 'on' : ''}"></i>`).join('')}</div>`, () => this.on.act({ a: 'end' }), `Terminar la ronda. Quedan ${s.actions} acciones`);
    this.acts.append(end);
    this.fan.classList.toggle('tight', this.acts.childElementCount > 5 && s.hero.hand.length > 5);
  }
  private renderCards(s: GameState, busy: boolean) {
    const test = s.pending?.kind === 'test' ? s.pending : null, testing = test?.test.attr ?? null;
    this.fan.classList.toggle('many', s.hero.hand.length > 5); this.root.classList.toggle('cast', !!test?.stone);
    // Abanico: en tu turno abre la mano; en una prueba, tocar una carta que sirve la compromete antes de lanzar.
    this.fan.replaceChildren(...s.hero.hand.map((id, i) => {
      const good = testing ? !test!.stone && matching(id, testing) > 0 : !s.pending && canPlay(s, id);
      return cardMini(id, good ? 'good' : '', () => { if (busy) return; if (testing) { if (good) this.on.act({ a: 'commit', i }); else this.on.deny(); } else this.openTray(i); });
    }));
    if (!s.hero.hand.length && !testing) this.fan.append(button('mini empty', icon('mano'), () => { if (!busy) this.openTray(-1); }, 'Abrir mano'));
    if (this.open && !s.hero.play.some((p) => p.id === this.open)) this.open = null;
    this.play.replaceChildren(...s.hero.play.map((p) => playToken(p, `${this.open === p.id ? 'open' : ''} ${CARDS[p.id].bonus?.when ? (active(s, p.id) ? 'lit' : 'off') : ''}`, () => { this.open = this.open === p.id ? null : p.id; this.setAim(null); this.render(this.s!, busy); })));
    if (busy || s.pending) this.closeTray(); else if (this.tray.classList.contains('show')) this.drawTray();
    this.tip.replaceChildren(); this.tip.classList.toggle('show', !!this.open && !busy && !this.aiming);
    if (!this.open || busy || this.aiming) return;
    const id = this.open, c = CARDS[id], p = s.hero.play.find((x) => x.id === id)!;
    this.tip.append(el('b', '', [c.name]), el('p', '', [c.text]));
    if (c.bonus?.when) this.tip.append(el('p', 'soaks', [active(s, id) ? 'Ahora está activa.' : 'Ahora no se cumple.']));
    if (c.soak) this.tip.append(el('p', 'soaks', [], `${icon('hp')}${p.hp} ${icon('luc')}${p.luc}`));
    if (s.pending) return;
    if (c.use) { const b = button('small', c.daily && !p.uses ? 'Usado esta ronda' : 'Usar', () => { if (c.aim) { this.setAim(id); this.render(this.s!, false); } else { this.open = null; this.on.act({ a: 'use', card: id }); } }); b.disabled = p.uses < 1; this.tip.append(b); }
    if (isBurden(id)) { const b = button('small', `Soltar: 1 acción y ${c.cost}${icon('ficha')}`, () => { this.open = null; this.on.act({ a: 'shed', card: id }); }); b.disabled = !isLegal(s, { a: 'shed', card: id }); this.tip.append(b); }
  }
  private openTray(i: number) { this.picked = i; this.open = null; this.tray.classList.add('show'); this.render(this.s!, false); this.tray.querySelector('.picked')?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  closeTray() { this.tray.classList.remove('show'); this.picked = -1; }
  private drawTray() {
    const s = this.s!, h = s.hero, x = this.tray.querySelector('.cards')?.scrollLeft ?? 0;
    const bound = engagedWith(s).length > 0;
    const go = (a: Action, html: string, safe = false) => { const b = button(`choice ${bound && !safe ? 'risk' : ''}`, html, () => { this.closeTray(); this.on.act(a); }); b.disabled = !isLegal(s, a); return b; };
    const cards = el('div', 'cards', h.hand.map((id, i) => cardFace(id, { cls: `${i === this.picked ? 'picked' : ''} ${canPlay(s, id) ? '' : 'dim'}`, onTap: () => { this.picked = i; this.drawTray(); } })));
    const id = h.hand[this.picked], c = id && CARDS[id], main = el('div', 'row');
    if (c) {
      if (c.type === 'pericia') main.append(el('small', 'why', ['Se compromete en una prueba']));
      else {
      const b = go({ a: 'play', i: this.picked }, `<span>Jugar</span><em>−${c.cost}${icon('ficha')}${c.fast ? '' : ' · 1 acción'}</em>`, c.fast || c.foe); b.classList.add('gold'); main.append(b);
      if (b.disabled) main.append(el('small', 'why', [c.cost > h.coins ? 'Te faltan fichas' : c.foe && !s.creatures.some((q) => q.loc === h.loc) ? 'Necesita una criatura aquí' : 'Sin acciones']));
      }
    } else main.append(el('small', 'why', [h.hand.length ? 'Toca una carta' : 'No tienes cartas en la mano']));
    this.tray.replaceChildren(el('div', 'row', [go({ a: 'draw' }, `<span>Robar carta</span><em>1 acción</em>`), go({ a: 'coin' }, `<span>Pedir ficha</span><em>1 acción</em>`), s.canRedraw ? go({ a: 'redraw' }, '<span>Cambiar mano</span>', true) : null, button('round', '✕', () => this.closeTray(), 'Cerrar')]), cards, main);
    cards.scrollLeft = x;
  }
  /** Enseña una carta un momento, o hasta que se toque. */
  showCard(id: CardId, seconds: number, back?: 'propia' | 'noche', kick = ''): Promise<void> {
    return new Promise((done) => {
      this.showPanel('cardshow', [kick ? el('small', 'kick', [kick]) : null, back ? flip(cardFace(id), back) : cardFace(id)]); if (seconds < 1.5) this.veil.classList.remove('show');
      const end = () => { clearTimeout(t); this.hidePanel(); done(); }, t = setTimeout(end, seconds * 1000); this.release = end;
    });
  }
  /** Vuelve una carta de la noche y espera un toque, o el tiempo de lectura. */
  night(c: Parameters<typeof nightCard>[0]): Promise<void> {
    return new Promise((done) => {
      this.showPanel('cardshow', [el('small', 'kick', [`Carta de la noche · se da vuelta una cada noche${c.rule ? ' · hay que superarla' : ''}`]), flip(nightCard(c), 'noche')]);
      this.onTap(done);
    });
  }
  /** Carta de una criatura en juego. Se cierra con un toque. */
  private foe(uid: number) {
    const c = this.s?.creatures.find((x) => x.uid === uid); if (!c || this.s!.pending || this.root.classList.contains('busy')) return;
    const box = el('div', 'tray show', [foeCard(c.type, c.hp, this.s!.hero.id)]); box.addEventListener('click', () => box.remove()); this.root.append(box);
  }
  private setAim(id: CardId | null) { if (this.aiming === id) return; this.aiming = id; this.say(id ? 'Elige dónde sonará' : ''); this.on.aim(id); }
  /** Toque en el mapa mientras se apunta un objeto. */
  aimAt(loc: LocId): boolean { const id = this.aiming; if (!id) return false; this.open = null; this.setAim(null); this.on.act({ a: 'use', card: id, at: loc }); return true; }
  closeTip() { if (!this.open) return; this.open = null; this.setAim(null); if (this.s) this.render(this.s, false); }

  // ---------- decisiones ----------
  private renderPending(s: GameState) {
    const p = s.pending; this.release = null;
    if (!p) { this.hidePanel(); return; }
    if (p.kind === 'encounter') {
      const e = encounterById(p.id);
      this.showPanel('story', [
        el('small', 'kick', [e.loc ? 'Encuentro · uno cada noche, donde terminas el día' : 'Una decisión que la historia recordará']), el('h3', '', [e.title ?? LOCATIONS[e.loc!].name]), el('p', '', [e.text]),
        el('div', 'choices', e.choices.map((c, i) => {
          const b = button('choice', '', () => this.on.act({ a: 'choose', i })); b.append(el('span', '', [c.label]));
          if (c.test) b.append(el('em', '', [], `${icon(c.test.attr)}${percent(chance(s, skillFor(s, c.test.attr, 'choice'), c.test.diff))}`));
          b.disabled = (c.cost ?? 0) > s.hero.ecos; return b;
        })),
      ]);
      return;
    }
    if (!p.stone) {
      // Antes de sacar: probabilidad actual y cartas por comprometer.
      const n = skillFor(s, p.test.attr, p.source.t) + p.added;
      this.showPanel('test', [el('div', 'sum odds', [], `<b>${percent(chance(s, n, p.test.diff))}</b><small>${icon(p.test.attr)}${n} contra ${p.test.diff}</small>`),
        button('choice gold', '<span>Sacar piedra</span>', () => this.on.act({ a: 'cast' })), button('round', icon('bolsa'), () => this.showBag(), 'Ver qué hay en la bolsa'), el('div', 'stakes', [], `${this.reason(s, n)}${this.stakes(s, n)}`)]);
      return;
    }
    const free = p.freeRerolls > 0;
    const insist = button('choice', `<span>Otra piedra</span><em>${free ? 'gratis' : `−1${icon('luc')}`}</em>`, () => this.on.act({ a: 'insist' }), `Insistir: devuelve la piedra y saca otra ${free ? 'gratis' : 'por 1 de lucidez'}`);
    insist.disabled = !canInsist(s);
    this.showPanel('test', [this.sum(p.skill, p.stone, stoneMod(s, p.stone), p.test.diff, false), insist, button('choice', '<span>Aceptar</span>', () => this.on.act({ a: 'accept' }))]);
  }
  /** Qué se está intentando, con qué valor y cuánto hace falta. */
  private reason(s: GameState, n: number): string {
    const p = s.pending; if (p?.kind !== 'test') return '';
    const src = p.source, foe = 'uid' in src ? s.creatures.find((c) => c.uid === src.uid) : undefined;
    const what = { search: 'Investigas', attack: `Atacas: ${foe ? CREATURES[foe.type].name : ''}`, slip: `Te zafas: ${foe ? CREATURES[foe.type].name : ''}`, settle: foe ? NAMED[foe.type as NamedId]?.settle.label ?? '' : '', lamp: 'Enciendes la luz', toll: 'Tañes la campana', choice: 'Lo que decidiste pide una prueba', tide: src.t === 'tide' ? tideCardById(src.id).title : '' }[src.t];
    const parts = [...skillParts(s, p.test.attr, src.t), ...(p.added ? [{ label: 'cartas', n: p.added }] : [])];
    const sum = parts.length > 1 ? ` (${parts.map((x, i) => `${i ? (x.n < 0 ? '−' : '+') : ''}${Math.abs(x.n)} ${x.label}`).join(' ')})` : ` de ${ATTR[p.test.attr]}`;
    return `<span class="reason"><b>${what}.</b> Tienes ${n}${sum}. Con la piedra, debes llegar a ${p.test.diff}.</span>`;
  }
  /** Qué se gana y qué se arriesga, antes de meter la mano en la bolsa. */
  private stakes(s: GameState, n: number): string {
    const p = s.pending; if (p?.kind !== 'test') return '';
    const wide = percent(chance(s, n - WIDE, p.test.diff)), more = (x: string) => `<i>${x} si te sobran ${WIDE} (${wide})</i>`, src = p.source;
    const foe = src.t === 'attack' || src.t === 'slip' ? s.creatures.find((c) => c.uid === src.uid) : undefined, d = foe && CREATURES[foe.type];
    const line = (yes: string, no: string) => `<span><b>Si aciertas:</b> ${yes}</span><span><b>Si fallas:</b> ${no}</span>`;
    switch (src.t) {
      case 'search': return line(`1 pista${s.ecosAt[s.hero.loc] > 1 ? `, ${more('2')}` : s.secrets[s.hero.loc] ? ' y lo que esconde este lugar' : ''}`, 'nada');
      case 'attack': { const hit = 1 + attackDamage(s); return line(`${hit} de daño, ${more(String(hit + 1))}`, d?.fierce && !foe?.stun ? 'te devuelve el golpe' : 'nada'); }
      case 'slip': return line('la ciegas por esta noche y quedas libre', d?.alert ? 'te golpea' : 'te sigue teniendo');
      case 'settle': return line(`${SETTLE.need - (foe?.calm ?? 0) > 1 ? `1 de ${SETTLE.need} aciertos, ${more('los 2')}` : 'queda resuelto sin pelear'}`, foe?.stun ? 'nada' : 'te golpea');
      case 'lamp': return line(`1 avance, ${more('2')}`, 'nada');
      case 'toll': return line(`1 toque, ${more('2')}`, 'solo haces ruido');
      case 'tide': { const c = tideCardById(src.id); return line('no pasa nada', c.effects.some((f) => f.k === 'burden') ? 'la carga se queda contigo' : tell(c.effects).join(' y ')); }
      default: return '';
    }
  }
  private sum(skill: number, stone: StoneId, mod: number, diff: number, ok: boolean) {
    const total = stone === 'hondo' ? 'Hondo' : `${skill} ${mod < 0 ? '−' : '+'} ${Math.abs(mod)} = <b>${Math.max(0, skill + mod)}</b>`;
    return el('div', `sum ${ok ? 'ok' : ''}`, [], `${total}<small>contra ${diff}</small>`);
  }
  /** La cuenta de la prueba, primero sin la piedra y luego completa. */
  showSum(e: Extract<GameEvent, { e: 'stone' }>, landed = false) {
    this.root.classList.add('cast');
    this.showPanel('test', [landed ? this.sum(e.skill, e.stone, e.mod, e.diff, e.ok) : el('div', 'sum odds', [], `<b>${icon(e.attr)}${e.skill}</b><small>contra ${e.diff}</small>`)]);
  }
  /** Contenido de la bolsa, agrupado. */
  showBag() {
    const s = this.s!, box = el('div', 'tray show bagview', [el('h3', '', [`En la bolsa hay ${s.bag.length} piedras`]),
      el('div', 'stones', STONE_IDS.flatMap((id) => { const n = s.bag.filter((x) => x === id).length, d = STONES[id]; return n ? [el('div', `stone ${id}`, [], `<b>${id === d.mark ? icon(id as 'ojo') : d.mark}</b><i>×${n}</i>`)] : []; })),
      el('ul', '', (['ojo', 'campana', 'ancla', 'hondo'] as const).filter((id) => s.bag.includes(id)).map((id) => el('li', '', [el('b', '', [STONES[id].name]), ` ${id === 'ancla' ? `+1, y ${HEROES[s.hero.id].anchor.text}.` : STONES[id].text}`]))),
      button('big gold', 'Volver', () => box.remove())]);
    this.root.append(box);
  }
  private showPanel(cls: string, kids: (HTMLElement | null)[]) { this.panel.className = `panel show ${cls}`; this.panel.replaceChildren(...kids.filter((k) => k !== null)); this.veil.classList.toggle('show', cls !== 'test'); this.root.classList.toggle('testing', cls === 'test'); this.root.classList.toggle('reading', /^(note|story)/.test(cls)); }
  hidePanel() { this.panel.className = 'panel'; this.root.classList.remove('testing', 'reading'); this.veil.classList.remove('show'); this.release = null; }
  /** Muestra un texto y espera un toque, o el tiempo de lectura. */
  read(title: string, text: string, cls = '', rule = '', kick = ''): Promise<void> {
    return new Promise((done) => {
      this.showPanel(`note ${cls}`, [kick ? el('small', 'kick', [kick]) : null, title ? el('h3', '', [title]) : null, el('p', '', [text]), rule ? el('p', 'rule', [rule]) : null, el('div', 'go', ['Toca para seguir'])]);
      this.onTap(done);
    });
  }
  /** Los textos esperan siempre al lector. */
  private onTap(done: () => void) { const from = performance.now(); this.release = () => { if (performance.now() - from < this.guard) return; this.hidePanel(); done(); }; }
  /** Una pista: dónde estaba, quién habla, y qué queda anotado. */
  voice(find: string, v: { who: string; text: string; fact: string }): Promise<void> {
    return new Promise((done) => {
      this.showPanel('note voice', [el('small', '', [`Pista · ${find}`]), el('h3', '', [v.who]), el('p', '', [v.text]), el('div', 'fact', [], `${icon('cuaderno')}<span>${v.fact}</span>`), el('div', 'go', ['Toca para seguir'])]);
      this.onTap(done);
    });
  }
  /** Ficha de una criatura que aparece por primera vez. */
  meet(type: keyof typeof CREATURES, s: GameState): Promise<void> { return new Promise((done) => { this.showPanel('cardshow', [el('small', 'kick', [CREATURES[type].named ? 'Enemigo con nombre · es único y tiene su historia' : 'Criatura nueva']), foeCard(type, undefined, s.hero.id)]); this.onTap(done); }); }
  /** Escena a pantalla completa, página a página. Se puede saltar entera. */
  async scene(pages: readonly Page[], onPage: (p: Page) => void) {
    this.root.classList.add('telling'); this.tale.classList.add('show'); let skip = false;
    for (let i = 0; i < pages.length && !skip; i++) {
      const p = pages[i]!; onPage(p);
      await new Promise<void>((next) => {
        const from = performance.now(), jump = pages.length > 1 && i < pages.length - 1 ? button('skip', 'Saltar', () => { skip = true; next(); }) : null;
        this.tale.replaceChildren(el('div', 'words', [p.title ? el('h2', '', [p.title]) : null, p.who ? el('h4', '', [p.who]) : null, el('p', '', [p.text]), el('div', 'go', ['Toca para seguir'])]), ...(jump ? [jump] : []));
        this.tale.onclick = () => { if (performance.now() - from >= this.guard) next(); };
      });
    }
    this.tale.onclick = null; this.tale.classList.remove('show'); this.tale.replaceChildren(); this.root.classList.remove('telling');
  }
  private steps(s: GameState) {
    // El paso actual va resaltado; los cumplidos, tachados.
    const now = s.act === 1 ? (s.hero.ecos < SCENARIO.decipher.ecos ? 0 : objectiveReady(s) ? 2 : 1) : objectiveReady(s) ? 1 : 0;
    return el('ol', 'steps', SCENARIO.acts[s.act].steps.map((t, i) => el('li', i === now ? 'now' : i < now ? 'done' : '', [t])));
  }
  /** Al empezar un acto: qué hay que hacer, paso a paso. */
  brief(s: GameState): Promise<void> {
    return new Promise((done) => {
      this.showPanel('note brief', [el('small', '', [`Acto ${s.act} de 3`]), el('h3', '', [SCENARIO.acts[s.act].title]), this.steps(s), button('choice gold', 'Entendido', () => this.release?.())]);
      this.onTap(done);
    });
  }
  /** Cuaderno: qué hacer ahora y qué se sabe. */
  private notebook() {
    const s = this.s; if (!s || s.over || this.root.querySelector('.book')) return;
    const n = s.tideMax - s.tide, known = facts(s), body = el('div', 'known'), bar = el('div', 'modes'), side = el('section', 'pages', [bar, body]);
    const pages: Record<string, () => HTMLElement[]> = {
      'Qué pasó': () => (this.log.length ? this.log.map((x, i) => el('div', 'fact', [x.round !== this.log[i - 1]?.round ? el('small', '', [`Día ${x.round}`]) : null, el('p', 'plain', [x.text])])) : [el('p', 'why', ['Todavía nada. Aquí queda anotado todo lo que ocurre, y por qué.'])]),
      'Qué sabes': () => (known.length ? known.map((f) => el('div', 'fact', [f.who ? el('small', '', [f.who]) : null, el('p', '', [f.text])])) : [el('p', 'why', ['Todavía nada. Lo que descubras quedará escrito aquí.'])]),
      'Una ronda': () => ROUND.map((r) => el('div', 'fact', [el('small', '', [r.name]), el('p', 'plain', [r.text])])),
    };
    const turn = (name: string) => { body.replaceChildren(...pages[name]!()); bar.replaceChildren(...Object.keys(pages).map((k) => button(k === name ? 'on' : '', k, () => turn(k)))); body.scrollTop = name === 'Una ronda' ? 0 : body.scrollHeight; };
    const box = el('div', 'tray show book', [
      el('section', '', [el('small', '', [`Acto ${s.act} de 3`]), el('h3', '', [SCENARIO.acts[s.act].title]), this.steps(s),
        el('p', 'nights', [`El Oyente está por soltar el aire. ${n === 1 ? 'Queda 1 noche' : `Quedan ${n} noches`} antes de que el mar caiga sobre el pueblo.`])]),
      side,
      button('round', '✕', () => box.remove(), 'Cerrar cuaderno'),
    ]);
    box.addEventListener('click', (e) => { if (e.target === box) box.remove(); }); this.root.append(box); turn(this.log.length ? 'Qué pasó' : 'Qué sabes');
  }
  say(text: string) { this.hint.textContent = text; this.hint.classList.toggle('show', !!text); }

  // ---------- etiquetas sobre la escena ----------
  private renderChips(s: GameState) {
    for (const [uid, e] of this.chips) if (!s.creatures.some((c) => c.uid === uid)) { e.remove(); this.chips.delete(uid); }
    const plan = new Map(nightPlan(s).map((p) => [p.uid, p]));
    for (const c of s.creatures) {
      let e = this.chips.get(c.uid); const d = CREATURES[c.type];
      if (!e) { e = button('chip', '', () => this.foe(c.uid), d.name); this.chips.set(c.uid, e); this.tagLayer.append(e); }
      const p = plan.get(c.uid)!, will = p.will === 'golpea' ? `Esta noche ${d.hitHp ? `−${d.hitHp}${icon('hp')}` : ''}${d.hitLuc ? `−${d.hitLuc}${icon('luc')}` : ''}` : p.will === 'va' ? `→ ${p.path.at(-1) === s.hero.loc ? 'viene hacia ti' : LOCATIONS[p.path.at(-1)!].name}` : '';
      const key = `${c.hp}|${c.stun}|${c.loc === s.hero.loc}|${will}`; if (e.dataset.k === key) continue; e.dataset.k = key;
      e.className = `chip ${c.loc === s.hero.loc ? 'near' : ''}`;
      e.innerHTML = `<b>${d.name}${c.stun ? ' · no ve' : ''}</b><span>${'<i class="on"></i>'.repeat(c.hp)}${'<i></i>'.repeat(d.hp - c.hp)}</span>${will ? `<em class="${p.will}">${will}</em>` : ''}`;
    }
  }
  dropChip(uid: number) { this.chips.get(uid)?.remove(); this.chips.delete(uid); }
  /** Por cuadro: solo transforma elementos, sin tocar el diseño de la página. */
  track(stage: Stage, labels: boolean) {
    const s = this.s; if (!s) return;
    const near = LOCATIONS[s.hero.loc].links, W = innerWidth, H = innerHeight, placed = this.placed; placed.length = 0;
    for (const [l, t] of this.tags) {
      const show = labels && (this.aiming !== null || (s.actions > 0 && !this.open && near.includes(l)));
      if (t.classList.contains('show') !== show) t.classList.toggle('show', show);
      if (!show) continue;
      const p = stage.nodeOnScreen(l, -0.1), x = Math.max(70, Math.min(W - 70, p.x)); let y = Math.max(104, Math.min(H - (x < 330 ? 194 : 142), p.y));
      // Un destino fuera de cuadro queda como pestaña en el borde, y ninguna tapa a otra.
      const edge = Math.abs(x - p.x) > 24 || p.y > H - 118;
      for (const q of placed) if (Math.abs(q.x - x) < 130 && Math.abs(q.y - y) < 46) y = q.y - 46 > 90 ? q.y - 46 : q.y + 46;
      placed.push({ x, y });
      t.classList.toggle('edge', edge);
      t.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,0)`;
    }
    for (const [uid, e] of this.chips) { const a = stage.creatures.get(uid); if (!a) { e.style.opacity = '0'; continue; } const p = stage.headOnScreen(a); e.style.opacity = p.ok && p.y > 40 ? '' : '0'; e.style.transform = `translate3d(${Math.round(p.x)}px,${Math.round(Math.max(p.y, Math.abs(p.x - W / 2) < 240 ? 158 : 126))}px,0) translate(-50%,-100%)`; }
  }
  show(on: boolean) { this.root.classList.toggle('show', on); if (!on) { this.log.length = 0; this.step = 'dia'; this.hidePanel(); this.say(''); for (const e of this.chips.values()) e.remove(); this.chips.clear(); this.s = null; this.open = null; this.aiming = null; this.closeTray(); } }
}
