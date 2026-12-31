import { canInsist, encounterById, isLegal, objectiveReady, poolFor } from '../core/engine.ts';
import type { Action, Attr, GameState, ItemId, LocId } from '../core/types.ts';
import { CREATURES } from '../content/creatures.ts';
import { HEROES } from '../content/heroes.ts';
import { ITEMS } from '../content/items.ts';
import { LOCATIONS, LOC_IDS } from '../content/locations.ts';
import { SCENARIO } from '../content/scenario.ts';
import type { Stage } from '../render/stage.ts';
import { button, el } from './dom.ts';
import { icon, type IconId } from './icons.ts';

export interface HudHandlers { act: (a: Action) => void; menu: () => void; aim: (item: ItemId | null) => void; deny: () => void }

/** Interfaz de partida. Dibuja a partir del estado y solo ofrece lo que se puede hacer ahora. */
export class Hud {
  readonly root = el('div', 'hud');
  private readonly face = el('img', 'face');
  private readonly hp = el('div', 'pips hp'); private readonly luc = el('div', 'pips luc');
  private readonly goal = el('div', 'goal'); private readonly tide = el('div', 'tide'); private readonly ecos = el('div', 'ecos');
  private readonly items = el('div', 'items'); private readonly acts = el('div', 'acts'); private readonly panel = el('div', 'panel');
  private readonly tip = el('div', 'tip'); private readonly hint = el('div', 'hint'); private readonly veil = el('div', 'veil');
  private readonly tags = new Map<LocId, HTMLElement>(); private readonly chips = new Map<number, HTMLElement>();
  private readonly tagLayer = el('div', 'tags');
  private readonly placed: { x: number; y: number }[] = [];
  private open: ItemId | null = null; private s: GameState | null = null; private aiming: ItemId | null = null; private release: (() => void) | null = null;

  constructor(private readonly on: HudHandlers) {
    this.face.alt = '';
    const top = el('div', 'top', [
      el('div', 'who', [this.face, el('div', 'bars', [this.hp, this.luc])]),
      el('div', 'mid', [this.goal, this.tide]),
      el('div', 'right', [this.ecos, button('round', icon('menu'), on.menu, 'Menú')]),
    ]);
    for (const l of LOC_IDS) { const t = button('tag', LOCATIONS[l].name, () => { if (!this.aimAt(l)) this.on.act({ a: 'move', to: l }); }); this.tags.set(l, t); this.tagLayer.append(t); }
    this.root.append(this.tagLayer, this.veil, top, this.items, this.acts, this.tip, this.hint, this.panel);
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
  meters(v: { hp: number; luc: number; ecos: number; tide: number }, s: GameState) {
    const d = HEROES[s.hero.id];
    this.pips(this.hp, 'hp', v.hp, d.hp); this.pips(this.luc, 'luc', v.luc, d.luc);
    if (this.ecos.dataset.k !== String(v.ecos)) { this.ecos.dataset.k = String(v.ecos); this.ecos.innerHTML = `${icon('eco')}<b>${v.ecos}</b>`; this.ecos.setAttribute('aria-label', `${v.ecos} ecos`); this.bump(this.ecos); }
    const tk = `${v.tide}/${s.tideMax}`;
    if (this.tide.dataset.k !== tk) {
      this.tide.dataset.k = tk; this.tide.innerHTML = Array.from({ length: s.tideMax }, (_, i) => `<i class="${i < v.tide ? 'on' : ''}"></i>`).join('');
      this.tide.setAttribute('aria-label', `Marea ${v.tide} de ${s.tideMax}`); this.tide.classList.toggle('low', s.tideMax - v.tide <= 4); this.bump(this.tide);
    }
  }
  private bump(e: HTMLElement) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }

  // ---------- turno ----------
  render(s: GameState, busy: boolean) {
    this.s = s; this.root.classList.toggle('busy', busy);
    this.meters({ hp: s.hero.hp, luc: s.hero.luc, ecos: s.hero.ecos, tide: s.tide }, s);
    this.goal.textContent = this.goalText(s);
    this.renderItems(s, busy); this.renderActions(s, busy); this.renderChips(s);
    if (!busy) this.renderPending(s);
  }
  private goalText(s: GameState) {
    if (s.act === 1) return s.hero.ecos >= SCENARIO.decipher.ecos ? 'Lleva los ecos al Observatorio' : `Reúne ecos: ${s.hero.ecos} de ${SCENARIO.decipher.ecos}`;
    if (s.act === 2) { const left = SCENARIO.lamps.at.filter((l) => (s.lamps[l] ?? 0) < SCENARIO.lamps.need); return `Enciende: ${left.map((l) => LOCATIONS[l].name).join(' · ')}`; }
    return `Tañe la campana del Salar: ${s.tolls} de ${SCENARIO.bell.need}`;
  }
  private renderActions(s: GameState, busy: boolean) {
    this.acts.replaceChildren();
    if (busy || s.pending || s.over || this.aiming) return;
    const add = (id: IconId, label: string, a: Action, cls = '', sub = '') => this.acts.append(button(`act ${cls}`, `${icon(id)}<span>${label}${sub}</span>`, () => this.on.act(a)));
    const dice = (attr: Attr, k: Parameters<typeof poolFor>[2]) => `<em>${poolFor(s, attr, k)}${icon('luz')}</em>`;
    const foes = s.creatures.filter((c) => c.loc === s.hero.loc).sort((a, b) => a.hp - b.hp);
    if (s.actions > 0) {
      if (foes[0]) add('vigor', 'Atacar', { a: 'attack', uid: foes[0].uid }, 'hot', dice('vigor', 'attack'));
      if (objectiveReady(s)) add('goal', SCENARIO.acts[s.act].button, { a: 'objective' }, 'gold', s.act === 1 ? '' : dice('temple', s.act === 2 ? 'lamp' : 'toll'));
      if (isLegal(s, { a: 'search' })) add('search', 'Investigar', { a: 'search' }, '', dice('ingenio', 'search'));
      const sp = LOCATIONS[s.hero.loc].special;
      if (sp && isLegal(s, { a: 'special' })) add('special', sp.label, { a: 'special' }, '', sp.cost ? `<em>−${sp.cost}${icon('eco')}</em>` : '');
    }
    const end = button(`act end ${s.actions ? '' : 'gold'}`, `${icon('end')}<span>Terminar</span><div class="left">${Array.from({ length: Math.max(3, s.actions) }, (_, i) => `<i class="${i < s.actions ? 'on' : ''}"></i>`).join('')}</div>`, () => this.on.act({ a: 'end' }), `Terminar la ronda. Quedan ${s.actions} acciones`);
    this.acts.append(end);
  }
  private renderItems(s: GameState, busy: boolean) {
    if (this.open && !s.hero.items.includes(this.open)) this.open = null;
    this.items.replaceChildren(...s.hero.items.map((id) => { const b = button(`item ${ITEMS[id].use ? 'use' : ''} ${this.open === id ? 'open' : ''}`, icon(id), () => { this.open = this.open === id ? null : id; this.setAim(null); this.render(this.s!, busy); }, ITEMS[id].name); return b; }));
    this.tip.replaceChildren(); this.tip.classList.toggle('show', !!this.open && !busy && !this.aiming);
    if (!this.open || busy || this.aiming) return;
    const it = ITEMS[this.open], id = this.open;
    this.tip.append(el('b', '', [it.name]), el('p', '', [it.text]));
    if (it.use && !s.pending) this.tip.append(button('small', 'Usar', () => { if (it.aim) { this.setAim(id); this.render(this.s!, false); } else { this.open = null; this.on.act({ a: 'use', item: id }); } }));
  }
  private setAim(id: ItemId | null) { if (this.aiming === id) return; this.aiming = id; this.say(id ? 'Elige dónde sonará' : ''); this.on.aim(id); }
  /** Toque en el mapa mientras se apunta un objeto. */
  aimAt(loc: LocId): boolean { const id = this.aiming; if (!id) return false; this.open = null; this.setAim(null); this.on.act({ a: 'use', item: id, at: loc }); return true; }
  closeTip() { if (!this.open) return; this.open = null; this.setAim(null); if (this.s) this.render(this.s, false); }

  // ---------- decisiones ----------
  private renderPending(s: GameState) {
    const p = s.pending; this.release = null;
    if (!p) { this.hidePanel(); return; }
    if (p.kind === 'encounter') {
      const e = encounterById(p.id);
      this.showPanel('story', [
        el('h3', '', [LOCATIONS[e.loc].name]), el('p', '', [e.text]),
        el('div', 'choices', e.choices.map((c, i) => {
          const b = button('choice', '', () => this.on.act({ a: 'choose', i })); b.append(el('span', '', [c.label]));
          if (c.test) b.append(el('em', '', [], `${icon(c.test.attr)}${poolFor(s, c.test.attr, 'choice')}${c.test.diff > 1 ? ` <i>${icon('luz').repeat(c.test.diff)}</i>` : ''}`));
          b.disabled = (c.cost ?? 0) > s.hero.ecos; return b;
        })),
      ]);
      return;
    }
    const hits = p.dice.filter((d) => d === 'luz').length, blanks = p.dice.filter((d) => d === 'sal').length, ok = hits >= p.test.diff, free = p.freeRerolls > 0;
    const insist = button('choice', `<span>Insistir</span><em>${free ? 'gratis' : `−1${icon('luc')}`}</em>`, () => this.on.act({ a: 'insist' }), `Insistir: repite ${blanks} dados ${free ? 'gratis' : 'por 1 de lucidez'}`);
    insist.disabled = !canInsist(s);
    this.showPanel('test', [el('div', `sum ${ok ? 'ok' : ''}`, [], `<b>${hits}</b>${icon('luz')}<small>de ${p.test.diff}</small>`), insist, button(`choice ${ok ? 'gold' : ''}`, '<span>Aceptar</span>', () => this.on.act({ a: 'accept' }))]);
  }
  private showPanel(cls: string, kids: HTMLElement[]) { this.panel.className = `panel show ${cls}`; this.panel.replaceChildren(...kids); this.veil.classList.toggle('show', cls !== 'test'); this.root.classList.toggle('testing', cls === 'test'); }
  hidePanel() { this.panel.className = 'panel'; this.root.classList.remove('testing'); this.veil.classList.remove('show'); this.release = null; }
  /** Muestra un texto y espera un toque, o el tiempo de lectura. */
  read(title: string, text: string, cls = ''): Promise<void> {
    return new Promise((done) => {
      this.showPanel(`note ${cls}`, [title ? el('h3', '', [title]) : el('span'), el('p', '', [text]), el('div', 'go')]);
      const end = () => { clearTimeout(t); this.hidePanel(); done(); }, t = setTimeout(end, 2600 + text.length * 48); this.release = end;
    });
  }
  say(text: string) { this.hint.textContent = text; this.hint.classList.toggle('show', !!text); }

  // ---------- etiquetas sobre la escena ----------
  private renderChips(s: GameState) {
    for (const [uid, e] of this.chips) if (!s.creatures.some((c) => c.uid === uid)) { e.remove(); this.chips.delete(uid); }
    for (const c of s.creatures) {
      let e = this.chips.get(c.uid); const d = CREATURES[c.type];
      if (!e) { e = el('div', 'chip'); this.chips.set(c.uid, e); this.tagLayer.append(e); }
      const key = `${c.hp}|${c.stun}|${c.loc === s.hero.loc}`; if (e.dataset.k === key) continue; e.dataset.k = key;
      e.className = `chip ${c.loc === s.hero.loc ? 'near' : ''}`;
      e.innerHTML = `<b>${d.name}${c.stun ? ' · cegado' : ''}</b><span>${'<i class="on"></i>'.repeat(c.hp)}${'<i></i>'.repeat(d.hp - c.hp)}</span>`;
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
      const p = stage.nodeOnScreen(l, -0.1), x = Math.max(70, Math.min(W - 70, p.x)); let y = Math.max(104, Math.min(H - 142, p.y));
      // Un destino fuera de cuadro queda como pestaña en el borde, y ninguna tapa a otra.
      const edge = Math.abs(x - p.x) > 24 || p.y > H - 118;
      for (const q of placed) if (Math.abs(q.x - x) < 130 && Math.abs(q.y - y) < 46) y = q.y - 46 > 90 ? q.y - 46 : q.y + 46;
      placed.push({ x, y });
      t.classList.toggle('edge', edge);
      t.style.transform = `translate3d(${Math.round(x)}px,${Math.round(y)}px,0) translate(-50%,0)`;
    }
    for (const [uid, e] of this.chips) { const a = stage.creatures.get(uid); if (!a) { e.style.opacity = '0'; continue; } const p = stage.headOnScreen(a); e.style.opacity = p.ok && p.y > 40 ? '' : '0'; e.style.transform = `translate3d(${Math.round(p.x)}px,${Math.round(p.y)}px,0) translate(-50%,-100%)`; }
  }
  show(on: boolean) { this.root.classList.toggle('show', on); if (!on) { this.hidePanel(); this.say(''); for (const e of this.chips.values()) e.remove(); this.chips.clear(); this.s = null; this.open = null; this.aiming = null; } }
}
