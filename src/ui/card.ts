import type { Attr, CardDef, CardId, CreatureId, HeroId, ImprovedId, InPlay, NamedId } from '../core/types.ts';
import { CARDS } from '../content/cards.ts';
import { CREATURES } from '../content/creatures.ts';
import { NAMED, SETTLE } from '../content/named.ts';
import { TALES } from '../content/story.ts';
import { back, illustration } from './art.ts';
import { button, el } from './dom.ts';
import { icon } from './icons.ts';

/**
 * Las cartas son vales de salitrera: un talón a la izquierda con lo que se consulta en la mano
 * (costo y símbolos) y el cuerpo con ilustración, nombre y efecto. En el abanico asoma el talón.
 */
const KIND: Record<CardDef['type'], string> = { apoyo: 'Apoyo', suceso: 'Suceso', pericia: 'Pericia', debilidad: 'Debilidad', adversidad: 'Adversidad' };
const SLOT = { mano: 'mano', cuerpo: 'cuerpo', amuleto: 'amuleto', compañía: 'compañía' } as const;
/** Las mejoradas heredan el dibujo de su carta. */
const art = (id: CardId) => illustration((CARDS[id].base ?? id) as Exclude<CardId, ImprovedId>);
const playable = (id: CardId) => CARDS[id].type === 'apoyo' || CARDS[id].type === 'suceso';
const stub = (id: CardId) => {
  const c = CARDS[id];
  return `<span class="stub">${playable(id) ? `<i class="cost">${c.cost}</i>` : ''}${c.icons.map((a: Attr) => icon(a)).join('')}</span>`;
};
/** Resalta números y acciones para leer el efecto de un vistazo. */
const rich = (t: string) => t.replace(/([+−]\d+|\b\d+\b)/g, '<b>$1</b>');

/** Carta completa, legible en el teléfono. */
export function cardFace(id: CardId, o: { cls?: string; count?: number; onTap?: () => void } = {}): HTMLElement {
  const c = CARDS[id], cls = `card ${c.type} ${c.base ? 'plus' : ''} ${o.cls ?? ''}`;
  const marks = [c.soak?.hp ? `<em class="hp">${icon('hp')}${c.soak.hp}</em>` : '', c.soak?.luc ? `<em class="luc">${icon('luc')}${c.soak.luc}</em>` : '', c.uses && !c.daily ? `<em>${c.uses} usos</em>` : ''].join('');
  const html = `${stub(id)}<span class="art">${art(id)}${marks ? `<span class="marks">${marks}</span>` : ''}</span><b class="name">${c.name}</b><span class="rule">${rich(c.text)}</span><span class="foot"><span>${KIND[c.type]}${c.slot ? ` · ${SLOT[c.slot]}` : ''}</span>${c.fast ? '<span class="fast">Rápida</span>' : ''}</span>${o.count && o.count > 1 ? `<span class="count">×${o.count}</span>` : ''}`;
  return o.onTap ? button(cls, html, o.onTap, `${c.name}. ${c.text}`) : el('div', cls, [], html);
}
/** Carta pequeña del abanico. */
export function cardMini(id: CardId, cls: string, onTap: () => void): HTMLButtonElement {
  const c = CARDS[id];
  return button(`mini ${c.type} ${cls}`, `${stub(id)}<span class="art">${art(id)}</span>`, onTap, c.name);
}
/** Ficha de un apoyo o una carga en juego. */
export function playToken(p: InPlay, cls: string, onTap: () => void): HTMLButtonElement {
  const c = CARDS[p.id];
  const badge = c.uses ? `<i>${p.uses}</i>` : c.soak ? `<i class="soak">${p.hp + p.luc}</i>` : '';
  return button(`token ${c.type} ${c.use && p.uses > 0 ? 'use' : ''} ${cls}`, `<span class="art">${art(p.id)}</span>${badge}`, onTap, c.name);
}

/** Retratos de criaturas, dibujados una vez a partir de sus esculturas. */
const portraits = new Map<CreatureId, string>();
export const setPortrait = (id: CreatureId, url: string) => void portraits.set(id, url);
const rows = (id: CreatureId) => {
  const d = CREATURES[id];
  return `<span class="foe-stats"><em>${icon('vigor')}${d.fight}</em><em>${icon('zafarse')}${d.evade}</em><em class="hp">${icon('gota')}${d.hp}</em></span>`;
};
/** Carta de criatura: retrato, dificultad para herirla y para zafarse, y lo que hace. */
export function foeCard(id: CreatureId, hp = CREATURES[id].hp, hero?: HeroId): HTMLElement {
  const d = CREATURES[id], n = d.named ? NAMED[id as NamedId] : null, kin = !!n && n.kin === hero;
  const peace = n ? `<span class="peace"><b>Sin pelear.</b> ${n.settle.how} Prueba de ${n.settle.attr} contra <b>${n.settle.diff - (kin ? SETTLE.kin : 0)}</b>, dos aciertos.${kin ? ' Conoces su historia: te cuesta menos.' : ''}</span>` : '';
  const hit = [d.hitHp ? `−${d.hitHp}${icon('hp')}` : '', d.hitLuc ? `−${d.hitLuc}${icon('luc')}` : ''].join(' ');
  return el('div', `card wide foe ${n ? 'named' : ''}`, [], `<span class="art"><img src="${portraits.get(id) ?? ''}" alt=""></span><span class="body"><b class="name">${d.name}${d.title ? `<small>${d.title}</small>` : ''}</b><span class="stats"><span><em>${icon('vigor')}${d.fight}</em>Atacar</span><span><em>${icon('zafarse')}${d.evade}</em>Zafarse</span><span><em>${icon('gota')}${hp}/${d.hp}</em>Aguante</span><span><em class="hit">${hit}</em>Golpe</span></span><span class="tale">${TALES[id]}</span><span class="rule">${d.hint}</span>${peace}<span class="foot"><span>${n ? `Vencerlo: ${d.xp} de experiencia. Sin pelear: ${SETTLE.xp}` : `Criatura${d.xp ? ` · ${d.xp} de experiencia` : ''}`}</span></span></span>`);
}
/** Carta de la noche: lo que trae la marea. `foe` pone su retrato; si no, un dibujo. */
export function nightCard(o: { title: string; text: string; rule?: string; gives?: string; foe?: CreatureId; picture: string }): HTMLElement {
  return el('div', `card wide night ${o.rule ? 'trial' : ''}`, [], `<span class="art">${o.foe ? `<img src="${portraits.get(o.foe) ?? ''}" alt="">` : o.picture}</span><span class="body"><b class="name">${o.title}</b><span class="tale">${o.text}</span>${o.rule ? `<span class="rule">${rich(o.rule)}</span>` : o.foe ? rows(o.foe) : o.gives ? `<span class="rule">${o.gives}</span>` : ''}<span class="foot"><span>${o.foe ? `Aparece: ${CREATURES[o.foe].name}` : o.rule ? 'Adversidad' : 'Noche'}</span></span></span>`);
}
/** Da la vuelta a una carta: primero el reverso, luego la cara. */
export const flip = (front: HTMLElement, kind: 'propia' | 'noche') => el('div', `flip ${front.classList.contains('wide') ? 'wide' : ''}`, [el('div', 'back', [], back(kind)), front]);
