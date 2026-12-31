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
  { id: 'farol', type: 'apoyo', name: 'Farol de carburo', cost: 2, slot: 'mano', icons: ['ingenio'], text: '+1 al investigar.', bonus: { on: ['search'], n: 1 } },
  { id: 'barreta', type: 'apoyo', name: 'Barreta', cost: 2, slot: 'mano', icons: ['vigor'], text: '+1 al atacar.', bonus: { on: ['attack'], n: 1 } },
  { id: 'revolver', type: 'apoyo', name: 'Revólver', cost: 3, slot: 'mano', icons: ['vigor'], text: 'Al atacar gasta 1 bala: +2, +1 daño y +1 ruido.', bonus: { on: ['attack'], n: 2 }, uses: 4, damage: 1, attackNoise: 1 },
  { id: 'caja', type: 'apoyo', name: 'Caja de música', cost: 2, slot: 'mano', icons: ['ingenio'], text: 'Gasta 1 cuerda: 4 de ruido en el lugar que elijas.', uses: 2, use: [{ k: 'noise', n: 4 }], aim: true },
  { id: 'diapason', type: 'apoyo', name: 'Diapasón', cost: 2, slot: 'mano', icons: ['temple'], text: '+1 al encender y al tañer.', bonus: { on: ['lamp', 'toll'], n: 1 } },
  { id: 'botas', type: 'apoyo', name: 'Botas de fieltro', cost: 1, slot: 'cuerpo', icons: ['ingenio'], text: '+2 al zafarte.', bonus: { on: ['slip'], n: 2 } },
  { id: 'cera', type: 'apoyo', name: 'Tapones de cera', cost: 1, slot: 'cuerpo', icons: ['temple'], text: 'Las criaturas te quitan 1 lucidez menos.', guardLuc: 1 },
  { id: 'amuleto', type: 'apoyo', name: 'Nudo de sal', cost: 1, slot: 'amuleto', icons: ['temple'], text: '+1 en los encuentros.', bonus: { on: ['choice'], n: 1 } },
  { id: 'perro', type: 'apoyo', name: 'Caliche, el perro', cost: 3, slot: 'compañía', icons: ['vigor'], text: 'Recibe golpes por ti. +1 al zafarte.', soak: { hp: 2, luc: 1 }, bonus: { on: ['slip'], n: 1 } },
  { id: 'telegrafista', type: 'apoyo', name: 'Telegrafista de turno', cost: 3, slot: 'compañía', icons: ['ingenio'], text: 'Una vez por ronda, roba 1 carta.', soak: { hp: 1, luc: 2 }, uses: 1, daily: true, use: [{ k: 'draw', n: 1 }] },
  { id: 'pulpera', type: 'apoyo', name: 'Hija del pulpero', cost: 2, slot: 'compañía', icons: ['temple'], text: 'Una vez por ronda, consigue 1 ficha.', soak: { hp: 1, luc: 1 }, uses: 1, daily: true, use: [{ k: 'coins', n: 1 }] },
  { id: 'lente', type: 'apoyo', name: 'Lente de repuesto', cost: 2, slot: 'amuleto', icons: ['temple', 'temple'], text: '+2 al encender las luces.', bonus: { on: ['lamp'], n: 2 }, hero: 'ines' },
  { id: 'poncho', type: 'apoyo', name: 'Poncho remendado', cost: 2, slot: 'cuerpo', icons: ['vigor', 'temple'], text: 'Recibe hasta 3 golpes por ti.', soak: { hp: 3, luc: 0 }, hero: 'mateo' },
  { id: 'trompeta', type: 'apoyo', name: 'Trompeta de escucha', cost: 3, slot: 'mano', icons: ['ingenio', 'ingenio'], text: '+2 al investigar.', bonus: { on: ['search'], n: 2 }, hero: 'elvira' },
  { id: 'martillo', type: 'apoyo', name: 'Martillo de bronce', cost: 3, slot: 'mano', icons: ['vigor', 'temple'], text: '+1 al atacar y al tañer.', bonus: { on: ['attack', 'toll'], n: 1 }, hero: 'bautista' },

  // ---------- sucesos ----------
  { id: 'dinamita', type: 'suceso', name: 'Dinamita', cost: 3, icons: ['vigor'], text: '3 daño a todo lo que haya aquí. 3 ruido.', use: [{ k: 'hurtHere', n: 3 }, { k: 'noise', n: 3 }], foe: true },
  { id: 'tirosal', type: 'suceso', name: 'Cartucho de sal', cost: 2, icons: ['vigor'], text: '2 daño a una criatura de aquí. 1 ruido.', use: [{ k: 'hurtOne', n: 2 }, { k: 'noise', n: 1 }], foe: true },
  { id: 'tonico', type: 'suceso', name: 'Tónico', cost: 1, icons: ['temple'], text: 'Recupera 3 de lucidez.', use: [{ k: 'luc', n: 3 }] },
  { id: 'vendas', type: 'suceso', name: 'Vendas', cost: 1, icons: ['vigor'], text: 'Recupera 3 de cuerpo.', use: [{ k: 'hp', n: 3 }] },
  { id: 'reloj', type: 'suceso', name: 'Reloj detenido', cost: 2, fast: true, icons: ['ingenio'], text: 'Ganas 2 acciones.', use: [{ k: 'actions', n: 2 }] },
  { id: 'carta', type: 'suceso', name: 'Tabla de mareas', cost: 3, icons: ['ingenio', 'ingenio'], text: 'La marea baja 2.', use: [{ k: 'tide', n: -2 }] },
  { id: 'contener', type: 'suceso', name: 'Contener el aliento', cost: 1, fast: true, icons: ['temple'], text: 'Borra todo el ruido del pueblo.', use: [{ k: 'hush' }] },
  { id: 'caracola', type: 'suceso', name: 'Caracola partida', cost: 2, icons: ['ingenio'], text: 'Consigues 1 pista. 1 ruido.', use: [{ k: 'eco', n: 1 }, { k: 'noise', n: 1 }] },
  { id: 'jornal', type: 'suceso', name: 'Jornal atrasado', cost: 0, icons: [], text: 'Consigue 3 fichas y 1 carta.', use: [{ k: 'coins', n: 3 }, { k: 'draw', n: 1 }] },
  { id: 'impulso', type: 'suceso', name: 'Apretar los dientes', cost: 1, fast: true, icons: ['vigor', 'temple'], text: '+3 en tu próxima prueba.', use: [{ k: 'boost', n: 3 }] },
  { id: 'arena', type: 'suceso', name: 'Puñado de arena', cost: 1, fast: true, icons: ['vigor'], text: 'Ciega por una noche a todo lo que haya aquí.', use: [{ k: 'stunHere', n: 1 }], foe: true },
  { id: 'destellos', type: 'suceso', name: 'Tres destellos', cost: 2, fast: true, icons: ['temple'], text: 'Ciega a las criaturas de aquí y de los lugares vecinos.', use: [{ k: 'sweep' }], hero: 'ines' },
  { id: 'barreno', type: 'suceso', name: 'Barreno corto', cost: 2, icons: ['vigor', 'vigor'], text: '4 daño a una criatura de aquí. 2 ruido.', use: [{ k: 'hurtOne', n: 4 }, { k: 'noise', n: 2 }], foe: true, hero: 'mateo' },
  { id: 'camara', type: 'suceso', name: 'Cámara sin eco', cost: 1, fast: true, icons: ['ingenio'], text: 'Borra todo el ruido y roba 2 cartas.', use: [{ k: 'hush' }, { k: 'draw', n: 2 }], hero: 'elvira' },
  { id: 'nooigo', type: 'suceso', name: 'Leer los labios', cost: 1, fast: true, icons: ['temple'], text: 'Recupera 2 de lucidez y roba 1 carta.', use: [{ k: 'luc', n: 2 }, { k: 'draw', n: 1 }], hero: 'bautista' },

  // ---------- Inés: ciega y castiga lo que no ve ----------
  { id: 'aceite', type: 'apoyo', name: 'Aceite de lámpara', cost: 2, slot: 'mano', icons: ['temple'], text: 'Gasta 1 medida: ciega por una noche a todo lo de aquí.', uses: 3, use: [{ k: 'stunHere', n: 1 }], hero: 'ines' },
  { id: 'guardia', type: 'apoyo', name: 'Capote de guardia', cost: 2, slot: 'cuerpo', icons: ['temple'], text: 'La primera vez que ciegas en la ronda: +1 de lucidez.', uses: 1, daily: true, react: { on: 'ciega', do: [{ k: 'luc', n: 1 }] }, hero: 'ines' },
  { id: 'contraluz', type: 'suceso', name: 'Contraluz', cost: 1, icons: ['vigor', 'temple'], text: '1 daño a una criatura de aquí. Si hay alguna cegada, 4 daño.', use: [{ k: 'if', when: 'ciega', then: [{ k: 'hurtOne', n: 4 }], else: [{ k: 'hurtOne', n: 1 }] }], foe: true, hero: 'ines' },
  { id: 'relevo', type: 'pericia', name: 'Relevo de medianoche', cost: 0, icons: ['temple', 'ingenio'], text: 'Si aciertas, ciega a todo lo que haya aquí.', win: [{ k: 'stunHere', n: 1 }], hero: 'ines' },

  // ---------- Mateo: el ruido es su herramienta ----------
  { id: 'mecha', type: 'apoyo', name: 'Mecha corta', cost: 2, slot: 'amuleto', icons: ['vigor'], text: 'Con 2 o más de ruido aquí: +2 y +1 daño al atacar.', bonus: { on: ['attack'], n: 2, when: 'ruido' }, damage: 1, hero: 'mateo' },
  { id: 'derrumbe', type: 'suceso', name: 'Derrumbe', cost: 1, icons: ['vigor', 'vigor'], text: 'Gasta el ruido de aquí: 1 daño a cada criatura por cada ruido, hasta 4.', use: [{ k: 'drain', to: 'hurt', max: 4 }], foe: true, hero: 'mateo' },
  { id: 'cuadrilla', type: 'apoyo', name: 'La cuadrilla, desde abajo', cost: 2, slot: 'compañía', icons: ['vigor', 'temple'], text: 'Una vez por ronda, si cae una criatura: 2 fichas y 1 de lucidez.', uses: 1, daily: true, react: { on: 'mata', do: [{ k: 'coins', n: 2 }, { k: 'luc', n: 1 }] }, soak: { hp: 1, luc: 1 }, hero: 'mateo' },
  { id: 'faena', type: 'pericia', name: 'Grito de faena', cost: 0, icons: ['vigor', 'vigor', 'vigor'], text: 'Si aciertas, haces 2 de ruido aquí.', win: [{ k: 'noise', n: 2 }], hero: 'mateo' },

  // ---------- Elvira: escucha, prepara y elige la piedra ----------
  { id: 'fonografo', type: 'apoyo', name: 'Fonógrafo de cera', cost: 2, slot: 'amuleto', icons: ['ingenio'], text: 'La primera vez que insistes en la ronda, robas 1 carta.', uses: 1, daily: true, react: { on: 'insiste', do: [{ k: 'draw', n: 1 }] }, hero: 'elvira' },
  { id: 'frecuencia', type: 'suceso', name: 'Frecuencia limpia', cost: 1, fast: true, icons: ['ingenio'], text: 'Aparta las 3 peores piedras de tu bolsa hasta el amanecer.', use: [{ k: 'seal', n: 3 }], hero: 'elvira' },
  { id: 'apuntes', type: 'apoyo', name: 'Cuaderno de campo', cost: 1, slot: 'cuerpo', icons: ['ingenio'], text: 'Con 5 o más cartas en la mano: +1 en todas tus pruebas.', bonus: { on: ['search', 'attack', 'slip', 'lamp', 'toll', 'choice', 'tide', 'settle'], n: 1, when: 'mano' }, hero: 'elvira' },
  { id: 'resonancia', type: 'suceso', name: 'Grabar el ruido', cost: 0, icons: ['ingenio', 'ingenio'], text: 'Gasta el ruido de aquí: roba 1 carta por cada ruido, hasta 3.', use: [{ k: 'drain', to: 'draw', max: 3 }], hero: 'elvira' },

  // ---------- Bautista: su fuerza es que nada suene ----------
  { id: 'cordel', type: 'apoyo', name: 'Cordel con nudos', cost: 2, slot: 'amuleto', icons: ['temple'], text: 'Si no hay ruido en el pueblo: +1 en todas tus pruebas.', bonus: { on: ['search', 'attack', 'slip', 'lamp', 'toll', 'choice', 'tide', 'settle'], n: 1, when: 'silencio' }, hero: 'bautista' },
  { id: 'bronce', type: 'suceso', name: 'Manos sobre el bronce', cost: 1, fast: true, icons: ['temple', 'temple'], text: 'Sin ruido: 1 acción y +2 en una prueba. Con ruido: lo borras.', use: [{ k: 'if', when: 'silencio', then: [{ k: 'actions', n: 1 }, { k: 'boost', n: 2 }], else: [{ k: 'hush' }] }], hero: 'bautista' },
  { id: 'aprendiz', type: 'apoyo', name: 'Aprendiz de señas', cost: 2, slot: 'compañía', icons: ['ingenio', 'temple'], text: 'Una vez por ronda, al borrar ruido: 1 carta y 1 ficha.', uses: 1, daily: true, react: { on: 'calla', do: [{ k: 'draw', n: 1 }, { k: 'coins', n: 1 }] }, soak: { hp: 1, luc: 1 }, hero: 'bautista' },
  { id: 'compas', type: 'pericia', name: 'Contar el compás', cost: 0, icons: ['temple', 'temple', 'vigor'], text: 'Si aciertas, borra todo el ruido del pueblo.', win: [{ k: 'hush' }], hero: 'bautista' },

  // ---------- pericias ----------
  { id: 'pulso', type: 'pericia', name: 'Pulso de minero', cost: 0, icons: ['vigor', 'vigor'], text: 'Si aciertas, consigue 2 fichas.', win: [{ k: 'coins', n: 2 }] },
  { id: 'oido', type: 'pericia', name: 'Oído fino', cost: 0, icons: ['ingenio', 'ingenio'], text: 'Si aciertas, roba 1 carta.', win: [{ k: 'draw', n: 1 }] },
  { id: 'fe', type: 'pericia', name: 'Terquedad', cost: 0, icons: ['temple', 'temple'], text: 'Si aciertas, recupera 1 de lucidez.', win: [{ k: 'luc', n: 1 }] },
  { id: 'instinto', type: 'pericia', name: 'Oficio de años', cost: 0, icons: ['vigor', 'ingenio', 'temple'], text: 'Sirve para cualquier prueba. Si aciertas, consigue 1 ficha.', win: [{ k: 'coins', n: 1 }] },

  // ---------- mejoradas ----------
  { id: 'farol2', base: 'farol', xp: 2, type: 'apoyo', name: 'Farol de dos mechas', cost: 2, slot: 'mano', icons: ['ingenio', 'ingenio'], text: '+2 al investigar.', bonus: { on: ['search'], n: 2 } },
  { id: 'barreta2', base: 'barreta', xp: 2, type: 'apoyo', name: 'Barreta templada', cost: 2, slot: 'mano', icons: ['vigor', 'vigor'], text: '+1 y +1 daño al atacar.', bonus: { on: ['attack'], n: 1 }, damage: 1 },
  { id: 'revolver2', base: 'revolver', xp: 3, type: 'apoyo', name: 'Revólver de contrabando', cost: 3, slot: 'mano', icons: ['vigor', 'vigor'], text: 'Al atacar gasta 1 bala: +3, +1 daño y +1 ruido.', bonus: { on: ['attack'], n: 3 }, uses: 6, damage: 1, attackNoise: 1 },
  { id: 'diapason2', base: 'diapason', xp: 3, type: 'apoyo', name: 'Diapasón de plata', cost: 2, slot: 'mano', icons: ['temple', 'temple'], text: '+2 al encender y al tañer.', bonus: { on: ['lamp', 'toll'], n: 2 } },
  { id: 'botas2', base: 'botas', xp: 1, type: 'apoyo', name: 'Botas de contrabandista', cost: 0, slot: 'cuerpo', icons: ['ingenio', 'ingenio'], text: '+3 al zafarte.', bonus: { on: ['slip'], n: 3 } },
  { id: 'perro2', base: 'perro', xp: 2, type: 'apoyo', name: 'Caliche, sin miedo', cost: 2, slot: 'compañía', icons: ['vigor', 'temple'], text: 'Recibe golpes por ti. +1 al zafarte y al atacar.', soak: { hp: 3, luc: 2 }, bonus: { on: ['slip', 'attack'], n: 1 } },
  { id: 'vendas2', base: 'vendas', xp: 1, type: 'suceso', name: 'Botiquín de a bordo', cost: 1, fast: true, icons: ['vigor', 'vigor'], text: 'Recupera 4 de cuerpo.', use: [{ k: 'hp', n: 4 }] },
  { id: 'tonico2', base: 'tonico', xp: 1, type: 'suceso', name: 'Tónico de la abuela', cost: 1, fast: true, icons: ['temple', 'temple'], text: 'Recupera 4 de lucidez.', use: [{ k: 'luc', n: 4 }] },
  { id: 'dinamita2', base: 'dinamita', xp: 2, type: 'suceso', name: 'Carga dirigida', cost: 2, icons: ['vigor', 'vigor'], text: '4 daño a todo lo que haya aquí. 2 ruido.', use: [{ k: 'hurtHere', n: 4 }, { k: 'noise', n: 2 }], foe: true },
  { id: 'jornal2', base: 'jornal', xp: 1, type: 'suceso', name: 'Jornal doble', cost: 0, fast: true, icons: ['ingenio'], text: 'Consigue 4 fichas y 1 carta.', use: [{ k: 'coins', n: 4 }, { k: 'draw', n: 1 }] },
  { id: 'destellos2', base: 'destellos', xp: 2, hero: 'ines', type: 'suceso', name: 'Cinco destellos', cost: 1, fast: true, icons: ['temple', 'temple'], text: 'Ciega a las criaturas de aquí y de al lado. Roba 1 carta.', use: [{ k: 'sweep' }, { k: 'draw', n: 1 }] },
  { id: 'barreno2', base: 'barreno', xp: 2, hero: 'mateo', type: 'suceso', name: 'Barreno doble', cost: 2, icons: ['vigor', 'vigor', 'vigor'], text: '6 daño a una criatura de aquí. 3 ruido.', use: [{ k: 'hurtOne', n: 6 }, { k: 'noise', n: 3 }], foe: true },
  { id: 'frecuencia2', base: 'frecuencia', xp: 2, hero: 'elvira', type: 'suceso', name: 'Frecuencia pura', cost: 0, fast: true, icons: ['ingenio', 'ingenio'], text: 'Aparta las 5 peores piedras de tu bolsa hasta el amanecer.', use: [{ k: 'seal', n: 5 }] },
  { id: 'cordel2', base: 'cordel', xp: 3, hero: 'bautista', type: 'apoyo', name: 'Cordel de los fundadores', cost: 2, slot: 'amuleto', icons: ['temple', 'temple'], text: 'Si no hay ruido en el pueblo: +2 en todas tus pruebas.', bonus: { on: ['search', 'attack', 'slip', 'lamp', 'toll', 'choice', 'tide', 'settle'], n: 2, when: 'silencio' } },

  // ---------- adversidades ----------
  { id: 'frio', type: 'adversidad', name: 'Frío de fondo', cost: 1, icons: [], text: '−1 al atacar y al zafarte.', bonus: { on: ['attack', 'slip'], n: -1 } },
  { id: 'voz', type: 'adversidad', name: 'La voz igual a la tuya', cost: 1, icons: [], text: '−1 al investigar, encender y tañer.', bonus: { on: ['search', 'lamp', 'toll'], n: -1 } },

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

const COMMON: CardId[] = ['jornal', 'jornal', 'vendas', 'tonico', 'instinto', 'fe'];
/** Veinte cartas iniciales por investigador, sin contar las dos debilidades. Cada mazo gira alrededor de una idea; el jugador puede cambiarlo. */
export const DECKS: Record<HeroId, { cards: CardId[]; weakness: CardId }> = {
  ines: { cards: [...COMMON, 'lente', 'guardia', 'aceite', 'destellos', 'destellos', 'contraluz', 'contraluz', 'relevo', 'relevo', 'farol', 'diapason', 'arena', 'pulpera', 'oido'], weakness: 'apagada' },
  mateo: { cards: [...COMMON, 'poncho', 'mecha', 'cuadrilla', 'barreno', 'barreno', 'derrumbe', 'derrumbe', 'faena', 'faena', 'barreta', 'farol', 'dinamita', 'diapason', 'tonico'], weakness: 'deuda' },
  elvira: { cards: [...COMMON, 'trompeta', 'fonografo', 'apuntes', 'camara', 'camara', 'frecuencia', 'frecuencia', 'resonancia', 'diapason', 'telegrafista', 'diapason', 'tirosal', 'reloj', 'oido'], weakness: 'tono' },
  bautista: { cards: [...COMMON, 'martillo', 'cordel', 'aprendiz', 'nooigo', 'nooigo', 'bronce', 'bronce', 'compas', 'compas', 'contener', 'diapason', 'botas', 'tirosal', 'reloj'], weakness: 'repique' },
};
