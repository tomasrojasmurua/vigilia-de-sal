import type { Attr, CardId, InPlay } from '../core/types.ts';
import { CARDS } from '../content/cards.ts';
import { button, el } from './dom.ts';
import { icon } from './icons.ts';

const KIND = { apoyo: 'Apoyo', suceso: 'Suceso', debilidad: 'Debilidad' };
/** Carta completa, legible en el teléfono. */
export function cardFace(id: CardId, o: { cls?: string; count?: number; onTap?: () => void } = {}): HTMLElement {
  const c = CARDS[id], cls = `card ${c.type} ${o.cls ?? ''}`;
  const e = o.onTap ? button(cls, '', o.onTap, `${c.name}. ${c.text}`) : el('div', cls);
  if (c.type !== 'debilidad') e.append(el('span', 'cost', [String(c.cost)]));
  if (o.count && o.count > 1) e.append(el('span', 'count', [`×${o.count}`]));
  e.append(el('b', 'name', [c.name]), el('div', 'art', [], icon(id)), el('p', '', [c.text]),
    el('div', 'foot', [el('small', '', [c.fast ? 'Rápido' : c.slot ? `${KIND[c.type]} · ${c.slot}` : KIND[c.type]]), el('span', '', [], c.icons.map((a: Attr) => icon(a)).join(''))]));
  return e;
}
/** Carta pequeña del abanico. */
export function cardMini(id: CardId, cls: string, onTap: () => void): HTMLButtonElement {
  const c = CARDS[id];
  return button(`mini ${c.type} ${cls}`, `<i>${c.cost}</i>${icon(id)}`, onTap, c.name);
}
/** Ficha de un apoyo o debilidad en juego. */
export function playToken(p: InPlay, cls: string, onTap: () => void): HTMLButtonElement {
  const c = CARDS[p.id];
  const badge = c.uses ? `<i>${p.uses}</i>` : c.soak ? `<i class="soak">${p.hp + p.luc}</i>` : '';
  return button(`token ${c.type} ${c.use && p.uses > 0 ? 'use' : ''} ${cls}`, icon(p.id) + badge, onTap, c.name);
}
