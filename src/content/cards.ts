import type { CardDef, CardId, HeroId } from '../core/types.ts';

/**
 * Cartas de Vigilia de Sal.
 * - apoyo: se queda en juego y ocupa un puesto. `uses` son sus cargas; con `daily` se recargan al amanecer.
 * - suceso: se resuelve y se descarta.
 * - pericia: no se juega; se compromete en una prueba y da algo si sale bien.
 * - adversidad: carga que deja la noche. Se suelta igual que una debilidad.
 * - debilidad: nunca se elige. Actúa al robarla (`onDraw`) o se queda contigo (`dawn`) hasta que la sueltas.
 * `icons` son los refuerzos que da al comprometerla en una prueba.
 */
const list: CardDef[] = [
  // ---------- apoyos ----------
  { id: 'farol', type: 'apoyo', name: 'Farol de carburo', cost: 2, slot: 'mano', icons: ['ingenio'], text: '+1 dado al investigar.', dice: { on: ['search'], n: 1 } },
  { id: 'barreta', type: 'apoyo', name: 'Barreta', cost: 2, slot: 'mano', icons: ['vigor'], text: '+1 dado al atacar.', dice: { on: ['attack'], n: 1 } },
  { id: 'revolver', type: 'apoyo', name: 'Revólver', cost: 3, slot: 'mano', icons: ['vigor'], text: 'Al atacar gasta 1 bala: +2 dados, +1 daño y +1 ruido.', dice: { on: ['attack'], n: 2 }, uses: 4, damage: 1, attackNoise: 1 },
  { id: 'caja', type: 'apoyo', name: 'Caja de música', cost: 2, slot: 'mano', icons: ['ingenio'], text: 'Gasta 1 cuerda: 4 de ruido en el lugar que elijas.', uses: 2, use: [{ k: 'noise', n: 4 }], aim: true },
  { id: 'diapason', type: 'apoyo', name: 'Diapasón', cost: 2, slot: 'mano', icons: ['temple'], text: '+1 dado al encender y al tañer.', dice: { on: ['lamp', 'toll'], n: 1 } },
  { id: 'botas', type: 'apoyo', name: 'Botas de fieltro', cost: 1, slot: 'cuerpo', icons: ['ingenio'], text: '+2 dados al zafarte.', dice: { on: ['slip'], n: 2 } },
  { id: 'cera', type: 'apoyo', name: 'Tapones de cera', cost: 1, slot: 'cuerpo', icons: ['temple'], text: 'Las criaturas te quitan 1 lucidez menos.', guardLuc: 1 },
  { id: 'amuleto', type: 'apoyo', name: 'Nudo de sal', cost: 1, slot: 'amuleto', icons: ['temple'], text: '+1 dado en los encuentros.', dice: { on: ['choice'], n: 1 } },
  { id: 'perro', type: 'apoyo', name: 'Caliche, el perro', cost: 3, slot: 'compañía', icons: ['vigor'], text: 'Recibe golpes por ti. +1 dado al zafarte.', soak: { hp: 2, luc: 1 }, dice: { on: ['slip'], n: 1 } },
  { id: 'telegrafista', type: 'apoyo', name: 'Telegrafista de turno', cost: 3, slot: 'compañía', icons: ['ingenio'], text: 'Una vez por ronda, roba 1 carta.', soak: { hp: 1, luc: 2 }, uses: 1, daily: true, use: [{ k: 'draw', n: 1 }] },
  { id: 'pulpera', type: 'apoyo', name: 'Hija del pulpero', cost: 2, slot: 'compañía', icons: ['temple'], text: 'Una vez por ronda, consigue 1 ficha.', soak: { hp: 1, luc: 1 }, uses: 1, daily: true, use: [{ k: 'coins', n: 1 }] },
  { id: 'lente', type: 'apoyo', name: 'Lente de repuesto', cost: 2, slot: 'amuleto', icons: ['temple', 'temple'], text: '+2 dados al encender las luces.', dice: { on: ['lamp'], n: 2 }, hero: 'ines' },
  { id: 'poncho', type: 'apoyo', name: 'Poncho remendado', cost: 2, slot: 'cuerpo', icons: ['vigor', 'temple'], text: 'Recibe hasta 3 golpes por ti.', soak: { hp: 3, luc: 0 }, hero: 'mateo' },
  { id: 'trompeta', type: 'apoyo', name: 'Trompeta de escucha', cost: 3, slot: 'mano', icons: ['ingenio', 'ingenio'], text: '+2 dados al investigar.', dice: { on: ['search'], n: 2 }, hero: 'elvira' },
  { id: 'martillo', type: 'apoyo', name: 'Martillo de bronce', cost: 3, slot: 'mano', icons: ['vigor', 'temple'], text: '+1 dado al atacar y al tañer.', dice: { on: ['attack', 'toll'], n: 1 }, hero: 'bautista' },

  // ---------- sucesos ----------
  { id: 'dinamita', type: 'suceso', name: 'Dinamita', cost: 3, icons: ['vigor'], text: '3 daño a todo lo que haya aquí. 3 ruido.', use: [{ k: 'hurtHere', n: 3 }, { k: 'noise', n: 3 }], foe: true },
  { id: 'tirosal', type: 'suceso', name: 'Cartucho de sal', cost: 2, icons: ['vigor'], text: '2 daño a una criatura de aquí. 1 ruido.', use: [{ k: 'hurtOne', n: 2 }, { k: 'noise', n: 1 }], foe: true },
  { id: 'tonico', type: 'suceso', name: 'Tónico', cost: 1, icons: ['temple'], text: 'Recupera 3 de lucidez.', use: [{ k: 'luc', n: 3 }] },
  { id: 'vendas', type: 'suceso', name: 'Vendas', cost: 1, icons: ['vigor'], text: 'Recupera 3 de cuerpo.', use: [{ k: 'hp', n: 3 }] },
  { id: 'reloj', type: 'suceso', name: 'Reloj detenido', cost: 2, fast: true, icons: ['ingenio'], text: 'Ganas 2 acciones.', use: [{ k: 'actions', n: 2 }] },
  { id: 'carta', type: 'suceso', name: 'Tabla de mareas', cost: 3, icons: ['ingenio', 'ingenio'], text: 'La marea baja 2.', use: [{ k: 'tide', n: -2 }] },
  { id: 'contener', type: 'suceso', name: 'Contener el aliento', cost: 1, fast: true, icons: ['temple'], text: 'Borra todo el ruido del pueblo.', use: [{ k: 'hush' }] },
  { id: 'caracola', type: 'suceso', name: 'Caracola partida', cost: 2, icons: ['ingenio'], text: 'Ganas 1 eco. 1 ruido.', use: [{ k: 'eco', n: 1 }, { k: 'noise', n: 1 }] },
  { id: 'jornal', type: 'suceso', name: 'Jornal atrasado', cost: 0, icons: [], text: 'Consigue 3 fichas y 1 carta.', use: [{ k: 'coins', n: 3 }, { k: 'draw', n: 1 }] },
  { id: 'impulso', type: 'suceso', name: 'Apretar los dientes', cost: 1, fast: true, icons: ['vigor', 'temple'], text: '+3 dados en tu próxima prueba.', use: [{ k: 'boost', n: 3 }] },
  { id: 'arena', type: 'suceso', name: 'Puñado de arena', cost: 1, fast: true, icons: ['vigor'], text: 'Ciega por una noche a todo lo que haya aquí.', use: [{ k: 'stunHere', n: 1 }], foe: true },
  { id: 'destellos', type: 'suceso', name: 'Tres destellos', cost: 2, fast: true, icons: ['temple'], text: 'Ciega a las criaturas de aquí y de los lugares vecinos.', use: [{ k: 'sweep' }], hero: 'ines' },
  { id: 'barreno', type: 'suceso', name: 'Barreno corto', cost: 2, icons: ['vigor', 'vigor'], text: '4 daño a una criatura de aquí. 2 ruido.', use: [{ k: 'hurtOne', n: 4 }, { k: 'noise', n: 2 }], foe: true, hero: 'mateo' },
  { id: 'camara', type: 'suceso', name: 'Cámara sin eco', cost: 1, fast: true, icons: ['ingenio'], text: 'Borra todo el ruido y roba 2 cartas.', use: [{ k: 'hush' }, { k: 'draw', n: 2 }], hero: 'elvira' },
  { id: 'nooigo', type: 'suceso', name: 'Leer los labios', cost: 1, fast: true, icons: ['temple'], text: 'Recupera 2 de lucidez y roba 1 carta.', use: [{ k: 'luc', n: 2 }, { k: 'draw', n: 1 }], hero: 'bautista' },

  // ---------- pericias ----------
  { id: 'pulso', type: 'pericia', name: 'Pulso de minero', cost: 0, icons: ['vigor', 'vigor'], text: 'Si aciertas, consigue 2 fichas.', win: [{ k: 'coins', n: 2 }] },
  { id: 'oido', type: 'pericia', name: 'Oído fino', cost: 0, icons: ['ingenio', 'ingenio'], text: 'Si aciertas, roba 1 carta.', win: [{ k: 'draw', n: 1 }] },
  { id: 'fe', type: 'pericia', name: 'Terquedad', cost: 0, icons: ['temple', 'temple'], text: 'Si aciertas, recupera 1 de lucidez.', win: [{ k: 'luc', n: 1 }] },
  { id: 'instinto', type: 'pericia', name: 'Oficio de años', cost: 0, icons: ['vigor', 'ingenio', 'temple'], text: 'Sirve para cualquier prueba. Si aciertas, consigue 1 ficha.', win: [{ k: 'coins', n: 1 }] },

  // ---------- mejoradas ----------
  { id: 'farol2', base: 'farol', xp: 2, type: 'apoyo', name: 'Farol de dos mechas', cost: 2, slot: 'mano', icons: ['ingenio', 'ingenio'], text: '+2 dados al investigar.', dice: { on: ['search'], n: 2 } },
  { id: 'barreta2', base: 'barreta', xp: 2, type: 'apoyo', name: 'Barreta templada', cost: 2, slot: 'mano', icons: ['vigor', 'vigor'], text: '+1 dado y +1 daño al atacar.', dice: { on: ['attack'], n: 1 }, damage: 1 },
  { id: 'revolver2', base: 'revolver', xp: 3, type: 'apoyo', name: 'Revólver de contrabando', cost: 3, slot: 'mano', icons: ['vigor', 'vigor'], text: 'Al atacar gasta 1 bala: +3 dados, +1 daño y +1 ruido.', dice: { on: ['attack'], n: 3 }, uses: 6, damage: 1, attackNoise: 1 },
  { id: 'diapason2', base: 'diapason', xp: 3, type: 'apoyo', name: 'Diapasón de plata', cost: 2, slot: 'mano', icons: ['temple', 'temple'], text: '+2 dados al encender y al tañer.', dice: { on: ['lamp', 'toll'], n: 2 } },
  { id: 'botas2', base: 'botas', xp: 1, type: 'apoyo', name: 'Botas de contrabandista', cost: 0, slot: 'cuerpo', icons: ['ingenio', 'ingenio'], text: '+3 dados al zafarte.', dice: { on: ['slip'], n: 3 } },
  { id: 'perro2', base: 'perro', xp: 2, type: 'apoyo', name: 'Caliche, sin miedo', cost: 2, slot: 'compañía', icons: ['vigor', 'temple'], text: 'Recibe golpes por ti. +1 dado al zafarte y al atacar.', soak: { hp: 3, luc: 2 }, dice: { on: ['slip', 'attack'], n: 1 } },
  { id: 'vendas2', base: 'vendas', xp: 1, type: 'suceso', name: 'Botiquín de a bordo', cost: 1, fast: true, icons: ['vigor', 'vigor'], text: 'Recupera 4 de cuerpo.', use: [{ k: 'hp', n: 4 }] },
  { id: 'tonico2', base: 'tonico', xp: 1, type: 'suceso', name: 'Tónico de la abuela', cost: 1, fast: true, icons: ['temple', 'temple'], text: 'Recupera 4 de lucidez.', use: [{ k: 'luc', n: 4 }] },
  { id: 'dinamita2', base: 'dinamita', xp: 2, type: 'suceso', name: 'Carga dirigida', cost: 2, icons: ['vigor', 'vigor'], text: '4 daño a todo lo que haya aquí. 2 ruido.', use: [{ k: 'hurtHere', n: 4 }, { k: 'noise', n: 2 }], foe: true },
  { id: 'jornal2', base: 'jornal', xp: 1, type: 'suceso', name: 'Jornal doble', cost: 0, fast: true, icons: ['ingenio'], text: 'Consigue 4 fichas y 1 carta.', use: [{ k: 'coins', n: 4 }, { k: 'draw', n: 1 }] },

  // ---------- adversidades ----------
  { id: 'frio', type: 'adversidad', name: 'Frío de fondo', cost: 1, icons: [], text: '−1 dado al atacar y al zafarte.', dice: { on: ['attack', 'slip'], n: -1 } },
  { id: 'voz', type: 'adversidad', name: 'La voz igual a la tuya', cost: 1, icons: [], text: '−1 dado al investigar, encender y tañer.', dice: { on: ['search', 'lamp', 'toll'], n: -1 } },

  // ---------- debilidades ----------
  { id: 'apagada', type: 'debilidad', name: 'La noche que se apagó', cost: 2, icons: [], text: 'Cada amanecer pierdes 1 de lucidez.', dawn: [{ k: 'luc', n: -1 }], hero: 'ines' },
  { id: 'deuda', type: 'debilidad', name: 'Deuda con la Compañía', cost: 0, icons: [], text: 'Pierdes todas tus fichas.', onDraw: [{ k: 'coins', n: -99 }], hero: 'mateo' },
  { id: 'tono', type: 'debilidad', name: 'El tono que no cesa', cost: 2, icons: [], text: 'Cada amanecer haces 1 de ruido.', dawn: [{ k: 'noise', n: 1 }], hero: 'elvira' },
  { id: 'repique', type: 'debilidad', name: 'El último repique', cost: 0, icons: [], text: '3 de ruido aquí y pierdes 1 de lucidez.', onDraw: [{ k: 'noise', n: 3 }, { k: 'luc', n: -1 }], hero: 'bautista' },
  { id: 'insomnio', type: 'debilidad', name: 'Cuatro noches sin dormir', cost: 1, icons: [], text: 'Cada amanecer descartas 1 carta al azar.', dawn: [{ k: 'discard', n: 1 }] },
  { id: 'temblor', type: 'debilidad', name: 'Manos que tiemblan', cost: 0, icons: [], text: 'Descartas 2 cartas al azar.', onDraw: [{ k: 'discard', n: 2 }] },
  { id: 'sed', type: 'debilidad', name: 'Sed de agua salada', cost: 0, icons: [], text: 'Pierdes 1 de cuerpo y 1 ficha.', onDraw: [{ k: 'hp', n: -1 }, { k: 'coins', n: -1 }] },
];
export const CARDS = Object.fromEntries(list.map((c) => [c.id, c])) as Record<CardId, CardDef>;
export const CARD_IDS = list.map((c) => c.id);
/** Una de estas entra al azar en cada mazo, además de la debilidad propia. */
export const COMMON_WEAKNESSES: CardId[] = ['insomnio', 'temblor', 'sed'];

/** Cargas que pesan sobre el investigador hasta soltarlas. */
export const isBurden = (id: CardId) => CARDS[id].type === 'debilidad' || CARDS[id].type === 'adversidad';
/** Lo que un investigador puede llevar en el mazo, sin contar mejoradas. */
export const poolOf = (h: HeroId) => CARD_IDS.filter((c) => !isBurden(c) && !CARDS[c].base && (!CARDS[c].hero || CARDS[c].hero === h));
export const improvedOf = (id: CardId): CardId | undefined => CARD_IDS.find((c) => CARDS[c].base === id);

const COMMON: CardId[] = ['jornal', 'jornal', 'vendas', 'tonico', 'contener', 'instinto', 'oido', 'pulso', 'fe'];
/** Veinte cartas iniciales por investigador, sin contar las dos debilidades. El jugador puede cambiarlas. */
export const DECKS: Record<HeroId, { cards: CardId[]; weakness: CardId }> = {
  ines: { cards: [...COMMON, 'lente', 'destellos', 'destellos', 'farol', 'revolver', 'cera', 'diapason', 'pulpera', 'arena', 'fe', 'tonico'], weakness: 'apagada' },
  mateo: { cards: [...COMMON, 'poncho', 'barreno', 'barreno', 'barreta', 'revolver', 'dinamita', 'tirosal', 'pulpera', 'farol', 'pulso', 'tonico'], weakness: 'deuda' },
  elvira: { cards: [...COMMON, 'trompeta', 'camara', 'camara', 'caja', 'telegrafista', 'diapason', 'botas', 'reloj', 'oido', 'tirosal', 'perro'], weakness: 'tono' },
  bautista: { cards: [...COMMON, 'martillo', 'nooigo', 'nooigo', 'barreta', 'diapason', 'botas', 'perro', 'tirosal', 'reloj', 'caracola', 'vendas'], weakness: 'repique' },
};
