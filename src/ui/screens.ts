import type { Difficulty, GameState, HeroId, Outcome } from '../core/types.ts';
import { HEROES, HERO_IDS } from '../content/heroes.ts';
import { CARDS, DECKS } from '../content/cards.ts';
import { SCENARIO } from '../content/scenario.ts';
import type { Quality } from '../render/stage.ts';
import { cardFace } from './card.ts';
import { button, el } from './dom.ts';
import { icon } from './icons.ts';

export class Screens {
  readonly root = el('div', 'screens');
  private put(cls: string, kids: (HTMLElement | null)[]) { const e = el('div', `screen ${cls}`, kids); this.root.replaceChildren(e); return e; }
  clear() { this.root.replaceChildren(); }
  loading() { const bar = el('i'); this.put('load', [el('h1', '', ['Vigilia de Sal']), el('div', 'bar', [bar])]); return (k: number) => { bar.style.transform = `scaleX(${k})`; }; }
  error(msg: string) { this.put('load', [el('h1', '', ['Vigilia de Sal']), el('p', '', [msg]), button('big', 'Reintentar', () => location.reload())]); }

  title(o: { save: boolean; onNew: () => void; onContinue: () => void }) {
    this.put('title', [el('h1', '', ['Vigilia de Sal']), el('p', '', ['El mar se fue anoche. Algo quedó escuchando.']),
      el('div', 'row', [o.save ? button('big gold', 'Continuar', o.onContinue) : null, button(`big ${o.save ? '' : 'gold'}`, o.save ? 'Nueva noche' : 'Comenzar', o.onNew)])]);
  }
  choose(o: { onFocus: (h: HeroId) => void; onStart: (h: HeroId, d: Difficulty) => void; onBack: () => void }): (h: HeroId) => void {
    let hero: HeroId = 'ines', diff: Difficulty = 'calma';
    const card = el('div', 'sheet'), modes = el('div', 'modes'), names: Record<Difficulty, string> = { calma: 'Calma', vigilia: 'Vigilia', naufragio: 'Naufragio' };
    const draw = () => {
      const h = HEROES[hero];
      card.replaceChildren(el('h2', '', [h.name]), el('h4', '', [h.role]), el('p', 'line', [h.line]),
        el('div', 'stats', [], `<span class="hp">${icon('hp')}${h.hp}</span><span class="luc">${icon('luc')}${h.luc}</span><span>${icon('vigor')}${h.attrs.vigor}</span><span>${icon('ingenio')}${h.attrs.ingenio}</span><span>${icon('temple')}${h.attrs.temple}</span>`),
        el('p', '', [h.power]));
      modes.replaceChildren(...(Object.keys(names) as Difficulty[]).map((d) => { const b = button(d === diff ? 'on' : '', names[d], () => { diff = d; draw(); }); b.setAttribute('aria-pressed', String(d === diff)); return b; }));
    };
    const pick = (h: HeroId) => { hero = h; draw(); o.onFocus(h); };
    const turn = (n: number) => pick(HERO_IDS[(HERO_IDS.indexOf(hero) + n + HERO_IDS.length) % HERO_IDS.length]!);
    this.put('choose', [el('div', 'nav', [button('round', '✕', o.onBack, 'Volver'), button('round', '‹', () => turn(-1), 'Anterior'), button('round', '›', () => turn(1), 'Siguiente')]),
      el('div', 'side', [card, modes, el('div', 'row', [button('big', 'Ver mazo', () => this.deck(hero)), button('big gold', 'Velar', () => o.onStart(hero, diff))])])]);
    pick(hero);
    return pick;
  }
  /** Mazo del investigador, por encima de la elección. */
  private deck(hero: HeroId) {
    const d = DECKS[hero], order = { apoyo: 0, suceso: 1, debilidad: 2 }, ids = [...new Set([...d.cards, d.weakness])].sort((a, b) => order[CARDS[a].type] - order[CARDS[b].type]);
    const e = el('div', 'screen deck', [el('div', 'grid', ids.map((id) => cardFace(id, { count: d.cards.filter((c) => c === id).length }))), button('big gold', 'Cerrar', () => e.remove())]);
    this.root.append(e);
  }
  menu(o: { muted: boolean; quality: Quality; onMute: () => boolean; onQuality: (q: Quality) => void; onHelp: () => void; onQuit: () => void; onClose: () => void }) {
    const snd = button('big', o.muted ? 'Sonido: no' : 'Sonido: sí', () => { snd.textContent = o.onMute() ? 'Sonido: no' : 'Sonido: sí'; });
    const order: Quality[] = ['baja', 'media', 'alta'], next = order[(order.indexOf(o.quality) + 1) % 3]!;
    const e = this.put('menu', [button('big gold', 'Seguir', o.onClose), button('big', 'Cómo se juega', o.onHelp), snd, button('big', `Gráficos: ${o.quality}`, () => o.onQuality(next)), button('big', 'Salir al inicio', o.onQuit)]);
    e.addEventListener('click', (ev) => { if (ev.target === e) o.onClose(); });
  }
  help(onClose: () => void) {
    const row = (i: Parameters<typeof icon>[0], t: string) => el('li', '', [el('span', '', [], icon(i)), el('p', '', [t])]);
    this.put('help', [el('ul', '', [
      row('luz', 'Cada luz en los dados es un acierto; cada ojo hace ruido. Insistir repite los dados vacíos y cuesta 1 de lucidez.'),
      row('mano', 'Jugar una carta cuesta fichas y una acción. En una prueba, descarta cartas con su símbolo para sumar dados.'),
      row('farol', 'Los apoyos se quedan contigo: dos en las manos, y uno en cuerpo, amuleto y compañía. Los sucesos se usan una vez.'),
      row('apagada', 'Las debilidades llegan solas al robar. Algunas pesan cada amanecer hasta que las sueltas.'),
      row('noise', 'De noche, las criaturas van al lugar más ruidoso. En silencio, se quedan quietas. El Velo te sigue siempre.'),
      row('vigor', 'Una criatura que llega a tu lado golpea la noche siguiente. Ataca, o muévete para escabullirte.'),
      row('end', 'Tienes 3 acciones. Cada amanecer recibes 1 carta y 1 ficha. Si agotas el mazo, sube la marea.'),
      row('goal', 'Reúne ecos, enciende tres luces y tañe la campana antes de que la marea se complete.'),
    ]), button('big gold', 'Entendido', onClose)]);
  }
  end(outcome: Outcome, s: GameState, onAgain: () => void, onTitle: () => void) {
    const t = SCENARIO.endings[outcome];
    this.put(`end ${outcome === 'victoria' ? 'win' : ''}`, [el('h1', '', [t.title]), el('p', '', [t.text]), el('p', 'tally', [`Rondas ${s.round} · Criaturas deshechas ${s.stats.slain} · Insistencias ${s.stats.insisted}`]),
      el('div', 'row', [button('big gold', 'Otra noche', onAgain), button('big', 'Inicio', onTitle)])]);
  }
}
