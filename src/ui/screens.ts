import type { CardId, Difficulty, GameState, HeroId, Outcome } from '../core/types.ts';
import { HEROES, HERO_IDS } from '../content/heroes.ts';
import { DECK_SIZE, swap, swapsFor, upgrade, upgradeFor, type Page } from '../core/diary.ts';
import { CARDS, DECKS } from '../content/cards.ts';
import type { Quality } from '../render/stage.ts';
import { cardFace } from './card.ts';
import { button, el } from './dom.ts';
import { icon } from './icons.ts';

/** Safari en iPhone no permite pantalla completa a una página: solo instalada. */
const IPHONE = /iPhone/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches && !(navigator as Navigator & { standalone?: boolean }).standalone;

export class Screens {
  readonly root = el('div', 'screens');
  private put(cls: string, kids: (HTMLElement | null)[]) { const e = el('div', `screen ${cls}`, kids); this.root.replaceChildren(e); return e; }
  clear() { this.root.replaceChildren(); }
  loading() { const bar = el('i'); this.put('load', [el('h1', '', ['Vigilia de Sal']), el('div', 'bar', [bar])]); return (k: number) => { bar.style.transform = `scaleX(${k})`; }; }
  error(msg: string) { this.put('load', [el('h1', '', ['Vigilia de Sal']), el('p', '', [msg]), button('big', 'Reintentar', () => location.reload())]); }

  title(o: { save: boolean; onNew: () => void; onContinue: () => void }) {
    this.put('title', [el('h1', '', ['Vigilia de Sal']), el('p', '', ['El mar se fue anoche. Algo quedó escuchando.']),
      el('div', 'row', [o.save ? button('big gold', 'Continuar', o.onContinue) : null, button(`big ${o.save ? '' : 'gold'}`, o.save ? 'Nueva noche' : 'Comenzar', o.onNew)]),
      IPHONE ? el('p', 'install', ['En iPhone, para pantalla completa: Compartir y «Añadir a pantalla de inicio».']) : null]);
  }
  choose(o: { hero: HeroId; diff: Difficulty; page: (h: HeroId) => Page; onPage: (h: HeroId, p: Page) => void; onFocus: (h: HeroId) => void; onStart: (h: HeroId, d: Difficulty) => void; onBack: () => void }): (h: HeroId) => void {
    let hero = o.hero, diff = o.diff;
    const card = el('div', 'sheet'), modes = el('div', 'modes'), names: Record<Difficulty, string> = { calma: 'Calma', vigilia: 'Vigilia', naufragio: 'Naufragio' };
    const draw = () => {
      const h = HEROES[hero], p = o.page(hero);
      card.replaceChildren(el('h2', '', [h.name]), el('h4', '', [h.role]), el('p', 'line', [h.line]),
        el('div', 'stats', [], `<span class="hp">${icon('hp')}${h.hp - p.scarHp}</span><span class="luc">${icon('luc')}${h.luc - p.scarLuc}</span><span>${icon('vigor')}${h.attrs.vigor}</span><span>${icon('ingenio')}${h.attrs.ingenio}</span><span>${icon('temple')}${h.attrs.temple}</span>${p.xp ? `<span class="xp">${icon('mejora')}${p.xp}</span>` : ''}`),
        p.scarHp + p.scarLuc ? el('p', 'scars', [`Cicatrices: ${[p.scarHp ? `${p.scarHp} de cuerpo` : '', p.scarLuc ? `${p.scarLuc} de lucidez` : ''].filter(Boolean).join(' y ')}`]) : '',
        el('p', '', [h.power]), el('p', 'style', [], `<b>Mazo de ${h.style.name.toLowerCase()}.</b> ${h.style.text}`));
      modes.replaceChildren(...(Object.keys(names) as Difficulty[]).map((d) => { const b = button(d === diff ? 'on' : '', names[d], () => { diff = d; draw(); }); b.setAttribute('aria-pressed', String(d === diff)); return b; }));
    };
    const pick = (h: HeroId) => { hero = h; draw(); o.onFocus(h); };
    const turn = (n: number) => pick(HERO_IDS[(HERO_IDS.indexOf(hero) + n + HERO_IDS.length) % HERO_IDS.length]!);
    this.put('choose', [el('div', 'nav', [button('round', '✕', o.onBack, 'Volver'), button('round', '‹', () => turn(-1), 'Anterior'), button('round', '›', () => turn(1), 'Siguiente')]),
      el('div', 'side', [card, modes, el('div', 'row', [button('big', 'Mazo', () => this.deck(hero, o.page(hero), (p) => { o.onPage(hero, p); draw(); })), button('big gold', 'Empezar', () => o.onStart(hero, diff))])])]);
    pick(hero);
    return pick;
  }
  /** Mazo del investigador: ver, cambiar y mejorar cartas. */
  private deck(hero: HeroId, page: Page, save: (p: Page) => void) {
    const order = { apoyo: 0, suceso: 1, pericia: 2, debilidad: 3, adversidad: 4 };
    const byType = (ids: CardId[]) => [...new Set(ids)].sort((a, b) => order[CARDS[a].type] - order[CARDS[b].type]);
    const e = el('div', 'screen deck'), grid = el('div', 'grid');
    const change = (p: Page) => { if (p !== page) { page = p; save(p); } list(); };
    const bar = (title: string, back: () => void, label: string) => el('div', 'deckbar', [el('h3', '', [title]), el('span', 'xp', [], `${icon('mejora')}${page.xp} de experiencia`), button('big gold', label, back)]);
    let top = 0;
    const list = () => {
      grid.replaceChildren(...byType([...page.deck, DECKS[hero].weakness]).map((id) => cardFace(id, { count: page.deck.filter((c) => c === id).length, onTap: CARDS[id].type === 'debilidad' ? undefined : () => { top = grid.scrollTop; one(id); } })));
      e.replaceChildren(bar(`${DECK_SIZE} cartas`, () => e.remove(), 'Listo'), grid); grid.scrollTop = top;
    };
    const one = (id: CardId) => {
      const up = upgradeFor(page, id), swaps = swapsFor(page, hero, id), side = el('div', 'side2');
      if (up) { const b = button('big gold', `Mejorar · ${up.xp} de experiencia`, () => change(upgrade(page, id))); b.disabled = !up.ok; side.append(b); }
      if (swaps.length) side.append(button('big', 'Cambiar por otra', () => {
        e.replaceChildren(bar(`En lugar de ${CARDS[id].name}`, list, 'Cancelar'), el('div', 'grid', byType(swaps).map((c) => cardFace(c, { onTap: () => change(swap(page, hero, id, c)) }))));
      }));
      if (!up && !swaps.length) side.append(el('p', 'why', [CARDS[id].hero ? 'Es una carta propia. Siempre va contigo.' : 'Ya está mejorada.']));
      e.replaceChildren(bar(CARDS[id].name, list, 'Volver'), el('div', 'step', [cardFace(id), up ? cardFace(up.id, { cls: up.ok ? '' : 'dim' }) : '', side]));
    };
    list(); this.root.append(e);
  }
  menu(o: { muted: boolean; quality: Quality; onMute: () => boolean; onQuality: (q: Quality) => void; onHelp: () => void; onFlee: (() => void) | null; onQuit: () => void; onClose: () => void }) {
    const snd = button('big', o.muted ? 'Sonido: no' : 'Sonido: sí', () => { snd.textContent = o.onMute() ? 'Sonido: no' : 'Sonido: sí'; });
    const order: Quality[] = ['baja', 'media', 'alta'], next = order[(order.indexOf(o.quality) + 1) % 3]!;
    // Retirarse termina la noche: pide un segundo toque.
    const flee = o.onFlee ? button('big', 'Retirarse', () => { if (flee!.dataset.sure) o.onFlee!(); else { flee!.dataset.sure = '1'; flee!.textContent = 'Toca otra vez para retirarte'; flee!.classList.add('danger'); } }) : null;
    const e = this.put('menu', [button('big gold', 'Seguir', o.onClose), button('big', 'Cómo se juega', o.onHelp), snd, button('big', `Gráficos: ${o.quality}`, () => o.onQuality(next)), flee, button('big', 'Guardar y salir', o.onQuit)]);
    e.addEventListener('click', (ev) => { if (ev.target === e) o.onClose(); });
  }
  help(onClose: () => void) {
    const row = (i: Parameters<typeof icon>[0], t: string) => el('li', '', [el('span', '', [], icon(i)), el('p', '', [t])]);
    this.put('help', [el('ul', '', [
      row('end', 'Una ronda: tu día, con 3 acciones; las criaturas se mueven; un encuentro; sube la marea y sale una carta; amanece, con 1 carta y 1 ficha nuevas.'),
      row('bolsa', 'En una prueba sacas una piedra: se suma a tu valor y debes igualar la dificultad. Antes compromete cartas; si fallas, paga 1 de lucidez por otra piedra.'),
      row('mano', 'Jugar una carta cuesta fichas y una acción. Los apoyos se quedan contigo. Las pericias solo se comprometen en pruebas.'),
      row('apagada', 'Las debilidades llegan al robar y las adversidades, de noche. Algunas te pesan hasta que las sueltas.'),
      row('noise', 'De noche, las criaturas van al lugar más ruidoso. En silencio, se quedan quietas. El Velo te sigue siempre.'),
      row('vigor', 'Una criatura en tu lugar te traba. Todo lo que no sea atacar o zafarte te cuesta un golpe, y si te vas te sigue.'),
      row('temple', 'Los enemigos con nombre se pueden resolver sin pelear. Su carta dice cómo, y da más experiencia.'),
      row('cuaderno', 'Toca el objetivo, arriba, para abrir tu cuaderno: qué hacer ahora, qué acaba de pasar y por qué.'),
    ]), button('big gold', 'Entendido', onClose)]);
  }
  end(outcome: Outcome, s: GameState, title: string, onAgain: () => void, onTitle: () => void) {
    this.put(`end ${outcome === 'victoria' ? 'win' : ''}`, [el('h1', '', [title]), el('p', 'tally', [`Noches ${s.round} · Criaturas deshechas ${s.stats.slain} · Insistencias ${s.stats.insisted}`]),
      el('div', 'gain', [el('span', '', [`+${s.stats.xp} de experiencia`]), outcome === 'cuerpo' || outcome === 'mente' ? el('span', 'scars', [`Cicatriz de ${outcome === 'cuerpo' ? 'cuerpo' : 'lucidez'}`]) : '']),
      el('div', 'row', [button('big gold', 'Otra noche', onAgain), button('big', 'Inicio', onTitle)])]);
  }
}
