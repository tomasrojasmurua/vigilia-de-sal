import type { CardId, Flag, GameState, HeroId } from './types.ts';
import { CARDS, DECKS, improvedOf, poolOf } from '../content/cards.ts';

/** Lo que cada investigador conserva entre noches: experiencia, cicatrices y su mazo. */
export interface Page { xp: number; nights: number; wins: number; scarHp: number; scarLuc: number; deck: CardId[];
  /** Decisiones de la última noche ganada. La siguiente historia parte de aquí. */
  log: Flag[] }
export type Diary = Partial<Record<HeroId, Page>>;
export const DECK_SIZE = 20;
const MAX_COPIES = 2, MAX_SCARS = 3;

export const freshPage = (h: HeroId): Page => ({ xp: 0, nights: 0, wins: 0, scarHp: 0, scarLuc: 0, deck: [...DECKS[h].cards], log: [] });
const root = (id: CardId) => CARDS[id].base ?? id;
export function validDeck(h: HeroId, deck: unknown): deck is CardId[] {
  if (!Array.isArray(deck) || deck.length !== DECK_SIZE) return false;
  const pool = new Set(poolOf(h));
  return deck.every((c) => typeof c === 'string' && c in CARDS && pool.has(root(c as CardId)));
}
/** Página lista para usar; una guardada con datos rotos recupera el mazo inicial. */
export function pageOf(d: Diary, h: HeroId): Page {
  const p = { ...freshPage(h), ...d[h] };
  return validDeck(h, p.deck) ? p : { ...p, deck: [...DECKS[h].cards] };
}
/** Cierra una noche. Caer deja cicatriz; ganar cura una. */
export function settle(p: Page, s: GameState): Page {
  const n = { ...p, xp: p.xp + s.stats.xp, nights: p.nights + 1 };
  if (s.over === 'cuerpo') n.scarHp = Math.min(MAX_SCARS, n.scarHp + 1);
  if (s.over === 'mente') n.scarLuc = Math.min(MAX_SCARS, n.scarLuc + 1);
  if (s.over === 'victoria') { n.wins++; n.log = [...s.flags]; if (n.scarHp >= n.scarLuc) n.scarHp = Math.max(0, n.scarHp - 1); else n.scarLuc--; }
  return n;
}
/** Mejora disponible para una carta del mazo. */
export function upgradeFor(p: Page, id: CardId): { id: CardId; xp: number; ok: boolean } | null {
  const up = improvedOf(id);
  return up ? { id: up, xp: CARDS[up].xp!, ok: p.xp >= CARDS[up].xp! } : null;
}
const replaced = (deck: CardId[], from: CardId, to: CardId) => { const d = [...deck]; d[d.indexOf(from)] = to; return d; };
export function upgrade(p: Page, id: CardId): Page {
  const u = upgradeFor(p, id);
  if (!u?.ok || !p.deck.includes(id)) return p;
  return { ...p, xp: p.xp - u.xp, deck: replaced(p.deck, id, u.id) };
}
/** Cartas por las que se puede cambiar otra. Las propias del investigador y las mejoradas no se cambian. */
export function swapsFor(p: Page, h: HeroId, id: CardId): CardId[] {
  if (CARDS[id].hero || CARDS[id].base) return [];
  return poolOf(h).filter((c) => !CARDS[c].hero && c !== id && p.deck.filter((x) => root(x) === c).length < MAX_COPIES);
}
export function swap(p: Page, h: HeroId, from: CardId, to: CardId): Page {
  return p.deck.includes(from) && swapsFor(p, h, from).includes(to) ? { ...p, deck: replaced(p.deck, from, to) } : p;
}
